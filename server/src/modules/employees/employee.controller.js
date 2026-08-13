import * as service from './employee.service.js';
export async function index(req, res) {
  const result = await service.listEmployees(req.query, req.user);
  res.json({ success: true, ...result });
}
export async function show(req, res) {
  res.json({ success: true, data: await service.getEmployee(req.params.id, req.user) });
}
export async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createEmployee(req.validated.body, req.user, req.context),
  });
}
export async function update(req, res) {
  res.json({
    success: true,
    data: await service.updateEmployee(req.params.id, req.validated.body, req.user, req.context),
  });
}
export async function remove(req, res) {
  res.json({
    success: true,
    data: await service.deleteEmployee(req.params.id, req.user, req.context),
  });
}
