import { createInitialEconomyState } from '@core/player/economy';

/**
 * Migração pura de save v3 (Fase 3) -> v4 (Fase 4).
 * Inicializa economy, gossipLog e arcadeRecords preservando todos os dados anteriores.
 */
export function migrateV3ToV4(raw: Record<string, unknown>): Record<string, unknown> {
  const prevState = (raw.state ?? {}) as Record<string, unknown>;

  return {
    ...raw,
    schemaVersion: 4,
    state: {
      ...prevState,
      economy: prevState.economy ?? createInitialEconomyState(),
      gossipLog: Array.isArray(prevState.gossipLog) ? prevState.gossipLog : [],
      arcadeRecords: prevState.arcadeRecords ?? {
        bestScore: 0,
        bestRank: 'none',
        runsCompleted: 0,
        history: [],
      },
    },
  };
}
