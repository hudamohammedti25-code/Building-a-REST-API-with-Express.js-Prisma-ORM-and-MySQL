import { PrismaClient } from '@prisma/client';

// passwordHash is omitted from every query result by default, so it can never
// leak in an API response. Code that needs it asks for it explicitly with select.
export const prisma = new PrismaClient({
  omit: { member: { passwordHash: true } },
});
