import { describe, expect, it } from 'vitest';
import { rangesOverlap } from '../src/modules/compensation/range-overlap.js';

const rule = {
  minValue: 70,
  maxValue: 80,
  minInclusive: true,
  maxInclusive: true,
  conditions: {},
  exclusiveGroup: 'A',
  effectiveFrom: '2026-01-01',
};
describe('range overlap', () => {
  it('kesishgan intervalni aniqlaydi', () =>
    expect(rangesOverlap(rule, { ...rule, minValue: 75, maxValue: 90 })).toBe(true));
  it('ochiq chegara tegsa overlap emas', () =>
    expect(
      rangesOverlap({ ...rule, maxInclusive: false }, { ...rule, minValue: 80, maxValue: 90 }),
    ).toBe(false));
  it('boshqa conditiondagi intervalga ruxsat beradi', () =>
    expect(
      rangesOverlap(rule, {
        ...rule,
        minValue: 75,
        conditions: { field: 'branch.type', operator: 'EQ', value: 'SMALL' },
      }),
    ).toBe(false));
});
