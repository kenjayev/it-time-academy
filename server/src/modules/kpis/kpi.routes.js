import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './kpi.controller.js';
import {
  bulkRuleSchema,
  createKpiSchema,
  createRuleSchema,
  previewSchema,
  saveResultSchema,
  updateKpiSchema,
  updateRuleSchema,
} from './kpi.validation.js';
export const kpiRoutes = Router();
kpiRoutes.get('/', authorize('kpi.read'), asyncHandler(controller.index));
kpiRoutes.get('/matrix', authorize('kpi.read'), asyncHandler(controller.matrix));
kpiRoutes.get('/input-grid', authorize('kpi.input'), asyncHandler(controller.grid));
kpiRoutes.post(
  '/',
  authorize('kpi.manage'),
  validate(createKpiSchema),
  asyncHandler(controller.create),
);
kpiRoutes.patch(
  '/:id',
  authorize('kpi.manage'),
  validate(updateKpiSchema),
  asyncHandler(controller.update),
);
kpiRoutes.post(
  '/:id/rules',
  authorize('kpi.manage'),
  validate(createRuleSchema),
  asyncHandler(controller.createRule),
);
kpiRoutes.patch(
  '/rules/:id',
  authorize('kpi.manage'),
  validate(updateRuleSchema),
  asyncHandler(controller.updateRule),
);
kpiRoutes.post(
  '/rules/bulk',
  authorize('kpi.manage'),
  validate(bulkRuleSchema),
  asyncHandler(controller.bulk),
);
kpiRoutes.post(
  '/preview',
  authorize('kpi.read'),
  validate(previewSchema),
  asyncHandler(controller.preview),
);
kpiRoutes.put(
  '/results',
  authorize('kpi.input'),
  validate(saveResultSchema),
  asyncHandler(controller.saveResult),
);
