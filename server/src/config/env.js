import 'dotenv/config';
import { z } from 'zod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DATABASE_URL: z
      .string()
      .default('postgresql://it_time:it_time_local_password@localhost:5432/it_time_academy'),
    JWT_SECRET: z.string().min(32).default('development-only-secret-change-me-now'),
    JWT_EXPIRES_IN: z.string().default('8h'),
    COOKIE_NAME: z.string().default('it_time_session'),
    CLIENT_URL: z.string().default('http://localhost:3000'),
    TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  })
  .superRefine((value, context) => {
    if (value.NODE_ENV === 'production' && value.JWT_SECRET.includes('development-only')) {
      context.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'Production uchun alohida JWT_SECRET kiriting.',
      });
    }
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  throw new Error(
    `Muhit sozlamalari noto‘g‘ri: ${parsed.error.issues.map((item) => item.message).join('; ')}`,
  );
}

export const env = parsed.data;
