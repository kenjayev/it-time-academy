'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '../ui/button';
import { DrawerContent } from '../ui/drawer';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';

export function EmployeeForm({ employee, branches, positions, onSaved, onClose }) {
  const [form, setForm] = useState({
    firstName: employee?.firstName ?? '',
    lastName: employee?.lastName ?? '',
    middleName: employee?.middleName ?? '',
    pinfl: employee?.pinfl ?? '',
    primaryPhone: employee?.primaryPhone ?? '',
    secondaryPhone: employee?.secondaryPhone ?? '',
    relativePhone: employee?.relativePhone ?? '',
    email: employee?.email ?? '',
    birthDate: employee?.birthDate?.slice(0, 10) ?? '',
    gender: employee?.gender ?? '',
    branchId: employee?.branchId ?? branches[0]?.id ?? '',
    positionId: employee?.positionId ?? positions[0]?.id ?? '',
    hireDate: employee?.hireDate?.slice(0, 10) ?? new Date().toISOString().slice(0, 10),
    status: employee?.status ?? 'ACTIVE',
    fixedSalary: Number(employee?.fixedSalary ?? 0),
    salaryEffectiveFrom: new Date().toISOString().slice(0, 10),
    salaryReason: '',
    rating: Number(employee?.rating ?? 0),
    notes: employee?.notes ?? '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (e) => setForm((value) => ({ ...value, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...form,
        fixedSalary: Number(form.fixedSalary),
        rating: Number(form.rating),
        birthDate: form.birthDate || null,
        gender: form.gender || null,
        email: form.email || null,
      };
      await api(employee ? `/employees/${employee.id}` : '/employees', {
        method: employee ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
      });
      toast.success(employee ? 'Xodim ma’lumotlari yangilandi.' : 'Yangi xodim yaratildi.');
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  async function remove() {
    if (!window.confirm('Xodimni bo‘shatilgan holatiga o‘tkazishni tasdiqlaysizmi?')) return;
    setSaving(true);
    setError('');
    try {
      await api(`/employees/${employee.id}`, { method: 'DELETE' });
      toast.success('Xodim bo‘shatilgan holatiga o‘tkazildi.');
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
      className="max-w-2xl"
      title={employee ? 'Xodimni tahrirlash' : 'Yangi xodim'}
      description="Shaxsiy, ish va kompensatsiya ma’lumotlarini kiriting."
    >
      <form onSubmit={submit} className="space-y-7 p-6">
        <Section title="Shaxsiy ma’lumotlar">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ism">
              <Input required name="firstName" value={form.firstName} onChange={change} />
            </Field>
            <Field label="Familiya">
              <Input required name="lastName" value={form.lastName} onChange={change} />
            </Field>
            <Field label="Otasining ismi">
              <Input name="middleName" value={form.middleName} onChange={change} />
            </Field>
            <Field label="JShShIR">
              <Input
                required
                inputMode="numeric"
                maxLength={14}
                name="pinfl"
                value={form.pinfl}
                onChange={change}
              />
            </Field>
            <Field label="Tug‘ilgan sana">
              <Input type="date" name="birthDate" value={form.birthDate} onChange={change} />
            </Field>
            <Field label="Jinsi">
              <Select name="gender" value={form.gender} onChange={change}>
                <option value="">Tanlanmagan</option>
                <option value="MALE">Erkak</option>
                <option value="FEMALE">Ayol</option>
                <option value="OTHER">Boshqa</option>
              </Select>
            </Field>
          </div>
        </Section>
        <Section title="Aloqa">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Asosiy telefon">
              <Input required name="primaryPhone" value={form.primaryPhone} onChange={change} />
            </Field>
            <Field label="Qo‘shimcha telefon">
              <Input name="secondaryPhone" value={form.secondaryPhone} onChange={change} />
            </Field>
            <Field label="Yaqin qarindosh telefoni">
              <Input name="relativePhone" value={form.relativePhone} onChange={change} />
            </Field>
            <Field label="Email">
              <Input type="email" name="email" value={form.email} onChange={change} />
            </Field>
          </div>
        </Section>
        <Section title="Ish ma’lumotlari">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Filial">
              <Select required name="branchId" value={form.branchId} onChange={change}>
                {branches.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Lavozim">
              <Select required name="positionId" value={form.positionId} onChange={change}>
                {positions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Ishga kirgan sana">
              <Input required type="date" name="hireDate" value={form.hireDate} onChange={change} />
            </Field>
            <Field label="Holat">
              <Select name="status" value={form.status} onChange={change}>
                <option value="ACTIVE">Faol</option>
                <option value="ON_LEAVE">Ta’tilda</option>
                <option value="DISMISSED">Bo‘shatilgan</option>
              </Select>
            </Field>
          </div>
        </Section>
        <Section title="Kompensatsiya">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fiks oylik">
              <Input
                required
                type="number"
                min="0"
                step="1000"
                name="fixedSalary"
                value={form.fixedSalary}
                onChange={change}
              />
            </Field>
            <Field label="Reyting (0–100)">
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                name="rating"
                value={form.rating}
                onChange={change}
              />
            </Field>
            {employee ? (
              <>
                <Field label="Yangi oylik kuchga kiradigan sana">
                  <Input
                    type="date"
                    name="salaryEffectiveFrom"
                    value={form.salaryEffectiveFrom}
                    onChange={change}
                  />
                </Field>
                <Field label="Oylik o‘zgarishi sababi">
                  <Input
                    name="salaryReason"
                    value={form.salaryReason}
                    onChange={change}
                    placeholder="Masalan: 3 oylik review"
                  />
                </Field>
              </>
            ) : null}
          </div>
        </Section>
        <Field label="Izoh">
          <textarea
            name="notes"
            value={form.notes}
            onChange={change}
            className="min-h-24 w-full rounded-lg border p-3 text-sm outline-none focus:ring-2 focus:ring-[#d8ebe6]"
          />
        </Field>
        {error ? (
          <p className="rounded-lg bg-[#fff2f2] p-3 text-sm text-[#a52e2e]">{error}</p>
        ) : null}
        <div className="sticky bottom-0 flex items-center gap-2 border-t bg-white pt-5">
          {employee ? (
            <Button type="button" variant="danger" onClick={remove} disabled={saving}>
              Bo‘shatish
            </Button>
          ) : null}
          <div className="ml-auto flex gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Saqlash'}</Button>
          </div>
        </div>
      </form>
    </DrawerContent>
  );
}
function Section({ title, children }) {
  return (
    <section>
      <h3 className="mb-4 border-b pb-2 text-xs font-semibold tracking-[.08em] text-[#64707c] uppercase">
        {title}
      </h3>
      {children}
    </section>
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
