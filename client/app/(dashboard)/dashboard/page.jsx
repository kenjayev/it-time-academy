'use client';

import { Banknote, Building2, CircleMinus, CirclePlus, Users, UserRoundCheck } from 'lucide-react';
import Link from 'next/link';
import { Avatar } from '@/components/ui/avatar';
import { ErrorState } from '@/components/ui/error-state';
import { MetricCard } from '@/components/ui/metric-card';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';
import { formatDate, formatMoney, fullName } from '@/lib/utils';

export default function DashboardPage() {
  const { data, loading, error, refresh } = useApi('/dashboard');
  if (loading) return <PageLoading />;
  if (error) return <ErrorState error={error} onRetry={refresh} />;
  const metrics = data.metrics;
  const maxEmployees = Math.max(...data.branches.map((item) => item.employees), 1);
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Boshqaruv markazi"
        title="Dashboard"
        description="Tashkilotning joriy holati va shu oy bo‘yicha asosiy ko‘rsatkichlar."
      />
      <section className="grid overflow-hidden rounded-xl border bg-white sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Jami xodimlar" value={metrics.totalEmployees} icon={Users} />
        <MetricCard
          label="Faol xodimlar"
          value={metrics.activeEmployees}
          icon={UserRoundCheck}
          tone="success"
        />
        <MetricCard label="Filiallar" value={metrics.branchCount} icon={Building2} />
        <MetricCard label="Shu oy payroll" value={formatMoney(metrics.payroll)} icon={Banknote} />
        <MetricCard
          label="Bonus"
          value={formatMoney(metrics.bonus)}
          icon={CirclePlus}
          tone="success"
        />
        <MetricCard
          label="Jarima"
          value={formatMoney(metrics.penalty)}
          icon={CircleMinus}
          tone="danger"
        />
      </section>
      <div className="grid gap-6 xl:grid-cols-[1.1fr_.9fr]">
        <section className="rounded-xl border bg-white">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold">Filiallar bo‘yicha xodimlar</h2>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Faol va nofaol xodimlar umumiy soni
              </p>
            </div>
            <Link href="/branches" className="text-xs font-medium text-[#24715e] hover:underline">
              Barchasi
            </Link>
          </div>
          <div className="space-y-5 p-5">
            {data.branches.map((branch) => (
              <div key={branch.id}>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="font-medium">{branch.name}</span>
                  <span className="text-[#6c7581]">{branch.employees} xodim</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#edf0f2]">
                  <div
                    className="h-full rounded-full bg-[#4a8c7a]"
                    style={{ width: `${Math.max(4, (branch.employees / maxEmployees) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-xl border bg-white">
          <div className="border-b px-5 py-4">
            <h2 className="text-sm font-semibold">Eng yuqori reyting</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">0–100 shkalasi bo‘yicha</p>
          </div>
          <div className="divide-y">
            {data.topRating.map((employee, index) => (
              <Link
                href={`/employees/${employee.id}`}
                key={employee.id}
                className="flex items-center gap-3 px-5 py-3 hover:bg-[#fafbfc]"
              >
                <span className="w-5 text-xs font-semibold text-[#9aa1ac]">{index + 1}</span>
                <Avatar name={fullName(employee)} src={employee.photoUrl} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{fullName(employee)}</p>
                  <p className="truncate text-xs text-[var(--muted)]">
                    {employee.position.name} · {employee.branch.name}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#286e5c]">
                  {Number(employee.rating).toFixed(1)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
      <section className="rounded-xl border bg-white">
        <div className="border-b px-5 py-4">
          <h2 className="text-sm font-semibold">So‘nggi audit</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">Tizimdagi muhim o‘zgarishlar</p>
        </div>
        <div className="data-scrollbar overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-[#fafbfc] text-xs text-[#727b88]">
              <tr>
                <th className="px-5 py-3 font-medium">Amal</th>
                <th className="px-5 py-3 font-medium">Obyekt</th>
                <th className="px-5 py-3 font-medium">Foydalanuvchi</th>
                <th className="px-5 py-3 font-medium">Sana</th>
                <th className="px-5 py-3 font-medium">Holat</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {data.recentAudit.map((item) => (
                <tr key={item.id}>
                  <td className="px-5 py-3 font-medium">{item.action.replaceAll('_', ' ')}</td>
                  <td className="px-5 py-3 text-[#636c78]">{item.entityType}</td>
                  <td className="px-5 py-3 text-[#636c78]">{item.actor?.name ?? 'Tizim'}</td>
                  <td className="px-5 py-3 text-[#636c78]">{formatDate(item.createdAt)}</td>
                  <td className="px-5 py-3">
                    <StatusBadge status="ACTIVE" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
