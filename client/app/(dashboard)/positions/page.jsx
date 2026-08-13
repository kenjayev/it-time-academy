'use client';
import { BriefcaseBusiness, MoreHorizontal, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';
import { api } from '@/lib/api';

export default function PositionsPage() {
  const { data = [], loading, error, refresh } = useApi('/positions', { initialData: [] });
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  if (loading) return <PageLoading />;
  if (error) return <ErrorState error={error} onRetry={refresh} />;
  const rows = data.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tashkilot"
        title="Lavozimlar"
        description="Lavozimlar hard-code emas: yangi lavozim va KPI bog‘lanishlarini boshqaring."
        actions={
          <Button
            onClick={() => {
              setSelected(null);
              setOpen(true);
            }}
          >
            <Plus className="size-4" />
            Lavozim qo‘shish
          </Button>
        }
      />
      <div className="rounded-xl border bg-white">
        <div className="flex items-center gap-3 border-b p-3">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8a929e]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              placeholder="Lavozim qidirish…"
            />
          </div>
          <span className="ml-auto text-xs text-[var(--muted)]">{rows.length} ta</span>
        </div>
        {rows.length ? (
          <div className="data-scrollbar overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#fafbfc] text-xs text-[#737c88]">
                <tr>
                  <th className="px-5 py-3 font-medium">Lavozim</th>
                  <th className="px-5 py-3 font-medium">Kod</th>
                  <th className="px-5 py-3 font-medium">Xodimlar</th>
                  <th className="px-5 py-3 font-medium">KPI bog‘lanishlari</th>
                  <th className="px-5 py-3 font-medium">Holat</th>
                  <th className="w-14 px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((position) => (
                  <tr key={position.id} className="hover:bg-[#fafbfc]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-[#edf1f3]">
                          <BriefcaseBusiness className="size-4 text-[#65707c]" />
                        </span>
                        <div>
                          <p className="font-medium">{position.name}</p>
                          <p className="mt-0.5 max-w-md truncate text-xs text-[var(--muted)]">
                            {position.description || 'Tavsif kiritilmagan'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs">{position.code}</td>
                    <td className="px-5 py-3">{position._count.employees}</td>
                    <td className="px-5 py-3">{position._count.kpiPositions}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={position.status} />
                    </td>
                    <td className="px-5 py-3">
                      <button
                        onClick={() => {
                          setSelected(position);
                          setOpen(true);
                        }}
                        className="rounded-md p-2 hover:bg-[#eef1f4]"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Lavozim topilmadi" />
        )}
      </div>
      <Drawer open={open} onOpenChange={setOpen}>
        {open ? (
          <PositionForm position={selected} onClose={() => setOpen(false)} onSaved={refresh} />
        ) : null}
      </Drawer>
    </div>
  );
}

function PositionForm({ position, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: position?.name ?? '',
    code: position?.code ?? '',
    description: position?.description ?? '',
    status: position?.status ?? 'ACTIVE',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (e) => setForm((value) => ({ ...value, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api(position ? `/positions/${position.id}` : '/positions', {
        method: position ? 'PATCH' : 'POST',
        body: JSON.stringify(form),
      });
      toast.success('Lavozim saqlandi.');
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  async function remove() {
    if (!window.confirm('Lavozimni o‘chirishni tasdiqlaysizmi?')) return;
    setSaving(true);
    setError('');
    try {
      await api(`/positions/${position.id}`, { method: 'DELETE' });
      toast.success('Lavozim o‘chirildi.');
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <DrawerContent
      title={position ? 'Lavozimni tahrirlash' : 'Yangi lavozim'}
      description="Lavozim biznes logikasi uchun, role esa xavfsizlik uchun ishlatiladi."
    >
      <form onSubmit={submit} className="space-y-5 p-6">
        <div className="space-y-2">
          <Label>Nomi</Label>
          <Input required name="name" value={form.name} onChange={change} />
        </div>
        <div className="space-y-2">
          <Label>Kod</Label>
          <Input required name="code" value={form.code} onChange={change} className="uppercase" />
        </div>
        <div className="space-y-2">
          <Label>Tavsif</Label>
          <textarea
            name="description"
            value={form.description}
            onChange={change}
            className="min-h-28 w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 focus:ring-[#d8ebe6]"
          />
        </div>
        <div className="space-y-2">
          <Label>Holat</Label>
          <Select name="status" value={form.status} onChange={change}>
            <option value="ACTIVE">Faol</option>
            <option value="INACTIVE">Nofaol</option>
          </Select>
        </div>
        {error ? (
          <p className="rounded-lg bg-[#fff2f2] p-3 text-sm text-[#a52e2e]">{error}</p>
        ) : null}
        <div className="flex items-center gap-2 border-t pt-5">
          {position ? (
            <Button type="button" variant="danger" onClick={remove} disabled={saving}>
              O‘chirish
            </Button>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Saqlash'}</Button>
          </div>
        </div>
      </form>
    </DrawerContent>
  );
}
