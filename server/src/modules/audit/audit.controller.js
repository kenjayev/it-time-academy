import { listAudit } from './audit.service.js';

export async function index(request, response) {
  const result = await listAudit(request.query, request.user);
  response.json({ success: true, ...result });
}
