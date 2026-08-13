import { Prisma } from '@prisma/client';

/** Prisma Decimal qiymatlarini API uchun xavfsiz songa aylantiradi. */
export function serialize(value) {
  if (value instanceof Prisma.Decimal) return value.toNumber();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, serialize(child)]));
  }
  return value;
}
