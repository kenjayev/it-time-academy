import * as service from './position.service.js';
export async function index(_req, res) {
  res.json({ success: true, data: await service.listPositions() });
}
export async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createPosition(req.validated.body, req.user, req.context),
  });
}
export async function update(req, res) {
  res.json({
    success: true,
    data: await service.updatePosition(req.params.id, req.validated.body, req.user, req.context),
  });
}
export async function remove(req, res) {
  res.json({
    success: true,
    data: await service.deletePosition(req.params.id, req.user, req.context),
  });
}
