import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import { scopedBranch } from '../../middleware/auth.js';
import { writeAudit } from '../audit/audit.service.js';
import { branchRepository } from './branch.repository.js';

export function listBranches(user) {
  const branchId = scopedBranch(user);
  return branchRepository.list({ deletedAt: null, ...(branchId ? { id: branchId } : {}) });
}

export async function getBranch(id, user) {
  scopedBranch(user, id);
  const branch = await branchRepository.find(id);
  if (!branch) throw new AppError('Filial topilmadi.', 404);
  const now = new Date();
  const period = await prisma.payrollPeriod.findUnique({
    where: { year_month: { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 } },
  });
  const payrolls = period
    ? await prisma.payroll.findMany({
        where: { payrollPeriodId: period.id, employee: { branchId: id } },
        select: {
          id: true,
          fixedSalary: true,
          totalBonus: true,
          totalPenalty: true,
          advanceAmount: true,
          finalSalary: true,
          status: true,
          employee: { select: { id: true, firstName: true, lastName: true } },
        },
        orderBy: { employee: { firstName: 'asc' } },
      })
    : [];
  const kpis = period
    ? await prisma.kpiResult.findMany({
        where: { payrollPeriodId: period.id, employee: { branchId: id } },
        select: {
          id: true,
          inputValue: true,
          inputData: true,
          resultType: true,
          calculatedAmount: true,
          employee: { select: { id: true, firstName: true, lastName: true } },
          kpi: { select: { id: true, name: true, unit: true, inputType: true } },
        },
        orderBy: { updatedAt: 'desc' },
      })
    : [];
  const rewards = await prisma.branchReward.findMany({
    where: { branchId: id },
    orderBy: { createdAt: 'desc' },
    take: 12,
  });
  const sum = (key) => payrolls.reduce((total, item) => total + Number(item[key]), 0);
  const percentageKpis = kpis.filter((item) => item.kpi.inputType === 'PERCENTAGE');
  return {
    ...branch,
    period,
    payrolls,
    kpiResults: kpis,
    rewards,
    metrics: {
      employees: branch.employees.length,
      activeEmployees: branch.employees.filter((item) => item.status === 'ACTIVE').length,
      payrollFund: sum('finalSalary'),
      bonus: sum('totalBonus'),
      penalty: sum('totalPenalty'),
      averageKpi: percentageKpis.length
        ? percentageKpis.reduce((total, item) => total + Number(item.inputValue ?? 0), 0) /
          percentageKpis.length
        : 0,
    },
  };
}

export async function createBranch(data, actor, context) {
  return prisma.$transaction(async (tx) => {
    const branch = await tx.branch.create({ data });
    await writeAudit(
      {
        action: 'BRANCH_CREATED',
        entityType: 'Branch',
        entityId: branch.id,
        newValue: branch,
        actorId: actor.id,
        branchId: branch.id,
        context,
      },
      tx,
    );
    return branch;
  });
}

export async function updateBranch(id, data, actor, context) {
  scopedBranch(actor, id);
  const old = await branchRepository.find(id);
  if (!old) throw new AppError('Filial topilmadi.', 404);
  if (data.managerEmployeeId) {
    const manager = await prisma.employee.findFirst({
      where: { id: data.managerEmployeeId, branchId: id, deletedAt: null },
    });
    if (!manager) throw new AppError('Filial rahbari shu filial xodimi bo‘lishi kerak.', 422);
  }
  return prisma.$transaction(async (tx) => {
    const branch = await tx.branch.update({ where: { id }, data });
    await writeAudit(
      {
        action: 'BRANCH_UPDATED',
        entityType: 'Branch',
        entityId: id,
        oldValue: old,
        newValue: branch,
        actorId: actor.id,
        branchId: id,
        context,
      },
      tx,
    );
    return branch;
  });
}

export async function deleteBranch(id, actor, context) {
  const active = await prisma.employee.count({
    where: { branchId: id, status: { not: 'DISMISSED' }, deletedAt: null },
  });
  if (active) throw new AppError('Faol xodimlari bor filialni o‘chirib bo‘lmaydi.', 409);
  return updateBranch(
    id,
    { status: 'INACTIVE', deletedAt: new Date(), managerEmployeeId: null },
    actor,
    context,
  );
}
