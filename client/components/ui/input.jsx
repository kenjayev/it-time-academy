import { forwardRef } from 'react';
import { cn } from '@/lib/utils';
export const Input = forwardRef(function Input({ className, type = 'text', ...props }, ref) {
  return (
    <input
      ref={ref}
      type={type}
      className={cn(
        'flex h-10 w-full rounded-[var(--radius)] border bg-white px-3 text-sm outline-none transition placeholder:text-[#9aa1ad] focus:border-[#75aa9c] focus:ring-2 focus:ring-[#d8ebe6] disabled:bg-[#f4f5f6]',
        className,
      )}
      {...props}
    />
  );
});
