'use client';
import { ArrowDownCircle, ArrowUpCircle, Landmark } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useApi } from '@/hooks/use-api';
import { api } from '@/lib/api';
import { fullName } from '@/lib/utils';

export default function AdjustmentsPage() {
  const employees = useApi('/employees?limit=100&status=ACTIVE', { initialData: [] });
  const periods = useApi('/payroll/periods', { initialData: [] });
  if (employees.loading || periods.loading) return <PageLoading />;
  if (employees.error || periods.error)
    return (
      <ErrorState
        error={employees.error ?? periods.error}
        onRetry={() => {
          employees.refresh();
          periods.refresh();
        }}
      />
    );
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Moliya va KPI"
        title="Bonus / Jarimalar"
        description="KPI tashqarisidagi qo‘lda qo‘shiladigan to‘lovlar va avanslar."
      />
      <Tabs defaultValue="adjustment">
        <TabsList>
          <TabsTrigger value="adjustment">Bonus yoki jarima</TabsTrigger>
          <TabsTrigger value="advance">Avans</TabsTrigger>
        </TabsList>
        <TabsContent value="adjustment">
          <AdjustmentForm employees={employees.data} periods={periods.data} />
        </TabsContent>
        <TabsContent value="advance">
          <AdvanceForm employees={employees.data} periods={periods.data} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AdjustmentForm({ employees, periods }) {
  const [form, setForm] = useState({
    employeeId: employees[0]?.id ?? '',
    payrollPeriodId: periods[0]?.id ?? '',
    type: 'BONUS',
    amount: '',
    reason: '',
    notes: '',
    attachmentUrl: '',
  });
  const [saving, setSaving] = useState(false);
  const change = (e) => setForm((value) => ({ ...value, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/payroll/adjustments', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          amount: Number(form.amount),
          attachmentUrl: form.attachmentUrl || null,
        }),
      });
      toast.success(form.type === 'BONUS' ? 'Bonus qo‘shildi.' : 'Jarima qo‘shildi.');
      setForm((value) => ({ ...value, amount: '', reason: '', notes: '', attachmentUrl: '' }));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} className="max-w-3xl rounded-xl border bg-white p-6">
      <div className="mb-6 flex items-center gap-3">
        <span
          className={`flex size-10 items-center justify-center rounded-xl ${form.type === 'BONUS' ? 'bg-[#e5f2ed] text-[#28705e]' : 'bg-[#f9e9e9] text-[#b23e3e]'}`}
        >
          {form.type === 'BONUS' ? (
            <ArrowUpCircle className="size-5" />
          ) : (
            <ArrowDownCircle className="size-5" />
          )}
        </span>
        <div>
          <h2 className="text-sm font-semibold">Manual payroll elementi</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">Kim qo‘shgani Audit logda saqlanadi.</p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Xodim">
          <Select required name="employeeId" value={form.employeeId} onChange={change}>
            {employees.map((item) => (
              <option key={item.id} value={item.id}>
                {fullName(item)} · {item.branch.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Davr">
          <Select required name="payrollPeriodId" value={form.payrollPeriodId} onChange={change}>
            {periods.map((item) => (
              <option key={item.id} value={item.id}>
                {item.month}/{item.year} · {item.status}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Turi">
          <Select name="type" value={form.type} onChange={change}>
            <option value="BONUS">Bonus</option>
            <option value="PENALTY">Jarima</option>
          </Select>
        </Field>
        <Field label="Summa">
          <Input
            required
            type="number"
            min="1"
            name="amount"
            value={form.amount}
            onChange={change}
          />
        </Field>
        <Field label="Sabab">
          <Input required name="reason" value={form.reason} onChange={change} />
        </Field>
        <Field label="Attachment URL (ixtiyoriy)">
          <Input type="url" name="attachmentUrl" value={form.attachmentUrl} onChange={change} />
        </Field>
      </div>
      <Field label="Izoh">
        <textarea
          name="notes"
          value={form.notes}
          onChange={change}
          className="min-h-24 w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 focus:ring-[#d8ebe6]"
        />
      </Field>
      <div className="mt-5 flex justify-end">
        <Button disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Payroll elementini qo‘shish'}</Button>
      </div>
    </form>
  );
}

function AdvanceForm({ employees, periods }) {
  const [form, setForm] = useState({
    employeeId: employees[0]?.id ?? '',
    payrollPeriodId: periods[0]?.id ?? '',
    amount: 1000000,
    date: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const change = (e) => setForm((value) => ({ ...value, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/payroll/advances', {
        method: 'POST',
        body: JSON.stringify({ ...form, amount: Number(form.amount) }),
      });
      toast.success('Avans alohida ledgerga qo‘shildi.');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <form onSubmit={submit} className="max-w-3xl rounded-xl border bg-white p-6">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-[#e9eef7] text-[#416999]">
          <Landmark className="size-5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold">Avans ledger</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Avans bonus emas; payroll hisobida alohida deduction bo‘ladi.
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Xodim">
          <Select required name="employeeId" value={form.employeeId} onChange={change}>
            {employees.map((item) => (
              <option key={item.id} value={item.id}>
                {fullName(item)} · {item.branch.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Davr">
          <Select required name="payrollPeriodId" value={form.payrollPeriodId} onChange={change}>
            {periods.map((item) => (
              <option key={item.id} value={item.id}>
                {item.month}/{item.year}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Summa">
          <Input
            required
            type="number"
            min="1"
            name="amount"
            value={form.amount}
            onChange={change}
          />
        </Field>
        <Field label="Sana">
          <Input required type="date" name="date" value={form.date} onChange={change} />
        </Field>
      </div>
      <Field label="Izoh">
        <textarea
          name="notes"
          value={form.notes}
          onChange={change}
          className="min-h-24 w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 focus:ring-[#d8ebe6]"
        />
      </Field>
      <div className="mt-5 flex justify-end">
        <Button disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Avans qo‘shish'}</Button>
      </div>
    </form>
  );
}
function Field({ label, children }) {
  return (
    <div className="mb-4 space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
