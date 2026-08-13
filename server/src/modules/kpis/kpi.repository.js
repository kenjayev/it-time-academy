import { prisma } from '../../lib/prisma.js';

const kpiInclude = {
  positions: { include: { position: true } },
  branches: { include: { branch: true } },
  employees: { include: { employee: { select: { id: true, firstName: true, lastName: true } } } },
};

export const kpiRepository = {
  list(where) {
    return prisma.kpi.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        ...kpiInclude,
        rules: { where: { isActive: true }, orderBy: [{ priority: 'desc' }, { minValue: 'asc' }] },
      },
    });
  },
  find(id) {
    return prisma.kpi.findFirst({
      where: { id, deletedAt: null },
      include: { ...kpiInclude, rules: { orderBy: [{ version: 'desc' }, { priority: 'desc' }] } },
    });
  },
  findRule(id) {
    return prisma.kpiRule.findUnique({ where: { id }, include: { kpi: { include: kpiInclude } } });
  },
  matrix({ where, skip, take, orderBy }) {
    return Promise.all([
      prisma.kpiRule.findMany({
        where,
        skip,
        take,
        orderBy,
        include: { kpi: { include: kpiInclude } },
      }),
      prisma.kpiRule.count({ where }),
    ]);
  },
};
