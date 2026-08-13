import { cn } from '@/lib/utils';
export function MetricCard({ label, value, hint, icon: Icon, tone = 'default' }) {
  return (
    <div className="min-w-0 border-r px-5 py-4 last:border-r-0">
      <div className="flex items-center justify-between">
        <p className="truncate text-xs font-medium text-[#727b88]">{label}</p>
        {Icon ? (
          <Icon
            className={cn(
              'size-4',
              tone === 'danger'
                ? 'text-[#ba4545]'
                : tone === 'success'
                  ? 'text-[#2b8069]'
                  : 'text-[#8a929e]',
            )}
          />
        ) : null}
      </div>
      <p className="mt-2 truncate text-xl font-semibold tracking-[-.02em]">{value}</p>
      {hint ? <p className="mt-1 text-xs text-[#8a929e]">{hint}</p> : null}
    </div>
  );
}
