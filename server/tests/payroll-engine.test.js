import { describe, expect, it } from 'vitest';
import { calculatePayroll } from '../src/modules/payroll/payroll.engine.js';
import { canModifyPeriod } from '../src/modules/payroll/payroll.service.js';

describe('payroll engine', () => {
  it('bonus, jarima va avansni alohida hisoblaydi', () => {
    expect(
      calculatePayroll({
        fixedSalary: 5000000,
        additions: [{ amount: 500000 }, { amount: 300000 }],
        deductions: [{ amount: 200000 }],
        advanceAmount: 1000000,
      }),
    ).toEqual({
      fixedSalary: 5000000,
      totalBonus: 800000,
      totalPenalty: 200000,
      advanceAmount: 1000000,
      grossSalary: 5800000,
      finalSalary: 4600000,
    });
  });
  it('CLOSED davrni o‘zgartirishga ruxsat bermaydi', () => {
    expect(canModifyPeriod('OPEN')).toBe(true);
    expect(canModifyPeriod('CLOSED')).toBe(false);
    expect(canModifyPeriod('APPROVED')).toBe(false);
  });
});
