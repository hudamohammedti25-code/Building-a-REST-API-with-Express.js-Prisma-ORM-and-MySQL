import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';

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
    const member = await tx.member.findUnique({ where: { id: memberId } });
    if (!member) throw new HttpError(404, 'Member not found');

    const { count } = await tx.book.updateMany({
      where: { id: bookId, stock: { gt: 0 } },
      data: { stock: { decrement: 1 } },
    });

    if (count === 0) {
      const book = await tx.book.findUnique({ where: { id: bookId } });
      if (!book) throw new HttpError(404, 'Book not found');
      throw new HttpError(409, 'Out of stock');
    }

    return tx.loan.create({
      data: { bookId, memberId },
      include: {
        book: { select: { title: true, stock: true } },
        member: { select: { name: true } },
      },
    });
  });