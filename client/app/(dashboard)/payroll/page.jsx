'use client';
import { ArrowRight, Calculator, Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';
import { api } from '@/lib/api';

export default function PayrollPage() {
  const { data = [], loading, error, refresh } = useApi('/payroll/periods', { initialData: [] });
  const now = new Date();
  const [form, setForm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [creating, setCreating] = useState(false);
  async function create() {
    setCreating(true);
    try {
      await api('/payroll/periods', {
        method: 'POST',
        body: JSON.stringify({ ...form, open: true }),
      });
      toast.success('Payroll davri ochildi.');
      refresh();
    } catch (requestError) {
      toast.error(requestError.message);
    } finally {
      setCreating(false);
    }
  }
  if (loading) return <PageLoading />;
  if (error) return <ErrorState error={error} onRetry={refresh} />;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Moliya va KPI"
        title="Oyliklar"
        description="Davrdan hisoblash, tasdiqlash, to‘lash va yopishgacha bo‘lgan nazoratli oqim."
      />
      <section className="flex flex-col gap-4 rounded-xl border bg-white p-4 sm:flex-row sm:items-end">
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Yil</Label>
            <Input
              type="number"
              value={form.year}
              onChange={(e) => setForm((value) => ({ ...value, year: Number(e.target.value) }))}
            />
          </div>
          <div className="space-y-2">
            <Label>Oy</Label>
            <Input
              type="number"
              min="1"
              max="12"
              value={form.month}
              onChange={(e) => setForm((value) => ({ ...value, month: Number(e.target.value) }))}
            />
          </div>
        </div>
        <Button onClick={create} disabled={creating}>
          <Plus className="size-4" />
          {creating ? 'Ochilmoqda…' : 'Yangi davr ochish'}
        </Button>
      </section>
      {data.length ? (
        <div className="rounded-xl border bg-white">
          <div className="data-scrollbar overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[#fafbfc] text-xs text-[#707985]">
                <tr>
                  <th className="px-5 py-3">Davr</th>
                  <th className="px-5 py-3">Holat</th>
                  <th className="px-5 py-3">Payroll soni</th>
                  <th className="px-5 py-3">Hisoblangan</th>
                  <th className="px-5 py-3">Tasdiqlangan</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.map((period) => (
                  <tr key={period.id} className="hover:bg-[#fafbfc]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-lg bg-[#e8f1ee]">
                          <Calculator className="size-4 text-[#286b59]" />
                        </span>
                        <div>
                          <p className="font-semibold">
                            {String(period.month).padStart(2, '0')}/{period.year}
                          </p>
                          <p className="mt-0.5 text-xs text-[#858e99]">Oylik davri</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge status={period.status} />
                    </td>
                    <td className="px-5 py-4">{period._count.payrolls}</td>
                    <td className="px-5 py-4 text-[#656f7b]">
                      {period.calculatedAt
                        ? new Date(period.calculatedAt).toLocaleString('uz-UZ')
                        : '—'}
                    </td>
                    <td className="px-5 py-4 text-[#656f7b]">
                      {period.approvedAt
                        ? new Date(period.approvedAt).toLocaleString('uz-UZ')
                        : '—'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Button asChild variant="secondary" size="sm">
                        <Link href={`/payroll/${period.year}/${period.month}/input`}>
                          Ochish
                          <ArrowRight className="size-3" />
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border bg-white">
          <EmptyState
            title="Payroll davri yo‘q"
            description="Birinchi davrni ochib, KPI inputlarini kiriting."
          />
        </div>
      )}
    </div>
  );
}
