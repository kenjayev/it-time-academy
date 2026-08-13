'use client';
import { Check, LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { formatMoney } from '@/lib/utils';

export function KpiCell({ employee, kpi, period, result, onSaved }) {
  const locked = ['APPROVED', 'PAID', 'CLOSED'].includes(period.status);
  const initial =
    result?.inputValue ?? result?.inputData?.value ?? (kpi.inputType === 'BOOLEAN' ? false : '');
  const [value, setValue] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(
    result ? { resultType: result.resultType, amount: result.calculatedAmount } : null,
  );
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  function update(next) {
    if (locked) return;
    setValue(next);
    setDirty(true);
    setPreview(null);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      if (next === '') return;
      try {
        const payload = await api('/compensation/preview', {
          method: 'POST',
          body: JSON.stringify({
            kpiId: kpi.id,
            employeeId: employee.id,
            inputValue: next,
            period: { year: period.year, month: period.month },
          }),
        });
        setPreview(payload.data);
      } catch {
        setPreview(null);
      }
    }, 350);
  }
  async function save() {
    if (locked || !dirty || value === '') return;
    setSaving(true);
    try {
      const payload = await api('/kpis/results', {
        method: 'PUT',
        body: JSON.stringify({
          employeeId: employee.id,
          kpiId: kpi.id,
          payrollPeriodId: period.id,
          inputValue: value,
          inputData: kpi.inputType === 'SELECT' ? { value } : null,
        }),
      });
      setDirty(false);
      setPreview({ resultType: payload.data.resultType, amount: payload.data.calculatedAmount });
      onSaved?.(payload.data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }
  function keyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      save().then(() => {
        const cells = [...document.querySelectorAll('[data-grid-cell]')];
        const next = cells[cells.indexOf(event.currentTarget) + 1];
        next?.focus();
      });
    }
  }
  const common = {
    'data-grid-cell': true,
    'aria-label': `${employee.firstName} — ${kpi.name}`,
    onKeyDown: keyDown,
    onBlur: () => {},
    disabled: saving || locked,
    title: locked ? 'Tasdiqlangan yoki yopilgan davr tahrirlanmaydi' : undefined,
  };
  let input;
  if (kpi.inputType === 'BOOLEAN')
    input = (
      <input
        {...common}
        type="checkbox"
        checked={Boolean(value)}
        onChange={(e) => update(e.target.checked)}
        className="size-4 accent-[#1f6f5c]"
      />
    );
  else if (kpi.inputType === 'SELECT')
    input = (
      <select
        {...common}
        value={value}
        onChange={(e) => update(e.target.value)}
        className="h-8 w-full min-w-28 rounded border bg-white px-2 text-xs outline-none focus:ring-2 focus:ring-[#bcdcd3]"
      >
        <option value="">Tanlang</option>
        {(kpi.selectionOptions ?? []).map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    );
  else
    input = (
      <input
        {...common}
        type={kpi.inputType === 'DATE' ? 'date' : 'number'}
        min={kpi.inputType === 'PERCENTAGE' ? 0 : undefined}
        max={kpi.inputType === 'PERCENTAGE' ? 100 : undefined}
        step={kpi.inputType === 'PERCENTAGE' ? '0.1' : '1'}
        value={value}
        onChange={(e) => update(e.target.value)}
        className="h-8 w-full min-w-24 rounded border bg-white px-2 text-right text-xs outline-none focus:border-[#6da692] focus:ring-2 focus:ring-[#d6ebe4]"
      />
    );
  return (
    <div
      className={`relative flex min-h-12 flex-col justify-center px-2 py-1 ${dirty ? 'bg-[#fff9e9]' : ''}`}
    >
      <div className="flex items-center gap-1">
        {input}
        {saving ? (
          <LoaderCircle className="size-3 animate-spin text-[#6e7783]" />
        ) : dirty ? (
          <button
            onClick={save}
            title="Saqlash"
            className="rounded p-1 text-[#a36c15] hover:bg-[#fff0c9]"
          >
            <Check className="size-3" />
          </button>
        ) : null}
      </div>
      {preview ? (
        <p
          className={`mt-0.5 text-right text-[10px] font-semibold ${preview.resultType === 'PENALTY' ? 'text-[#b43e3e]' : preview.resultType === 'BONUS' ? 'text-[#27725f]' : 'text-[#858d98]'}`}
        >
          {preview.resultType === 'PENALTY' ? '−' : preview.resultType === 'BONUS' ? '+' : ''}
          {preview.amount ? formatMoney(preview.amount) : preview.resultType}
        </p>
      ) : null}
    </div>
  );
}
