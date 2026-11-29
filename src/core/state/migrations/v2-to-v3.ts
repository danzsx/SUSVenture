import { createEmptyRoutePlan } from '@core/minigames/route-planner';

/**
 * Migração pura de save v2 (Fase 2) -> v3 (Fase 3 Vertical Slice).
 * Adiciona routePlan, daily.chartsAudited e household.chartAuditedToday preservando tudo.
 */
export function migrateV2ToV3(raw: Record<string, unknown>): Record<string, unknown> {
  const prevState = (raw.state ?? {}) as Record<string, unknown>;
  const prevDaily = (prevState.daily ?? {}) as Record<string, unknown>;
  const prevHouseholds = (prevState.households ?? {}) as Record<string, Record<string, unknown>>;

  const migratedHouseholds: Record<string, Record<string, unknown>> = {};
  for (const [id, h] of Object.entries(prevHouseholds)) {
    migratedHouseholds[id] = {
      ...h,
      chartAuditedToday: typeof h.chartAuditedToday === 'boolean' ? h.chartAuditedToday : false,
    };
  }

  return {
    ...raw,
    schemaVersion: 3,
    state: {
      ...prevState,
      households: migratedHouseholds,
      routePlan: prevState.routePlan ?? createEmptyRoutePlan(),
      daily: {
        ...prevDaily,
        chartsAudited: typeof prevDaily.chartsAudited === 'number' ? prevDaily.chartsAudited : 0,
      },
    },
  };
}
