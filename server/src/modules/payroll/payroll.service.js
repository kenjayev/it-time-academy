import { AppError } from '../../lib/app-error.js';
import { periodBounds } from '../../lib/date.js';
import { prisma } from '../../lib/prisma.js';
import { scopedBranch } from '../../middleware/auth.js';
import { writeAudit } from '../audit/audit.service.js';
import { calculatePayroll } from './payroll.engine.js';
import { payrollRepository } from './payroll.repository.js';

const editableStatuses = new Set(['DRAFT', 'OPEN', 'CALCULATED']);

export const canModifyPeriod = (status) => editableStatuses.has(status);

function assertGlobalPayrollAccess(actor) {
  if (actor.branchId)
    throw new AppError(
      'Butun tashkilot payroll holatini faqat global foydalanuvchi boshqara oladi.',
      403,
    );
}

const payrollItemTypes = new Set([
  'BASE_SALARY',
  'KPI_BONUS',
  'KPI_PENALTY',
  'MANUAL_BONUS',
  'MANUAL_PENALTY',
  'OVERTIME',
  'HOLIDAY_WORK',
  'SUNDAY_WORK',
  'CERTIFICATE',
  'TENURE',
  'COMMISSION',
  'ADVANCE',
  'OTHER',
]);

function itemTypeFor(result) {
  const configuredType = result.rule?.config?.payrollItemType;
  if (payrollItemTypes.has(configuredType)) return configuredType;
  if (result.kpi.category === 'COMMISSION') return 'COMMISSION';
  return result.resultType === 'PENALTY' ? 'KPI_PENALTY' : 'KPI_BONUS';
}

async function assertEditable(periodId, client = prisma) {
  const period = await client.payrollPeriod.findUnique({ where: { id: periodId } });
  if (!period) throw new AppError('Payroll davri topilmadi.', 404);
  if (!canModifyPeriod(period.status))
    throw new AppError('Tasdiqlangan yoki yopilgan davrni tahrirlab bo‘lmaydi.', 409);
  return period;
}

export const listPeriods = () => payrollRepository.listPeriods();

export async function createPeriod(data, actor, context) {
  assertGlobalPayrollAccess(actor);
  const period = await prisma.payrollPeriod.create({
    data: {
      year: data.year,
      month: data.month,
      status: data.open ? 'OPEN' : 'DRAFT',
      openedAt: data.open ? new Date() : null,
    },
  });
  await writeAudit({
    action: 'PAYROLL_PERIOD_CREATED',
    entityType: 'PayrollPeriod',
    entityId: period.id,
    newValue: period,
    actorId: actor.id,
    context,
  });
  return period;
}

export async function listPayrollGrid(query, user) {
  const period = await payrollRepository.findPeriodByDate(Number(query.year), Number(query.month));
  if (!period) throw new AppError('Payroll davri topilmadi.', 404);
  const branchId = scopedBranch(user, query.branchId);
  const where = {
    payrollPeriodId: period.id,
    ...(branchId ? { employee: { branchId } } : {}),
    ...(query.positionId
      ? { employee: { ...(branchId ? { branchId } : {}), positionId: query.positionId } }
      : {}),
  };
  const [payrolls, kpis] = await Promise.all([
    payrollRepository.payrolls(where),
    prisma.kpi.findMany({
      where: { isActive: true, isPayrollRelevant: true, deletedAt: null },
      select: { id: true, name: true, code: true, inputType: true },
      orderBy: { name: 'asc' },
    }),
  ]);
  return { period, payrolls, kpis };
}

export async function calculatePeriod(periodId, actor, context) {
  assertGlobalPayrollAccess(actor);
  return prisma.$transaction(
    async (tx) => {
      const period = await assertEditable(periodId, tx);
      const { start, end } = periodBounds(period.year, period.month);
      const employees = await tx.employee.findMany({
        where: {
          hireDate: { lte: end },
          OR: [{ terminationDate: null }, { terminationDate: { gte: start } }],
        },
        include: {
          salaryHistory: {
            where: {
              effectiveFrom: { lte: end },
              OR: [{ effectiveTo: null }, { effectiveTo: { gte: start } }],
            },
            orderBy: { effectiveFrom: 'desc' },
            take: 1,
          },
          kpiResults: { where: { payrollPeriodId: period.id }, include: { kpi: true, rule: true } },
          manualAdjustments: { where: { payrollPeriodId: period.id } },
          advances: {
            where: { payrollPeriodId: period.id, status: { in: ['PENDING', 'APPLIED'] } },
          },
        },
      });

      for (const employee of employees) {
        const salaryRecord = employee.salaryHistory[0];
        const fixedSalary = Number(salaryRecord?.amount ?? employee.fixedSalary);
        const additions = [];
        const deductions = [];
        const items = [
          {
            type: 'BASE_SALARY',
            name: 'Fiks oylik',
            amount: fixedSalary,
            isDeduction: false,
            sourceType: 'SALARY_HISTORY',
            sourceId: salaryRecord?.id,
            snapshot: {
              effectiveFrom: new Date(
                salaryRecord?.effectiveFrom ?? employee.hireDate,
              ).toISOString(),
            },
          },
        ];

        for (const result of employee.kpiResults) {
          if (
            !['BONUS', 'PENALTY'].includes(result.resultType) ||
            Number(result.calculatedAmount) === 0
          )
            continue;
          const item = {
            type: itemTypeFor(result),
            name: result.kpi.name,
            amount: Number(result.calculatedAmount),
            isDeduction: result.resultType === 'PENALTY',
            sourceType: 'KPI_RESULT',
            sourceId: result.id,
            kpiResultId: result.id,
            snapshot: result.calculationSnapshot,
          };
          items.push(item);
          (item.isDeduction ? deductions : additions).push(item);
        }

        for (const adjustment of employee.manualAdjustments) {
          const item = {
            type: adjustment.type === 'BONUS' ? 'MANUAL_BONUS' : 'MANUAL_PENALTY',
            name: adjustment.reason,
            amount: Number(adjustment.amount),
            isDeduction: adjustment.type === 'PENALTY',
            sourceType: 'MANUAL_ADJUSTMENT',
            sourceId: adjustment.id,
            snapshot: { notes: adjustment.notes, attachmentUrl: adjustment.attachmentUrl },
          };
          items.push(item);
          (item.isDeduction ? deductions : additions).push(item);
        }

        const advanceAmount = employee.advances.reduce(
          (sum, advance) => sum + Number(advance.amount),
          0,
        );
        if (advanceAmount)
          items.push({
            type: 'ADVANCE',
            name: 'Avans',
            amount: advanceAmount,
            isDeduction: true,
            sourceType: 'ADVANCE',
            snapshot: { advanceIds: employee.advances.map((item) => item.id) },
          });
        const totals = calculatePayroll({ fixedSalary, additions, deductions, advanceAmount });
        const snapshot = {
          period: { year: period.year, month: period.month },
          salaryRecordId: salaryRecord?.id,
          items: items.map(({ name, type, amount, isDeduction }) => ({
            name,
            type,
            amount,
            isDeduction,
          })),
          totals,
        };
        const payroll = await tx.payroll.upsert({
          where: {
            employeeId_payrollPeriodId: { employeeId: employee.id, payrollPeriodId: period.id },
          },
          create: {
            employeeId: employee.id,
            payrollPeriodId: period.id,
            ...totals,
            status: 'CALCULATED',
            calculationSnapshot: snapshot,
            calculatedAt: new Date(),
          },
          update: {
            ...totals,
            status: 'CALCULATED',
            calculationSnapshot: snapshot,
            calculatedAt: new Date(),
          },
        });
        await tx.payrollItem.deleteMany({ where: { payrollId: payroll.id } });
        await tx.payrollItem.createMany({
          data: items.map((item) => ({ ...item, payrollId: payroll.id })),
        });
        await tx.advance.updateMany({
          where: { employeeId: employee.id, payrollPeriodId: period.id, status: 'PENDING' },
          data: { status: 'APPLIED' },
        });
      }

      const updated = await tx.payrollPeriod.update({
        where: { id: period.id },
        data: { status: 'CALCULATED', calculatedAt: new Date() },
      });
      await writeAudit(
        {
          action: 'PAYROLL_CALCULATED',
          entityType: 'PayrollPeriod',
          entityId: period.id,
          oldValue: period,
          newValue: updated,
          actorId: actor.id,
          context,
        },
        tx,
      );
      return { period: updated, employeeCount: employees.length };
    },
    { timeout: 30000 },
  );
}

const transitions = {
  APPROVE: {
    allowed: ['CALCULATED'],
    period: 'APPROVED',
    payroll: 'APPROVED',
    date: 'approvedAt',
    audit: 'PAYROLL_APPROVED',
  },
  PAY: {
    allowed: ['APPROVED'],
    period: 'PAID',
    payroll: 'PAID',
    date: 'paidAt',
    audit: 'PAYROLL_PAID',
  },
  CLOSE: {
    allowed: ['PAID'],
    period: 'CLOSED',
    payroll: 'CLOSED',
    date: 'closedAt',
    audit: 'PAYROLL_CLOSED',
  },
};

export async function transitionPeriod(id, action, actor, context) {
  assertGlobalPayrollAccess(actor);
  const transition = transitions[action];
  if (!transition) throw new AppError('Noto‘g‘ri payroll amali.', 422);
  return prisma.$transaction(async (tx) => {
    const period = await tx.payrollPeriod.findUnique({ where: { id } });
    if (!period) throw new AppError('Payroll davri topilmadi.', 404);
    if (!transition.allowed.includes(period.status))
      throw new AppError(`${period.status} holatidan bu amalga o‘tib bo‘lmaydi.`, 409);
    const now = new Date();
    const updated = await tx.payrollPeriod.update({
      where: { id },
      data: { status: transition.period, [transition.date]: now },
    });
    await tx.payroll.updateMany({
      where: { payrollPeriodId: id },
      data: {
        status: transition.payroll,
        [transition.date === 'closedAt' ? 'updatedAt' : transition.date]: now,
      },
    });
    await writeAudit(
      {
        action: transition.audit,
        entityType: 'PayrollPeriod',
        entityId: id,
        oldValue: period,
        newValue: updated,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return updated;
  });
}

export async function reopenPeriod(id, reason, actor, context) {
  assertGlobalPayrollAccess(actor);
  return prisma.$transaction(async (tx) => {
    const period = await tx.payrollPeriod.findUnique({ where: { id } });
    if (!period || period.status !== 'CLOSED')
      throw new AppError('Faqat yopilgan davrni qayta ochish mumkin.', 409);
    const updated = await tx.payrollPeriod.update({
      where: { id },
      data: {
        status: 'OPEN',
        calculatedAt: null,
        approvedAt: null,
        paidAt: null,
        closedAt: null,
      },
    });
    await tx.payroll.updateMany({
      where: { payrollPeriodId: id },
      data: { status: 'DRAFT', approvedAt: null, paidAt: null },
    });
    await writeAudit(
      {
        action: 'PAYROLL_REOPENED',
        entityType: 'PayrollPeriod',
        entityId: id,
        oldValue: period,
        newValue: updated,
        reason,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return updated;
  });
}

export async function addAdjustment(data, actor, context) {
  const period = await assertEditable(data.payrollPeriodId);
  const employee = await prisma.employee.findUnique({ where: { id: data.employeeId } });
  if (!employee) throw new AppError('Xodim topilmadi.', 404);
  scopedBranch(actor, employee.branchId);
  const adjustment = await prisma.manualAdjustment.create({
    data: { ...data, createdById: actor.id },
  });
  await writeAudit({
    action: data.type === 'BONUS' ? 'MANUAL_BONUS_ADDED' : 'MANUAL_PENALTY_ADDED',
    entityType: 'ManualAdjustment',
    entityId: adjustment.id,
    newValue: adjustment,
    actorId: actor.id,
    branchId: employee.branchId,
    context,
  });
  return { ...adjustment, periodStatus: period.status };
}

export async function addAdvance(data, actor, context) {
  await assertEditable(data.payrollPeriodId);
  const employee = await prisma.employee.findUnique({ where: { id: data.employeeId } });
  if (!employee) throw new AppError('Xodim topilmadi.', 404);
  scopedBranch(actor, employee.branchId);
  const advance = await prisma.advance.create({ data });
  await writeAudit({
    action: 'ADVANCE_ADDED',
    entityType: 'Advance',
    entityId: advance.id,
    newValue: advance,
    actorId: actor.id,
    branchId: employee.branchId,
    context,
  });
  return advance;
}
