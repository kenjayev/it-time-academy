import { previewCompensation } from './compensation.service.js';
export async function previewController(req, res) {
  res.json({ success: true, data: await previewCompensation(req.validated.body, req.user) });
}
