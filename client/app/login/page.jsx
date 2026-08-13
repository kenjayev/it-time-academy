'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, LockKeyhole } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';

const schema = z.object({
  email: z.email('Email manzilini to‘g‘ri kiriting.'),
  password: z.string().min(6, 'Parol kamida 6 ta belgidan iborat.'),
});

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: 'admin@ittime.uz', password: 'Admin123!' },
  });
  async function onSubmit(values) {
    setServerError('');
    try {
      await api('/auth/login', { method: 'POST', body: JSON.stringify(values) });
      toast.success('Tizimga muvaffaqiyatli kirdingiz.');
      router.push('/dashboard');
      router.refresh();
    } catch (error) {
      setServerError(error.message);
    }
  }
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1fr_520px]">
      <section className="relative hidden overflow-hidden bg-[#173e36] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(255,255,255,.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.08)_1px,transparent_1px)] [background-size:48px_48px]" />
        <div className="relative flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-white text-sm font-black text-[#173e36]">
            IT
          </div>
          <div>
            <p className="text-sm font-semibold tracking-[.18em]">IT TIME</p>
            <p className="text-xs text-white/65">ACADEMY ERP</p>
          </div>
        </div>
        <div className="relative max-w-xl">
          <p className="mb-5 text-sm font-medium text-[#a9d9cc]">YAGONA BOSHQARUV TIZIMI</p>
          <h1 className="text-4xl leading-tight font-semibold tracking-[-.03em]">
            Xodimlar, KPI va oyliklar — barchasi bir joyda.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-7 text-white/65">
            Filiallar bo‘yicha aniq nazorat, shaffof hisob-kitob va har bir o‘zgarish uchun tarix.
          </p>
        </div>
        <p className="relative text-xs text-white/45">© 2026 IT Time Academy</p>
      </section>
      <section className="flex items-center justify-center bg-[#fafbfc] px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex size-11 items-center justify-center rounded-xl border bg-white lg:hidden">
            <LockKeyhole className="size-5 text-[#256f5d]" />
          </div>
          <p className="text-sm font-medium text-[#24715e]">Xush kelibsiz</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-[-.02em]">Hisobingizga kiring</h2>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Ishni davom ettirish uchun korporativ ma’lumotlaringizni kiriting.
          </p>
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" {...register('email')} />
              {errors.email ? (
                <p className="text-xs text-[var(--danger)]">{errors.email.message}</p>
              ) : null}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Parol</Label>
                <span className="text-xs text-[#7b8491]">Administratorga murojaat qiling</span>
              </div>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
              />
              {errors.password ? (
                <p className="text-xs text-[var(--danger)]">{errors.password.message}</p>
              ) : null}
            </div>
            {serverError ? (
              <div className="rounded-lg border border-[#edcaca] bg-[#fff5f5] px-3 py-2.5 text-sm text-[#a52e2e]">
                {serverError}
              </div>
            ) : null}
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Kirilmoqda…' : 'Tizimga kirish'}
              {!isSubmitting ? <ArrowRight className="size-4" /> : null}
            </Button>
          </form>
          <div className="mt-8 rounded-lg border bg-white px-4 py-3 text-xs leading-5 text-[#6e7784]">
            Demo: <span className="font-medium text-[#343a43]">admin@ittime.uz</span> /{' '}
            <span className="font-medium text-[#343a43]">Admin123!</span>
          </div>
        </div>
      </section>
    </main>
  );
}
