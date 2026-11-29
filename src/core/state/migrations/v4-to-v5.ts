import { createInitialCampaignState, getActForDay } from '@core/world/outbreak-system';

/**
 * Migração pura de save v4 (Fase 4) -> v5 (Fase 5 Alpha).
 * Inicializa campaign (ato atual, risco de dengue, zonas visitadas, quests e eventos).
 */
export function migrateV4ToV5(raw: Record<string, unknown>): Record<string, unknown> {
  const prevState = (raw.state ?? {}) as Record<string, unknown>;
  const prevClock = (prevState.clock ?? { day: 1 }) as { day?: number };
  const prevPlayer = (prevState.player ?? {}) as { zoneId?: string };
  const base = createInitialCampaignState();
  const day = typeof prevClock.day === 'number' ? prevClock.day : 1;

  return {
    ...raw,
    schemaVersion: 5,
    state: {
      ...prevState,
      campaign: prevState.campaign ?? {
        ...base,
        currentAct: getActForDay(day),
        visitedZones: prevPlayer.zoneId ? [prevPlayer.zoneId] : base.visitedZones,
      },
    },
  };
}
