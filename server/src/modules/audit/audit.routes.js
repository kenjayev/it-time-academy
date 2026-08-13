import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { index } from './audit.controller.js';
import { auditListSchema } from './audit.validation.js';

export const auditRoutes = Router();
auditRoutes.get('/', authorize('audit.read'), validate(auditListSchema), asyncHandler(index));
