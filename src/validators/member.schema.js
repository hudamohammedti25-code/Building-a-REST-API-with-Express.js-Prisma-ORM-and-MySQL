import { z } from 'zod';

export const createMemberSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(72).optional(), // bcrypt only uses the first 72 bytes
});

// The password can only be set when a member is created. PUT/PATCH must not accept it
// because the member routes are not authenticated (anyone could take over an account).
export const replaceMemberSchema = createMemberSchema.omit({ password: true });
export const updateMemberSchema = replaceMemberSchema.partial();