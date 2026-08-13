'use client';
import { Plus, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/ui/page-header';
import { PageLoading } from '@/components/ui/page-loading';
import { Select } from '@/components/ui/select';
import { StatusBadge } from '@/components/ui/status-badge';
import { useApi } from '@/hooks/use-api';
import { api } from '@/lib/api';
import { fullName } from '@/lib/utils';

export default function UsersPage() {
  const users = useApi('/users', { initialData: [] });
  const roles = useApi('/users/roles', { initialData: [] });
  const branches = useApi('/branches', { initialData: [] });
  const employees = useApi('/employees?limit=100', { initialData: [] });
  const [open, setOpen] = useState(false);
  if (users.loading || roles.loading || branches.loading || employees.loading)
    return <PageLoading />;
  if (users.error) return <ErrorState error={users.error} onRetry={users.refresh} />;
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tizim"
        title="Foydalanuvchilar"
        description="Role xavfsizlik uchun, lavozim biznes logikasi uchun alohida saqlanadi."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" />
            Foydalanuvchi
          </Button>
        }
      />
      <div className="data-scrollbar overflow-x-auto rounded-xl border bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="bg-[#fafbfc] text-xs text-[#707985]">
            <tr>
              <th className="px-5 py-3">Foydalanuvchi</th>
              <th className="px-5 py-3">Role</th>
              <th className="px-5 py-3">Filial</th>
              <th className="px-5 py-3">Xodim profili</th>
              <th className="px-5 py-3">Oxirgi kirish</th>
              <th className="px-5 py-3">Holat</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {users.data.map((user) => (
              <tr key={user.id}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={user.name} />
                    <div>
                      <p className="font-medium">{user.name}</p>
                      <p className="text-xs text-[var(--muted)]">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-4 text-[#2b725f]" />
                    {user.role.name}
                  </span>
                </td>
                <td className="px-5 py-3">{user.branch?.name ?? 'Barcha filiallar'}</td>
                <td className="px-5 py-3">
                  {user.employee ? `${user.employee.firstName} ${user.employee.lastName}` : '—'}
                </td>
                <td className="px-5 py-3 text-[#68727e]">
                  {user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString('uz-UZ') : '—'}
                </td>
                <td className="px-5 py-3">
                  <StatusBadge status={user.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Drawer open={open} onOpenChange={setOpen}>
        {open ? (
          <UserForm
            roles={roles.data}
            branches={branches.data}
            employees={employees.data}
            onSaved={users.refresh}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </Drawer>
    </div>
  );
}
function UserForm({ roles, branches, employees, onSaved, onClose }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    roleId: roles[0]?.id ?? '',
    branchId: '',
    employeeId: '',
  });
  const [saving, setSaving] = useState(false);
  const change = (e) => setForm((value) => ({ ...value, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/users', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          branchId: form.branchId || null,
          employeeId: form.employeeId || null,
        }),
      });
      toast.success('Foydalanuvchi yaratildi.');
      onSaved();
      onClose();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <DrawerContent
      title="Yangi foydalanuvchi"
      description="Role va branch scope server authorizationda ishlaydi."
    >
      <form onSubmit={submit} className="space-y-4 p-6">
        <Field label="Ism">
          <Input required name="name" value={form.name} onChange={change} />
        </Field>
        <Field label="Email">
          <Input required type="email" name="email" value={form.email} onChange={change} />
        </Field>
        <Field label="Parol">
          <Input
            required
            type="password"
            minLength={8}
            name="password"
            value={form.password}
            onChange={change}
          />
        </Field>
        <Field label="Role">
          <Select name="roleId" value={form.roleId} onChange={change}>
            {roles.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Filial scope">
          <Select name="branchId" value={form.branchId} onChange={change}>
            <option value="">Barcha filiallar (faqat Super Admin)</option>
            {branches.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Xodim profili (ixtiyoriy)">
          <Select name="employeeId" value={form.employeeId} onChange={change}>
            <option value="">Biriktirilmagan</option>
            {employees.map((item) => (
              <option key={item.id} value={item.id}>
                {fullName(item)}
              </option>
            ))}
          </Select>
        </Field>
        <div className="flex justify-end gap-2 border-t pt-5">
          <Button type="button" variant="secondary" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button disabled={saving}>{saving ? 'Saqlanmoqda…' : 'Yaratish'}</Button>
        </div>
      </form>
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
