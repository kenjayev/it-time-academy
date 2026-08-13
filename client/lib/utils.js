import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
export function formatMoney(value) {
  return `${new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: 0 }).format(Number(value ?? 0))} so‘m`;
}
export function formatNumber(value, digits = 0) {
  return new Intl.NumberFormat('uz-UZ', { maximumFractionDigits: digits }).format(
    Number(value ?? 0),
  );
}
export function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat('uz-UZ', { day: '2-digit', month: 'short', year: 'numeric' }).format(
        new Date(value),
      )
    : '—';
}
export function fullName(employee) {
  return [employee?.lastName, employee?.firstName, employee?.middleName].filter(Boolean).join(' ');
}
export function tenure(hireDate) {
  const months = Math.max(0, Math.floor((Date.now() - new Date(hireDate).getTime()) / 2629800000));
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return years ? `${years} yil ${rest ? `${rest} oy` : ''}`.trim() : `${months} oy`;
}
