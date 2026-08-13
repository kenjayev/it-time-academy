import Image from 'next/image';
import { cn } from '@/lib/utils';
export function Avatar({ name = '', src, className }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
  return src ? (
    <Image
      src={src}
      alt={name}
      width={64}
      height={64}
      unoptimized
      className={cn('size-9 rounded-full object-cover', className)}
    />
  ) : (
    <span
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[#e2eee9] text-xs font-semibold text-[#256655]',
        className,
      )}
    >
      {initials || 'IT'}
    </span>
  );
}
