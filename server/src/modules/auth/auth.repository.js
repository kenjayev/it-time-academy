import { prisma } from '../../lib/prisma.js';

const userInclude = {
  role: { include: { permissions: { include: { permission: true } } } },
  branch: { select: { id: true, name: true, code: true } },
  employee: { select: { id: true, firstName: true, lastName: true, photoUrl: true } },
};

export const authRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email }, include: userInclude });
  },
  findById(id) {
    return prisma.user.findUnique({ where: { id }, include: userInclude });
  },
  touchLogin(id) {
    return prisma.user.update({ where: { id }, data: { lastLoginAt: new Date() } });
  },
};
