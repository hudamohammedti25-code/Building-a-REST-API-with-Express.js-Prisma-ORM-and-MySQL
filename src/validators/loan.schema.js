import { z } from 'zod';

export const createLoanSchema = z.object({
  bookId: z.number().int().positive(),
  memberId: z.number().int().positive(),
});