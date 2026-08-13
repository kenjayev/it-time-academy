import * as service from './user.service.js';
export async function index(req, res) {
  res.json({ success: true, data: await service.listUsers(req.user) });
}
export async function roles(_req, res) {
  res.json({ success: true, data: await service.listRoles() });
}
export async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createUser(req.validated.body, req.user, req.context),
  });
}
export async function update(req, res) {
  res.json({
    success: true,
    data: await service.updateUser(req.params.id, req.validated.body, req.user, req.context),
  });
}
