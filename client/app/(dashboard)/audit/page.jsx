'use client';
import { ChevronLeft, ChevronRight, FileClock } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { useApi } from '@/hooks/use-api';
import { queryString } from '@/lib/api';
import { formatDate } from '@/lib/utils';

export default function AuditPage() {
  const [filters, setFilters] = useState({ page: 1, limit: 30, entityType: '', action: '' });
  const audit = useApi(`/audit?${queryString(filters)}`, { initialData: [] });
  if (audit.loading) return <PageLoading />;
  if (audit.error) return <ErrorState error={audit.error} onRetry={audit.refresh} />;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tizim"
        title="Audit"
        description="Kim, qachon va nimani o‘zgartirgani qayta tiklanadigan tarixda saqlanadi."
      />
      <div className="rounded-xl border bg-white">
        <div className="grid gap-3 border-b p-3 sm:grid-cols-2">
          <Select
            value={filters.entityType}
            onChange={(e) =>
              setFilters((value) => ({ ...value, page: 1, entityType: e.target.value }))
            }
          >
            <option value="">Barcha obyektlar</option>
            {[
              'Employee',
              'Kpi',
              'KpiRule',
              'KpiResult',
              'PayrollPeriod',
              'ManualAdjustment',
              'Advance',
              'Branch',
              'Position',
              'User',
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Select
            value={filters.action}
            onChange={(e) => setFilters((value) => ({ ...value, page: 1, action: e.target.value }))}
          >
            <option value="">Barcha amallar</option>
            <option value="EMPLOYEE_CREATED">Xodim yaratildi</option>
            <option value="SALARY_CHANGED">Oylik o‘zgardi</option>
            <option value="KPI_RULE_VERSIONED">KPI qoida o‘zgardi</option>
            <option value="PAYROLL_CALCULATED">Payroll hisoblandi</option>
            <option value="PAYROLL_CLOSED">Payroll yopildi</option>
          </Select>
        </div>
        {audit.data.length ? (
          <div className="data-scrollbar overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-[#fafbfc] text-xs text-[#707985]">
                <tr>
                  <th className="px-5 py-3">Amal</th>
                  <th className="px-5 py-3">Obyekt</th>
                  <th className="px-5 py-3">ID</th>
                  <th className="px-5 py-3">Foydalanuvchi</th>
                  <th className="px-5 py-3">Filial</th>
                  <th className="px-5 py-3">Sabab</th>
                  <th className="px-5 py-3">Sana</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {audit.data.map((item) => (
                  <tr key={item.id}>
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-2 font-medium">
                        <FileClock className="size-4 text-[#6c7580]" />
                        {item.action.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="px-5 py-3">{item.entityType}</td>
                    <td className="max-w-44 truncate px-5 py-3 font-mono text-xs text-[#7c8590]">
                      {item.entityId ?? '—'}
                    </td>
                    <td className="px-5 py-3">{item.actor?.name ?? 'Tizim'}</td>
                    <td className="px-5 py-3">{item.branch?.name ?? '—'}</td>
                    <td className="max-w-52 truncate px-5 py-3">{item.reason ?? '—'}</td>
                    <td className="px-5 py-3 text-[#66707b]">{formatDate(item.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="Audit yozuvlari topilmadi" />
        )}
        <div className="flex justify-end gap-2 border-t p-3">
          <Button
            size="icon"
            variant="secondary"
            disabled={filters.page <= 1}
            onClick={() => setFilters((v) => ({ ...v, page: v.page - 1 }))}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <span className="px-3 py-2 text-xs">
            {filters.page} / {audit.meta?.totalPages ?? 1}
          </span>
          <Button
            size="icon"
            variant="secondary"
            disabled={filters.page >= (audit.meta?.totalPages ?? 1)}
            onClick={() => setFilters((v) => ({ ...v, page: v.page + 1 }))}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
