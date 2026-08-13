import { prisma } from '../../lib/prisma.js';

export const dashboardRepository = {
  employeeCount(where) {
    return prisma.employee.count({ where });
  },
  branchCount(where) {
    return prisma.branch.count({ where });
  },
  payrolls(where) {
    return prisma.payroll.findMany({
      where,
      select: { finalSalary: true, totalBonus: true, totalPenalty: true },
    });
  },
};
