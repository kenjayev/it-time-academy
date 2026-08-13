import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/app-error.js';
import { authRepository } from './auth.repository.js';

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    branchId: user.branchId,
    branch: user.branch,
    employee: user.employee,
    role: { id: user.role.id, name: user.role.name, code: user.role.code },
    permissions: user.role.permissions.map((item) => item.permission.code),
  };
}

export async function login({ email, password }) {
  const user = await authRepository.findByEmail(email.toLowerCase());
  if (!user || user.status !== 'ACTIVE' || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError('Email yoki parol noto‘g‘ri.', 401);
  }
  const token = jwt.sign({ sub: user.id }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
  await authRepository.touchLogin(user.id);
  return { token, user: publicUser(user) };
}

export async function currentUser(id) {
  const user = await authRepository.findById(id);
  if (!user || user.status !== 'ACTIVE') throw new AppError('Sessiya amal qilmaydi.', 401);
  return publicUser(user);
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw new AppError('Sessiya muddati tugagan. Qayta kiring.', 401);
  }
}
