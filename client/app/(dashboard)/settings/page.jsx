import { BellRing, CalendarClock, Coins, Database, LockKeyhole } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';

const settings = [
  {
    icon: Database,
    title: 'Database-driven qoidalar',
    text: 'KPI, bonus va jarimalar Compensation Rules bo‘limida versiyalanadi.',
  },
  {
    icon: CalendarClock,
    title: 'Salary review',
    text: 'Har xodim uchun 3 oylik ko‘rib chiqish statusi data modelda tayyor.',
  },
  {
    icon: Coins,
    title: 'Default avans',
    text: '1 000 000 so‘m; bonus emas, alohida deduction ledger.',
  },
  {
    icon: BellRing,
    title: 'Notification architecture',
    text: 'Salary review va payroll statuslari kelajakdagi bildirishnomalar uchun tayyor.',
  },
  {
    icon: LockKeyhole,
    title: 'Xavfsizlik',
    text: 'HttpOnly cookie, Helmet, CORS, rate limit va backend branch authorization.',
  },
];

export default function SettingsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Tizim"
        title="Sozlamalar"
        description="MVP konfiguratsiyasi va kelajak modullari uchun tayyor nuqtalar."
      />
      <div className="grid gap-4 lg:grid-cols-2">
        {settings.map((item) => (
          <section key={item.title} className="rounded-xl border bg-white p-5">
            <span className="flex size-10 items-center justify-center rounded-xl bg-[#e9f1ee]">
              <item.icon className="size-5 text-[#286d5b]" />
            </span>
            <h2 className="mt-4 text-sm font-semibold">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{item.text}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
