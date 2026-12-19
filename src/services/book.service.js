import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { MAX_ACTIVE_LOANS } from '../config/rules.js';

export const listBooks = async ({ q = '', page = 1, size = 20 }) => {
  const where = { title: { contains: q } };
  const [data, total] = await prisma.$transaction([
    prisma.book.findMany({ where, orderBy: { title: 'asc' }, skip: (page - 1) * size, take: size }),
    prisma.book.count({ where }),
  ]);
  return { data, meta: { page, size, total } };
};

export const getBook = async (id) => {
  const book = await prisma.book.findUnique({ where: { id } });
  if (!book) throw new HttpError(404, 'Book not found');
  return book;
};

export const createBook = (data) => prisma.book.create({ data });
export const updateBook = (id, data) => prisma.book.update({ where: { id }, data });
export const deleteBook = (id) => prisma.book.delete({ where: { id } });

export const borrowBook = (bookId, memberId) =>
  prisma.$transaction(async (tx) => {
    // Lock the member's row until the transaction ends. Parallel borrows by the same
    // member now run one after another, so the loan-limit count below cannot be
    // bypassed by sending several requests at the same time.
    const locked = await tx.$queryRaw`SELECT id FROM Member WHERE id = ${memberId} FOR UPDATE`;
    if (locked.length === 0) throw new HttpError(404, 'Member not found');

    const book = await tx.book.findUnique({ where: { id: bookId } });
    if (!book) throw new HttpError(404, 'Book not found');

    // Business rule: a member may hold at most MAX_ACTIVE_LOANS unreturned loans
    const active = await tx.loan.count({ where: { memberId, returnedAt: null } });
    if (active >= MAX_ACTIVE_LOANS)
      throw new HttpError(409, `Loan limit reached: ${MAX_ACTIVE_LOANS} unreturned loans`);

    // Atomic stock check and decrement (no lost updates when two members borrow the last copy)
    const { count } = await tx.book.updateMany({
      where: { id: bookId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });
    if (count === 0) throw new HttpError(409, 'Out of stock');

    return tx.loan.create({
      data: { bookId, memberId },
      include: {
        book: { select: { title: true, stock: true } },
        member: { select: { name: true } },
      },
    });
  });
