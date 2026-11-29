import { createDefaultSettings } from '../../player/difficulty';

export function migrateV6ToV7(raw: Record<string, unknown>): Record<string, unknown> {
  const state = (raw.state ?? {}) as Record<string, unknown>;
  const defaults = createDefaultSettings();

  return {
    ...raw,
    schemaVersion: 7,
    state: {
      ...state,
      settings: state.settings ?? defaults,
      notebook: state.notebook ?? {
        unlockedEntryIds: ['nb-causo-concurso'],
        unlockedAchievementIds: [],
      },
    },
  };
}
