import { z } from 'zod';
const envelope = (body, params = z.any().optional()) =>
  z.object({ body, params, query: z.any().optional() });
export const periodSchema = envelope(
  z.object({
    year: z.coerce.number().int().min(2020).max(2100),
    month: z.coerce.number().int().min(1).max(12),
    open: z.boolean().optional(),
  }),
);
export const periodIdSchema = envelope(z.any().optional(), z.object({ id: z.string() }));
export const transitionSchema = envelope(
  z.object({ action: z.enum(['APPROVE', 'PAY', 'CLOSE']) }),
  z.object({ id: z.string() }),
);
export const reopenSchema = envelope(
  z.object({ reason: z.string().min(5, 'Qayta ochish sababini kiriting.') }),
  z.object({ id: z.string() }),
);
export const adjustmentSchema = envelope(
  z.object({
    employeeId: z.string(),
    payrollPeriodId: z.string(),
    type: z.enum(['BONUS', 'PENALTY']),
    amount: z.coerce.number().positive(),
    reason: z.string().min(3),
    notes: z.string().nullish(),
    attachmentUrl: z.string().url().nullish(),
  }),
);
export const advanceSchema = envelope(
  z.object({
    employeeId: z.string(),
    payrollPeriodId: z.string(),
    amount: z.coerce.number().positive().default(1000000),
    date: z.union([z.iso.date(), z.date()]).transform((v) => new Date(v)),
    status: z.enum(['PENDING', 'APPLIED', 'CANCELLED']).optional(),
    notes: z.string().nullish(),
  }),
);
