import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './branch.controller.js';
import { branchIdSchema, createBranchSchema, updateBranchSchema } from './branch.validation.js';

export const branchRoutes = Router();
branchRoutes.get('/', authorize('branches.read'), asyncHandler(controller.index));
branchRoutes.get(
  '/:id',
  authorize('branches.read'),
  validate(branchIdSchema),
  asyncHandler(controller.show),
);
branchRoutes.post(
  '/',
  authorize('branches.create'),
  validate(createBranchSchema),
  asyncHandler(controller.create),
);
branchRoutes.patch(
  '/:id',
  authorize('branches.update'),
  validate(updateBranchSchema),
  asyncHandler(controller.update),
);
branchRoutes.delete(
  '/:id',
  authorize('branches.delete'),
  validate(branchIdSchema),
  asyncHandler(controller.remove),
);
