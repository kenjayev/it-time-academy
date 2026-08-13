'use client';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/utils';
import { Button } from '../ui/button';
import { DrawerContent } from '../ui/drawer';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';
import { StatusBadge } from '../ui/status-badge';

const steps = ['Asosiy ma’lumot', 'Kimlar uchun', 'Input', 'Formula', 'Natija', 'Amal qilish'];
const today = new Date().toISOString().slice(0, 10);

export function RuleBuilder({ positions, branches, onClose, onSaved }) {
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    code: '',
    category: 'KPI',
    description: '',
    positionIds: [],
    branchIds: [],
    inputType: 'PERCENTAGE',
    unit: '%',
    calculationType: 'RANGE',
    minValue: 0,
    maxValue: 100,
    resultType: 'BONUS',
    amountType: 'FIXED',
    amount: 500000,
    rate: 0,
    priority: 10,
    effectiveFrom: today,
    effectiveTo: '',
    conditionField: '',
    conditionOperator: 'GTE',
    conditionValue: '',
    testValue: 87,
  });
  const change = (event) =>
    setForm((value) => ({ ...value, [event.target.name]: event.target.value }));
  const toggle = (key, id) =>
    setForm((value) => ({
      ...value,
      [key]: value[key].includes(id)
        ? value[key].filter((item) => item !== id)
        : [...value[key], id],
    }));
  const preview = useMemo(() => {
    const value = Number(form.testValue);
    const min = form.minValue === '' ? -Infinity : Number(form.minValue);
    const max = form.maxValue === '' ? Infinity : Number(form.maxValue);
    const matched = value >= min && value <= max;
    let amount = Number(form.amount || 0);
    if (form.calculationType === 'PER_UNIT') amount *= value;
    if (form.calculationType === 'PERCENTAGE_OF_SALARY')
      amount = (5000000 * Number(form.rate || 0)) / 100;
    if (form.calculationType === 'PERCENTAGE_OF_DAILY_SALARY')
      amount = ((5000000 / 26) * Number(form.rate || 0)) / 100;
    return { matched, amount };
  }, [form]);
  async function save() {
    setSaving(true);
    setError('');
    const conditions = form.conditionField
      ? {
          field: form.conditionField,
          operator: form.conditionOperator,
          value:
            Number.isNaN(Number(form.conditionValue)) || form.conditionValue === ''
              ? form.conditionValue
              : Number(form.conditionValue),
        }
      : {};
    const rule = {
      name: `${form.name} qoidasi`,
      calculationType: form.calculationType,
      minValue: form.minValue === '' ? null : Number(form.minValue),
      maxValue: form.maxValue === '' ? null : Number(form.maxValue),
      resultType: form.resultType,
      amountType: form.amountType,
      amount: Number(form.amount || 0),
      rate: Number(form.rate || 0),
      unit: form.unit || null,
      priority: Number(form.priority),
      conditions,
      effectiveFrom: form.effectiveFrom,
      effectiveTo: form.effectiveTo || null,
      exclusiveGroup: ['RANGE', 'TIERED', 'TENURE', 'DATE_DEADLINE'].includes(form.calculationType)
        ? `${form.code}_TIERS`
        : null,
    };
    try {
      await api('/kpis', {
        method: 'POST',
        body: JSON.stringify({
          name: form.name,
          code: form.code,
          category: form.category,
          description: form.description || null,
          inputType: form.inputType,
          unit: form.unit || null,
          positionIds: form.positionIds,
          branchIds: form.branchIds,
          rules: [rule],
        }),
      });
      toast.success('Yangi KPI va qoida yaratildi.');
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <DrawerContent
      className="max-w-3xl"
      title="Yangi KPI / bonus qoidasi"
      description={`${step + 1}/6 · ${steps[step]}`}
    >
      <div className="border-b px-6 py-3">
        <div className="grid grid-cols-6 gap-2">
          {steps.map((label, index) => (
            <button key={label} onClick={() => setStep(index)} className="group text-left">
              <span
                className={`mb-1 block h-1 rounded-full ${index <= step ? 'bg-[#2a7864]' : 'bg-[#e5e8eb]'}`}
              />
              <span
                className={`hidden text-[10px] xl:block ${index === step ? 'font-semibold text-[#245f50]' : 'text-[#9299a3]'}`}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="min-h-[430px] p-6">
        {step === 0 ? (
          <div className="space-y-4">
            <Field label="Nomi">
              <Input
                name="name"
                value={form.name}
                onChange={change}
                placeholder="Masalan: FaceID"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Code">
                <Input
                  name="code"
                  value={form.code}
                  onChange={change}
                  className="uppercase"
                  placeholder="FACE_ID"
                />
              </Field>
              <Field label="Kategoriya">
                <Select name="category" value={form.category} onChange={change}>
                  {[
                    'KPI',
                    'BONUS',
                    'PENALTY',
                    'ALLOWANCE',
                    'COMMISSION',
                    'REWARD',
                    'DEDUCTION',
                  ].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field label="Tavsif">
              <textarea
                name="description"
                value={form.description}
                onChange={change}
                className="min-h-28 w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 focus:ring-[#d8ebe6]"
              />
            </Field>
          </div>
        ) : null}
        {step === 1 ? (
          <div className="space-y-6">
            <ChoiceGroup
              title="Lavozimlar"
              items={positions}
              selected={form.positionIds}
              onToggle={(id) => toggle('positionIds', id)}
            />
            <ChoiceGroup
              title="Filiallar (tanlanmasa — barchasi)"
              items={branches}
              selected={form.branchIds}
              onToggle={(id) => toggle('branchIds', id)}
            />
            <p className="rounded-lg bg-[#f4f7f6] p-3 text-xs text-[#5f6c68]">
              Alohida xodimga biriktirish API va data modelda tayyor; birinchi MVP UI’da
              lavozim/filial oqimi asosiy.
            </p>
          </div>
        ) : null}
        {step === 2 ? (
          <div className="space-y-4">
            <Field label="Input turi">
              <Select name="inputType" value={form.inputType} onChange={change}>
                {['PERCENTAGE', 'COUNT', 'MONEY', 'HOURS', 'DAYS', 'BOOLEAN', 'DATE', 'SELECT'].map(
                  (item) => (
                    <option key={item}>{item}</option>
                  ),
                )}
              </Select>
            </Field>
            <Field label="Birlik">
              <Input
                name="unit"
                value={form.unit}
                onChange={change}
                placeholder="%, soat, o‘quvchi…"
              />
            </Field>
            <div className="rounded-lg border bg-[#fafbfc] p-4 text-sm text-[#616b77]">
              Grid inputi tanlangan turga qarab avtomatik ravishda foiz, son, pul, checkbox, sana
              yoki select bo‘ladi.
            </div>
          </div>
        ) : null}
        {step === 3 ? (
          <div className="space-y-4">
            <Field label="Hisoblash turi">
              <Select name="calculationType" value={form.calculationType} onChange={change}>
                {[
                  'FIXED',
                  'PER_UNIT',
                  'RANGE',
                  'PERCENTAGE',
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
            </div>
            <div className="rounded-xl border p-4">
              <p className="mb-3 text-xs font-semibold text-[#65707c] uppercase">
                Structured condition (ixtiyoriy)
              </p>
              <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr_1fr]">
                <Input
                  name="conditionField"
                  value={form.conditionField}
                  onChange={change}
                  placeholder="employee.groupCount"
                />
                <Select name="conditionOperator" value={form.conditionOperator} onChange={change}>
                  {['EQ', 'NE', 'GT', 'GTE', 'LT', 'LTE', 'IN', 'BETWEEN'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </Select>
                <Input
                  name="conditionValue"
                  value={form.conditionValue}
                  onChange={change}
                  placeholder="4"
                />
              </div>
            </div>
          </div>
        ) : null}
        {step === 4 ? (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Natija">
                <Select name="resultType" value={form.resultType} onChange={change}>
                  {['BONUS', 'PENALTY', 'NONE', 'WARNING', 'INTERVIEW', 'DISMISSAL_WARNING'].map(
                    (item) => (
                      <option key={item}>{item}</option>
                    ),
                  )}
                </Select>
              </Field>
              <Field label="Summa turi">
                <Select name="amountType" value={form.amountType} onChange={change}>
                  {['FIXED', 'PER_UNIT', 'RATE'].map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Summa">
                <Input
                  type="number"
                  min="0"
                  step="1000"
                  name="amount"
                  value={form.amount}
                  onChange={change}
                />
              </Field>
              <Field label="Foiz / rate">
                <Input type="number" step="0.01" name="rate" value={form.rate} onChange={change} />
              </Field>
            </div>
            <div className="rounded-xl border border-[#cae0d9] bg-[#f5faf8] p-5">
              <p className="text-xs font-semibold tracking-[.08em] text-[#377262] uppercase">
                Jonli preview
              </p>
              <div className="mt-4 flex items-end gap-4">
                <Field label="Qiymat">
                  <Input
                    type="number"
                    name="testValue"
                    value={form.testValue}
                    onChange={change}
                    className="w-36"
                  />
                </Field>
                <div className="pb-2">
                  {preview.matched ? (
                    <>
                      <StatusBadge status={form.resultType} />
                      <p
                        className={`mt-2 text-lg font-semibold ${form.resultType === 'PENALTY' ? 'text-[#b43e3e]' : 'text-[#26705d]'}`}
                      >
                        {form.resultType === 'PENALTY' ? '−' : '+'}
                        {formatMoney(preview.amount)}
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-[var(--muted)]">Qiymat intervalga kirmaydi</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : null}
        {step === 5 ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Boshlanish">
                <Input
                  required
                  type="date"
                  name="effectiveFrom"
                  value={form.effectiveFrom}
                  onChange={change}
                />
              </Field>
              <Field label="Tugash (ixtiyoriy)">
                <Input type="date" name="effectiveTo" value={form.effectiveTo} onChange={change} />
              </Field>
            </div>
            <Field label="Prioritet">
              <Input type="number" name="priority" value={form.priority} onChange={change} />
            </Field>
            <div className="rounded-lg bg-[#fff8e8] p-4 text-sm text-[#77571c]">
              Qoida keyin o‘zgartirilsa eski versiya yopilib, yangi versiya yaratiladi. Oldingi
              payroll snapshotlari o‘zgarmaydi.
            </div>
          </div>
        ) : null}
        {error ? (
          <p className="mt-5 rounded-lg bg-[#fff2f2] p-3 text-sm text-[#a52e2e]">{error}</p>
        ) : null}
      </div>
      <div className="sticky bottom-0 flex items-center justify-between border-t bg-white px-6 py-4">
        <Button variant="secondary" onClick={() => (step ? setStep(step - 1) : onClose())}>
          <ChevronLeft className="size-4" />
          {step ? 'Orqaga' : 'Bekor qilish'}
        </Button>
        {step < steps.length - 1 ? (
          <Button
            onClick={() => setStep(step + 1)}
            disabled={step === 0 && (!form.name || !form.code)}
          >
            Keyingi
            <ChevronRight className="size-4" />
          </Button>
        ) : (
          <Button onClick={save} disabled={saving}>
            <Check className="size-4" />
            {saving ? 'Saqlanmoqda…' : 'Qoida yaratish'}
          </Button>
        )}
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
function ChoiceGroup({ title, items, selected, onToggle }) {
  return (
    <div>
      <p className="mb-3 text-sm font-medium">{title}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <label
            key={item.id}
            className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm hover:bg-[#fafbfc]"
          >
            <input
              type="checkbox"
              checked={selected.includes(item.id)}
              onChange={() => onToggle(item.id)}
              className="accent-[#1f6f5c]"
            />
            <span>{item.name}</span>
          </label>
        ))}
      </div>
    </div>
  );
}
