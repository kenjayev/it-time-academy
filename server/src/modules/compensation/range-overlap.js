function dateRangesOverlap(left, right) {
  const leftEnd = left.effectiveTo ? new Date(left.effectiveTo).getTime() : Infinity;
  const rightEnd = right.effectiveTo ? new Date(right.effectiveTo).getTime() : Infinity;
  return (
    new Date(left.effectiveFrom).getTime() <= rightEnd &&
    new Date(right.effectiveFrom).getTime() <= leftEnd
  );
}

function numberRange(rule) {
  return {
    min: rule.minValue === null || rule.minValue === undefined ? -Infinity : Number(rule.minValue),
    max: rule.maxValue === null || rule.maxValue === undefined ? Infinity : Number(rule.maxValue),
  };
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object')
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${key}:${canonical(value[key])}`)
      .join(',')}}`;
  return JSON.stringify(value);
}

export function rangesOverlap(left, right) {
  if (!dateRangesOverlap(left, right)) return false;
  if (canonical(left.conditions ?? {}) !== canonical(right.conditions ?? {})) return false;
  if ((left.exclusiveGroup ?? '') !== (right.exclusiveGroup ?? '')) return false;
  const a = numberRange(left);
  const b = numberRange(right);
  if (a.max < b.min || b.max < a.min) return false;
  if (a.max === b.min) return left.maxInclusive !== false && right.minInclusive !== false;
  if (b.max === a.min) return right.maxInclusive !== false && left.minInclusive !== false;
  return true;
}
