import { env } from '../config/env.js';
import { AppError } from '../lib/app-error.js';
import { authRepository } from '../modules/auth/auth.repository.js';
import { verifyToken } from '../modules/auth/auth.service.js';

export async function authenticate(request, _response, next) {
  try {
    const token = request.cookies?.[env.COOKIE_NAME];
    if (!token) throw new AppError('Tizimga kiring.', 401);
    const payload = verifyToken(token);
    const user = await authRepository.findById(payload.sub);
    if (!user || user.status !== 'ACTIVE') throw new AppError('Foydalanuvchi faol emas.', 401);
    request.user = user;
    request.permissions = new Set(user.role.permissions.map((item) => item.permission.code));
    next();
  } catch (error) {
    next(error);
  }
}

export const authorize =
  (...required) =>
  (request, _response, next) => {
    if (!required.every((permission) => request.permissions?.has(permission))) {
      return next(new AppError('Bu amal uchun ruxsatingiz yetarli emas.', 403));
    }
    return next();
  };

/** Branch foydalanuvchisi URL yoki body orqali boshqa filialga o‘tib keta olmaydi. */
export function scopedBranch(user, requestedBranchId) {
  if (user.role.code === 'SUPER_ADMIN') return requestedBranchId || undefined;
  if (!user.branchId) throw new AppError('Foydalanuvchiga filial biriktirilmagan.', 403);
  if (requestedBranchId && requestedBranchId !== user.branchId)
    throw new AppError('Boshqa filial ma’lumotlarini ko‘rish mumkin emas.', 403);
  return user.branchId;
}
