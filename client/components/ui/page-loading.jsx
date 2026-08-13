import { Skeleton } from './skeleton';
export function PageLoading() {
  return (
    <div className="space-y-5">
      <div className="flex justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 w-72" />
        </div>
        <Skeleton className="h-10 w-32" />
      </div>
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-[420px] w-full" />
    </div>
  );
}
