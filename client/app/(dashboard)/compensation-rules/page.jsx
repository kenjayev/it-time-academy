'use client';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Copy,
  MoreHorizontal,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { RuleBuilder } from '@/components/kpis/rule-builder';
import { RuleDetail } from '@/components/kpis/rule-detail';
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
import { api, queryString } from '@/lib/api';
import { formatDate, formatMoney } from '@/lib/utils';

const today = new Date().toISOString().slice(0, 10);

export default function CompensationRulesPage() {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 50,
    search: '',
    positionId: '',
    branchId: '',
    category: '',
    isActive: '',
    calculationType: '',
    effectiveDate: '',
    sortBy: 'kpiName',
    sortOrder: 'asc',
  });
  const [selectedIds, setSelectedIds] = useState([]);
  const [drawer, setDrawer] = useState(null);
  const [targetId, setTargetId] = useState('');
  const [bulkDate, setBulkDate] = useState(today);
  const matrix = useApi(`/kpis/matrix?${queryString(filters)}`, { initialData: [] });
  const positions = useApi('/positions', { initialData: [] });
  const branches = useApi('/branches', { initialData: [] });
  const set = (key, value) =>
    setFilters((state) => ({ ...state, [key]: value, ...(key !== 'page' ? { page: 1 } : {}) }));
  const toggle = (id) =>
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]));
  const allSelected =
    matrix.data.length > 0 && matrix.data.every((item) => selectedIds.includes(item.id));
  async function bulk(action, extra = {}) {
    try {
      await api('/kpis/rules/bulk', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedIds, action, ...extra }),
      });
      toast.success(`${selectedIds.length} ta qoida yangilandi.`);
      setSelectedIds([]);
      matrix.refresh();
    } catch (error) {
      toast.error(error.message);
    }
  }
  async function toggleStatus(rule) {
    await api('/kpis/rules/bulk', {
      method: 'POST',
      body: JSON.stringify({ ids: [rule.id], action: rule.isActive ? 'DISABLE' : 'ENABLE' }),
    });
    matrix.refresh();
  }
  if (matrix.loading || positions.loading || branches.loading) return <PageLoading />;
  if (matrix.error) return <ErrorState error={matrix.error} onRetry={matrix.refresh} />;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Moliya va KPI"
        title="KPI / Bonus Matrix"
        description="Yuzlab qoidalarni Excelga o‘xshash, lekin nazoratli matrixda boshqaring."
        actions={
          <Button onClick={() => setDrawer({ type: 'create' })}>
            <Plus className="size-4" />
            Yangi qoida
          </Button>
        }
      />
      <div className="rounded-xl border bg-white">
        <div className="grid gap-3 border-b p-3 md:grid-cols-2 xl:grid-cols-[minmax(220px,1fr)_170px_170px_150px_150px_140px_150px]">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#8a929e]" />
            <Input
              className="pl-9"
              value={filters.search}
              onChange={(e) => set('search', e.target.value)}
              placeholder="Qoida yoki KPI qidirish…"
            />
          </div>
          <Select value={filters.positionId} onChange={(e) => set('positionId', e.target.value)}>
            <option value="">Barcha lavozim</option>
            {positions.data.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select value={filters.branchId} onChange={(e) => set('branchId', e.target.value)}>
            <option value="">Barcha filial</option>
            {branches.data.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <Select value={filters.category} onChange={(e) => set('category', e.target.value)}>
            <option value="">Barcha tur</option>
            {['KPI', 'BONUS', 'PENALTY', 'ALLOWANCE', 'COMMISSION', 'REWARD', 'DEDUCTION'].map(
              (item) => (
                <option key={item}>{item}</option>
              ),
            )}
          </Select>
          <Select
            value={filters.calculationType}
            onChange={(e) => set('calculationType', e.target.value)}
          >
            <option value="">Barcha formula</option>
            {[
              'FIXED',
              'PER_UNIT',
              'RANGE',
              'PERCENTAGE_OF_SALARY',
              'PERCENTAGE_OF_DAILY_SALARY',
              'BOOLEAN',
              'TENURE',
              'DATE_DEADLINE',
              'TIERED',
              'SELECT',
            ].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <Select value={filters.isActive} onChange={(e) => set('isActive', e.target.value)}>
            <option value="">Barcha holat</option>
            <option value="true">Aktiv</option>
            <option value="false">Noaktiv</option>
          </Select>
          <Input
            type="date"
            value={filters.effectiveDate}
            onChange={(e) => set('effectiveDate', e.target.value)}
          />
        </div>
        {selectedIds.length ? (
          <div className="flex flex-wrap items-center gap-2 border-b bg-[#f6faf8] px-4 py-3">
            <span className="mr-2 text-xs font-semibold text-[#286a59]">
              {selectedIds.length} ta tanlandi
            </span>
            <Button size="sm" variant="secondary" onClick={() => bulk('ENABLE')}>
              Aktiv qilish
            </Button>
            <Button size="sm" variant="secondary" onClick={() => bulk('DISABLE')}>
              Noaktiv qilish
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => bulk('DUPLICATE', { effectiveFrom: today })}
            >
              <Copy className="size-3" />
              Nusxalash
            </Button>
            <Select
              className="h-8 min-w-40"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
            >
              <option value="">Target tanlang</option>
              <optgroup label="Lavozimlar">
                {positions.data.map((item) => (
                  <option key={`p-${item.id}`} value={`p:${item.id}`}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Filiallar">
                {branches.data.map((item) => (
                  <option key={`b-${item.id}`} value={`b:${item.id}`}>
                    {item.name}
                  </option>
                ))}
              </optgroup>
            </Select>
            <Button
              size="sm"
              variant="secondary"
              disabled={!targetId}
              onClick={() =>
                bulk(targetId.startsWith('p:') ? 'ASSIGN_POSITIONS' : 'ASSIGN_BRANCHES', {
                  targetIds: [targetId.slice(2)],
                })
              }
            >
              Biriktirish
            </Button>
            <Input
              type="date"
              className="h-8 w-36"
              value={bulkDate}
              onChange={(e) => setBulkDate(e.target.value)}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => bulk('CHANGE_DATE', { effectiveFrom: bulkDate })}
            >
              <CalendarDays className="size-3" />
              Sanani o‘zgartirish
            </Button>
          </div>
        ) : null}
        {matrix.data.length ? (
          <div className="data-scrollbar max-h-[66vh] overflow-auto">
            <table className="min-w-[2600px] border-separate border-spacing-0 text-left text-xs">
              <thead className="sticky top-0 z-30 bg-[#f8fafb] text-[#68727e]">
                <tr>
                  {[
                    '',
                    '№',
                    'Nomi',
                    'Kategoriya',
                    'Lavozim',
                    'Filial',
                    'Input turi',
                    'Hisoblash turi',
                    'Shart',
                    'Min',
                    'Max',
                    'Qiymat turi',
                    'Bonus/Jarima',
                    'Summa',
                    'Birlik',
                    'Takrorlanish',
                    'Boshlanish',
                    'Tugash',
                    'Prioritet',
                    'Holat',
                    '',
                  ].map((label, index) => (
                    <th
                      key={`${label}-${index}`}
                      className={`border-r border-b px-3 py-3 font-semibold whitespace-nowrap ${index === 0 ? 'sticky left-0 z-40 w-10 bg-[#f8fafb]' : ''} ${index === 1 ? 'sticky left-10 z-40 w-12 bg-[#f8fafb]' : ''} ${index === 2 ? 'sticky left-[88px] z-40 min-w-64 bg-[#f8fafb]' : ''}`}
                    >
                      {index === 0 ? (
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={() =>
                            setSelectedIds(allSelected ? [] : matrix.data.map((item) => item.id))
                          }
                          className="accent-[#1f6f5c]"
                        />
                      ) : (
                        label
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.data.map((rule, index) => (
                  <tr
                    key={rule.id}
                    onClick={() => setDrawer({ type: 'detail', rule })}
                    className="group cursor-pointer bg-white hover:bg-[#f9fbfa]"
                  >
                    <td
                      className="sticky left-0 z-20 border-r border-b bg-inherit px-3 py-2.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(rule.id)}
                        onChange={() => toggle(rule.id)}
                        className="accent-[#1f6f5c]"
                      />
                    </td>
                    <td className="sticky left-10 z-20 border-r border-b bg-inherit px-3 py-2.5 text-[#8c949f]">
                      {(filters.page - 1) * filters.limit + index + 1}
                    </td>
                    <td className="sticky left-[88px] z-20 border-r border-b bg-inherit px-3 py-2.5">
                      <p className="font-semibold text-[#252a30]">{rule.kpi.name}</p>
                      <p className="mt-1 font-mono text-[10px] text-[#8a929e]">
                        {rule.ruleKey} · v{rule.version}
                      </p>
                    </td>
                    <Cell>{rule.kpi.category}</Cell>
                    <Cell>
                      {rule.kpi.positions.map((item) => item.position.name).join(', ') ||
                        'Barchasi'}
                    </Cell>
                    <Cell>
                      {rule.kpi.branches.map((item) => item.branch.name).join(', ') || 'Barchasi'}
                    </Cell>
                    <Cell>{rule.kpi.inputType}</Cell>
                    <Cell>{rule.calculationType}</Cell>
                    <Cell title={JSON.stringify(rule.conditions)}>
                      {conditionLabel(rule.conditions)}
                    </Cell>
                    <Cell>{rule.minValue ?? '—'}</Cell>
                    <Cell>{rule.maxValue ?? '—'}</Cell>
                    <Cell>{rule.amountType}</Cell>
                    <Cell>
                      <StatusBadge status={rule.resultType} />
                    </Cell>
                    <Cell onClick={(e) => e.stopPropagation()}>
                      <InlineAmount rule={rule} onSaved={matrix.refresh} />
                    </Cell>
                    <Cell>{rule.unit || rule.kpi.unit || '—'}</Cell>
                    <Cell>{rule.kpi.recurrence}</Cell>
                    <Cell>{formatDate(rule.effectiveFrom)}</Cell>
                    <Cell>{formatDate(rule.effectiveTo)}</Cell>
                    <Cell>{rule.priority}</Cell>
                    <Cell onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => toggleStatus(rule)}
                        title={rule.isActive ? 'Noaktiv qilish' : 'Aktiv qilish'}
                      >
                        {rule.isActive ? (
                          <ToggleRight className="size-6 text-[#27715e]" />
                        ) : (
                          <ToggleLeft className="size-6 text-[#9299a3]" />
                        )}
                      </button>
                    </Cell>
                    <Cell>
                      <MoreHorizontal className="size-4" />
                    </Cell>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Qoida topilmadi"
            description="Filterlarni tozalang yoki yangi qoida yarating."
          />
        )}
        <div className="flex items-center justify-between border-t px-4 py-3">
          <p className="text-xs text-[var(--muted)]">Jami {matrix.meta?.total ?? 0} ta qoida</p>
          <div className="flex items-center gap-2">
            <Select
              className="h-8 w-36"
              value={`${filters.sortBy}:${filters.sortOrder}`}
              onChange={(e) => {
                const [sortBy, sortOrder] = e.target.value.split(':');
                setFilters((state) => ({ ...state, sortBy, sortOrder }));
              }}
            >
              <option value="kpiName:asc">Nomi A–Z</option>
              <option value="priority:desc">Prioritet</option>
              <option value="amount:desc">Summa</option>
              <option value="effectiveFrom:desc">Yangi sana</option>
            </Select>
            <Button
              size="icon"
              variant="secondary"
              disabled={filters.page <= 1}
              onClick={() => set('page', filters.page - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-xs">
              {filters.page} / {matrix.meta?.totalPages ?? 1}
            </span>
            <Button
              size="icon"
              variant="secondary"
              disabled={filters.page >= (matrix.meta?.totalPages ?? 1)}
              onClick={() => set('page', filters.page + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
      <Drawer open={Boolean(drawer)} onOpenChange={(open) => !open && setDrawer(null)}>
        {drawer?.type === 'create' ? (
          <RuleBuilder
            positions={positions.data}
            branches={branches.data}
            onSaved={matrix.refresh}
            onClose={() => setDrawer(null)}
          />
        ) : null}
        {drawer?.type === 'detail' ? (
          <RuleDetail rule={drawer.rule} onSaved={matrix.refresh} onClose={() => setDrawer(null)} />
        ) : null}
      </Drawer>
    </div>
  );
}

function Cell({ children, title }) {
  return (
    <td title={title} className="max-w-60 truncate border-r border-b px-3 py-2.5 text-[#535d69]">
      {children}
    </td>
  );
}
function conditionLabel(condition) {
  if (!condition || Object.keys(condition).length === 0) return '—';
  if (condition.field) return `${condition.field} ${condition.operator} ${condition.value}`;
  return JSON.stringify(condition);
}
function InlineAmount({ rule, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(Number(rule.amount ?? 0));
  async function save() {
    setEditing(false);
    if (value === Number(rule.amount ?? 0)) return;
    try {
      await api(`/kpis/rules/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ amount: Number(value), effectiveFrom: today }),
      });
      toast.success('Summa yangi versiyada saqlandi.');
      onSaved();
    } catch (error) {
      setValue(Number(rule.amount ?? 0));
      toast.error(error.message);
    }
  }
  return editing ? (
    <Input
      autoFocus
      type="number"
      className="h-8 w-32"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={save}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          setValue(Number(rule.amount ?? 0));
          setEditing(false);
        }
      }}
    />
  ) : (
    <button
      className="font-semibold text-[#31373e] hover:underline"
      onDoubleClick={() => setEditing(true)}
      title="Ikki marta bosib tahrirlang"
    >
      {formatMoney(rule.amount)}
    </button>
  );
}
