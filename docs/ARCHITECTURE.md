# Arxitektura

## Umumiy ko‘rinish

Loyiha npm workspaces monorepo. Next.js faqat UI va foydalanuvchi interactionini bajaradi. Barcha permission, branch scope, KPI va payroll hisoblari Express serverda authoritative ravishda bajariladi.

```mermaid
flowchart TD
    UI["Next.js UI"] -->|"REST + HttpOnly cookie"| API["Express API"]
    API --> AUTH["Auth va permission"]
    API --> HR["Core HR services"]
    API --> KPI["Compensation engine"]
    API --> PAY["Payroll engine"]
    AUTH --> DB[("PostgreSQL")]
    HR --> DB
    KPI --> DB
    PAY --> DB
    API --> AUDIT["Audit service"]
    AUDIT --> DB
```

## Backend qatlamlari

Har feature `server/src/modules/<feature>` ichida:

- `routes` — URL, auth va validation middleware;
- `validation` — Zod request contract;
- `controller` — HTTP response;
- `service` — business logic, transaction va authorization invariantlari;
- `repository` — Prisma querylari.

Markaziy `error-handler` Prisma va application xatolarini user-friendly o‘zbekcha responsega aylantiradi. `serialize` Prisma Decimal va Date qiymatlarini API JSON formatiga o‘tkazadi.

## Role, permission va branch scope

`Role` va `Position` alohida:

- Role — access control (`SUPER_ADMIN`, `BRANCH_MANAGER`, ...);
- Position — HR/KPI biznes ma’nosi (`English Teacher`, `Admin`, ...).

Permissionlar `RolePermission` many-to-many jadvalida. `authenticate` har requestda userning joriy permissionlarini databasedan oladi. `scopedBranch()` service querysiga majburiy branch ID qo‘shadi va boshqa branch ID sini rad etadi.

Global payroll state (`CALCULATED`, `APPROVED`, `PAID`, `CLOSED`) bitta umumiy davrga tegishli. Shu sabab branchga biriktirilgan user davr statusini global o‘zgartira olmaydi; u faqat o‘z filiali inputlarini kiritishi va ko‘rishi mumkin.

## Core HR

Soft delete `deletedAt` bilan ishlaydi. Employee doim mavjud Branch va Positionga bog‘lanadi. PINFL unique.

Fiks oylik `Employee.fixedSalary`da tezkor joriy qiymat sifatida turadi, lekin tarixning authoritative manbasi `EmployeeSalaryHistory`:

1. oldingi ochiq salary interval `effectiveTo` bilan yopiladi;
2. yangi summa va `effectiveFrom` bilan record yaratiladi;
3. payroll davriga mos record olinadi;
4. o‘zgarish audit qilinadi.

`Group` va `EmployeeGroup` ustozga guruhlar biriktirish uchun tayyor. Active assignmentlar `groupCount` condition kontekstiga kiradi.

## KPI va compensation modeli

`Kpi` metricning identiteti va input tipini saqlaydi. `KpiPosition`, `KpiBranch`, `KpiEmployee` targetingni many-to-many qiladi. `KpiRule` formula, interval, result, amount, condition, priority va effective date’ni saqlaydi.

### Hisoblash oqimi

```mermaid
flowchart TD
    INPUT["KPI input"] --> TARGET["Position/branch target"]
    TARGET --> DATE["Effective date"]
    DATE --> CONDITION["Structured condition"]
    CONDITION --> RANGE["Range yoki selector"]
    RANGE --> FORMULA["Decimal formula"]
    FORMULA --> RESULT["Result + amount"]
    RESULT --> SNAPSHOT["Immutable snapshot"]
```

Engine quyidagilarni qo‘llaydi:

- `FIXED`, `PER_UNIT`, `RANGE`, `PERCENTAGE`;
- `PERCENTAGE_OF_SALARY`, `PERCENTAGE_OF_DAILY_SALARY`;
- `BOOLEAN`, `TENURE`, `DATE_DEADLINE`, `TIERED`, `SELECT`.

### Structured condition

Condition daraxti `all`, `any`, `not` va whitelist operatorlardan foydalanadi:

```json
{
  "all": [
    { "field": "employee.tenureMonths", "operator": "GTE", "value": 6 },
    { "field": "employee.groupCount", "operator": "LTE", "value": 4 }
  ]
}
```

Operatorlar: `EQ`, `NE`, `GT`, `GTE`, `LT`, `LTE`, `IN`, `NOT_IN`, `BETWEEN`, `EXISTS`. Prototype segmentlari bloklangan. Raw JavaScript va `eval` yo‘q.

### Range overlap

Yangi/versiyalangan qoida saqlanishidan oldin:

- numeric interval;
- inclusive/exclusive boundary;
- effective date interval;
- canonical condition;
- exclusive group

birga tekshiriladi. Mos kontekstda kesishgan interval `409` bilan rad etiladi.

### Exclusive tier

Tenure kabi qoidalarda `exclusiveGroup` bir nechta mos natijaning double-count bo‘lishini to‘xtatadi. Mos qoidalar priority va version bo‘yicha saralanadi, guruh ichidan eng yuqori qoida olinadi. Masalan 14 oy ishlagan xodim faqat 500 000 so‘mlik 1+ yil tierini oladi.

### Versioning va snapshot

Rule update overwrite qilmaydi:

1. eski recordning `effectiveTo` sanasi `newEffectiveFrom-1 kun` qilib yopiladi;
2. `version + 1` yangi record yaratiladi;
3. oldingi `KpiResult` eski `kpiRuleId` va `calculationSnapshot`ni saqlaydi.

Eski versiya tarixiy sana uchun hisoblanishi mumkin, yangi sana uchun esa faqat yangi versiya mos keladi. `isActive` qoida versiyasini administrator ataylab o‘chirganini bildiradi. Shu sabab sentabr o‘zgarishi avgust payrollni qayta yozmaydi.

## Dinamik gridlar

KPI Input Grid ustunlari `Kpi` querysidan hosil bo‘ladi. Cell `inputType` bo‘yicha:

- percentage/count/money/hours/days — number;
- boolean — checkbox;
- date — date;
- select — configured options.

Client preview endpointni debounce bilan chaqiradi. Enter authoritative save qiladi. Har upsert bilan `KpiEntryHistory` oldingi/yangi qiymat va `changedBy`ni saqlaydi.

Payroll Grid ham ayni KPI konfiguratsiyasidan dinamik ustun chiqaradi, lekin yakuniy summalar faqat payroll calculation transactionidan olinadi.

## Payroll

`PayrollPeriod` holat mashinasi:

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> OPEN
    OPEN --> CALCULATED
    CALCULATED --> CALCULATED: Qayta hisoblash
    CALCULATED --> APPROVED
    APPROVED --> PAID
    PAID --> CLOSED
    CLOSED --> OPEN: Super Admin + sabab
```

Har employee/period uchun bitta `Payroll`. Har addition/deduction `PayrollItem` line item. `Advance` va `ManualAdjustment` alohida source bo‘lib qoladi.

Transaction ichida:

1. period editable ekani tekshiriladi;
2. periodga mos salary history olinadi;
3. KPI results, manual adjustments va advances yig‘iladi;
4. `decimal.js` bilan summa hisoblanadi;
5. Payroll upsert qilinadi;
6. items qayta yaratiladi;
7. advance `APPLIED` qilinadi;
8. calculation snapshot va audit saqlanadi.

Formula:

```text
grossSalary = fixedSalary + totalBonus
finalSalary = grossSalary - totalPenalty - advanceAmount
```

`APPROVED`, `PAID` va `CLOSED` perioddagi KPI input, adjustment va oddiy edit rad etiladi. `CLOSED` davr sabab bilan qayta ochilganda tasdiqlash/to‘lov sanalari tozalanadi va authoritative hisob qayta bajarilishi kerak.

## Pul va aniqlik

Database summalari `Decimal(18,2)`. Calculation engine `decimal.js` ishlatadi. Frontenddagi preview qulaylik uchun, server javobi esa authoritative.

## Audit

Audit recordda actor, branch, action, entity, old/new JSON, reason, IP va user agent bor. Payroll reopen uchun reason majburiy. Password hash audit payloadiga yozilmaydi.

## Kengaytirish nuqtalari

- `CoinLedger` puldan alohida points tizimi;
- `BranchReward` shaxsiy salaryga kirmaydigan filial budjeti;
- `SalaryReview` reminder/status;
- `Group`/`EmployeeGroup` education module;
- `selectionOptions` event-based certificate/admission categories;
- notification, CRM, payment, FaceID va Telegram integratsiyalari uchun feature module qo‘shish mumkin.
