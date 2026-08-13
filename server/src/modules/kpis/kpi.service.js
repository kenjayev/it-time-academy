import { Prisma } from '@prisma/client';
import { AppError } from '../../lib/app-error.js';
import { dayBefore, monthsBetween, periodBounds } from '../../lib/date.js';
import { pagination, paginationMeta } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import { scopedBranch } from '../../middleware/auth.js';
import { writeAudit } from '../audit/audit.service.js';
import { calculateKpiResult } from '../compensation/compensation.engine.js';
import { rangesOverlap } from '../compensation/range-overlap.js';
import { kpiRepository } from './kpi.repository.js';

function ruleData(data) {
  return {
    ...data,
    minValue:
      data.minValue === null || data.minValue === undefined
        ? null
        : new Prisma.Decimal(data.minValue),
    maxValue:
      data.maxValue === null || data.maxValue === undefined
        ? null
        : new Prisma.Decimal(data.maxValue),
    amount:
      data.amount === null || data.amount === undefined ? null : new Prisma.Decimal(data.amount),
    rate: data.rate === null || data.rate === undefined ? null : new Prisma.Decimal(data.rate),
    conditions: data.conditions ?? {},
    effectiveFrom: new Date(data.effectiveFrom),
    effectiveTo: data.effectiveTo ? new Date(data.effectiveTo) : null,
  };
}

function contextFromEmployee(employee, period) {
  const { end } = periodBounds(period.year, period.month);
  return {
    employee: {
      id: employee.id,
      status: employee.status,
      fixedSalary: Number(employee.fixedSalary),
      tenureMonths: monthsBetween(employee.hireDate, end),
      groupCount: employee.employeeGroups?.length ?? 0,
      isProbation: Boolean(employee.probationEndsAt && new Date(employee.probationEndsAt) >= end),
    },
    branch: employee.branch,
    position: employee.position,
    period: { ...period, workDays: 26 },
  };
}

function assertPercent(kpi, value) {
  if (kpi.inputType === 'PERCENTAGE' && (Number(value) < 0 || Number(value) > 100))
    throw new AppError('Foiz 0 dan 100 gacha bo‘lishi kerak.', 422);
}

function assertRuleShape(kpi, rule) {
  if (rule.amount !== null && rule.amount !== undefined && Number(rule.amount) < 0)
    throw new AppError('Qoida summasi manfiy bo‘lishi mumkin emas.', 422);
  if (rule.rate !== null && rule.rate !== undefined && Number(rule.rate) < 0)
    throw new AppError('Qoida foizi manfiy bo‘lishi mumkin emas.', 422);
  if (
    rule.minValue !== null &&
    rule.minValue !== undefined &&
    rule.maxValue !== null &&
    rule.maxValue !== undefined &&
    Number(rule.minValue) > Number(rule.maxValue)
  )
    throw new AppError('Minimal qiymat maksimal qiymatdan katta bo‘la olmaydi.', 422);
  if (
    kpi.inputType === 'PERCENTAGE' &&
    ((rule.minValue !== null && rule.minValue !== undefined && Number(rule.minValue) < 0) ||
      (rule.maxValue !== null && rule.maxValue !== undefined && Number(rule.maxValue) > 100))
  )
    throw new AppError('Foiz qoidasi 0 dan 100 gacha bo‘lishi kerak.', 422);
  if (rule.effectiveTo && new Date(rule.effectiveTo) < new Date(rule.effectiveFrom))
    throw new AppError('Tugash sanasi boshlanish sanasidan oldin bo‘la olmaydi.', 422);
}

async function assertNoOverlap(kpiId, candidate, excludedId) {
  if (!['RANGE', 'TIERED', 'TENURE', 'DATE_DEADLINE'].includes(candidate.calculationType)) return;
  const existing = await prisma.kpiRule.findMany({
    where: { kpiId, isActive: true, ...(excludedId ? { id: { not: excludedId } } : {}) },
  });
  if (existing.some((rule) => rangesOverlap(candidate, rule)))
    throw new AppError('Bu intervallar bir-birini kesib o‘tmoqda.', 409);
}

async function assertKpiTargets({ positionIds = [], branchIds = [], employeeIds = [] }, actor) {
  const uniquePositions = [...new Set(positionIds)];
  const uniqueBranches = [...new Set(branchIds)];
  const uniqueEmployees = [...new Set(employeeIds)];
  const [positions, branches, employees] = await Promise.all([
    uniquePositions.length
      ? prisma.position.findMany({
          where: { id: { in: uniquePositions }, deletedAt: null, status: 'ACTIVE' },
          select: { id: true },
        })
      : [],
    uniqueBranches.length
      ? prisma.branch.findMany({
          where: { id: { in: uniqueBranches }, deletedAt: null, status: 'ACTIVE' },
          select: { id: true },
        })
      : [],
    uniqueEmployees.length
      ? prisma.employee.findMany({
          where: { id: { in: uniqueEmployees }, deletedAt: null },
          select: { id: true, branchId: true },
        })
      : [],
  ]);
  if (positions.length !== uniquePositions.length) throw new AppError('Lavozim topilmadi.', 422);
  if (branches.length !== uniqueBranches.length) throw new AppError('Filial topilmadi.', 422);
  if (employees.length !== uniqueEmployees.length) throw new AppError('Xodim topilmadi.', 422);
  uniqueBranches.forEach((branchId) => scopedBranch(actor, branchId));
  employees.forEach((employee) => {
    scopedBranch(actor, employee.branchId);
    if (uniqueBranches.length && !uniqueBranches.includes(employee.branchId))
      throw new AppError('Alohida xodim KPI filialiga tegishli emas.', 422);
  });
}

export function listKpis(query, user) {
  const branchId = scopedBranch(user, query.branchId);
  return kpiRepository.list({
    deletedAt: null,
    ...(query.category ? { category: query.category } : {}),
    ...(query.isActive !== undefined ? { isActive: query.isActive === 'true' } : {}),
    ...(branchId ? { OR: [{ branches: { none: {} } }, { branches: { some: { branchId } } }] } : {}),
  });
}

export async function listMatrix(query, user) {
  const { page, limit, skip } = pagination(query);
  const branchId = scopedBranch(user, query.branchId);
  const where = {
    ...(query.isActive !== undefined ? { isActive: query.isActive === 'true' } : {}),
    ...(query.calculationType ? { calculationType: query.calculationType } : {}),
    ...(query.effectiveDate
      ? {
          effectiveFrom: { lte: new Date(query.effectiveDate) },
          AND: [
            {
              OR: [{ effectiveTo: null }, { effectiveTo: { gte: new Date(query.effectiveDate) } }],
            },
          ],
        }
      : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { kpi: { name: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
    kpi: {
      deletedAt: null,
      ...(query.category ? { category: query.category } : {}),
      ...(query.positionId ? { positions: { some: { positionId: query.positionId } } } : {}),
      ...(branchId
        ? { OR: [{ branches: { none: {} } }, { branches: { some: { branchId } } }] }
        : {}),
    },
  };
  const direction = query.sortOrder === 'desc' ? 'desc' : 'asc';
  const sortMap = {
    name: { name: direction },
    priority: { priority: direction },
    amount: { amount: direction },
    effectiveFrom: { effectiveFrom: direction },
  };
  const [data, total] = await kpiRepository.matrix({
    where,
    skip,
    take: limit,
    orderBy: [
      sortMap[query.sortBy] ?? { kpi: { name: direction } },
      { priority: 'desc' },
      { minValue: 'asc' },
    ],
  });
  return { data, meta: paginationMeta(page, limit, total) };
}

export async function createKpi(data, actor, context) {
  const {
    positionIds = [],
    branchIds: requestedBranchIds = [],
    employeeIds = [],
    rules = [],
    ...kpiData
  } = data;
  const branchIds = actor.branchId
    ? [scopedBranch(actor, requestedBranchIds[0] || actor.branchId)]
    : requestedBranchIds;
  await assertKpiTargets({ positionIds, branchIds, employeeIds }, actor);
  const normalizedRules = rules.map(ruleData);
  normalizedRules.forEach((rule) => assertRuleShape(kpiData, rule));
  for (let index = 0; index < rules.length; index += 1) {
    for (let comparison = index + 1; comparison < rules.length; comparison += 1) {
      if (rangesOverlap(normalizedRules[index], normalizedRules[comparison]))
        throw new AppError('Bu intervallar bir-birini kesib o‘tmoqda.', 409);
    }
  }
  return prisma.$transaction(async (tx) => {
    const kpi = await tx.kpi.create({
      data: {
        ...kpiData,
        positions: { create: positionIds.map((positionId) => ({ positionId })) },
        branches: { create: branchIds.map((branchId) => ({ branchId })) },
        employees: { create: employeeIds.map((employeeId) => ({ employeeId })) },
        rules: {
          create: normalizedRules.map((rule, index) => ({
            ...rule,
            ruleKey: rule.ruleKey ?? `${kpiData.code}_R${index + 1}`,
            version: 1,
            createdById: actor.id,
          })),
        },
      },
      include: { rules: true, positions: true, branches: true },
    });
    await writeAudit(
      {
        action: 'KPI_CREATED',
        entityType: 'Kpi',
        entityId: kpi.id,
        newValue: kpi,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return kpi;
  });
}

export async function updateKpi(id, data, actor, context) {
  const old = await kpiRepository.find(id);
  if (!old) throw new AppError('KPI topilmadi.', 404);
  assertKpiScope(old, actor);
  const { positionIds, branchIds, employeeIds, ...changes } = data;
  if (actor.branchId && branchIds?.some((branchId) => branchId !== actor.branchId))
    throw new AppError('Boshqa filialga KPI biriktirib bo‘lmaydi.', 403);
  await assertKpiTargets(
    {
      positionIds: positionIds ?? [],
      branchIds: branchIds ?? old.branches.map((item) => item.branchId),
      employeeIds: employeeIds ?? [],
    },
    actor,
  );
  return prisma.$transaction(async (tx) => {
    const kpi = await tx.kpi.update({ where: { id }, data: changes });
    if (positionIds) {
      await tx.kpiPosition.deleteMany({ where: { kpiId: id } });
      await tx.kpiPosition.createMany({
        data: positionIds.map((positionId) => ({ kpiId: id, positionId })),
      });
    }
    if (branchIds) {
      await tx.kpiBranch.deleteMany({ where: { kpiId: id } });
      await tx.kpiBranch.createMany({
        data: branchIds.map((branchId) => ({ kpiId: id, branchId })),
      });
    }
    if (employeeIds) {
      await tx.kpiEmployee.deleteMany({ where: { kpiId: id } });
      await tx.kpiEmployee.createMany({
        data: employeeIds.map((employeeId) => ({ kpiId: id, employeeId })),
      });
    }
    await writeAudit(
      {
        action: 'KPI_UPDATED',
        entityType: 'Kpi',
        entityId: id,
        oldValue: old,
        newValue: kpi,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return kpi;
  });
}

export async function createRule(kpiId, data, actor, context) {
  const kpi = await kpiRepository.find(kpiId);
  if (!kpi) throw new AppError('KPI topilmadi.', 404);
  assertKpiScope(kpi, actor);
  const candidate = {
    ...ruleData(data),
    kpiId,
    ruleKey: data.ruleKey ?? `${kpi.code}_${Date.now()}`,
    version: 1,
  };
  assertRuleShape(kpi, candidate);
  await assertNoOverlap(kpiId, candidate);
  const rule = await prisma.kpiRule.create({ data: { ...candidate, createdById: actor.id } });
  await writeAudit({
    action: 'KPI_RULE_CREATED',
    entityType: 'KpiRule',
    entityId: rule.id,
    newValue: rule,
    actorId: actor.id,
    context,
  });
  return rule;
}

/** Qoida o‘zgarganda eski record yopiladi va yangi version yaratiladi. */
export async function versionRule(id, data, actor, context) {
  const old = await kpiRepository.findRule(id);
  if (!old) throw new AppError('Qoida topilmadi.', 404);
  assertKpiScope(old.kpi, actor);
  const effectiveFrom = new Date(data.effectiveFrom ?? new Date());
  if (effectiveFrom <= new Date(old.effectiveFrom))
    throw new AppError('Yangi versiya sanasi oldingi versiyadan keyin bo‘lishi kerak.', 422);
  const candidate = {
    ...old,
    ...ruleData({
      ...old,
      ...data,
      effectiveFrom,
      effectiveTo: data.effectiveTo === undefined ? null : data.effectiveTo,
    }),
    id: undefined,
    version: old.version + 1,
    effectiveFrom,
  };
  assertRuleShape(old.kpi, candidate);
  await assertNoOverlap(old.kpiId, candidate, old.id);
  return prisma.$transaction(async (tx) => {
    await tx.kpiRule.update({
      where: { id },
      data: { effectiveTo: dayBefore(effectiveFrom) },
    });
    const rule = await tx.kpiRule.create({
      data: {
        kpiId: old.kpiId,
        ruleKey: old.ruleKey,
        version: old.version + 1,
        name: candidate.name,
        calculationType: candidate.calculationType,
        minValue: candidate.minValue,
        maxValue: candidate.maxValue,
        minInclusive: candidate.minInclusive,
        maxInclusive: candidate.maxInclusive,
        resultType: candidate.resultType,
        amountType: candidate.amountType,
        amount: candidate.amount,
        rate: candidate.rate,
        unit: candidate.unit,
        priority: candidate.priority,
        conditions: candidate.conditions,
        config: candidate.config,
        exclusiveGroup: candidate.exclusiveGroup,
        effectiveFrom,
        effectiveTo: candidate.effectiveTo,
        isActive: true,
        createdById: actor.id,
      },
    });
    await writeAudit(
      {
        action: 'KPI_RULE_VERSIONED',
        entityType: 'KpiRule',
        entityId: rule.id,
        oldValue: old,
        newValue: rule,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return rule;
  });
}

export async function bulkRules(data, actor, context) {
  const rules = await prisma.kpiRule.findMany({
    where: { id: { in: data.ids } },
    include: { kpi: { include: { branches: true } } },
  });
  if (rules.length !== data.ids.length) throw new AppError('Ayrim qoidalar topilmadi.', 404);
  rules.forEach((rule) => assertKpiScope(rule.kpi, actor));
  if (
    actor.branchId &&
    data.action === 'ASSIGN_BRANCHES' &&
    data.targetIds?.some((id) => id !== actor.branchId)
  )
    throw new AppError('Boshqa filialga KPI biriktirib bo‘lmaydi.', 403);
  if (data.action === 'CHANGE_DATE') {
    if (!data.effectiveFrom) throw new AppError('Yangi boshlanish sanasini kiriting.', 422);
    for (const rule of rules)
      await versionRule(rule.id, { effectiveFrom: data.effectiveFrom }, actor, context);
  } else if (['ENABLE', 'DISABLE'].includes(data.action)) {
    await prisma.kpiRule.updateMany({
      where: { id: { in: data.ids } },
      data: { isActive: data.action === 'ENABLE' },
    });
  } else if (data.action === 'DUPLICATE') {
    await prisma.kpiRule.createMany({
      data: rules.map((rule, index) => ({
        kpiId: rule.kpiId,
        ruleKey: `${rule.ruleKey}_COPY_${Date.now()}_${index}`,
        version: 1,
        name: `${rule.name} nusxa`,
        calculationType: rule.calculationType,
        minValue: rule.minValue,
        maxValue: rule.maxValue,
        minInclusive: rule.minInclusive,
        maxInclusive: rule.maxInclusive,
        resultType: rule.resultType,
        amountType: rule.amountType,
        amount: rule.amount,
        rate: rule.rate,
        unit: rule.unit,
        priority: rule.priority,
        conditions: rule.conditions,
        config: rule.config,
        exclusiveGroup: null,
        effectiveFrom: data.effectiveFrom ? new Date(data.effectiveFrom) : new Date(),
        isActive: false,
        createdById: actor.id,
      })),
    });
  } else {
    const kpiIds = [...new Set(rules.map((rule) => rule.kpiId))];
    if (data.action === 'ASSIGN_POSITIONS')
      for (const kpiId of kpiIds)
        await prisma.kpiPosition.createMany({
          data: data.targetIds.map((positionId) => ({ kpiId, positionId })),
          skipDuplicates: true,
        });
    if (data.action === 'ASSIGN_BRANCHES')
      for (const kpiId of kpiIds)
        await prisma.kpiBranch.createMany({
          data: data.targetIds.map((branchId) => ({ kpiId, branchId })),
          skipDuplicates: true,
        });
  }
  await writeAudit({
    action: `KPI_RULE_BULK_${data.action}`,
    entityType: 'KpiRule',
    newValue: data,
    actorId: actor.id,
    context,
  });
  return { affected: rules.length };
}

async function getEmployeeContext(employeeId, period, user) {
  const employee = await prisma.employee.findFirst({
    where: { id: employeeId, deletedAt: null },
    include: { branch: true, position: true, employeeGroups: { where: { endedAt: null } } },
  });
  if (!employee) throw new AppError('Xodim topilmadi.', 404);
  scopedBranch(user, employee.branchId);
  return { employee, context: contextFromEmployee(employee, period) };
}

function assertKpiApplies(kpi, employee) {
  if (!kpi.isActive) throw new AppError('KPI faol emas.', 409);
  const branchApplies =
    !kpi.branches.length || kpi.branches.some((item) => item.branchId === employee.branchId);
  const targetApplies =
    (!kpi.positions.length && !kpi.employees.length) ||
    kpi.positions.some((item) => item.positionId === employee.positionId) ||
    kpi.employees.some((item) => item.employeeId === employee.id);
  if (!branchApplies || !targetApplies)
    throw new AppError('Bu KPI tanlangan xodimga biriktirilmagan.', 422);
}

export async function preview(data, user) {
  const kpi = await kpiRepository.find(data.kpiId);
  if (!kpi) throw new AppError('KPI topilmadi.', 404);
  if (!kpi.isActive) throw new AppError('KPI faol emas.', 409);
  const period = data.period ?? {
    year: new Date().getUTCFullYear(),
    month: new Date().getUTCMonth() + 1,
  };
  let context = data.context ?? { employee: {}, branch: {}, position: {}, period };
  if (data.employeeId) {
    const target = await getEmployeeContext(data.employeeId, period, user);
    assertKpiApplies(kpi, target.employee);
    context = target.context;
  }
  assertPercent(kpi, data.inputValue);
  return calculateKpiResult(
    kpi,
    kpi.rules,
    { value: data.inputValue, data: data.inputData },
    context,
    periodBounds(period.year, period.month).end,
  );
}

export async function saveResult(data, actor, requestContext) {
  const period = await prisma.payrollPeriod.findUnique({ where: { id: data.payrollPeriodId } });
  if (!period) throw new AppError('Payroll davri topilmadi.', 404);
  if (!['DRAFT', 'OPEN', 'CALCULATED'].includes(period.status))
    throw new AppError('Tasdiqlangan yoki yopilgan davrga o‘zgartirish kiritib bo‘lmaydi.', 409);
  const { employee, context } = await getEmployeeContext(data.employeeId, period, actor);
  const kpi = await kpiRepository.find(data.kpiId);
  if (!kpi) throw new AppError('KPI topilmadi.', 404);
  assertKpiApplies(kpi, employee);
  assertPercent(kpi, data.inputValue);
  const calculated = calculateKpiResult(
    kpi,
    kpi.rules,
    { value: data.inputValue, data: data.inputData },
    context,
    periodBounds(period.year, period.month).end,
  );
  const numericTypes = new Set(['PERCENTAGE', 'COUNT', 'MONEY', 'HOURS', 'DAYS']);
  const storedInputValue = numericTypes.has(kpi.inputType) ? Number(data.inputValue) : null;
  const storedInputData = numericTypes.has(kpi.inputType)
    ? data.inputData
    : { ...(data.inputData ?? {}), value: data.inputValue };
  return prisma.$transaction(async (tx) => {
    const old = await tx.kpiResult.findUnique({
      where: {
        employeeId_kpiId_payrollPeriodId: {
          employeeId: data.employeeId,
          kpiId: data.kpiId,
          payrollPeriodId: data.payrollPeriodId,
        },
      },
    });
    const result = await tx.kpiResult.upsert({
      where: {
        employeeId_kpiId_payrollPeriodId: {
          employeeId: data.employeeId,
          kpiId: data.kpiId,
          payrollPeriodId: data.payrollPeriodId,
        },
      },
      create: {
        employeeId: data.employeeId,
        kpiId: data.kpiId,
        kpiRuleId: calculated.ruleId,
        payrollPeriodId: data.payrollPeriodId,
        inputValue: storedInputValue,
        inputData: storedInputData,
        resultType: calculated.resultType,
        calculatedAmount: calculated.amount,
        explanation: calculated.explanation,
        calculationSnapshot: calculated.snapshot,
        createdById: actor.id,
      },
      update: {
        kpiRuleId: calculated.ruleId,
        inputValue: storedInputValue,
        inputData: storedInputData,
        resultType: calculated.resultType,
        calculatedAmount: calculated.amount,
        explanation: calculated.explanation,
        calculationSnapshot: calculated.snapshot,
      },
    });
    await tx.kpiEntryHistory.create({
      data: {
        kpiResultId: result.id,
        oldValue: old
          ? {
              inputValue: old.inputValue === null ? null : Number(old.inputValue),
              inputData: old.inputData,
            }
          : Prisma.JsonNull,
        newValue: { inputValue: storedInputValue, inputData: storedInputData },
        changedById: actor.id,
      },
    });
    await writeAudit(
      {
        action: old ? 'KPI_RESULT_UPDATED' : 'KPI_RESULT_CREATED',
        entityType: 'KpiResult',
        entityId: result.id,
        oldValue: old,
        newValue: result,
        actorId: actor.id,
        branchId: employee.branchId,
        context: requestContext,
      },
      tx,
    );
    return result;
  });
}

function assertKpiScope(kpi, actor) {
  if (!actor.branchId) return;
  const targets = kpi.branches ?? [];
  if (
    !targets.length ||
    targets.some((item) => item.branchId !== actor.branchId) ||
    !targets.some((item) => item.branchId === actor.branchId)
  ) {
    throw new AppError('Global yoki boshqa filial qoidasini o‘zgartirib bo‘lmaydi.', 403);
  }
}

export async function inputGrid(query, user) {
  const period = await prisma.payrollPeriod.findUnique({ where: { id: query.payrollPeriodId } });
  if (!period) throw new AppError('Payroll davri topilmadi.', 404);
  const branchId = scopedBranch(user, query.branchId);
  const employees = await prisma.employee.findMany({
    where: {
      deletedAt: null,
      status: { not: 'DISMISSED' },
      ...(branchId ? { branchId } : {}),
      ...(query.positionId ? { positionId: query.positionId } : {}),
      ...(query.search
        ? {
            OR: [
              { firstName: { contains: query.search, mode: 'insensitive' } },
              { lastName: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: { branch: true, position: true },
    orderBy: [{ branch: { name: 'asc' } }, { firstName: 'asc' }],
  });
  const positionIds = [...new Set(employees.map((item) => item.positionId))];
  const kpis = await prisma.kpi.findMany({
    where: {
      isActive: true,
      deletedAt: null,
      OR: [
        { positions: { none: {} } },
        { positions: { some: { positionId: { in: positionIds } } } },
        { employees: { some: { employeeId: { in: employees.map((item) => item.id) } } } },
      ],
      ...(branchId
        ? { AND: { OR: [{ branches: { none: {} } }, { branches: { some: { branchId } } }] } }
        : {}),
    },
    include: { positions: true, employees: true, branches: true },
    orderBy: { name: 'asc' },
  });
  const results = await prisma.kpiResult.findMany({
    where: { payrollPeriodId: period.id, employeeId: { in: employees.map((item) => item.id) } },
  });
  return { period, employees, kpis, results };
}
