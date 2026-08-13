import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { authorize } from '../../middleware/auth.js';
import { show } from './dashboard.controller.js';
export const dashboardRoutes = Router();
dashboardRoutes.get('/', authorize('dashboard.read'), asyncHandler(show));
