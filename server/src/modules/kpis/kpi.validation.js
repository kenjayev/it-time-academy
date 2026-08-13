import { z } from 'zod';

const nullableNumber = z.union([z.coerce.number(), z.null()]).optional();
export const ruleSchema = z.object({
  ruleKey: z.string().min(2).optional(),
  name: z.string().min(2),
  calculationType: z.enum([
    'FIXED',
    'PER_UNIT',
    'RANGE',
    'PERCENTAGE',
    'PERCENTAGE_OF_SALARY',
    'PERCENTAGE_OF_DAILY_SALARY',
    'BOOLEAN',
    'TENURE',
    'DATE_DEADLINE',
    'TIERED',
    'SELECT',
  ]),
  minValue: nullableNumber,
  maxValue: nullableNumber,
  minInclusive: z.boolean().optional(),
  maxInclusive: z.boolean().optional(),
  resultType: z.enum(['BONUS', 'PENALTY', 'NONE', 'WARNING', 'INTERVIEW', 'DISMISSAL_WARNING']),
  amountType: z.enum(['FIXED', 'PER_UNIT', 'RATE']).optional(),
  amount: nullableNumber,
  rate: nullableNumber,
  unit: z.string().nullish(),
  priority: z.coerce.number().int().optional(),
  conditions: z.record(z.string(), z.any()).optional(),
  config: z.record(z.string(), z.any()).nullish(),
  exclusiveGroup: z.string().nullish(),
  effectiveFrom: z.union([z.iso.date(), z.date()]),
  effectiveTo: z.union([z.iso.date(), z.date()]).nullish(),
  isActive: z.boolean().optional(),
});
const kpiBody = z.object({
  name: z.string().min(2),
  code: z
    .string()
    .min(2)
    .max(60)
    .transform((v) => v.trim().toUpperCase()),
  category: z.enum(['KPI', 'BONUS', 'PENALTY', 'ALLOWANCE', 'COMMISSION', 'REWARD', 'DEDUCTION']),
  description: z.string().nullish(),
  inputType: z.enum(['PERCENTAGE', 'COUNT', 'MONEY', 'HOURS', 'DAYS', 'BOOLEAN', 'DATE', 'SELECT']),
  unit: z.string().nullish(),
  selectionOptions: z.any().nullish(),
  recurrence: z.enum(['ONCE', 'DAILY', 'WEEKLY', 'MONTHLY', 'EVENT']).optional(),
  isPayrollRelevant: z.boolean().optional(),
  isActive: z.boolean().optional(),
  positionIds: z.array(z.string()).optional(),
  branchIds: z.array(z.string()).optional(),
  employeeIds: z.array(z.string()).optional(),
  rules: z.array(ruleSchema).optional(),
});
const envelope = (body, params = z.any().optional(), query = z.any().optional()) =>
  z.object({ body, params, query });
export const createKpiSchema = envelope(kpiBody);
export const updateKpiSchema = envelope(
  kpiBody.partial().omit({ rules: true }),
  z.object({ id: z.string() }),
);
export const createRuleSchema = envelope(ruleSchema, z.object({ id: z.string() }));
export const updateRuleSchema = envelope(ruleSchema.partial(), z.object({ id: z.string() }));
export const previewSchema = envelope(
  z.object({
    kpiId: z.string(),
    employeeId: z.string().optional(),
    inputValue: z.any(),
    inputData: z.any().nullish(),
    context: z.record(z.string(), z.any()).optional(),
    period: z
      .object({ year: z.coerce.number().int(), month: z.coerce.number().int().min(1).max(12) })
      .optional(),
  }),
);
export const saveResultSchema = envelope(
  z.object({
    employeeId: z.string(),
    kpiId: z.string(),
    payrollPeriodId: z.string(),
    inputValue: z.any(),
    inputData: z.any().nullish(),
  }),
);
export const bulkRuleSchema = envelope(
  z.object({
    ids: z.array(z.string()).min(1),
    action: z.enum([
      'ENABLE',
      'DISABLE',
      'DUPLICATE',
      'ASSIGN_POSITIONS',
      'ASSIGN_BRANCHES',
      'CHANGE_DATE',
    ]),
    targetIds: z.array(z.string()).optional(),
    effectiveFrom: z.iso.date().optional(),
  }),
);
