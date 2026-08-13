import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './config/env.js';
import { serialize } from './lib/serialize.js';
import { authenticate } from './middleware/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import { notFound } from './middleware/not-found.js';
import { requestContext } from './middleware/request-context.js';
import { auditRoutes } from './modules/audit/audit.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { branchRoutes } from './modules/branches/branch.routes.js';
import { compensationRoutes } from './modules/compensation/compensation.routes.js';
import { dashboardRoutes } from './modules/dashboard/dashboard.routes.js';
import { employeeRoutes } from './modules/employees/employee.routes.js';
import { kpiRoutes } from './modules/kpis/kpi.routes.js';
import { payrollRoutes } from './modules/payroll/payroll.routes.js';
import { positionRoutes } from './modules/positions/position.routes.js';
import { userRoutes } from './modules/users/user.routes.js';

export const app = express();
app.set('trust proxy', env.TRUST_PROXY);
app.disable('x-powered-by');
app.use(helmet());
app.use(
  cors({ origin: env.CLIENT_URL.split(',').map((value) => value.trim()), credentials: true }),
);
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: env.NODE_ENV === 'test' ? 1000 : 500,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Juda ko‘p so‘rov yuborildi. Birozdan keyin urinib ko‘ring.',
    },
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(requestContext);
app.use((_request, response, next) => {
  const json = response.json.bind(response);
  response.json = (payload) => json(serialize(payload));
  next();
});

app.get('/api/v1/health', (_request, response) =>
  response.json({ success: true, data: { service: 'it-time-academy-api', status: 'ok' } }),
);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', authenticate);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/branches', branchRoutes);
app.use('/api/v1/positions', positionRoutes);
app.use('/api/v1/employees', employeeRoutes);
app.use('/api/v1/kpis', kpiRoutes);
app.use('/api/v1/compensation', compensationRoutes);
app.use('/api/v1/payroll', payrollRoutes);
app.use('/api/v1/audit', auditRoutes);
app.use('/api/v1/users', userRoutes);
app.use(notFound);
app.use(errorHandler);
