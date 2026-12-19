import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { HttpError } from '../utils/HttpError.js';
import { ROLES } from '../config/rules.js';

export const jwtSecret = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
};

// 401: the caller must send "Authorization: Bearer <token>". On success req.user is set.
// The member is loaded from the database on each request, so a deleted member or a
// changed role takes effect immediately instead of when the token expires.
export const authenticate = async (req, res, next) => {
  const [type, token] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !token) throw new HttpError(401, 'Authentication required');

  let payload;
  try {
    payload = jwt.verify(token, jwtSecret(), { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }

  const user = await prisma.member.findUnique({
    where: { id: Number(payload.sub) },
    select: { id: true, name: true, role: true },
  });
  if (!user) throw new HttpError(401, 'Invalid or expired token');

  req.user = user;
  next();
};

// 403: a member may act only for themselves; a LIBRARIAN may act for anyone.
// Reads memberId from the body and stores the result in req.targetMemberId.
// For a member it defaults to themselves; for a librarian it stays undefined if absent.
export const selfOrLibrarian = (req, res, next) => {
  const requested = req.body?.memberId;
  if (req.user.role === ROLES.LIBRARIAN) {
    req.targetMemberId = requested;
  } else if (requested !== undefined && requested !== req.user.id) {
    throw new HttpError(403, 'You can only act on your own loans');
  } else {
    req.targetMemberId = req.user.id;
  }
  next();
};
