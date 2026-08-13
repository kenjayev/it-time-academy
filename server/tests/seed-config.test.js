import { describe, expect, it } from 'vitest';
import { seedMetrics } from '../prisma/seed-config.js';
import { rangesOverlap } from '../src/modules/compensation/range-overlap.js';

const rangedTypes = new Set(['RANGE', 'TIERED', 'TENURE', 'DATE_DEADLINE']);

describe('development compensation seed', () => {
  it('presentation qoidalarini database konfiguratsiyasi sifatida saqlaydi', () => {
    expect(seedMetrics).toHaveLength(32);
    expect(seedMetrics.reduce((total, metric) => total + metric.rules.length, 0)).toBe(89);
    expect(seedMetrics.map((metric) => metric.code)).toEqual(
      expect.arrayContaining([
        'OVERTIME',
        'ADMIN_FACEID_MISSING',
        'PAYMENT_COLLECTION_DEADLINE',
        'TEACHER_GROUP_PERCENT',
        'STUDENT_CERTIFICATE',
        'TEACHER_OWN_CERTIFICATE',
      ]),
    );
  });

  it('bir xil condition/exclusive group ichida range overlap qoldirmaydi', () => {
    for (const metric of seedMetrics) {
      const rules = metric.rules.filter((rule) => rangedTypes.has(rule.calculationType));
      for (let left = 0; left < rules.length; left += 1) {
        for (let right = left + 1; right < rules.length; right += 1) {
          expect(rangesOverlap(rules[left], rules[right]), `${metric.code}: ${left}/${right}`).toBe(
            false,
          );
        }
      }
    }
  });
});
