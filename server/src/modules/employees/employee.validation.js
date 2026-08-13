import { z } from 'zod';

const optionalDate = z
  .union([z.iso.date(), z.date()])
  .transform((v) => new Date(v))
  .nullish();
const employeeBody = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  middleName: z.string().nullish(),
  pinfl: z.string().regex(/^\d{14}$/, 'JShShIR 14 ta raqamdan iborat.'),
  primaryPhone: z.string().min(7),
  secondaryPhone: z.string().nullish(),
  relativePhone: z.string().nullish(),
  email: z
    .union([z.email(), z.literal('')])
    .transform((v) => v || null)
    .nullish(),
  photoUrl: z.string().url().nullish(),
  birthDate: optionalDate,
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).nullish(),
  positionId: z.string().min(1),
  branchId: z.string().min(1),
  hireDate: z.union([z.iso.date(), z.date()]).transform((v) => new Date(v)),
  terminationDate: optionalDate,
  status: z.enum(['ACTIVE', 'ON_LEAVE', 'DISMISSED']).optional(),
  fixedSalary: z.coerce.number().min(0, 'Oylik manfiy bo‘lishi mumkin emas.'),
  rating: z.coerce.number().min(0).max(100).optional(),
  notes: z.string().nullish(),
  probationEndsAt: optionalDate,
});
export const createEmployeeSchema = z.object({
  body: employeeBody,
  params: z.any().optional(),
  query: z.any().optional(),
});
export const updateEmployeeSchema = z.object({
  body: employeeBody
    .partial()
    .extend({ salaryEffectiveFrom: optionalDate, salaryReason: z.string().nullish() }),
  params: z.object({ id: z.string() }),
  query: z.any().optional(),
});
export const employeeIdSchema = z.object({
  body: z.any().optional(),
  params: z.object({ id: z.string() }),
  query: z.any().optional(),
});
