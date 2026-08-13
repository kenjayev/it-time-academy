import { prisma } from '../../lib/prisma.js';

export const branchRepository = {
  list(where) {
    return prisma.branch.findMany({
      where,
      orderBy: { name: 'asc' },
      include: {
        managerEmployee: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { employees: { where: { deletedAt: null } } } },
      },
    });
  },
  find(id) {
    return prisma.branch.findFirst({
      where: { id, deletedAt: null },
      include: {
        managerEmployee: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
        employees: {
          where: { deletedAt: null },
          include: { position: true },
          orderBy: [{ status: 'asc' }, { firstName: 'asc' }],
        },
      },
    });
  },
  create(data) {
    return prisma.branch.create({ data });
  },
  update(id, data) {
    return prisma.branch.update({ where: { id }, data });
  },
};
