'use client';
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { EmployeeForm } from '@/components/employees/employee-form';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Drawer } from '@/components/ui/drawer';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';
import { queryString } from '@/lib/api';
import { formatDate, formatMoney, fullName, tenure } from '@/lib/utils';

export default function EmployeesPage() {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 20,
    search: '',
    branchId: '',
    positionId: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const path = `/employees?${queryString(filters)}`;
  const employees = useApi(path, { initialData: [] });
  const branches = useApi('/branches', { initialData: [] });
  const positions = useApi('/positions', { initialData: [] });
  const set = (key, value) =>
    setFilters((state) => ({ ...state, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }));
  const sort = (field) =>
    setFilters((state) => ({
      ...state,
      sortBy: field,
      sortOrder: state.sortBy === field && state.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  if (employees.loading || branches.loading || positions.loading) return <PageLoading />;
  if (employees.error) return <ErrorState error={employees.error} onRetry={employees.refresh} />;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tashkilot"
        title="Xodimlar"
        description="Qidiruv, backend pagination va filial bo‘yicha xavfsiz ko‘rinish."
        actions={
          <Button
            onClick={() => {
              setSelected(null);
              setOpen(true);
            }}
          >
            <Plus className="size-4" />
            Xodim qo‘shish
          </Button>
        }
      />
      <div className="rounded-xl border bg-white">
        <div className="grid gap-3 border-b p-3 md:grid-cols-[minmax(220px,1fr)_180px_180px_160px]">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8a929e]" />
            <Input
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="Ism, telefon yoki JShShIR…"
              className="pl-9"
            />
          </div>
          <Select value={filters.branchId} onChange={(e) => set('branchId', e.target.value)}>
            <option value="">Barcha filiallar</option>
            {branches.data.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select value={filters.positionId} onChange={(e) => set('positionId', e.target.value)}>
            <option value="">Barcha lavozimlar</option>
            {positions.data.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select value={filters.status} onChange={(e) => set('status', e.target.value)}>
            <option value="">Barcha holatlar</option>
            <option value="ACTIVE">Faol</option>
            <option value="ON_LEAVE">Ta’tilda</option>
            <option value="DISMISSED">Bo‘shatilgan</option>
          </Select>
        </div>
        {employees.data.length ? (
          <div className="data-scrollbar overflow-x-auto">
            <table className="w-full min-w-[1320px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-[#fafbfc] text-xs text-[#707985]">
                <tr>
                  <th className="w-14 px-4 py-3 font-medium">№</th>
                  <th className="w-14 px-2 py-3 font-medium">Avatar</th>
                  <SortHead label="F.I.Sh." field="lastName" filters={filters} onSort={sort} />
                  <th className="px-4 py-3 font-medium">Telefon</th>
                  <th className="px-4 py-3 font-medium">Filial</th>
                  <th className="px-4 py-3 font-medium">Lavozim</th>
                  <SortHead label="Reyting" field="rating" filters={filters} onSort={sort} />
                  <SortHead
                    label="Fiks oylik"
                    field="fixedSalary"
                    filters={filters}
                    onSort={sort}
                  />
                  <SortHead
                    label="Ishga kirgan sana"
                    field="hireDate"
                    filters={filters}
                    onSort={sort}
                  />
                  <th className="px-4 py-3 font-medium">Ish staji</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="w-14 px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y">
                {employees.data.map((employee, index) => (
                  <tr key={employee.id} className="hover:bg-[#fafbfc]">
                    <td className="px-4 py-3 text-[#8b939e]">
                      {(filters.page - 1) * filters.limit + index + 1}
                    </td>
                    <td className="px-2 py-3">
                      <Avatar name={fullName(employee)} src={employee.photoUrl} />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/employees/${employee.id}`}
                        className="font-medium hover:text-[#1f6f5c]"
                      >
                        {fullName(employee)}
                      </Link>
                      <p className="mt-0.5 font-mono text-[10px] text-[#9299a3]">
                        {employee.pinfl}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-[#5f6874]">{employee.primaryPhone}</td>
                    <td className="px-4 py-3">{employee.branch.name}</td>
                    <td className="px-4 py-3">{employee.position.name}</td>
                    <td className="px-4 py-3 font-medium">{Number(employee.rating).toFixed(1)}</td>
                    <td className="px-4 py-3 font-medium">{formatMoney(employee.fixedSalary)}</td>
                    <td className="px-4 py-3 text-[#606a76]">{formatDate(employee.hireDate)}</td>
                    <td className="px-4 py-3 text-[#606a76]">{tenure(employee.hireDate)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={employee.status} />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => {
                          setSelected(employee);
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
          <EmptyState
            title="Xodim topilmadi"
            description="Filterlarni o‘zgartiring yoki yangi xodim yarating."
          />
        )}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <p className="text-xs text-[var(--muted)]">Jami {employees.meta?.total ?? 0} ta xodim</p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              disabled={filters.page <= 1}
              onClick={() => set('page', filters.page - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="min-w-20 text-center text-xs">
              {filters.page} / {employees.meta?.totalPages ?? 1}
            </span>
            <Button
              variant="secondary"
              size="icon"
              disabled={filters.page >= (employees.meta?.totalPages ?? 1)}
              onClick={() => set('page', filters.page + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
      <Drawer open={open} onOpenChange={setOpen}>
        {open ? (
          <EmployeeForm
            employee={selected}
            branches={branches.data}
            positions={positions.data}
            onSaved={employees.refresh}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </Drawer>
    </div>
  );
}

function SortHead({ label, field, filters, onSort }) {
  const active = filters.sortBy === field;
  return (
    <th className="px-4 py-3 font-medium">
      <button
        onClick={() => onSort(field)}
        className="inline-flex items-center gap-1 hover:text-[#1f6f5c]"
      >
        {label}
        {active ? (
          filters.sortOrder === 'asc' ? (
            <ArrowUp className="size-3" />
          ) : (
            <ArrowDown className="size-3" />
          )
        ) : null}
      </button>
    </th>
  );
}
