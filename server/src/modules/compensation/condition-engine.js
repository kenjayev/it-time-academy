import Decimal from 'decimal.js';

const blockedSegments = new Set(['__proto__', 'prototype', 'constructor']);

function getPath(source, path) {
  const segments = String(path).split('.');
  if (segments.some((segment) => blockedSegments.has(segment))) return undefined;
  return segments.reduce((value, segment) => value?.[segment], source);
}

function comparable(value) {
  if (value === null || value === undefined || value === '') return value;
  if (typeof value === 'number' || Decimal.isDecimal(value)) return new Decimal(value);
  return value;
}

function compare(leftValue, operator, rightValue) {
  const left = comparable(leftValue);
  const right = comparable(rightValue);
  const numeric = Decimal.isDecimal(left) && Decimal.isDecimal(right);
  const equals = numeric ? left.equals(right) : left === right;
  switch (operator) {
    case 'EQ':
      return equals;
    case 'NE':
      return !equals;
    case 'GT':
      return numeric ? left.greaterThan(right) : left > right;
    case 'GTE':
      return numeric ? left.greaterThanOrEqualTo(right) : left >= right;
    case 'LT':
      return numeric ? left.lessThan(right) : left < right;
    case 'LTE':
      return numeric ? left.lessThanOrEqualTo(right) : left <= right;
    case 'IN':
      return Array.isArray(rightValue) && rightValue.some((item) => compare(leftValue, 'EQ', item));
    case 'NOT_IN':
      return (
        Array.isArray(rightValue) && !rightValue.some((item) => compare(leftValue, 'EQ', item))
      );
    case 'BETWEEN':
      return (
        Array.isArray(rightValue) &&
        compare(leftValue, 'GTE', rightValue[0]) &&
        compare(leftValue, 'LTE', rightValue[1])
      );
    case 'EXISTS':
      return rightValue
        ? leftValue !== undefined && leftValue !== null
        : leftValue === undefined || leftValue === null;
    default:
      return false;
  }
}

/**
 * Structured condition daraxtini xavfsiz baholaydi. Hech qachon raw JavaScript eval qilinmaydi.
 */
export function matchesConditions(condition, context) {
  if (!condition || Object.keys(condition).length === 0) return true;
  if (Array.isArray(condition.all))
    return condition.all.every((item) => matchesConditions(item, context));
  if (Array.isArray(condition.any))
    return condition.any.some((item) => matchesConditions(item, context));
  if (condition.not) return !matchesConditions(condition.not, context);
  if (!condition.field || !condition.operator) return false;
  return compare(getPath(context, condition.field), condition.operator, condition.value);
}

export { getPath };
