import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './user.controller.js';
import { createUserSchema, updateUserSchema } from './user.validation.js';
export const userRoutes = Router();
userRoutes.get('/', authorize('users.read'), asyncHandler(controller.index));
userRoutes.get('/roles', authorize('users.read'), asyncHandler(controller.roles));
userRoutes.post(
  '/',
  authorize('users.manage'),
  validate(createUserSchema),
  asyncHandler(controller.create),
);
userRoutes.patch(
  '/:id',
  authorize('users.manage'),
  validate(updateUserSchema),
  asyncHandler(controller.update),
);
