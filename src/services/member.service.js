import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';

export const listMembers = () =>
  prisma.member.findMany({ orderBy: { name: 'asc' } });

export const getMember = async (id) => {
  const member = await prisma.member.findUnique({
    where: { id },
    include: { loans: { include: { book: { select: { title: true } } } } },
  });
  if (!member) throw new HttpError(404, 'Member not found');
  return member;
};

export const createMember = (data) => prisma.member.create({ data });
export const updateMember = (id, data) => prisma.member.update({ where: { id }, data });
export const deleteMember = (id) => prisma.member.delete({ where: { id } });