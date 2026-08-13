# IT Time Academy ERP / HRM

IT Time Academy filiallari uchun Core HR, database-driven KPI/bonus/jarima va payroll MVP. Frontend va backend alohida application, lekin npm workspaces orqali bitta repository ichida boshqariladi.

## MVP imkoniyatlari

- HttpOnly cookie asosidagi login/logout/current user;
- database-driven role va permission, backend branch scope;
- filial, lavozim va xodim CRUD;
- xodim oyligi tarixi va 3 oylik salary review modeli;
- generic KPI/bonus/jarima constructor va xavfsiz structured condition engine;
- qoida versioning, effective date, overlap nazorati va calculation snapshot;
- Excel-uslubidagi KPI Matrix, dinamik KPI Input Grid va Payroll Grid;
- manual bonus/jarima, avans, coin ledger va filial reward modeli;
- payroll calculate → approve → paid → closed workflow;
- audit log, Uzbek error response, Helmet, CORS va rate limit;
- presentationdagi qoidalar editable development seed sifatida.

## Texnologiyalar

| Qism       | Texnologiya                                                                               |
| ---------- | ----------------------------------------------------------------------------------------- |
| Frontend   | Next.js App Router, React, JavaScript, Tailwind CSS, shadcn uslubidagi Radix komponentlar |
| Backend    | Node.js, Express.js, JavaScript ESM, REST API                                             |
| Database   | PostgreSQL, Prisma ORM, `Decimal(18,2)`                                                   |
| Auth       | bcrypt, JWT, HttpOnly Cookie                                                              |
| Validation | Zod, React Hook Form                                                                      |
| Test       | Vitest, Supertest                                                                         |
| Tooling    | ESLint, Prettier, npm workspaces                                                          |

TypeScript fayllari yo‘q: loyiha faqat `.js` va `.jsx` bilan yozilgan.

## Tuzilma

```text
it-time-academy/
├── client/                 # Next.js frontend
│   ├── app/                # App Router sahifalari
│   ├── components/         # UI, layout va feature komponentlar
│   ├── hooks/
│   └── lib/
├── server/
│   ├── prisma/             # schema, migration, seed configuration
│   ├── src/modules/        # feature-based Express modullar
│   └── tests/
├── docs/
├── docker-compose.yml
└── package.json
```

Batafsil arxitektura: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). REST endpointlar: [docs/API.md](docs/API.md).

## Tez boshlash

Talablar:

- Node.js 20 yoki yangi;
- npm 10 yoki yangi;
- PostgreSQL 16 (Docker bilan yoki mahalliy).

```bash
git clone https://github.com/kenjayev/it-time-academy.git
cd it-time-academy
git switch feat/initial-erp-mvp
npm install
cp server/.env.example server/.env
cp client/.env.example client/.env.local
docker compose up -d postgres
npm run db:migrate
npm run seed:dev
npm run dev
```

- Frontend: `http://localhost:3000`
- API: `http://localhost:4000/api/v1`
- Health: `http://localhost:4000/api/v1/health`

Demo login:

```text
Email: admin@ittime.uz
Parol: Admin123!
```

Demo credentialni productionda ishlatmang.

## Environment

`server/.env`:

```env
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://it_time:it_time_local_password@localhost:5432/it_time_academy?schema=public
JWT_SECRET=kamida-32-belgili-maxfiy-random-qiymat
JWT_EXPIRES_IN=8h
COOKIE_NAME=it_time_session
CLIENT_URL=http://localhost:3000
TRUST_PROXY=0
```

`client/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
```

Productionda `JWT_SECRET`, database credential, `CLIENT_URL`, TLS va reverse proxy sozlamalarini alohida kiriting. JWT browser `localStorage`iga yozilmaydi.

## Database va migration

```bash
# Prisma schema tekshirish
npm run prisma:validate

# Client generatsiya
npm run prisma:generate

# Migrationni PostgreSQLga qo‘llash
npm run db:migrate
```

Initial SQL migration `server/prisma/migrations/20260813000000_initial_erp_mvp` ichida. Productionda interaktiv `migrate dev` o‘rniga quyidagini ishlating:

```bash
npx prisma migrate deploy --schema server/prisma/schema.prisma
```

## Development seed

```bash
npm run seed:dev
```

Buyruq ichkarida `NODE_ENV=development DEMO_SEED=true` o‘rnatadi. Seed production muhitida yoki flag bo‘lmasa ataylab xato bilan to‘xtaydi.

Seed quyidagilarni yaratadi:

- 3 filial;
- 5 boshlang‘ich lavozim;
- database-driven role va permissionlar;
- Super Admin;
- 15 demo xodim va salary history;
- guruhlar va ustoz bog‘lanishlari;
- presentationdagi editable compensation rules;
- 2026-yil avgust demo payroll davri;
- avans, coin va branch reward namunalari.

## Frontend

Sidebar desktopda yig‘iladi, mobileda drawer bo‘ladi. Barcha sahifalar loading, error va empty holatlariga ega. Matrix/gridlar sticky header, sticky asosiy ustun va professional horizontal scroll bilan ishlaydi.

Asosiy routelar:

- `/dashboard`
- `/branches`, `/branches/[id]`
- `/positions`
- `/employees`, `/employees/[id]`
- `/compensation-rules`
- `/kpi-results`
- `/adjustments`
- `/payroll`, `/payroll/[year]/[month]/input`
- `/users`, `/audit`, `/settings`

## Auth va permission

Login muvaffaqiyatli bo‘lsa server JWTni HttpOnly cookie orqali beradi. Har protected API requestda:

1. cookie tekshiriladi;
2. user, role va permissionlar databasedan olinadi;
3. endpoint permissioni tekshiriladi;
4. branch scope server querysiga qo‘shiladi.

Branch Manager URL yoki request body orqali boshqa filial ID sini yuborsa ham backend rad etadi. Butun tashkilot payroll statusini faqat global (`branchId = null`) foydalanuvchi o‘zgartira oladi.

## KPI engine

KPI summalari application kodida hard-code qilinmagan. Kod universal operator/formulalarni bajaradi, qiymatlar esa `Kpi`, `KpiRule`, bog‘lanishlar va seed orqali databaseda saqlanadi.

Condition misoli:

```json
{
  "all": [
    { "field": "employee.groupCount", "operator": "LTE", "value": 4 },
    { "field": "branch.studentCount", "operator": "GTE", "value": 20 }
  ]
}
```

Raw `eval` ishlatilmaydi. Qoida update qilinganda eski record yopilib, yangi `version` yaratiladi. `KpiResult.calculationSnapshot` tarixiy hisobni current konfiguratsiyadan ajratadi.

## Payroll

Authoritative formula serverda `decimal.js` va PostgreSQL Decimal bilan bajariladi:

```text
finalSalary = fixedSalary + additions - penalties - advance
```

Hisoblash bitta Prisma transactionda payroll, individual items, advance status va snapshotni saqlaydi. `APPROVED`, `PAID` va `CLOSED` davrlar oddiy editga yopiq. Reopen faqat maxsus permission va sabab bilan audit qilinadi; qayta ochilgach payroll qayta hisoblanadi.

## Tekshiruvlar

```bash
npm run lint
npm test
npm run build
npm run prisma:validate

# Hammasi ketma-ket
npm run check
```

Testlar range boundary (`54.9` dan `100` gacha), condition, per-unit, salary/daily salary percentage, deadline, tenure exclusive tier, group multiplier, payroll Decimal formulasi, authorization va closed periodni qamrab oladi.

## Deployment

1. Managed PostgreSQL yarating va `DATABASE_URL` kiriting.
2. `npx prisma migrate deploy --schema server/prisma/schema.prisma` bajaring.
3. Production seed ishlatmang; Super Adminni alohida xavfsiz provisioning orqali yarating.
4. Serverni TLS reverse proxy ortida ishga tushiring va `TRUST_PROXY`ni topologiyaga mos sozlang.
5. Frontendga production API URL kiriting.
6. `npm run check` muvaffaqiyatli tugagach deploy qiling.

Frontend va backendni alohida servis sifatida deploy qilish mumkin; ikkalasi bir xil release/commitdan chiqishi tavsiya etiladi.
