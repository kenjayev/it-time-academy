# REST API

Base URL: `http://localhost:4000/api/v1`

Protected endpointlar HttpOnly `it_time_session` cookie talab qiladi. Frontend requestlari `credentials: include` bilan yuboriladi.

## Response format

Muvaffaqiyat:

```json
{ "success": true, "data": {} }
```

Pagination:

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 }
}
```

Xato:

```json
{ "success": false, "message": "Bu JShShIR bilan xodim mavjud." }
```

## Health va auth

| Method | Path           | Permission    | Izoh                          |
| ------ | -------------- | ------------- | ----------------------------- |
| GET    | `/health`      | public        | API holati                    |
| POST   | `/auth/login`  | public        | Email/parol; cookie o‘rnatadi |
| POST   | `/auth/logout` | public        | Cookie tozalaydi              |
| GET    | `/auth/me`     | authenticated | Joriy user, role, permission  |

Login body:

```json
{ "email": "admin@ittime.uz", "password": "Admin123!" }
```

## Dashboard

| Method | Path         | Permission       |
| ------ | ------------ | ---------------- |
| GET    | `/dashboard` | `dashboard.read` |

Real employee/branch/payroll metrics, branch distribution, top rating va recent audit qaytaradi. Branch user uchun data serverda scope qilinadi.

## Filiallar

| Method | Path            | Permission        |
| ------ | --------------- | ----------------- |
| GET    | `/branches`     | `branches.read`   |
| GET    | `/branches/:id` | `branches.read`   |
| POST   | `/branches`     | `branches.create` |
| PATCH  | `/branches/:id` | `branches.update` |
| DELETE | `/branches/:id` | `branches.delete` |

Create body:

```json
{
  "name": "Chilonzor filiali",
  "code": "CHILONZOR",
  "address": "Toshkent",
  "phone": "+998 71 200 10 01",
  "type": "LARGE",
  "studentCount": 180,
  "status": "ACTIVE"
}
```

Delete soft delete. Faol xodimi bor filial o‘chirilmaydi.

## Lavozimlar

| Method | Path             | Permission         |
| ------ | ---------------- | ------------------ |
| GET    | `/positions`     | `positions.read`   |
| POST   | `/positions`     | `positions.create` |
| PATCH  | `/positions/:id` | `positions.update` |
| DELETE | `/positions/:id` | `positions.delete` |

```json
{ "name": "English Teacher", "code": "ENGLISH_TEACHER", "description": "Ingliz tili ustozi" }
```

## Xodimlar

| Method | Path             | Permission         |
| ------ | ---------------- | ------------------ |
| GET    | `/employees`     | `employees.read`   |
| GET    | `/employees/:id` | `employees.read`   |
| POST   | `/employees`     | `employees.create` |
| PATCH  | `/employees/:id` | `employees.update` |
| DELETE | `/employees/:id` | `employees.delete` |

List query:

```text
?page=1&limit=20&search=Ali&branchId=...&positionId=...&status=ACTIVE&sortBy=rating&sortOrder=desc
```

Create body asosiy maydonlari:

```json
{
  "firstName": "Ali",
  "lastName": "Karimov",
  "pinfl": "32608000000001",
  "primaryPhone": "+998 90 123 45 67",
  "positionId": "...",
  "branchId": "...",
  "hireDate": "2026-08-01",
  "fixedSalary": 5000000,
  "rating": 85
}
```

Salary update bodyga `fixedSalary`, `salaryEffectiveFrom`, `salaryReason` yuborilsa salary history intervali yaratiladi.

## KPI va rules

| Method | Path                    | Permission   | Izoh                 |
| ------ | ----------------------- | ------------ | -------------------- |
| GET    | `/kpis`                 | `kpi.read`   | KPI definitions      |
| GET    | `/kpis/matrix`          | `kpi.read`   | paginated matrix     |
| POST   | `/kpis`                 | `kpi.manage` | KPI + rules create   |
| PATCH  | `/kpis/:id`             | `kpi.manage` | KPI targeting update |
| POST   | `/kpis/:id/rules`       | `kpi.manage` | yangi rule           |
| PATCH  | `/kpis/rules/:id`       | `kpi.manage` | yangi version        |
| POST   | `/kpis/rules/bulk`      | `kpi.manage` | bulk action          |
| POST   | `/kpis/preview`         | `kpi.read`   | tester, saqlamaydi   |
| POST   | `/compensation/preview` | `kpi.read`   | tester alias         |
| GET    | `/kpis/input-grid`      | `kpi.input`  | dynamic grid data    |
| PUT    | `/kpis/results`         | `kpi.input`  | input save + history |

Matrix query:

```text
?page=1&limit=50&search=FaceID&positionId=...&branchId=...&category=KPI&isActive=true&calculationType=RANGE&effectiveDate=2026-08-01&sortBy=priority&sortOrder=desc
```

KPI create misoli:

```json
{
  "name": "FaceID",
  "code": "FACE_ID_TEACHER",
  "category": "KPI",
  "inputType": "PERCENTAGE",
  "unit": "%",
  "positionIds": ["position-id"],
  "branchIds": [],
  "rules": [
    {
      "name": "85–89.9% bonus",
      "calculationType": "RANGE",
      "minValue": 85,
      "maxValue": 89.9,
      "resultType": "BONUS",
      "amountType": "FIXED",
      "amount": 500000,
      "conditions": {},
      "effectiveFrom": "2026-08-01"
    }
  ]
}
```

Preview:

```json
{
  "kpiId": "...",
  "employeeId": "...",
  "inputValue": 87,
  "period": { "year": 2026, "month": 8 }
}
```

Bulk actions: `ENABLE`, `DISABLE`, `DUPLICATE`, `ASSIGN_POSITIONS`, `ASSIGN_BRANCHES`, `CHANGE_DATE`.

## Payroll

| Method | Path                              | Permission                             |
| ------ | --------------------------------- | -------------------------------------- |
| GET    | `/payroll/periods`                | `payroll.read`                         |
| POST   | `/payroll/periods`                | `payroll.calculate`                    |
| GET    | `/payroll/grid?year=2026&month=8` | `payroll.read`                         |
| POST   | `/payroll/periods/:id/calculate`  | `payroll.calculate`                    |
| POST   | `/payroll/periods/:id/transition` | `payroll.approve` yoki `payroll.close` |
| POST   | `/payroll/periods/:id/reopen`     | `payroll.reopen`                       |
| POST   | `/payroll/adjustments`            | `payroll.adjust`                       |
| POST   | `/payroll/advances`               | `payroll.adjust`                       |

Period create:

```json
{ "year": 2026, "month": 8, "open": true }
```

Transition:

```json
{ "action": "APPROVE" }
```

Action qiymatlari: `APPROVE`, `PAY`, `CLOSE`. State order majburiy. Reopen:

```json
{ "reason": "Tasdiqlangan xatoni tuzatish kerak" }
```

Manual adjustment:

```json
{
  "employeeId": "...",
  "payrollPeriodId": "...",
  "type": "BONUS",
  "amount": 250000,
  "reason": "Qo‘shimcha vazifa",
  "notes": "Rahbar tasdiqladi",
  "attachmentUrl": null
}
```

Advance:

```json
{
  "employeeId": "...",
  "payrollPeriodId": "...",
  "amount": 1000000,
  "date": "2026-08-15",
  "notes": "Default avans"
}
```

## Users va audit

| Method | Path           | Permission     |
| ------ | -------------- | -------------- |
| GET    | `/users`       | `users.read`   |
| GET    | `/users/roles` | `users.read`   |
| POST   | `/users`       | `users.manage` |
| PATCH  | `/users/:id`   | `users.manage` |
| GET    | `/audit`       | `audit.read`   |

Audit query: `?page=1&limit=30&entityType=KpiRule&action=KPI_RULE_VERSIONED`.

## HTTP statuslar

| Status  | Ma’no                                       |
| ------- | ------------------------------------------- |
| 200/201 | muvaffaqiyat                                |
| 401     | login/session kerak                         |
| 403     | permission yoki branch scope yetarli emas   |
| 404     | record topilmadi                            |
| 409     | duplicate, closed period yoki range overlap |
| 422     | validation xatosi                           |
| 429     | rate limit                                  |
| 500     | yashirilgan server xatosi                   |
