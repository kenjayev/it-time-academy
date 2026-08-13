'use client';
import { Banknote, CircleMinus, CirclePlus, Star } from 'lucide-react';
import { useParams } from 'next/navigation';
import { Avatar } from '@/components/ui/avatar';
import { ErrorState } from '@/components/ui/error-state';
import { MetricCard } from '@/components/ui/metric-card';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { StatusBadge } from '@/components/ui/status-badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApi } from '@/hooks/use-api';
import { formatDate, formatMoney, fullName, tenure } from '@/lib/utils';

export default function EmployeeDetailPage() {
  const { id } = useParams();
  const { data: employee, loading, error, refresh } = useApi(`/employees/${id}`);
  if (loading) return <PageLoading />;
  if (error) return <ErrorState error={error} onRetry={refresh} />;
  const current = employee.payrolls[0];
  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-white p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={fullName(employee)} src={employee.photoUrl} className="size-16 text-base" />
          <div className="min-w-0 flex-1">
            <PageHeader
              eyebrow="Xodim"
              title={fullName(employee)}
              description={`${employee.position.name} · ${employee.branch.name}`}
            />
            <div className="mt-3 flex items-center gap-3">
              <StatusBadge status={employee.status} />
              <span className="inline-flex items-center gap-1 text-sm font-medium text-[#7a651d]">
                <Star className="size-4 fill-[#d9b94b] text-[#d9b94b]" />
                {Number(employee.rating).toFixed(1)}
              </span>
            </div>
          </div>
        </div>
      </div>
      <section className="grid overflow-hidden rounded-xl border bg-white sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Fiks oylik" value={formatMoney(employee.fixedSalary)} icon={Banknote} />
        <MetricCard
          label="Bonus"
          value={formatMoney(current?.totalBonus)}
          icon={CirclePlus}
          tone="success"
        />
        <MetricCard
          label="Jarima"
          value={formatMoney(current?.totalPenalty)}
          icon={CircleMinus}
          tone="danger"
        />
        <MetricCard
          label="Yakuniy oylik"
          value={formatMoney(current?.finalSalary ?? employee.fixedSalary)}
          icon={Banknote}
        />
      </section>
      <Tabs defaultValue="general">
        <TabsList className="data-scrollbar overflow-x-auto">
          <TabsTrigger value="general">Umumiy</TabsTrigger>
          <TabsTrigger value="kpi">KPI</TabsTrigger>
          <TabsTrigger value="adjustments">Bonus/Jarima</TabsTrigger>
          <TabsTrigger value="payroll">Oylik tarixi</TabsTrigger>
          <TabsTrigger value="groups">Guruhlar</TabsTrigger>
          <TabsTrigger value="audit">Audit</TabsTrigger>
        </TabsList>
        <TabsContent value="general">
          <div className="grid gap-5 lg:grid-cols-2">
            <InfoCard
              title="Shaxsiy ma’lumotlar"
              items={[
                ['JShShIR', employee.pinfl],
                ['Telefon', employee.primaryPhone],
                ['Qo‘shimcha telefon', employee.secondaryPhone],
                ['Email', employee.email],
                ['Tug‘ilgan sana', formatDate(employee.birthDate)],
              ]}
            />
            <InfoCard
              title="Ish ma’lumotlari"
              items={[
                ['Filial', employee.branch.name],
                ['Lavozim', employee.position.name],
                ['Ishga kirgan sana', formatDate(employee.hireDate)],
                ['Ish staji', tenure(employee.hireDate)],
                ['Holat', employee.status],
              ]}
            />
            <section className="rounded-xl border bg-white lg:col-span-2">
              <div className="border-b px-5 py-4">
                <h3 className="text-sm font-semibold">Oylik tarixi</h3>
              </div>
              <SimpleTable
                headers={['Summa', 'Boshlanish', 'Tugash', 'Sabab']}
                rows={employee.salaryHistory.map((item) => [
                  formatMoney(item.amount),
                  formatDate(item.effectiveFrom),
                  formatDate(item.effectiveTo),
                  item.reason ?? '—',
                ])}
              />
            </section>
          </div>
        </TabsContent>
        <TabsContent value="kpi">
          <SimpleTable
            headers={['KPI', 'Davr', 'Input', 'Natija', 'Summa']}
            rows={employee.kpiResults.map((item) => [
              item.kpi.name,
              `${item.payrollPeriod.month}/${item.payrollPeriod.year}`,
              item.inputValue ?? '—',
              <StatusBadge key={item.id} status={item.resultType} />,
              formatMoney(item.calculatedAmount),
            ])}
          />
        </TabsContent>
        <TabsContent value="adjustments">
          <SimpleTable
            headers={['Sabab', 'Davr', 'Turi', 'Summa']}
            rows={employee.manualAdjustments.map((item) => [
              item.reason,
              `${item.payrollPeriod.month}/${item.payrollPeriod.year}`,
              <StatusBadge key={item.id} status={item.type} />,
              formatMoney(item.amount),
            ])}
          />
        </TabsContent>
        <TabsContent value="payroll">
          <SimpleTable
            headers={['Davr', 'Fiks', 'Bonus', 'Jarima', 'Avans', 'Yakuniy', 'Holat']}
            rows={employee.payrolls.map((item) => [
              `${item.payrollPeriod.month}/${item.payrollPeriod.year}`,
              formatMoney(item.fixedSalary),
              formatMoney(item.totalBonus),
              formatMoney(item.totalPenalty),
              formatMoney(item.advanceAmount),
              formatMoney(item.finalSalary),
              <StatusBadge key={item.id} status={item.status} />,
            ])}
          />
        </TabsContent>
        <TabsContent value="groups">
          <SimpleTable
            headers={['Guruh', 'Kod', 'Biriktirilgan sana']}
            rows={employee.employeeGroups.map((item) => [
              item.group.name,
              item.group.code,
              formatDate(item.assignedAt),
            ])}
          />
        </TabsContent>
        <TabsContent value="audit">
          <SimpleTable
            headers={['Amal', 'Kim bajardi', 'Sana']}
            rows={employee.auditLogs.map((item) => [
              item.action,
              item.actor?.name ?? 'Tizim',
              formatDate(item.createdAt),
            ])}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
function InfoCard({ title, items }) {
  return (
    <section className="rounded-xl border bg-white p-5">
      <h3 className="text-sm font-semibold">{title}</h3>
      <dl className="mt-5 grid grid-cols-2 gap-y-4 text-sm">
        {items.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-[var(--muted)]">{label}</dt>
            <dd className="font-medium">{value || '—'}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
function SimpleTable({ headers, rows }) {
  return (
    <div className="data-scrollbar overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[700px] text-left text-sm">
        <thead className="bg-[#fafbfc] text-xs text-[#737c88]">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-3 font-medium">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y">
          {rows.length ? (
            rows.map((row, index) => (
              <tr key={index}>
                {row.map((cell, cellIndex) => (
                  <td key={cellIndex} className="px-4 py-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={headers.length} className="px-4 py-12 text-center text-[var(--muted)]">
                Ma’lumot yo‘q
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
