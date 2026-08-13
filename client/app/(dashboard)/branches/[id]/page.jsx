'use client';
import { Banknote, CircleMinus, CirclePlus, MapPin, Phone, Star, Users } from 'lucide-react';
import { useParams } from 'next/navigation';
import { Avatar } from '@/components/ui/avatar';
import { ErrorState } from '@/components/ui/error-state';
import { MetricCard } from '@/components/ui/metric-card';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { StatusBadge } from '@/components/ui/status-badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApi } from '@/hooks/use-api';
import { formatMoney, fullName } from '@/lib/utils';

export default function BranchDetailPage() {
  const { id } = useParams();
  const { data: branch, loading, error, refresh } = useApi(`/branches/${id}`);
  if (loading) return <PageLoading />;
  if (error) return <ErrorState error={error} onRetry={refresh} />;
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Filial"
        title={branch.name}
        description={`${branch.code} · ${branch.type === 'LARGE' ? 'Katta filial' : 'Kichik filial'}`}
        actions={<StatusBadge status={branch.status} />}
      />
      <div className="flex flex-col gap-5 rounded-xl border bg-white p-5 md:flex-row md:items-center">
        <Avatar
          name={branch.managerEmployee ? fullName(branch.managerEmployee) : branch.name}
          src={branch.managerEmployee?.photoUrl}
          className="size-14"
        />
        <div className="flex-1">
          <p className="text-xs text-[#7e8793]">Filial rahbari</p>
          <p className="mt-1 font-semibold">
            {branch.managerEmployee ? fullName(branch.managerEmployee) : 'Biriktirilmagan'}
          </p>
        </div>
        <div className="grid gap-2 text-sm text-[#626b77] sm:grid-cols-2 md:w-[50%]">
          <p className="flex items-center gap-2">
            <MapPin className="size-4" />
            {branch.address || '—'}
          </p>
          <p className="flex items-center gap-2">
            <Phone className="size-4" />
            {branch.phone || '—'}
          </p>
        </div>
      </div>
      <section className="grid overflow-hidden rounded-xl border bg-white sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard label="Xodimlar" value={branch.metrics.employees} icon={Users} />
        <MetricCard
          label="Faol xodimlar"
          value={branch.metrics.activeEmployees}
          icon={Users}
          tone="success"
        />
        <MetricCard
          label="Oylik fondi"
          value={formatMoney(branch.metrics.payrollFund)}
          icon={Banknote}
        />
        <MetricCard
          label="Bonus"
          value={formatMoney(branch.metrics.bonus)}
          icon={CirclePlus}
          tone="success"
        />
        <MetricCard
          label="Jarima"
          value={formatMoney(branch.metrics.penalty)}
          icon={CircleMinus}
          tone="danger"
        />
        <MetricCard
          label="O‘rtacha KPI"
          value={`${Number(branch.metrics.averageKpi).toFixed(1)}%`}
          icon={Star}
        />
      </section>
      <Tabs defaultValue="general">
        <TabsList>
          <TabsTrigger value="general">Umumiy</TabsTrigger>
          <TabsTrigger value="employees">Xodimlar</TabsTrigger>
          <TabsTrigger value="kpi">KPI</TabsTrigger>
          <TabsTrigger value="payroll">Oyliklar</TabsTrigger>
        </TabsList>
        <TabsContent value="general">
          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-xl border bg-white p-5">
              <h2 className="text-sm font-semibold">Filial ma’lumotlari</h2>
              <dl className="mt-5 grid grid-cols-2 gap-y-4 text-sm">
                <dt className="text-[var(--muted)]">Kod</dt>
                <dd className="font-medium">{branch.code}</dd>
                <dt className="text-[var(--muted)]">O‘quvchilar</dt>
                <dd className="font-medium">{branch.studentCount}</dd>
                <dt className="text-[var(--muted)]">Turi</dt>
                <dd className="font-medium">{branch.type === 'LARGE' ? 'Katta' : 'Kichik'}</dd>
              </dl>
            </section>
            <section className="rounded-xl border bg-white p-5">
              <h2 className="text-sm font-semibold">Reyting</h2>
              <p className="mt-5 text-3xl font-semibold text-[#246b59]">
                {Number(branch.metrics.averageKpi).toFixed(1)}
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">KPI inputlarining joriy o‘rtachasi</p>
            </section>
          </div>
        </TabsContent>
        <TabsContent value="employees">
          <EmployeeTable employees={branch.employees} />
        </TabsContent>
        <TabsContent value="kpi">
          <BranchTable
            headers={['Xodim', 'KPI', 'Input', 'Natija', 'Summa']}
            rows={branch.kpiResults.map((item) => [
              fullName(item.employee),
              item.kpi.name,
              item.inputValue ?? item.inputData?.value ?? '—',
              <StatusBadge key={item.id} status={item.resultType} />,
              formatMoney(item.calculatedAmount),
            ])}
          />
        </TabsContent>
        <TabsContent value="payroll">
          <div className="space-y-4">
            <BranchTable
              headers={['Xodim', 'Fiks', 'Bonus', 'Jarima', 'Avans', 'Yakuniy', 'Holat']}
              rows={branch.payrolls.map((item) => [
                fullName(item.employee),
                formatMoney(item.fixedSalary),
                formatMoney(item.totalBonus),
                formatMoney(item.totalPenalty),
                formatMoney(item.advanceAmount),
                formatMoney(item.finalSalary),
                <StatusBadge key={item.id} status={item.status} />,
              ])}
            />
            <BranchTable
              headers={['Filial mukofoti', 'Summa', 'Holat']}
              rows={branch.rewards.map((item) => [
                item.name,
                formatMoney(item.amount),
                <StatusBadge key={item.id} status={item.status} />,
              ])}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmployeeTable({ employees }) {
  return (
    <div className="data-scrollbar overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-[#fafbfc] text-xs text-[#747d89]">
          <tr>
            <th className="px-4 py-3">Xodim</th>
            <th className="px-4 py-3">Lavozim</th>
            <th className="px-4 py-3">Telefon</th>
            <th className="px-4 py-3">Reyting</th>
            <th className="px-4 py-3">Holat</th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td className="px-4 py-3 font-medium">{fullName(employee)}</td>
              <td className="px-4 py-3">{employee.position.name}</td>
              <td className="px-4 py-3">{employee.primaryPhone}</td>
              <td className="px-4 py-3">{Number(employee.rating).toFixed(1)}</td>
              <td className="px-4 py-3">
                <StatusBadge status={employee.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function BranchTable({ headers, rows }) {
  return (
    <div className="data-scrollbar overflow-x-auto rounded-xl border bg-white">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-[#fafbfc] text-xs text-[#747d89]">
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
              <td colSpan={headers.length} className="px-4 py-10 text-center text-[var(--muted)]">
                Joriy davr uchun ma’lumot yo‘q
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
