import { cn } from '@/lib/utils';
const styles = {
  default: 'bg-[#e4f2ed] text-[#17624f] ring-[#c7e2d9]',
  neutral: 'bg-[#f0f2f4] text-[#59616e] ring-[#e0e3e7]',
  warning: 'bg-[#fff4dd] text-[#925b11] ring-[#f1dfb8]',
  danger: 'bg-[#fae7e7] text-[#a52e2e] ring-[#efcaca]',
  info: 'bg-[#e7effc] text-[#315f9f] ring-[#cad9f1]',
};
export function Badge({ children, variant = 'default', className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        styles[variant],
        className,
      )}
    >
      {children}
    </span>
  );
}
