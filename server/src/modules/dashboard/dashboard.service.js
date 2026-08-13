import { prisma } from '../../lib/prisma.js';
import { scopedBranch } from '../../middleware/auth.js';
import { dashboardRepository } from './dashboard.repository.js';

export async function dashboard(user) {
  const branchId = scopedBranch(user);
  const employeeWhere = { deletedAt: null, ...(branchId ? { branchId } : {}) };
  const now = new Date();
  const period = await prisma.payrollPeriod.findUnique({
    where: { year_month: { year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 } },
  });
  const payrollWhere = {
    ...(period ? { payrollPeriodId: period.id } : { id: '__none__' }),
    ...(branchId ? { employee: { branchId } } : {}),
  };
  const [totalEmployees, activeEmployees, branchCount, payrolls, branches, topRating, recentAudit] =
    await Promise.all([
      dashboardRepository.employeeCount(employeeWhere),
      dashboardRepository.employeeCount({ ...employeeWhere, status: 'ACTIVE' }),
      dashboardRepository.branchCount({ deletedAt: null, ...(branchId ? { id: branchId } : {}) }),
      dashboardRepository.payrolls(payrollWhere),
      prisma.branch.findMany({
        where: { deletedAt: null, ...(branchId ? { id: branchId } : {}) },
        include: { _count: { select: { employees: { where: { deletedAt: null } } } } },
        orderBy: { name: 'asc' },
      }),
      prisma.employee.findMany({
        where: employeeWhere,
        take: 5,
        orderBy: { rating: 'desc' },
        include: { branch: true, position: true },
      }),
      prisma.auditLog.findMany({
        where: branchId ? { branchId } : {},
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { name: true } } },
      }),
    ]);
  const sum = (key) => payrolls.reduce((total, item) => total + Number(item[key]), 0);
  return {
    metrics: {
      totalEmployees,
      activeEmployees,
      branchCount,
      payroll: sum('finalSalary'),
      bonus: sum('totalBonus'),
      penalty: sum('totalPenalty'),
    },
    branches: branches.map((branch) => ({
      id: branch.id,
      name: branch.name,
      employees: branch._count.employees,
    })),
    topRating,
    recentAudit,
    period,
  };
}
