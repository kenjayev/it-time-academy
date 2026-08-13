import * as service from './branch.service.js';

export async function index(req, res) {
  res.json({ success: true, data: await service.listBranches(req.user) });
}
export async function show(req, res) {
  res.json({ success: true, data: await service.getBranch(req.params.id, req.user) });
}
export async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createBranch(req.validated.body, req.user, req.context),
  });
}
export async function update(req, res) {
  res.json({
    success: true,
    data: await service.updateBranch(req.params.id, req.validated.body, req.user, req.context),
  });
}
export async function remove(req, res) {
  res.json({
    success: true,
    data: await service.deleteBranch(req.params.id, req.user, req.context),
  });
}
