import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './employee.controller.js';
import {
  createEmployeeSchema,
  employeeIdSchema,
  updateEmployeeSchema,
} from './employee.validation.js';
export const employeeRoutes = Router();
employeeRoutes.get('/', authorize('employees.read'), asyncHandler(controller.index));
employeeRoutes.get(
  '/:id',
  authorize('employees.read'),
  validate(employeeIdSchema),
  asyncHandler(controller.show),
);
employeeRoutes.post(
  '/',
  authorize('employees.create'),
  validate(createEmployeeSchema),
  asyncHandler(controller.create),
);
employeeRoutes.patch(
  '/:id',
  authorize('employees.update'),
  validate(updateEmployeeSchema),
  asyncHandler(controller.update),
);
employeeRoutes.delete(
  '/:id',
  authorize('employees.delete'),
  validate(employeeIdSchema),
  asyncHandler(controller.remove),
);
