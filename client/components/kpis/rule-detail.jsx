'use client';
import { FlaskConical, History } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/utils';
import { Button } from '../ui/button';
import { DrawerContent } from '../ui/drawer';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';
import { StatusBadge } from '../ui/status-badge';

export function RuleDetail({ rule, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: rule.name,
    minValue: rule.minValue ?? '',
    maxValue: rule.maxValue ?? '',
    amount: rule.amount ?? 0,
    rate: rule.rate ?? 0,
    resultType: rule.resultType,
    effectiveFrom: new Date().toISOString().slice(0, 10),
  });
  const [testValue, setTestValue] = useState(() => {
    if (rule.kpi.inputType === 'BOOLEAN') return 'true';
    if (rule.kpi.inputType === 'DATE') return new Date().toISOString().slice(0, 10);
    if (rule.kpi.inputType === 'SELECT') return rule.kpi.selectionOptions?.[0] ?? '';
    return rule.minValue ?? 87;
  });
  const [testContext, setTestContext] = useState({
    positionCode: rule.kpi.positions[0]?.position.code ?? '',
    groupCount: 4,
    tenureMonths: 12,
    fixedSalary: 5000000,
    branchType: 'SMALL',
    studentCount: 25,
  });
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (e) => setForm((value) => ({ ...value, [e.target.name]: e.target.value }));
  const changeContext = (e) =>
    setTestContext((value) => ({ ...value, [e.target.name]: e.target.value }));
  async function save() {
    setSaving(true);
    setError('');
    try {
      await api(`/kpis/rules/${rule.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...form,
          minValue: form.minValue === '' ? null : Number(form.minValue),
          maxValue: form.maxValue === '' ? null : Number(form.maxValue),
          amount: Number(form.amount),
          rate: Number(form.rate),
        }),
      });
      toast.success('Yangi qoida versiyasi yaratildi.');
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  async function test() {
    setError('');
    try {
      const payload = await api('/compensation/preview', {
        method: 'POST',
        body: JSON.stringify({
          kpiId: rule.kpiId,
          inputValue: rule.kpi.inputType === 'BOOLEAN' ? testValue === 'true' : testValue,
          context: {
            employee: {
              fixedSalary: Number(testContext.fixedSalary),
              groupCount: Number(testContext.groupCount),
              tenureMonths: Number(testContext.tenureMonths),
            },
            branch: {
              type: testContext.branchType,
              studentCount: Number(testContext.studentCount),
            },
            position: { code: testContext.positionCode },
            period: { workDays: 26 },
          },
        }),
      });
      setPreview(payload.data);
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  return (
    <DrawerContent
      className="max-w-2xl"
      title={rule.kpi.name}
      description={`${rule.ruleKey} · v${rule.version}`}
    >
      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={rule.resultType} />
          <span className="rounded-full bg-[#f0f2f4] px-2 py-1 text-xs">
            {rule.calculationType}
          </span>
          <span className="rounded-full bg-[#f0f2f4] px-2 py-1 text-xs">{rule.kpi.inputType}</span>
        </div>
        <section>
          <h3 className="mb-3 text-xs font-semibold tracking-[.08em] text-[#68727e] uppercase">
            Kimlar uchun
          </h3>
          <div className="flex flex-wrap gap-2">
            {rule.kpi.positions.length ? (
              rule.kpi.positions.map((item) => (
                <span key={item.positionId} className="rounded-md border px-2 py-1 text-xs">
                  {item.position.name}
                </span>
              ))
            ) : (
              <span className="text-sm text-[var(--muted)]">Barcha lavozimlar</span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {rule.kpi.branches.map((item) => (
              <span key={item.branchId} className="rounded-md border px-2 py-1 text-xs">
                {item.branch.name}
              </span>
            ))}
          </div>
        </section>
        <section className="rounded-xl border p-4">
          <div className="mb-4 flex items-center gap-2">
            <History className="size-4 text-[#2a7461]" />
            <h3 className="text-sm font-semibold">Yangi versiya yaratish</h3>
          </div>
          <div className="space-y-4">
            <Field label="Qoida nomi">
              <Input name="name" value={form.name} onChange={change} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Min">
                <Input
                  type="number"
                  step="0.01"
                  name="minValue"
                  value={form.minValue}
                  onChange={change}
                />
              </Field>
              <Field label="Max">
                <Input
                  type="number"
                  step="0.01"
                  name="maxValue"
                  value={form.maxValue}
                  onChange={change}
                />
              </Field>
              <Field label="Natija">
                <Select name="resultType" value={form.resultType} onChange={change}>
                  {['BONUS', 'PENALTY', 'NONE', 'WARNING', 'INTERVIEW', 'DISMISSAL_WARNING'].map(
                    (item) => (
                      <option key={item}>{item}</option>
                    ),
                  )}
                </Select>
              </Field>
              <Field label="Summa">
                <Input type="number" name="amount" value={form.amount} onChange={change} />
              </Field>
              <Field label="Rate">
                <Input type="number" step="0.01" name="rate" value={form.rate} onChange={change} />
              </Field>
              <Field label="Yangi versiya boshlanishi">
                <Input
                  type="date"
                  name="effectiveFrom"
                  value={form.effectiveFrom}
                  onChange={change}
                />
              </Field>
            </div>
          </div>
        </section>
        <section className="rounded-xl border border-[#cfe1dc] bg-[#f7fbfa] p-4">
          <div className="mb-4 flex items-center gap-2">
            <FlaskConical className="size-4 text-[#2a7461]" />
            <h3 className="text-sm font-semibold">Qoidani tekshirish</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Test qiymati">
              {rule.kpi.inputType === 'BOOLEAN' ? (
                <Select value={testValue} onChange={(e) => setTestValue(e.target.value)}>
                  <option value="true">Ha</option>
                  <option value="false">Yo‘q</option>
                </Select>
              ) : rule.kpi.inputType === 'SELECT' ? (
                <Select value={testValue} onChange={(e) => setTestValue(e.target.value)}>
                  {(rule.kpi.selectionOptions ?? []).map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </Select>
              ) : (
                <Input
                  type={rule.kpi.inputType === 'DATE' ? 'date' : 'number'}
                  value={testValue}
                  onChange={(e) => setTestValue(e.target.value)}
                />
              )}
            </Field>
            <Field label="Lavozim">
              <Select name="positionCode" value={testContext.positionCode} onChange={changeContext}>
                <option value="">Tanlanmagan</option>
                {rule.kpi.positions.map((item) => (
                  <option key={item.positionId} value={item.position.code}>
                    {item.position.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Guruhlar soni">
              <Input
                type="number"
                min="0"
                name="groupCount"
                value={testContext.groupCount}
                onChange={changeContext}
              />
            </Field>
            <Field label="Ish staji (oy)">
              <Input
                type="number"
                min="0"
                name="tenureMonths"
                value={testContext.tenureMonths}
                onChange={changeContext}
              />
            </Field>
            <Field label="Fiks oylik">
              <Input
                type="number"
                min="0"
                name="fixedSalary"
                value={testContext.fixedSalary}
                onChange={changeContext}
              />
            </Field>
            <Field label="Filial turi">
              <Select name="branchType" value={testContext.branchType} onChange={changeContext}>
                <option value="SMALL">Kichik</option>
                <option value="LARGE">Katta</option>
              </Select>
            </Field>
            <Field label="Filial o‘quvchilari">
              <Input
                type="number"
                min="0"
                name="studentCount"
                value={testContext.studentCount}
                onChange={changeContext}
              />
            </Field>
            <div className="flex items-end sm:col-span-2">
              <Button variant="secondary" onClick={test} className="w-full">
                Hisoblash
              </Button>
            </div>
          </div>
          {preview ? (
            <div className="mt-4 rounded-lg bg-white p-4 ring-1 ring-[#dce7e3]">
              <p className="text-xs text-[var(--muted)]">{preview.explanation}</p>
              <div className="mt-2 flex items-center justify-between">
                <StatusBadge status={preview.resultType} />
                <p
                  className={`font-semibold ${preview.resultType === 'PENALTY' ? 'text-[#b43e3e]' : 'text-[#26705d]'}`}
                >
                  {preview.resultType === 'PENALTY' ? '−' : '+'}
                  {formatMoney(preview.amount)}
                </p>
              </div>
            </div>
          ) : null}
        </section>
        {error ? (
          <p className="rounded-lg bg-[#fff2f2] p-3 text-sm text-[#a52e2e]">{error}</p>
        ) : null}
        <div className="flex justify-end gap-2 border-t pt-5">
          <Button variant="secondary" onClick={onClose}>
            Yopish
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? 'Saqlanmoqda…' : 'Yangi versiya saqlash'}
          </Button>
        </div>
      </div>
    </DrawerContent>
  );
}
function Field({ label, children }) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      {children}
    </div>
  );
}
