'use client';
import {
  Calculator,
  CheckCircle2,
  LockKeyhole,
  RefreshCw,
  Search,
  WalletCards,
} from 'lucide-react';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { KpiCell } from '@/components/kpis/kpi-cell';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';
import { api, queryString } from '@/lib/api';
import { formatMoney, fullName } from '@/lib/utils';

export default function PayrollInputPage() {
  const params = useParams();
  const year = Number(params.year);
  const month = Number(params.month);
  const [filters, setFilters] = useState({ branchId: '', positionId: '', search: '' });
  const [working, setWorking] = useState(false);
  const payroll = useApi(
    `/payroll/grid?${queryString({ year, month, branchId: filters.branchId, positionId: filters.positionId })}`,
  );
  const branches = useApi('/branches', { initialData: [] });
  const positions = useApi('/positions', { initialData: [] });
  const periodId = payroll.data?.period?.id;
  const inputs = useApi(
    periodId ? `/kpis/input-grid?${queryString({ payrollPeriodId: periodId, ...filters })}` : null,
  );
  const resultMap = useMemo(
    () =>
      new Map(
        (inputs.data?.results ?? []).map((item) => [`${item.employeeId}:${item.kpiId}`, item]),
      ),
    [inputs.data],
  );
  const payrollMap = useMemo(
    () => new Map((payroll.data?.payrolls ?? []).map((item) => [item.employeeId, item])),
    [payroll.data],
  );
  async function calculate() {
    setWorking(true);
    try {
      await api(`/payroll/periods/${periodId}/calculate`, { method: 'POST' });
      toast.success('Payroll serverda qayta hisoblandi.');
      await Promise.all([payroll.refresh(), inputs.refresh()]);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setWorking(false);
    }
  }
  async function transition(action) {
    setWorking(true);
    try {
      await api(`/payroll/periods/${periodId}/transition`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      toast.success('Payroll holati yangilandi.');
      payroll.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setWorking(false);
    }
  }
  async function reopen() {
    const reason = window.prompt('Davrni qayta ochish sababini kiriting:');
    if (!reason) return;
    if (reason.trim().length < 5) {
      toast.error('Sabab kamida 5 ta belgidan iborat bo‘lsin.');
      return;
    }
    setWorking(true);
    try {
      await api(`/payroll/periods/${periodId}/reopen`, {
        method: 'POST',
        body: JSON.stringify({ reason: reason.trim() }),
      });
      toast.success('Payroll davri audit sababi bilan qayta ochildi.');
      await payroll.refresh();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setWorking(false);
    }
  }
  if (payroll.loading || inputs.loading || branches.loading || positions.loading)
    return <PageLoading />;
  if (payroll.error || inputs.error)
    return (
      <ErrorState
        error={payroll.error ?? inputs.error}
        onRetry={() => {
          payroll.refresh();
          inputs.refresh();
        }}
      />
    );
  const period = payroll.data.period;
  const employees = inputs.data?.employees ?? [];
  const kpis = inputs.data?.kpis ?? [];
  const statusAction =
    period.status === 'CALCULATED'
      ? ['APPROVE', 'Tasdiqlash', CheckCircle2]
      : period.status === 'APPROVED'
        ? ['PAY', 'To‘landi', WalletCards]
        : period.status === 'PAID'
          ? ['CLOSE', 'Davrni yopish', LockKeyhole]
          : null;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Payroll input"
        title={`${String(month).padStart(2, '0')}/${year} oylik grid`}
        description="Dinamik KPI ustunlari, manual elementlar va yakuniy server hisobi."
        actions={
          <>
            <StatusBadge status={period.status} />
            <Button
              variant="secondary"
              onClick={calculate}
              disabled={working || ['APPROVED', 'PAID', 'CLOSED'].includes(period.status)}
            >
              <RefreshCw className={`size-4 ${working ? 'animate-spin' : ''}`} />
              Hisoblash
            </Button>
            {statusAction ? (
              <Button onClick={() => transition(statusAction[0])} disabled={working}>
                {(() => {
                  const Icon = statusAction[2];
                  return <Icon className="size-4" />;
                })()}
                {statusAction[1]}
              </Button>
            ) : null}
            {period.status === 'CLOSED' ? (
              <Button variant="secondary" onClick={reopen} disabled={working}>
                <RefreshCw className="size-4" />
                Qayta ochish
              </Button>
            ) : null}
          </>
        }
      />
      <div className="grid gap-3 rounded-xl border bg-white p-3 md:grid-cols-[180px_180px_minmax(220px,1fr)]">
        <Select
          value={filters.branchId}
          onChange={(e) => setFilters((state) => ({ ...state, branchId: e.target.value }))}
        >
          <option value="">Barcha filial</option>
          {branches.data.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        <Select
          value={filters.positionId}
          onChange={(e) => setFilters((state) => ({ ...state, positionId: e.target.value }))}
        >
          <option value="">Barcha lavozim</option>
          {positions.data.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        <div className="relative">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8a929e]" />
          <Input
            className="pl-9"
            value={filters.search}
            onChange={(e) => setFilters((state) => ({ ...state, search: e.target.value }))}
            placeholder="Xodim qidirish…"
          />
        </div>
      </div>
      {employees.length ? (
        <div className="data-scrollbar max-h-[68vh] overflow-auto rounded-xl border bg-white">
          <table className="min-w-max border-separate border-spacing-0 text-xs">
            <thead className="sticky top-0 z-30 bg-[#f8fafb]">
              <tr>
                <th className="sticky left-0 z-40 min-w-60 border-r border-b bg-[#f8fafb] px-4 py-3 text-left">
                  Xodim
                </th>
                <th className="min-w-36 border-r border-b px-3 py-3 text-left">Filial</th>
                <th className="min-w-36 border-r border-b px-3 py-3 text-left">Lavozim</th>
                <th className="min-w-36 border-r border-b px-3 py-3 text-right">Fiks</th>
                {kpis.map((kpi) => (
                  <th
                    key={kpi.id}
                    className="min-w-36 max-w-44 border-r border-b px-3 py-3 text-left"
                  >
                    <span className="block truncate" title={kpi.name}>
                      {kpi.name}
                    </span>
                    <span className="mt-1 block text-[9px] font-normal text-[#8b939e]">
                      {kpi.inputType}
                    </span>
                  </th>
                ))}
                <th className="min-w-36 border-r border-b px-3 py-3 text-right">Jami bonus</th>
                <th className="min-w-36 border-r border-b px-3 py-3 text-right">Jami jarima</th>
                <th className="min-w-36 border-r border-b px-3 py-3 text-right">Avans</th>
                <th className="min-w-40 border-b px-3 py-3 text-right">Yakuniy</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((employee) => {
                const row = payrollMap.get(employee.id);
                return (
                  <tr key={employee.id}>
                    <td className="sticky left-0 z-20 border-r border-b bg-white px-4 py-3">
                      <p className="font-semibold">{fullName(employee)}</p>
                      <p className="mt-1 text-[10px] text-[#858e99]">{employee.primaryPhone}</p>
                    </td>
                    <td className="border-r border-b px-3 py-2">{employee.branch.name}</td>
                    <td className="border-r border-b px-3 py-2">{employee.position.name}</td>
                    <td className="border-r border-b px-3 py-2 text-right font-medium">
                      {formatMoney(row?.fixedSalary ?? employee.fixedSalary)}
                    </td>
                    {kpis.map((kpi) => (
                      <td key={kpi.id} className="border-r border-b p-0">
                        {(!kpi.branches.length ||
                          kpi.branches.some((item) => item.branchId === employee.branchId)) &&
                        ((!kpi.positions.length && !kpi.employees.length) ||
                          kpi.positions.some((item) => item.positionId === employee.positionId) ||
                          kpi.employees.some((item) => item.employeeId === employee.id)) ? (
                          <KpiCell
                            employee={employee}
                            kpi={kpi}
                            period={period}
                            result={resultMap.get(`${employee.id}:${kpi.id}`)}
                            onSaved={() => {}}
                          />
                        ) : (
                          <p className="py-4 text-center text-[#c1c6cb]">—</p>
                        )}
                      </td>
                    ))}
                    <MoneyCell value={row?.totalBonus} tone="success" />
                    <MoneyCell value={row?.totalPenalty} tone="danger" />
                    <MoneyCell value={row?.advanceAmount} />
                    <MoneyCell value={row?.finalSalary ?? employee.fixedSalary} strong />
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border bg-white">
          <EmptyState title="Xodim topilmadi" />
        </div>
      )}
      <div className="flex items-center gap-2 rounded-lg bg-[#f3f6f5] p-3 text-xs text-[#64706c]">
        <Calculator className="size-4" />
        Cell qiymatlari avval KPI natijasiga saqlanadi. “Hisoblash” barcha payroll itemlarini
        transaction ichida qayta yaratadi va snapshot oladi.
      </div>
    </div>
  );
}
function MoneyCell({ value, tone, strong }) {
  return (
    <td
      className={`border-r border-b px-3 py-2 text-right ${strong ? 'bg-[#f5faf8] font-bold text-[#205f4f]' : tone === 'success' ? 'text-[#27715e]' : tone === 'danger' ? 'text-[#b43e3e]' : ''}`}
    >
      {formatMoney(value)}
    </td>
  );
}
