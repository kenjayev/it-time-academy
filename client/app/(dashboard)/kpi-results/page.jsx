'use client';
import { Columns3, Rows3, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { KpiCell } from '@/components/kpis/kpi-cell';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { useApi } from '@/hooks/use-api';
import { queryString } from '@/lib/api';
import { fullName } from '@/lib/utils';

export default function KpiResultsPage() {
  const periods = useApi('/payroll/periods', { initialData: [] });
  const branches = useApi('/branches', { initialData: [] });
  const positions = useApi('/positions', { initialData: [] });
  const [periodId, setPeriodId] = useState('');
  const [filters, setFilters] = useState({ branchId: '', positionId: '', search: '' });
  const [mode, setMode] = useState('employees');
  const [focusKpi, setFocusKpi] = useState('');
  const activePeriodId = periodId || periods.data?.[0]?.id || '';
  const grid = useApi(
    activePeriodId
      ? `/kpis/input-grid?${queryString({ payrollPeriodId: activePeriodId, ...filters })}`
      : null,
  );
  const resultMap = useMemo(
    () =>
      new Map((grid.data?.results ?? []).map((item) => [`${item.employeeId}:${item.kpiId}`, item])),
    [grid.data],
  );
  const activeKpiId = focusKpi || grid.data?.kpis?.[0]?.id || '';
  if (periods.loading || branches.loading || positions.loading || (activePeriodId && grid.loading))
    return <PageLoading />;
  if (grid.error) return <ErrorState error={grid.error} onRetry={grid.refresh} />;
  const data = grid.data;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Moliya va KPI"
        title="KPI natijalari"
        description="Qiymat kiriting, server qoidani topadi va bonus/jarimani real vaqtda hisoblaydi."
        actions={
          <div className="flex rounded-lg border bg-white p-1">
            <Button
              size="sm"
              variant={mode === 'employees' ? 'default' : 'ghost'}
              onClick={() => setMode('employees')}
            >
              <Rows3 className="size-3" />
              Xodimlar
            </Button>
            <Button
              size="sm"
              variant={mode === 'kpi' ? 'default' : 'ghost'}
              onClick={() => setMode('kpi')}
            >
              <Columns3 className="size-3" />
              KPI bo‘yicha
            </Button>
          </div>
        }
      />
      <div className="grid gap-3 rounded-xl border bg-white p-3 md:grid-cols-[180px_180px_180px_minmax(220px,1fr)]">
        <Select value={activePeriodId} onChange={(e) => setPeriodId(e.target.value)}>
          <option value="">Davrni tanlang</option>
          {periods.data.map((item) => (
            <option key={item.id} value={item.id}>
              {String(item.month).padStart(2, '0')}/{item.year} · {item.status}
            </option>
          ))}
        </Select>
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
      {!data ? (
        <div className="rounded-xl border bg-white">
          <EmptyState title="Payroll davrini tanlang" />
        </div>
      ) : mode === 'employees' ? (
        <EmployeeGrid data={data} resultMap={resultMap} onSaved={grid.refresh} />
      ) : (
        <KpiFocusedGrid
          data={data}
          resultMap={resultMap}
          focusKpi={activeKpiId}
          setFocusKpi={setFocusKpi}
          onSaved={grid.refresh}
        />
      )}
      <p className="text-xs text-[#7c8590]">
        Sariq cell — saqlanmagan o‘zgarish. Enter bosilganda saqlanadi va keyingi cellga o‘tadi; Tab
        brauzerning tabiiy tartibida ishlaydi.
      </p>
    </div>
  );
}

function applicable(employee, kpi) {
  return (
    (!kpi.branches.length || kpi.branches.some((item) => item.branchId === employee.branchId)) &&
    ((!kpi.positions.length && !kpi.employees.length) ||
      kpi.positions.some((item) => item.positionId === employee.positionId) ||
      kpi.employees.some((item) => item.employeeId === employee.id))
  );
}
function EmployeeGrid({ data, resultMap, onSaved }) {
  return (
    <div className="data-scrollbar max-h-[68vh] overflow-auto rounded-xl border bg-white">
      <table className="min-w-max border-separate border-spacing-0 text-xs">
        <thead className="sticky top-0 z-30 bg-[#f8fafb]">
          <tr>
            <th className="sticky left-0 z-40 min-w-60 border-r border-b bg-[#f8fafb] px-4 py-3 text-left font-semibold">
              Xodim
            </th>
            <th className="min-w-40 border-r border-b px-3 py-3 text-left font-semibold">Filial</th>
            {data.kpis.map((kpi) => (
              <th
                key={kpi.id}
                className="min-w-36 max-w-44 border-r border-b px-3 py-3 text-left font-semibold"
              >
                <span className="block truncate" title={kpi.name}>
                  {kpi.name}
                </span>
                <span className="mt-1 block text-[9px] font-normal text-[#8c949f]">
                  {kpi.inputType} · {kpi.unit ?? 'birliksiz'}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.employees.map((employee) => (
            <tr key={employee.id} className="hover:bg-[#fbfcfc]">
              <td className="sticky left-0 z-20 border-r border-b bg-white px-4 py-3">
                <p className="font-semibold">{fullName(employee)}</p>
                <p className="mt-1 text-[10px] text-[#858e99]">{employee.position.name}</p>
              </td>
              <td className="border-r border-b px-3 py-2 text-[#5f6975]">{employee.branch.name}</td>
              {data.kpis.map((kpi) => (
                <td key={kpi.id} className="border-r border-b p-0">
                  {applicable(employee, kpi) ? (
                    <KpiCell
                      employee={employee}
                      kpi={kpi}
                      period={data.period}
                      result={resultMap.get(`${employee.id}:${kpi.id}`)}
                      onSaved={onSaved}
                    />
                  ) : (
                    <div className="px-3 py-4 text-center text-[#c0c5cb]">—</div>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function KpiFocusedGrid({ data, resultMap, focusKpi, setFocusKpi, onSaved }) {
  const kpi = data.kpis.find((item) => item.id === focusKpi);
  if (!kpi) return <EmptyState title="KPI topilmadi" />;
  return (
    <div className="space-y-3">
      <div className="max-w-md">
        <Select value={focusKpi} onChange={(e) => setFocusKpi(e.target.value)}>
          {data.kpis.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
      </div>
      <div className="data-scrollbar max-h-[65vh] overflow-auto rounded-xl border bg-white">
        <table className="w-full min-w-[760px] text-xs">
          <thead className="sticky top-0 z-20 bg-[#f8fafb]">
            <tr>
              <th className="px-4 py-3 text-left">Xodim</th>
              <th className="px-4 py-3 text-left">Filial</th>
              <th className="px-4 py-3 text-left">Lavozim</th>
              <th className="w-64 px-4 py-3 text-left">{kpi.name}</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {data.employees
              .filter((employee) => applicable(employee, kpi))
              .map((employee) => (
                <tr key={employee.id}>
                  <td className="px-4 py-3 font-semibold">{fullName(employee)}</td>
                  <td className="px-4 py-3">{employee.branch.name}</td>
                  <td className="px-4 py-3">{employee.position.name}</td>
                  <td className="p-0">
                    <KpiCell
                      employee={employee}
                      kpi={kpi}
                      period={data.period}
                      result={resultMap.get(`${employee.id}:${kpi.id}`)}
                      onSaved={onSaved}
                    />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
