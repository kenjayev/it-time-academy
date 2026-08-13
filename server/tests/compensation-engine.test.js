import { describe, expect, it } from 'vitest';
import {
  calculateCompensationRule,
  calculateCompensationRules,
  calculateKpiResult,
} from '../src/modules/compensation/compensation.engine.js';

const base = {
  id: 'r1',
  ruleKey: 'RULE',
  version: 1,
  name: 'Qoida',
  calculationType: 'RANGE',
  resultType: 'BONUS',
  amountType: 'FIXED',
  amount: 500000,
  minInclusive: true,
  maxInclusive: true,
  priority: 1,
  conditions: {},
  effectiveFrom: '2026-01-01',
  isActive: true,
};
const context = {
  employee: { fixedSalary: 5200000, tenureMonths: 14, groupCount: 4 },
  branch: { studentCount: 25 },
  period: { workDays: 26 },
};

describe('generic compensation engine', () => {
  it.each([
    [54.9, 0, 54.9],
    [55, 55, 64.9],
    [64.9, 55, 64.9],
    [65, 65, 69.9],
    [69.9, 65, 69.9],
    [70, 70, 74.9],
    [74.9, 70, 74.9],
    [75, 75, 79.9],
    [79.9, 75, 79.9],
    [80, 80, 84.9],
    [84.9, 80, 84.9],
    [85, 85, 89.9],
    [89.9, 85, 89.9],
    [90, 90, 100],
    [100, 90, 100],
  ])('%s qiymatni o‘z oralig‘ida topadi', (value, minValue, maxValue) => {
    expect(
      calculateCompensationRule({ ...base, minValue, maxValue }, { value }, context),
    ).not.toBeNull();
  });

  it('range tashqarisini tanlamaydi', () => {
    expect(
      calculateCompensationRule({ ...base, minValue: 85, maxValue: 89.9 }, { value: 90 }, context),
    ).toBeNull();
  });

  it('effectiveTo sanasining oxirgi kunini inclusive hisoblaydi', () => {
    const result = calculateCompensationRule(
      { ...base, minValue: 80, maxValue: 90, effectiveTo: '2026-08-31' },
      { value: 85 },
      context,
      new Date('2026-08-31T23:59:59.999Z'),
    );
    expect(result).not.toBeNull();
  });

  it('per-unit summani hisoblaydi', () => {
    const result = calculateCompensationRule(
      {
        ...base,
        calculationType: 'PER_UNIT',
        amountType: 'PER_UNIT',
        amount: 30000,
        minValue: null,
        maxValue: null,
      },
      { value: 7 },
      context,
    );
    expect(result.amount).toBe(210000);
  });

  it('oylik va kunlik oylik foizini hisoblaydi', () => {
    const salary = calculateCompensationRule(
      {
        ...base,
        calculationType: 'PERCENTAGE_OF_SALARY',
        rate: 10,
        config: { expectedValue: true },
      },
      { value: true },
      context,
    );
    const daily = calculateCompensationRule(
      {
        ...base,
        calculationType: 'PERCENTAGE_OF_DAILY_SALARY',
        rate: 50,
        config: { expectedValue: true },
      },
      { value: true },
      context,
    );
    expect(salary.amount).toBe(520000);
    expect(daily.amount).toBe(100000);
  });

  it('deadline sanasining kunini range bilan tekshiradi', () => {
    const result = calculateCompensationRule(
      { ...base, calculationType: 'DATE_DEADLINE', minValue: 16, maxValue: 20, amount: 400000 },
      { value: '2026-08-20' },
      context,
    );
    expect(result.amount).toBe(400000);
  });

  it('tenure tierdan faqat eng katta mos tierni oladi', () => {
    const rules = [
      {
        ...base,
        id: 'six',
        calculationType: 'TENURE',
        minValue: 6,
        maxValue: null,
        amount: 300000,
        priority: 10,
        exclusiveGroup: 'TENURE',
      },
      {
        ...base,
        id: 'year',
        calculationType: 'TENURE',
        minValue: 12,
        maxValue: null,
        amount: 500000,
        priority: 20,
        exclusiveGroup: 'TENURE',
      },
    ];
    const results = calculateCompensationRules(rules, { value: 14 }, context);
    expect(results).toHaveLength(1);
    expect(results[0].amount).toBe(500000);
  });

  it('guruh sonini multiplier sifatida oladi', () => {
    const result = calculateKpiResult(
      { id: 'k1', name: 'Guruh KPI', code: 'GROUP' },
      [
        {
          ...base,
          minValue: 85,
          maxValue: 89.9,
          amount: 500000,
          amountType: 'PER_UNIT',
          config: { unitField: 'employee.groupCount' },
        },
      ],
      { value: 87 },
      context,
    );
    expect(result.amount).toBe(2000000);
  });
});
