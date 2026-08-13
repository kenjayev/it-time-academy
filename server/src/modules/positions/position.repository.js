import { prisma } from '../../lib/prisma.js';

export const positionRepository = {
  list() {
    return prisma.position.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: {
            employees: { where: { deletedAt: null } },
            kpiPositions: { where: { kpi: { deletedAt: null } } },
          },
        },
      },
    });
  },
  find(id) {
    return prisma.position.findFirst({ where: { id, deletedAt: null } });
  },
  create(data, client = prisma) {
    return client.position.create({ data });
  },
  update(id, data, client = prisma) {
    return client.position.update({ where: { id }, data });
  },
};
