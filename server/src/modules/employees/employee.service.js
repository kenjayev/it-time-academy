import { AppError } from '../../lib/app-error.js';
import { dayBefore } from '../../lib/date.js';
import { pagination, paginationMeta } from '../../lib/pagination.js';
import { prisma } from '../../lib/prisma.js';
import { scopedBranch } from '../../middleware/auth.js';
import { writeAudit } from '../audit/audit.service.js';
import { employeeRepository } from './employee.repository.js';

const sortFields = {
  firstName: 'firstName',
  lastName: 'lastName',
  fixedSalary: 'fixedSalary',
  rating: 'rating',
  hireDate: 'hireDate',
  createdAt: 'createdAt',
};

async function assertRelations(branchId, positionId) {
  const [branch, position] = await Promise.all([
    prisma.branch.findFirst({ where: { id: branchId, deletedAt: null, status: 'ACTIVE' } }),
    prisma.position.findFirst({ where: { id: positionId, deletedAt: null, status: 'ACTIVE' } }),
  ]);
  if (!branch) throw new AppError('Filial mavjud emas yoki faol emas.', 422);
  if (!position) throw new AppError('Lavozim mavjud emas yoki faol emas.', 422);
}

export async function listEmployees(query, user) {
  const { page, limit, skip } = pagination(query);
  const branchId = scopedBranch(user, query.branchId);
  const search = query.search?.trim();
  const where = {
    deletedAt: query.status === 'DISMISSED' ? { not: null } : null,
    ...(branchId ? { branchId } : {}),
    ...(query.positionId ? { positionId: query.positionId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(search
      ? {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { middleName: { contains: search, mode: 'insensitive' } },
            { primaryPhone: { contains: search } },
            { pinfl: { contains: search } },
          ],
        }
      : {}),
  };
  const orderBy = {
    [sortFields[query.sortBy] ?? 'createdAt']: query.sortOrder === 'asc' ? 'asc' : 'desc',
  };
  const [data, total] = await employeeRepository.list({ where, skip, take: limit, orderBy });
  return { data, meta: paginationMeta(page, limit, total) };
}

export async function getEmployee(id, user) {
  const employee = await employeeRepository.find(id);
  if (!employee) throw new AppError('Xodim topilmadi.', 404);
  scopedBranch(user, employee.branchId);
  const auditLogs = await prisma.auditLog.findMany({
    where: { entityType: 'Employee', entityId: id },
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: { actor: { select: { id: true, name: true } } },
  });
  return { ...employee, auditLogs };
}

export async function createEmployee(data, actor, context) {
  const branchId = scopedBranch(actor, data.branchId);
  await assertRelations(branchId, data.positionId);
  const salary = Number(data.fixedSalary ?? 0);
  const reviewDate = new Date(data.hireDate);
  reviewDate.setUTCMonth(reviewDate.getUTCMonth() + 3);
  return prisma.$transaction(async (tx) => {
    const employee = await tx.employee.create({ data: { ...data, branchId, fixedSalary: salary } });
    await tx.employeeSalaryHistory.create({
      data: {
        employeeId: employee.id,
        amount: salary,
        effectiveFrom: new Date(data.hireDate),
        changedById: actor.id,
        reason: 'Boshlang‘ich oylik',
      },
    });
    await tx.salaryReview.create({
      data: { employeeId: employee.id, dueDate: reviewDate, createdById: actor.id },
    });
    await writeAudit(
      {
        action: 'EMPLOYEE_CREATED',
        entityType: 'Employee',
        entityId: employee.id,
        newValue: employee,
        actorId: actor.id,
        branchId,
        context,
      },
      tx,
    );
    return employee;
  });
}

export async function updateEmployee(id, data, actor, context) {
  const old = await getEmployee(id, actor);
  const branchId = scopedBranch(actor, data.branchId ?? old.branchId);
  const positionId = data.positionId ?? old.positionId;
  await assertRelations(branchId, positionId);
  const salaryChanged =
    data.fixedSalary !== undefined && Number(data.fixedSalary) !== Number(old.fixedSalary);
  const salaryEffectiveFrom = new Date(data.salaryEffectiveFrom ?? new Date());
  if (
    salaryChanged &&
    old.salaryHistory[0] &&
    salaryEffectiveFrom <= new Date(old.salaryHistory[0].effectiveFrom)
  )
    throw new AppError('Yangi oylik sanasi joriy oylik sanasidan keyin bo‘lishi kerak.', 422);
  const employeeData = { ...data };
  const salaryReason = employeeData.salaryReason;
  delete employeeData.salaryEffectiveFrom;
  delete employeeData.salaryReason;
  if (employeeData.status === 'DISMISSED' && old.status !== 'DISMISSED') {
    employeeData.terminationDate ??= new Date();
    employeeData.deletedAt = new Date();
  } else if (
    old.status === 'DISMISSED' &&
    employeeData.status &&
    employeeData.status !== 'DISMISSED'
  ) {
    employeeData.terminationDate = null;
    employeeData.deletedAt = null;
  }
  return prisma.$transaction(async (tx) => {
    if (salaryChanged) {
      /** Eski oylik davrini yopib, yangi davr yaratish tarixiy payrollni saqlaydi. */
      await tx.employeeSalaryHistory.updateMany({
        where: { employeeId: id, effectiveTo: null },
        data: { effectiveTo: dayBefore(salaryEffectiveFrom) },
      });
      await tx.employeeSalaryHistory.create({
        data: {
          employeeId: id,
          amount: Number(data.fixedSalary),
          effectiveFrom: salaryEffectiveFrom,
          changedById: actor.id,
          reason: salaryReason ?? 'Oylik yangilandi',
        },
      });
    }
    const employee = await tx.employee.update({
      where: { id },
      data: { ...employeeData, branchId, positionId },
    });
    await writeAudit(
      {
        action: salaryChanged ? 'SALARY_CHANGED' : 'EMPLOYEE_UPDATED',
        entityType: 'Employee',
        entityId: id,
        oldValue: old,
        newValue: employee,
        actorId: actor.id,
        branchId,
        context,
      },
      tx,
    );
    return employee;
  });
}

export async function deleteEmployee(id, actor, context) {
  const old = await getEmployee(id, actor);
  return prisma.$transaction(async (tx) => {
    const employee = await tx.employee.update({
      where: { id },
      data: { status: 'DISMISSED', terminationDate: new Date(), deletedAt: new Date() },
    });
    await writeAudit(
      {
        action: 'EMPLOYEE_DISMISSED',
        entityType: 'Employee',
        entityId: id,
        oldValue: old,
        newValue: employee,
        actorId: actor.id,
        branchId: old.branchId,
        context,
      },
      tx,
    );
    return employee;
  });
}
