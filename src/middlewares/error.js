import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

const PRISMA_STATUS = { P2002: 409, P2003: 409, P2025: 404 };

export const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError)
    return res.status(400).json({ error: 'Validation failed', details: err.issues });

  if (err instanceof Prisma.PrismaClientKnownRequestError && PRISMA_STATUS[err.code])
    return res.status(PRISMA_STATUS[err.code]).json({ error: err.code });

  if (err.status)
    return res.status(err.status).json({ error: err.message });

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });};