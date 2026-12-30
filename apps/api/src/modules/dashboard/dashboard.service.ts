import { getDashboardDb } from './db.js';
import { fetchActiveUsersStats, fetchDashboardCounts } from './dashboard.repository.js';
import type { ActiveUsersStats, DashboardSummary } from './schemas.js';

export function getDashboardSummary(month?: string): DashboardSummary {
  return fetchDashboardCounts(getDashboardDb(), month);
}

export function getActiveUsersStats(): ActiveUsersStats {
  return fetchActiveUsersStats(getDashboardDb());
}
