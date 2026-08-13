import { prisma } from '../../lib/prisma.js';

export const auditRepository = {
  create(data, client = prisma) {
    return client.auditLog.create({ data });
  },
  list({ where, skip, take }) {
    return Promise.all([
      prisma.auditLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          actor: { select: { id: true, name: true, email: true } },
          branch: { select: { id: true, name: true } },
        },
      }),
      prisma.auditLog.count({ where }),
    ]);
  },
};
