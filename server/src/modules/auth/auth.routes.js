import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../../lib/async-handler.js';
import { authenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { currentController, loginController, logoutController } from './auth.controller.js';
import { loginSchema } from './auth.validation.js';

export const authRoutes = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  message: {
    success: false,
    message: 'Kirish urinishlari ko‘payib ketdi. 15 daqiqadan keyin urinib ko‘ring.',
  },
});
authRoutes.post('/login', loginLimiter, validate(loginSchema), asyncHandler(loginController));
authRoutes.post('/logout', logoutController);
authRoutes.get('/me', authenticate, asyncHandler(currentController));
