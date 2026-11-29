export function migrateV5ToV6(raw: Record<string, unknown>): Record<string, unknown> {
  const state = (raw.state ?? {}) as Record<string, unknown>;
  const campaign = (state.campaign ?? {}) as Record<string, unknown>;
  const arcadeRecords = (state.arcadeRecords ?? {}) as Record<string, unknown>;

  return {
    ...raw,
    schemaVersion: 6,
    state: {
      ...state,
      campaign: {
        ...campaign,
        hortaStage: typeof campaign.hortaStage === 'number' ? campaign.hortaStage : 0,
        endingAchieved:
          typeof campaign.endingAchieved === 'string' ? campaign.endingAchieved : 'none',
        postGameUnlocked:
          typeof campaign.postGameUnlocked === 'boolean' ? campaign.postGameUnlocked : false,
      },
      arcadeRecords: {
        ...arcadeRecords,
        unlockedCosmetics: Array.isArray(arcadeRecords.unlockedCosmetics)
          ? arcadeRecords.unlockedCosmetics
          : [],
        equippedCosmetic:
          typeof arcadeRecords.equippedCosmetic === 'string'
            ? arcadeRecords.equippedCosmetic
            : null,
        unlockedArenas: Array.isArray(arcadeRecords.unlockedArenas)
          ? arcadeRecords.unlockedArenas
          : ['rua-das-acacias'],
      },
    },
  };
}
