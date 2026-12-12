import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { borrowBook } from './book.service.js';

const include = {
  book: { select: { title: true } },
  member: { select: { name: true } },
};

export const listLoans = ({ returned }) => {
  let where = {};
  if (returned === 'true') where = { returnedAt: { not: null } };
  if (returned === 'false') where = { returnedAt: null };
  return prisma.loan.findMany({ where, include, orderBy: { borrowedAt: 'desc' } });
};

export const getLoan = async (id) => {
  const loan = await prisma.loan.findUnique({ where: { id }, include });
  if (!loan) throw new HttpError(404, 'Loan not found');
  return loan;
};

export const createLoan = ({ bookId, memberId }) => borrowBook(bookId, memberId);

export const returnLoan = (id) =>
  prisma.$transaction(async (tx) => {
    const loan = await tx.loan.findUnique({ where: { id } });
    if (!loan) throw new HttpError(404, 'Loan not found');
    if (loan.returnedAt) throw new HttpError(409, 'Book already returned');

    await tx.book.update({
      where: { id: loan.bookId },
      data: { stock: { increment: 1 } },
    });
    return tx.loan.update({ where: { id }, data: { returnedAt: new Date() }, include });
  });