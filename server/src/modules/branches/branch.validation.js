import { z } from 'zod';

const body = z.object({
  name: z.string().min(2),
  code: z
    .string()
    .min(2)
    .max(20)
    .transform((v) => v.trim().toUpperCase()),
  address: z.string().nullish(),
  phone: z.string().nullish(),
  managerEmployeeId: z.string().nullish(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
  studentCount: z.coerce.number().int().min(0).optional(),
  type: z.enum(['SMALL', 'LARGE']).nullish(),
});
const envelope = (bodySchema, params = z.any().optional()) =>
  z.object({ body: bodySchema, params, query: z.any().optional() });
export const createBranchSchema = envelope(body);
export const updateBranchSchema = envelope(body.partial(), z.object({ id: z.string().min(1) }));
export const branchIdSchema = envelope(z.any().optional(), z.object({ id: z.string().min(1) }));
