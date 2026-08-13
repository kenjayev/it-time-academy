import { describe, expect, it, vi } from 'vitest';
import { authorize, scopedBranch } from '../src/middleware/auth.js';

describe('authorization', () => {
  it('permission bo‘lmasa 403 xato beradi', () => {
    const next = vi.fn();
    authorize('payroll.close')({ permissions: new Set(['payroll.read']) }, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });
  it('branch manager boshqa filialga o‘ta olmaydi', () => {
    expect(() => scopedBranch({ role: { code: 'BRANCH_MANAGER' }, branchId: 'a' }, 'b')).toThrow(
      'Boshqa filial',
    );
    expect(scopedBranch({ role: { code: 'BRANCH_MANAGER' }, branchId: 'a' })).toBe('a');
  });
});
