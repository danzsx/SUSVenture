import { createStarterBackpack } from '@core/player/backpack';

/**
 * Migração pura de save v1 (Fase 1) -> v2 (Fase 2).
 * Preserva todos os dados do jogador, relógio, clima, NPCs e flags,
 * inicializando os novos campos (backpack, households, daily, tabletBattery).
 */
export function migrateV1ToV2(raw: Record<string, unknown>): Record<string, unknown> {
  const prevState = (raw.state ?? {}) as Record<string, unknown>;
  const prevPlayer = (prevState.player ?? {}) as Record<string, unknown>;

  const migratedPlayer = {
    ...prevPlayer,
    tabletBattery: typeof prevPlayer.tabletBattery === 'number' ? prevPlayer.tabletBattery : 100,
  };

  return {
    ...raw,
    schemaVersion: 2,
    state: {
      ...prevState,
      player: migratedPlayer,
      backpack: prevState.backpack ?? createStarterBackpack(),
      households: prevState.households ?? {},
      daily: prevState.daily ?? {
        visitsCompleted: 0,
        yardsCleared: 0,
        recordsSynced: 0,
        probationScore: 0,
        brutusBefriendedToday: false,
      },
    },
  };
}
