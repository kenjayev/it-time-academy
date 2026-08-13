import Decimal from 'decimal.js';

const money = (value) => new Decimal(value ?? 0).toDecimalPlaces(2);

/**
 * Moliyaviy yig‘indilar Decimal bilan hisoblanadi; JavaScript float xatolari payrollga kirmaydi.
 */
export function calculatePayroll({
  fixedSalary,
  additions = [],
  deductions = [],
  advanceAmount = 0,
}) {
  const salary = money(fixedSalary);
  const totalBonus = additions.reduce(
    (total, item) => total.plus(money(item.amount)),
    new Decimal(0),
  );
  const penalties = deductions.reduce(
    (total, item) => total.plus(money(item.amount)),
    new Decimal(0),
  );
  const advance = money(advanceAmount);
  const grossSalary = salary.plus(totalBonus);
  const totalPenalty = penalties.plus(advance);
  const finalSalary = grossSalary.minus(totalPenalty);
  return {
    fixedSalary: salary.toNumber(),
    totalBonus: totalBonus.toNumber(),
    totalPenalty: penalties.toNumber(),
    advanceAmount: advance.toNumber(),
    grossSalary: grossSalary.toNumber(),
    finalSalary: finalSalary.toNumber(),
  };
}
