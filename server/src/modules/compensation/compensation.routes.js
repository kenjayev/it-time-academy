import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { previewController } from './compensation.controller.js';
import { previewSchema } from './compensation.validation.js';
export const compensationRoutes = Router();
compensationRoutes.post(
  '/preview',
  authorize('kpi.read'),
  validate(previewSchema),
  asyncHandler(previewController),
);
