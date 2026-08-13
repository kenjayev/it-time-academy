import * as service from './kpi.service.js';
export async function index(req, res) {
  res.json({ success: true, data: await service.listKpis(req.query, req.user) });
}
export async function matrix(req, res) {
  const result = await service.listMatrix(req.query, req.user);
  res.json({ success: true, ...result });
}
export async function create(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createKpi(req.validated.body, req.user, req.context),
  });
}
export async function update(req, res) {
  res.json({
    success: true,
    data: await service.updateKpi(req.params.id, req.validated.body, req.user, req.context),
  });
}
export async function createRule(req, res) {
  res.status(201).json({
    success: true,
    data: await service.createRule(req.params.id, req.validated.body, req.user, req.context),
  });
}
export async function updateRule(req, res) {
  res.json({
    success: true,
    data: await service.versionRule(req.params.id, req.validated.body, req.user, req.context),
  });
}
export async function bulk(req, res) {
  res.json({
    success: true,
    data: await service.bulkRules(req.validated.body, req.user, req.context),
  });
}
export async function preview(req, res) {
  res.json({ success: true, data: await service.preview(req.validated.body, req.user) });
}
export async function saveResult(req, res) {
  res.json({
    success: true,
    data: await service.saveResult(req.validated.body, req.user, req.context),
  });
}
export async function grid(req, res) {
  res.json({ success: true, data: await service.inputGrid(req.query, req.user) });
}
