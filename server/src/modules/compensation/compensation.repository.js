import { kpiRepository } from '../kpis/kpi.repository.js';
export const compensationRepository = { findKpi: (id) => kpiRepository.find(id) };
