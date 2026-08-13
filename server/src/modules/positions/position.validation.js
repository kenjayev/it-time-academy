import { z } from 'zod';
const body = z.object({
  name: z.string().min(2),
  code: z
    .string()
    .min(2)
    .max(30)
    .transform((v) => v.trim().toUpperCase()),
  description: z.string().nullish(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});
export const createPositionSchema = z.object({
  body,
  query: z.any().optional(),
  params: z.any().optional(),
});
export const updatePositionSchema = z.object({
  body: body.partial(),
  params: z.object({ id: z.string() }),
  query: z.any().optional(),
});
export const positionIdSchema = z.object({
  body: z.any().optional(),
  params: z.object({ id: z.string() }),
  query: z.any().optional(),
});
