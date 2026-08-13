import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './button';
export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border bg-white px-6 text-center">
      <AlertCircle className="size-7 text-[var(--danger)]" />
      <h3 className="mt-3 text-sm font-semibold">Ma’lumotni yuklab bo‘lmadi</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--muted)]">
        {error?.message ?? 'Kutilmagan xatolik yuz berdi.'}
      </p>
      {onRetry ? (
        <Button className="mt-4" variant="secondary" onClick={onRetry}>
          <RefreshCw className="size-4" />
          Qayta urinish
        </Button>
      ) : null}
    </div>
  );
}
