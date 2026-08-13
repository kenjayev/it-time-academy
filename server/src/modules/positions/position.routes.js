import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './position.controller.js';
import {
  createPositionSchema,
  positionIdSchema,
  updatePositionSchema,
} from './position.validation.js';
export const positionRoutes = Router();
positionRoutes.get('/', authorize('positions.read'), asyncHandler(controller.index));
positionRoutes.post(
  '/',
  authorize('positions.create'),
  validate(createPositionSchema),
  asyncHandler(controller.create),
);
positionRoutes.patch(
  '/:id',
  authorize('positions.update'),
  validate(updatePositionSchema),
  asyncHandler(controller.update),
);
positionRoutes.delete(
  '/:id',
  authorize('positions.delete'),
  validate(positionIdSchema),
  asyncHandler(controller.remove),
);
