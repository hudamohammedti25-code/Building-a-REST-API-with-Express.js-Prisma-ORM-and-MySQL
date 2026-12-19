import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { jwtSecret } from '../middlewares/auth.js';

// Compared when the email is unknown, so that response time does not reveal which emails exist
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

export const login = async ({ email, password }) => {
  const member = await prisma.member.findUnique({
    where: { email },
    select: { id: true, name: true, role: true, passwordHash: true },
  });
  const ok = await bcrypt.compare(password, member?.passwordHash ?? DUMMY_HASH);
  if (!member || !member.passwordHash || !ok) throw new HttpError(401, 'Invalid email or password');

  const token = jwt.sign({ sub: String(member.id) }, jwtSecret(), {
    algorithm: 'HS256',
    expiresIn: '1h',
  });
  return { token, member: { id: member.id, name: member.name, role: member.role } };
};
