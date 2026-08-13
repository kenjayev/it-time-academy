import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.email('Email noto‘g‘ri.').transform((value) => value.trim().toLowerCase()),
    password: z.string().min(6, 'Parol kamida 6 ta belgi.'),
  }),
  query: z.any().optional(),
  params: z.any().optional(),
});
