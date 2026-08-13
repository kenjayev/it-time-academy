import { z } from 'zod';
const body = z.object({
  name: z.string().min(2),
  email: z.email(),
  password: z.string().min(8),
  roleId: z.string(),
  branchId: z.string().nullish(),
  employeeId: z.string().nullish(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});
export const createUserSchema = z.object({
  body,
  params: z.any().optional(),
  query: z.any().optional(),
});
export const updateUserSchema = z.object({
  body: body.partial(),
  params: z.object({ id: z.string() }),
  query: z.any().optional(),
});
