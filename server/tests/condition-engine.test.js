import { describe, expect, it } from 'vitest';
import { matchesConditions } from '../src/modules/compensation/condition-engine.js';

const context = {
  employee: { tenureMonths: 14, groupCount: 4 },
  branch: { studentCount: 25, type: 'SMALL' },
};

describe('structured condition engine', () => {
  it('all/any/not va comparison operatorlarini evalsiz ishlatadi', () => {
    expect(
      matchesConditions(
        {
          all: [
            { field: 'employee.tenureMonths', operator: 'GTE', value: 12 },
            { field: 'employee.groupCount', operator: 'LTE', value: 4 },
            {
              any: [
                { field: 'branch.type', operator: 'EQ', value: 'SMALL' },
                { field: 'branch.studentCount', operator: 'LT', value: 10 },
              ],
            },
          ],
        },
        context,
      ),
    ).toBe(true);
    expect(
      matchesConditions(
        { not: { field: 'branch.studentCount', operator: 'GTE', value: 30 } },
        context,
      ),
    ).toBe(true);
  });

  it('prototype pathlarni o‘qimaydi', () => {
    expect(
      matchesConditions({ field: '__proto__.polluted', operator: 'EXISTS', value: true }, context),
    ).toBe(false);
  });
});
