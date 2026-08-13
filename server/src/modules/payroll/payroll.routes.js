import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './payroll.controller.js';
import {
  adjustmentSchema,
  advanceSchema,
  periodIdSchema,
  periodSchema,
  reopenSchema,
  transitionSchema,
} from './payroll.validation.js';
export const payrollRoutes = Router();
const authorizeTransition = (request, response, next) => {
  const permission =
    request.validated.body.action === 'CLOSE' ? 'payroll.close' : 'payroll.approve';
  return authorize(permission)(request, response, next);
};
payrollRoutes.get('/periods', authorize('payroll.read'), asyncHandler(controller.periods));
payrollRoutes.post(
  '/periods',
  authorize('payroll.calculate'),
  validate(periodSchema),
  asyncHandler(controller.createPeriod),
);
payrollRoutes.get('/grid', authorize('payroll.read'), asyncHandler(controller.grid));
payrollRoutes.post(
  '/periods/:id/calculate',
  authorize('payroll.calculate'),
  validate(periodIdSchema),
  asyncHandler(controller.calculate),
);
payrollRoutes.post(
  '/periods/:id/transition',
  validate(transitionSchema),
  authorizeTransition,
  asyncHandler(controller.transition),
);
payrollRoutes.post(
  '/periods/:id/reopen',
  authorize('payroll.reopen'),
  validate(reopenSchema),
  asyncHandler(controller.reopen),
);
payrollRoutes.post(
  '/adjustments',
  authorize('payroll.adjust'),
  validate(adjustmentSchema),
  asyncHandler(controller.adjustment),
);
payrollRoutes.post(
  '/advances',
  authorize('payroll.adjust'),
  validate(advanceSchema),
  asyncHandler(controller.advance),
);
