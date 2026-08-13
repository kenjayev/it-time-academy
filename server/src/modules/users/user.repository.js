import { prisma } from '../../lib/prisma.js';

const publicUserSelect = {
  id: true,
  name: true,
  email: true,
  roleId: true,
  branchId: true,
  employeeId: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  role: true,
  branch: true,
  employee: { select: { id: true, firstName: true, lastName: true } },
};

export const userRepository = {
  list(where = {}) {
    return prisma.user.findMany({
      where,
      orderBy: { name: 'asc' },
      select: publicUserSelect,
    });
  },
  roles() {
    return prisma.role.findMany({
      orderBy: { name: 'asc' },
      include: { permissions: { include: { permission: true } } },
    });
  },
  create(data, client = prisma) {
    return client.user.create({ data, select: publicUserSelect });
  },
  find(id) {
    return prisma.user.findUnique({ where: { id }, select: publicUserSelect });
  },
};
