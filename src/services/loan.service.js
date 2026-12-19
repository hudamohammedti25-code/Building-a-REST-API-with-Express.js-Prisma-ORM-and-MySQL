import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { borrowBook } from './book.service.js';
import { ROLES } from '../config/rules.js';

const include = {
  book: { select: { title: true } },
  member: { select: { name: true } },
};

const isLibrarian = (actor) => actor.role === ROLES.LIBRARIAN;

export const listLoans = ({ returned, actor }) => {
  let where = isLibrarian(actor) ? {} : { memberId: actor.id }; // members see only their own loans
  if (returned === 'true') where = { ...where, returnedAt: { not: null } };
  if (returned === 'false') where = { ...where, returnedAt: null };
  return prisma.loan.findMany({ where, include, orderBy: { borrowedAt: 'desc' } });
};

export const getLoan = async (id, actor) => {
  const loan = await prisma.loan.findUnique({ where: { id }, include });
  if (!loan) throw new HttpError(404, 'Loan not found');
  if (!isLibrarian(actor) && loan.memberId !== actor.id) throw new HttpError(403, 'Not your loan');
  return loan;
};

export const createLoan = ({ bookId, memberId }) => borrowBook(bookId, memberId);

// Marks one loan as returned and puts the copy back in stock. Must run inside a transaction.
// The conditional update (returnedAt: null) makes a double return impossible even when
// two requests arrive at the same moment: only one of them updates a row.
const completeReturn = async (tx, loanId) => {
  const { count } = await tx.loan.updateMany({
    where: { id: loanId, returnedAt: null },
    data: { returnedAt: new Date() },
  });
  if (count === 0) throw new HttpError(409, 'Book already returned');

  const loan = await tx.loan.findUnique({ where: { id: loanId }, include });
  await tx.book.update({ where: { id: loan.bookId }, data: { stock: { increment: 1 } } });
  return tx.loan.findUnique({ where: { id: loanId }, include });
};

// PUT /api/loans/:id/return
export const returnLoan = (id, actor) =>
  prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id } });
    if (!loan) throw new HttpError(404, 'Loan not found');
    if (!isLibrarian(actor) && loan.memberId !== actor.id)
      throw new HttpError(403, 'Only the member who borrowed the book, or a librarian, can return it');
    return completeReturn(tx, id);
  });

// POST /api/books/:id/return
// memberId is the member whose loan is returned (undefined only for a librarian who gave none).
export const returnBook = ({ bookId, memberId, actor }) =>
  prisma.$transaction(async (tx) => {
    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) throw new HttpError(404, 'Book not found');

    const active = await tx.loan.findMany({
      where: { bookId, returnedAt: null, ...(memberId !== undefined && { memberId }) },
      orderBy: { borrowedAt: 'asc' },
    });

    if (active.length === 0) {
      // Someone else holds the book and the caller is not a librarian: that is a permission problem
      if (!isLibrarian(actor) && (await tx.loan.count({ where: { bookId, returnedAt: null } })) > 0)
        throw new HttpError(403, 'Only the member who borrowed the book, or a librarian, can return it');
      throw new HttpError(404, 'No active loan found for this book');
    }

    const borrowers = new Set(active.map((l) => l.memberId));
    if (borrowers.size > 1)
      throw new HttpError(400, 'Several members have borrowed this book: specify memberId');

    return completeReturn(tx, active[0].id); // oldest loan first if the same member holds two copies
  });
