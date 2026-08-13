'use client';
import { useState } from 'react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { Button } from '../ui/button';
import { DrawerContent } from '../ui/drawer';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';

export function BranchForm({ branch, onSaved, onClose }) {
  const [form, setForm] = useState(() => ({
    name: '',
    code: '',
    address: '',
    phone: '',
    type: 'SMALL',
    studentCount: 0,
    status: 'ACTIVE',
    ...(branch ?? {}),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const change = (event) =>
    setForm((value) => ({ ...value, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api(branch ? `/branches/${branch.id}` : '/branches', {
        method: branch ? 'PATCH' : 'POST',
        body: JSON.stringify({ ...form, studentCount: Number(form.studentCount) }),
      });
      toast.success(branch ? 'Filial yangilandi.' : 'Filial yaratildi.');
      onSaved();
      onClose();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  async function remove() {
    if (!window.confirm('Filialni o‘chirishni tasdiqlaysizmi?')) return;
    setSaving(true);
    setError('');
    try {
      await api(`/branches/${branch.id}`, { method: 'DELETE' });
      toast.success('Filial o‘chirildi.');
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
      title={branch ? 'Filialni tahrirlash' : 'Yangi filial'}
      description="Filialning asosiy ma’lumotlari va faoliyat holati."
    >
      <form onSubmit={submit} className="space-y-6 p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Nomi</Label>
            <Input required name="name" value={form.name} onChange={change} />
          </div>
          <div className="space-y-2">
            <Label>Kod</Label>
            <Input required name="code" value={form.code} onChange={change} className="uppercase" />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Manzil</Label>
          <Input name="address" value={form.address ?? ''} onChange={change} />
        </div>
        <div className="space-y-2">
          <Label>Telefon</Label>
          <Input name="phone" value={form.phone ?? ''} onChange={change} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Filial turi</Label>
            <Select name="type" value={form.type ?? 'SMALL'} onChange={change}>
              <option value="SMALL">Kichik filial</option>
              <option value="LARGE">Katta filial</option>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>O‘quvchilar soni</Label>
            <Input
              type="number"
              min="0"
              name="studentCount"
              value={form.studentCount}
              onChange={change}
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label>Holat</Label>
          <Select name="status" value={form.status} onChange={change}>
            <option value="ACTIVE">Faol</option>
            <option value="INACTIVE">Nofaol</option>
          </Select>
        </div>
        {error ? (
          <p className="rounded-lg bg-[#fff2f2] p-3 text-sm text-[#a52e2e]">{error}</p>
        ) : null}
        <div className="sticky bottom-0 flex items-center gap-2 border-t bg-white pt-5">
          {branch ? (
            <Button type="button" variant="danger" onClick={remove} disabled={saving}>
              O‘chirish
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
