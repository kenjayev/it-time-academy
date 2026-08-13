import * as service from './payroll.service.js';
export async function periods(_req, res) {
  res.json({ success: true, data: await service.listPeriods() });
}
export async function createPeriod(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createPeriod(req.validated.body, req.user, req.context),
  });
}
export async function grid(req, res) {
  res.json({ success: true, data: await service.listPayrollGrid(req.query, req.user) });
}
export async function calculate(req, res) {
  res.json({
    success: true,
    data: await service.calculatePeriod(req.params.id, req.user, req.context),
  });
}
export async function transition(req, res) {
  res.json({
    success: true,
    data: await service.transitionPeriod(
      req.params.id,
      req.validated.body.action,
      req.user,
      req.context,
    ),
  });
}
export async function reopen(req, res) {
  res.json({
    success: true,
    data: await service.reopenPeriod(
      req.params.id,
      req.validated.body.reason,
      req.user,
      req.context,
    ),
  });
}
export async function adjustment(req, res) {
  res.status(201).json({
    success: true,
    data: await service.addAdjustment(req.validated.body, req.user, req.context),
  });
}
export async function advance(req, res) {
  res.status(201).json({
    success: true,
    data: await service.addAdvance(req.validated.body, req.user, req.context),
  });
}
