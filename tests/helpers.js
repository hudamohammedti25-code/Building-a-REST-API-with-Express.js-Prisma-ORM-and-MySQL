import bcrypt from 'bcryptjs';
import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

// The tests delete every row, so refuse to run against anything that is not a test database
if (!/test/i.test(process.env.DATABASE_URL ?? ''))
  throw new Error('Refusing to run: DATABASE_URL must point to a database whose name contains "test"');

export { app, prisma, request };

export const PASSWORD = 'Password123!';

export async function resetDatabase() {
  await prisma.loan.deleteMany();
  await prisma.member.deleteMany();
  await prisma.book.deleteMany();
}

export async function seedBasics() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4); // low cost: fast tests
  const mk = (name, role = 'MEMBER') =>
    prisma.member.create({ data: { name, email: `${name.toLowerCase()}@test.local`, passwordHash, role } });
  const [alice, bob, lena] = [await mk('Alice'), await mk('Bob'), await mk('Lena', 'LIBRARIAN')];

  let n = 0;
  const book = (stock = 3) =>
    prisma.book.create({ data: { isbn: String(9780000000000 + ++n), title: `Book ${n}`, author: 'Author', stock } });
  return { alice, bob, lena, book };
}

export async function tokenFor(member) {
  const res = await request(app).post('/api/auth/login').send({ email: member.email, password: PASSWORD });
  return res.body.token;
}

export const activeLoans = (memberId) => prisma.loan.count({ where: { memberId, returnedAt: null } });
export const stockOf = async (id) => (await prisma.book.findUnique({ where: { id } })).stock;
