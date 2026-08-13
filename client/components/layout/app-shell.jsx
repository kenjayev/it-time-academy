'use client';

import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  Calculator,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Coins,
  FileClock,
  Gauge,
  LogOut,
  Menu,
  PanelLeft,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  UserRoundCog,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Avatar } from '../ui/avatar';
import { Button } from '../ui/button';
import { Skeleton } from '../ui/skeleton';

const groups = [
  { label: null, links: [{ label: 'Dashboard', href: '/dashboard', icon: Gauge }] },
  {
    label: 'TASHKILOT',
    links: [
      { label: 'Filiallar', href: '/branches', icon: Building2 },
      { label: 'Xodimlar', href: '/employees', icon: Users },
      { label: 'Lavozimlar', href: '/positions', icon: BriefcaseBusiness },
    ],
  },
  {
    label: 'MOLIYA VA KPI',
    links: [
      { label: 'KPI va bonuslar', href: '/compensation-rules', icon: SlidersHorizontal },
      { label: 'KPI natijalari', href: '/kpi-results', icon: ClipboardList },
      { label: 'Bonus / Jarimalar', href: '/adjustments', icon: Coins },
      { label: 'Oyliklar', href: '/payroll', icon: Calculator },
    ],
  },
  {
    label: 'TIZIM',
    links: [
      { label: 'Foydalanuvchilar', href: '/users', icon: UserRoundCog },
      { label: 'Audit', href: '/audit', icon: FileClock },
      { label: 'Sozlamalar', href: '/settings', icon: Settings },
    ],
  },
];

function Sidebar({ collapsed, onCollapse, mobile, onClose, user }) {
  const pathname = usePathname();
  return (
    <aside
      className={cn(
        'flex h-full flex-col border-r bg-[#fbfcfd] transition-[width] duration-200',
        collapsed && !mobile ? 'w-[76px]' : 'w-[252px]',
      )}
    >
      <div className="flex h-16 items-center justify-between border-b px-4">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#1f6f5c] text-xs font-black text-white">
            IT
          </span>
          {!collapsed || mobile ? (
            <span className="min-w-0">
              <span className="block truncate text-xs font-bold tracking-[.15em]">IT TIME</span>
              <span className="block truncate text-[10px] tracking-[.12em] text-[#89919d]">
                ACADEMY ERP
              </span>
            </span>
          ) : null}
        </Link>
        {mobile ? (
          <button onClick={onClose} className="rounded-md p-2 hover:bg-[#eef1f4]">
            <X className="size-4" />
          </button>
        ) : null}
      </div>
      <nav className="data-scrollbar flex-1 overflow-y-auto px-3 py-4">
        {groups.map((group, index) => (
          <div key={index} className="mb-5">
            {group.label && (!collapsed || mobile) ? (
              <p className="mb-2 px-3 text-[10px] font-semibold tracking-[.13em] text-[#9aa1ac]">
                {group.label}
              </p>
            ) : null}
            <div className="space-y-1">
              {group.links.map((link) => {
                const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onClose}
                    title={collapsed && !mobile ? link.label : undefined}
                    className={cn(
                      'flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition',
                      active
                        ? 'bg-[#e7f0ed] text-[#1d5f50]'
                        : 'text-[#5e6875] hover:bg-[#f0f2f4] hover:text-[#22262b]',
                      collapsed && !mobile && 'justify-center px-0',
                    )}
                  >
                    <Icon className="size-[17px] shrink-0" />
                    {!collapsed || mobile ? <span>{link.label}</span> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t p-3">
        {!collapsed || mobile ? (
          <div className="mb-2 flex items-center gap-3 rounded-lg px-2 py-2">
            <Avatar name={user?.name} />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{user?.name}</p>
              <p className="truncate text-[11px] text-[#858d99]">{user?.role?.name}</p>
            </div>
          </div>
        ) : null}
        {!mobile ? (
          <button
            onClick={onCollapse}
            className="flex w-full items-center justify-center rounded-lg py-2 text-[#747d89] hover:bg-[#f0f2f4]"
            aria-label="Sidebarni yig‘ish"
          >
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        ) : null}
      </div>
    </aside>
  );
}

export function AppShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(null);
  useEffect(() => {
    api('/auth/me')
      .then((payload) => setUser(payload.data))
      .catch(() => router.replace('/login'));
  }, [router]);
  async function logout() {
    await api('/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }
  const current = groups
    .flatMap((g) => g.links)
    .find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  if (!user)
    return (
      <div className="flex min-h-screen">
        <div className="hidden w-[252px] border-r bg-white p-4 md:block">
          <Skeleton className="h-10 w-40" />
          <div className="mt-10 space-y-3">
            {Array.from({ length: 9 }).map((_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        </div>
        <main className="flex-1 p-8">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="mt-8 h-[500px] w-full" />
        </main>
      </div>
    );
  return (
    <div className="flex min-h-screen">
      <div className="fixed inset-y-0 left-0 z-40 hidden md:block">
        <Sidebar
          collapsed={collapsed}
          onCollapse={() => setCollapsed((value) => !value)}
          user={user}
        />
      </div>
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            className="absolute inset-0 bg-black/25"
            onClick={() => setMobileOpen(false)}
            aria-label="Menyuni yopish"
          />
          <div className="relative h-full w-[280px]">
            <Sidebar mobile user={user} onClose={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}
      <div
        className={cn(
          'min-w-0 flex-1 transition-[margin] duration-200',
          collapsed ? 'md:ml-[76px]' : 'md:ml-[252px]',
        )}
      >
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-white/95 px-4 backdrop-blur md:px-7">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="size-5" />
            </Button>
            <div className="hidden items-center gap-2 text-sm md:flex">
              <PanelLeft className="size-4 text-[#8c949f]" />
              <span className="text-[#8c949f]">IT Time Academy</span>
              <span className="text-[#c4c8ce]">/</span>
              <span className="font-medium">{current?.label ?? 'Boshqaruv'}</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium">{user.name}</p>
              <p className="text-[10px] text-[#8b929d]">{user.role.name}</p>
            </div>
            <Avatar name={user.name} className="size-8" />
            <Button variant="ghost" size="icon" onClick={logout} title="Chiqish">
              <LogOut className="size-4" />
            </Button>
          </div>
        </header>
        <main className="page-enter mx-auto max-w-[1700px] p-4 md:p-7">{children}</main>
      </div>
    </div>
  );
}
