import { prisma } from '../../lib/prisma.js';

const listInclude = {
  branch: { select: { id: true, name: true, code: true } },
  position: { select: { id: true, name: true, code: true } },
};

export const employeeRepository = {
  list({ where, skip, take, orderBy }) {
    return Promise.all([
      prisma.employee.findMany({ where, skip, take, orderBy, include: listInclude }),
      prisma.employee.count({ where }),
    ]);
  },
  find(id) {
    return prisma.employee.findFirst({
      where: { id },
      include: {
        ...listInclude,
        salaryHistory: { orderBy: { effectiveFrom: 'desc' } },
        employeeGroups: { where: { endedAt: null }, include: { group: true } },
        payrolls: {
          take: 12,
          orderBy: { payrollPeriod: { year: 'desc' } },
          include: { payrollPeriod: true, items: true },
        },
        kpiResults: {
          take: 20,
          orderBy: { updatedAt: 'desc' },
          include: { kpi: true, payrollPeriod: true },
        },
        manualAdjustments: {
          take: 20,
          orderBy: { createdAt: 'desc' },
          include: { payrollPeriod: true },
        },
      },
    });
  },
};
