import bcrypt from 'bcrypt';
import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import { scopedBranch } from '../../middleware/auth.js';
import { writeAudit } from '../audit/audit.service.js';
import { userRepository } from './user.repository.js';

export const listUsers = (actor) =>
  userRepository.list(actor.branchId ? { branchId: actor.branchId } : {});
export const listRoles = () => userRepository.roles();

async function userTarget(data, actor, fallbackBranchId) {
  const requestedBranchId = data.branchId === undefined ? fallbackBranchId : data.branchId;
  const branchId = scopedBranch(actor, requestedBranchId);
  const role = await prisma.role.findUnique({ where: { id: data.roleId } });
  if (!role) throw new AppError('Role topilmadi.', 422);
  if (actor.branchId && role.code === 'SUPER_ADMIN')
    throw new AppError('Filial foydalanuvchisi Super Admin role’ini bera olmaydi.', 403);
  if (role.code === 'SUPER_ADMIN' && branchId)
    throw new AppError('Super Admin barcha filiallar scope’ida bo‘lishi kerak.', 422);
  if (role.code !== 'SUPER_ADMIN' && !branchId)
    throw new AppError('Bu role uchun filialni tanlash majburiy.', 422);
  if (data.employeeId) {
    const employee = await prisma.employee.findFirst({
      where: { id: data.employeeId, deletedAt: null },
    });
    if (!employee) throw new AppError('Biriktiriladigan xodim topilmadi.', 422);
    scopedBranch(actor, employee.branchId);
    if (branchId && employee.branchId !== branchId)
      throw new AppError('Xodim va foydalanuvchi filiali bir xil bo‘lishi kerak.', 422);
  }
  return branchId ?? null;
}

export async function createUser(data, actor, context) {
  const { password, ...rest } = data;
  const branchId = await userTarget(rest, actor);
  const passwordHash = await bcrypt.hash(password, 12);
  return prisma.$transaction(async (tx) => {
    const user = await userRepository.create(
      { ...rest, branchId, email: rest.email.toLowerCase(), passwordHash },
      tx,
    );
    await writeAudit(
      {
        action: 'USER_CREATED',
        entityType: 'User',
        entityId: user.id,
        newValue: { ...user, passwordHash: '[HIDDEN]' },
        actorId: actor.id,
        branchId: user.branchId,
        context,
      },
      tx,
    );
    return user;
  });
}

export async function updateUser(id, data, actor, context) {
  const old = await userRepository.find(id);
  if (!old) throw new AppError('Foydalanuvchi topilmadi.', 404);
  scopedBranch(actor, old.branchId);
  const changes = { ...data };
  if (changes.roleId || changes.branchId !== undefined || changes.employeeId !== undefined)
    changes.branchId = await userTarget(
      {
        roleId: changes.roleId ?? old.roleId,
        branchId: changes.branchId,
        employeeId: changes.employeeId ?? old.employeeId,
      },
      actor,
      old.branchId,
    );
  if (changes.password) {
    changes.passwordHash = await bcrypt.hash(changes.password, 12);
    delete changes.password;
  }
  if (changes.email) changes.email = changes.email.toLowerCase();
  const user = await prisma.user.update({
    where: { id },
    data: changes,
    select: {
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
    },
  });
  await writeAudit({
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: id,
    oldValue: old,
    newValue: user,
    actorId: actor.id,
    branchId: user.branchId,
    context,
  });
  return user;
}
