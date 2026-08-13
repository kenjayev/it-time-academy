'use client';
import { Building2, MapPin, MoreHorizontal, Plus, Search, Users } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { BranchForm } from '@/components/branches/branch-form';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';

export default function BranchesPage() {
  const { data = [], loading, error, refresh } = useApi('/branches', { initialData: [] });
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const rows = useMemo(
    () =>
      data.filter((item) =>
        `${item.name} ${item.code} ${item.address}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [data, search],
  );
  if (loading) return <PageLoading />;
  if (error) return <ErrorState error={error} onRetry={refresh} />;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tashkilot"
        title="Filiallar"
        description="Barcha filiallar, rahbarlar va xodimlar holatini boshqaring."
        actions={
          <Button
            onClick={() => {
              setSelected(null);
              setOpen(true);
            }}
          >
            <Plus className="size-4" />
            Filial qo‘shish
          </Button>
        }
      />
      <div className="flex items-center gap-3 rounded-xl border bg-white p-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8a929e]" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Filial nomi yoki kodi…"
            className="pl-9"
          />
        </div>
        <span className="ml-auto text-xs text-[var(--muted)]">{rows.length} ta filial</span>
      </div>
      {rows.length ? (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {rows.map((branch) => (
            <article
              key={branch.id}
              className="group rounded-xl border bg-white p-5 transition hover:border-[#bfcac6]"
            >
              <div className="flex items-start gap-4">
                <div className="flex size-11 items-center justify-center rounded-xl bg-[#e7f0ed]">
                  <Building2 className="size-5 text-[#256c5a]" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        href={`/branches/${branch.id}`}
                        className="font-semibold hover:text-[#1f6f5c]"
                      >
                        {branch.name}
                      </Link>
                      <p className="mt-1 text-xs text-[#89919c]">{branch.code}</p>
                    </div>
                    <button
                      onClick={() => {
                        setSelected(branch);
                        setOpen(true);
                      }}
                      className="rounded-md p-2 text-[#8a929e] hover:bg-[#f0f2f4]"
                    >
                      <MoreHorizontal className="size-4" />
                    </button>
                  </div>
                  <div className="mt-4 space-y-2 text-sm text-[#636c78]">
                    <p className="flex items-center gap-2">
                      <MapPin className="size-4 shrink-0" />
                      <span className="truncate">{branch.address || 'Manzil kiritilmagan'}</span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="size-4" />
                      {branch._count.employees} xodim
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <StatusBadge status={branch.status} />
                    <span className="text-xs text-[#7b8490]">
                      {branch.managerEmployee
                        ? `${branch.managerEmployee.firstName} ${branch.managerEmployee.lastName}`
                        : 'Rahbar biriktirilmagan'}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border bg-white">
          <EmptyState
            title="Filial topilmadi"
            description="Qidiruvni o‘zgartiring yoki yangi filial yarating."
          />
        </div>
      )}
      <Drawer open={open} onOpenChange={setOpen}>
        {open ? (
          <BranchForm branch={selected} onSaved={refresh} onClose={() => setOpen(false)} />
        ) : null}
      </Drawer>
    </div>
  );
}
