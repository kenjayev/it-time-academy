import Decimal from 'decimal.js';
import { getPath, matchesConditions } from './condition-engine.js';

const asDecimal = (value, fallback = 0) => new Decimal(value ?? fallback);
const asNumber = (value) => (value === null || value === undefined ? null : Number(value));

function valueForRule(rule, input) {
  if (rule.calculationType === 'DATE_DEADLINE') {
    const date = new Date(input.value ?? input.data?.date);
    return Number.isNaN(date.getTime()) ? null : date.getUTCDate();
  }
  if (rule.calculationType === 'TENURE')
    return input.context?.employee?.tenureMonths ?? input.value;
  return input.value;
}

function inRange(rule, value) {
  if (value === null || value === undefined || value === '') return false;
  if (rule.config?.expectedValue !== undefined)
    return Boolean(value) === Boolean(rule.config.expectedValue);
  if (rule.calculationType === 'BOOLEAN')
    return Boolean(value) === Boolean(rule.config?.expectedValue ?? true);
  if (rule.calculationType === 'SELECT') {
    const accepted =
      rule.config?.values ?? (rule.config?.value !== undefined ? [rule.config.value] : []);
    return accepted.some((item) => String(item) === String(value));
  }
  if (rule.calculationType === 'FIXED') return true;
  const current = asDecimal(value);
  const min =
    rule.minValue === null || rule.minValue === undefined ? null : asDecimal(rule.minValue);
  const max =
    rule.maxValue === null || rule.maxValue === undefined ? null : asDecimal(rule.maxValue);
  if (min && (rule.minInclusive === false ? current.lessThanOrEqualTo(min) : current.lessThan(min)))
    return false;
  if (
    max &&
    (rule.maxInclusive === false ? current.greaterThanOrEqualTo(max) : current.greaterThan(max))
  )
    return false;
  return true;
}

function effective(rule, at) {
  const asUtcDay = (value) => {
    const date = new Date(value);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  };
  const date = asUtcDay(at ?? Date.now());
  if (rule.isActive === false) return false;
  if (asUtcDay(rule.effectiveFrom) > date) return false;
  if (rule.effectiveTo && asUtcDay(rule.effectiveTo) < date) return false;
  return true;
}

function amountForRule(rule, input, context) {
  const amount = asDecimal(rule.amount);
  const rate = asDecimal(rule.rate);
  const salary = asDecimal(context.employee?.fixedSalary);
  const units = () =>
    rule.config?.unitField
      ? asDecimal(getPath({ ...context, input }, rule.config.unitField))
      : asDecimal(input.value);

  switch (rule.calculationType) {
    case 'PERCENTAGE_OF_SALARY':
      return salary.times(rate).dividedBy(100);
    case 'PERCENTAGE_OF_DAILY_SALARY': {
      const workDays = asDecimal(context.period?.workDays ?? 26);
      return salary.dividedBy(workDays).times(rate).dividedBy(100);
    }
    case 'PERCENTAGE':
      return asDecimal(input.value).times(rate).dividedBy(100);
    case 'PER_UNIT':
      return amount.times(units());
    default:
      if (rule.amountType === 'PER_UNIT') return amount.times(units());
      if (rule.amountType === 'RATE') return asDecimal(input.value).times(rate);
      return amount;
  }
}

function rangeLabel(rule) {
  if (rule.calculationType === 'BOOLEAN')
    return rule.config?.expectedValue === false ? 'Yo‘q' : 'Ha';
  if (rule.calculationType === 'SELECT')
    return (rule.config?.values ?? [rule.config?.value]).join(', ');
  const min = asNumber(rule.minValue);
  const max = asNumber(rule.maxValue);
  if (min === null && max === null) return 'Barcha qiymatlar';
  if (min === null) return `< ${max}`;
  if (max === null) return `${min}+`;
  return `${min}–${max}`;
}

export function ruleMatches(rule, input, context, at = new Date()) {
  const enrichedInput = { ...input, context };
  const value = valueForRule(rule, enrichedInput);
  return effective(rule, at) && matchesConditions(rule.conditions, context) && inRange(rule, value);
}

/** Generic qoida natijasini Decimal orqali hisoblaydi va auditga yaroqli snapshot qaytaradi. */
export function calculateCompensationRule(rule, input, context = {}, at = new Date()) {
  if (!ruleMatches(rule, input, context, at)) return null;
  const calculated = amountForRule(rule, input, context).toDecimalPlaces(2);
  const amount = ['NONE', 'WARNING', 'INTERVIEW', 'DISMISSAL_WARNING'].includes(rule.resultType)
    ? new Decimal(0)
    : calculated.abs();
  return {
    ruleId: rule.id,
    ruleKey: rule.ruleKey,
    version: rule.version,
    resultType: rule.resultType,
    amount: amount.toNumber(),
    actions: rule.config?.actions ?? [],
    explanation: `${rule.name}: ${rangeLabel(rule)} → ${rule.resultType}`,
    snapshot: {
      ruleId: rule.id,
      ruleKey: rule.ruleKey,
      version: rule.version,
      ruleName: rule.name,
      input: input.value ?? input.data,
      range: rangeLabel(rule),
      result: rule.resultType,
      amount: amount.toNumber(),
      formula: rule.calculationType,
      conditions: rule.conditions,
      actions: rule.config?.actions ?? [],
    },
  };
}

export function calculateCompensationRules(rules, input, context = {}, at = new Date()) {
  const matches = rules
    .map((rule) => ({ rule, result: calculateCompensationRule(rule, input, context, at) }))
    .filter((item) => item.result)
    .sort((a, b) => b.rule.priority - a.rule.priority || b.rule.version - a.rule.version);
  const selected = [];
  const exclusive = new Set();
  for (const item of matches) {
    if (item.rule.exclusiveGroup) {
      if (exclusive.has(item.rule.exclusiveGroup)) continue;
      exclusive.add(item.rule.exclusiveGroup);
    }
    selected.push(item.result);
  }
  return selected;
}

export function calculateKpiResult(kpi, rules, input, context = {}, at = new Date()) {
  const results = calculateCompensationRules(rules, input, context, at);
  const result = results[0] ?? {
    resultType: 'NONE',
    amount: 0,
    explanation: 'Mos qoida topilmadi.',
    snapshot: { kpiName: kpi.name, input: input.value, result: 'NONE', amount: 0 },
  };
  return {
    ...result,
    snapshot: { kpiId: kpi.id, kpiName: kpi.name, kpiCode: kpi.code, ...result.snapshot },
  };
}
