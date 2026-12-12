import { z } from 'zod';

export const createBookSchema = z.object({
  isbn: z.string().length(13),
  title: z.string().min(1).max(200),
  author: z.string().min(1),
  stock: z.number().int().min(0).default(1),
});

export const updateBookSchema = createBookSchema.partial();

export const borrowSchema = z.object({
  memberId: z.number().int().positive(),
});
