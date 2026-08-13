import { auditRepository } from './audit.repository.js';
import { pagination } from '../../lib/pagination.js';
import { serialize } from '../../lib/serialize.js';

const secretFields = new Set(['password', 'passwordHash', 'token', 'jwt']);

function auditValue(value) {
  const serialized = serialize(value);
  if (Array.isArray(serialized)) return serialized.map(auditValue);
  if (serialized && typeof serialized === 'object')
    return Object.fromEntries(
      Object.entries(serialized).map(([key, child]) => [
        key,
        secretFields.has(key) ? '[HIDDEN]' : auditValue(child),
      ]),
    );
  return serialized;
}

export function writeAudit(
  { action, entityType, entityId, oldValue, newValue, reason, actorId, branchId, context },
  client,
) {
  return auditRepository.create(
    {
      action,
      entityType,
      entityId,
      oldValue: auditValue(oldValue),
      newValue: auditValue(newValue),
      reason,
      actorId,
      branchId,
      ipAddress: context?.ipAddress,
      userAgent: context?.userAgent,
    },
    client,
  );
}

export async function listAudit(query, user) {
  const { page, limit, skip } = pagination(query);
  const where = {
    ...(user.role.code === 'SUPER_ADMIN' ? {} : { branchId: user.branchId }),
    ...(query.entityType ? { entityType: query.entityType } : {}),
    ...(query.action ? { action: query.action } : {}),
  };
  const [data, total] = await auditRepository.list({ where, skip, take: limit });
  return { data, meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) } };
}
