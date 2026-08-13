import { dashboard } from './dashboard.service.js';
export async function show(req, res) {
  res.json({ success: true, data: await dashboard(req.user) });
}
