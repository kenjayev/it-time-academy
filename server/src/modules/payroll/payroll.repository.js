import { prisma } from '../../lib/prisma.js';

export const payrollRepository = {
  listPeriods() {
    return prisma.payrollPeriod.findMany({
      orderBy: [{ year: 'desc' }, { month: 'desc' }],
      include: { _count: { select: { payrolls: true } } },
    });
  },
  findPeriodByDate(year, month) {
    return prisma.payrollPeriod.findUnique({ where: { year_month: { year, month } } });
  },
  findPeriod(id) {
    return prisma.payrollPeriod.findUnique({ where: { id } });
  },
  payrolls(where) {
    return prisma.payroll.findMany({
      where,
      include: { employee: { include: { branch: true, position: true } }, items: true },
      orderBy: { employee: { firstName: 'asc' } },
    });
  },
};
