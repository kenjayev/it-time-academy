import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import { writeAudit } from '../audit/audit.service.js';
import { positionRepository } from './position.repository.js';

export const listPositions = () => positionRepository.list();
export async function createPosition(data, actor, context) {
  return prisma.$transaction(async (tx) => {
    const position = await positionRepository.create(data, tx);
    await writeAudit(
      {
        action: 'POSITION_CREATED',
        entityType: 'Position',
        entityId: position.id,
        newValue: position,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return position;
  });
}
export async function updatePosition(id, data, actor, context) {
  const old = await positionRepository.find(id);
  if (!old) throw new AppError('Lavozim topilmadi.', 404);
  return prisma.$transaction(async (tx) => {
    const position = await positionRepository.update(id, data, tx);
    await writeAudit(
      {
        action: 'POSITION_UPDATED',
        entityType: 'Position',
        entityId: id,
        oldValue: old,
        newValue: position,
        actorId: actor.id,
        context,
      },
      tx,
    );
    return position;
  });
}
export async function deletePosition(id, actor, context) {
  const count = await prisma.employee.count({ where: { positionId: id, deletedAt: null } });
  if (count) throw new AppError('Xodimlarga biriktirilgan lavozimni o‘chirib bo‘lmaydi.', 409);
  return updatePosition(id, { status: 'INACTIVE', deletedAt: new Date() }, actor, context);
}
