import { z } from 'zod';

export const auditListSchema = z.object({
  query: z.object({
    page: z.coerce.number().optional(),
    limit: z.coerce.number().optional(),
    entityType: z.string().optional(),
    action: z.string().optional(),
  }),
  body: z.any().optional(),
  params: z.any().optional(),
});
