import { cn } from '@/lib/utils';
export function Label({ className, ...props }) {
  return <label className={cn('text-sm font-medium text-[#343a43]', className)} {...props} />;
}
