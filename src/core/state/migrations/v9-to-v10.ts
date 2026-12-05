export function migrateV9ToV10(raw: Record<string, unknown>): Record<string, unknown> {
  const state = (raw.state ?? {}) as Record<string, unknown>;
  const clock = (state.clock ?? {}) as Record<string, unknown>;
  const currentDay = typeof clock.day === 'number' ? clock.day : 1;
  const rawHouseholds = (state.households ?? {}) as Record<string, Record<string, unknown>>;
  const migratedHouseholds: Record<string, Record<string, unknown>> = {};

  for (const [houseId, house] of Object.entries(rawHouseholds)) {
    const visitedToday = Boolean(house?.visitedToday);
    migratedHouseholds[houseId] = {
      ...house,
      lastVisitDay:
        typeof house?.lastVisitDay === 'number'
          ? house.lastVisitDay
          : visitedToday
            ? currentDay
            : 0,
      visitedInCurrentRound:
        typeof house?.visitedInCurrentRound === 'boolean'
          ? house.visitedInCurrentRound
          : visitedToday,
    };
  }

  const campaign = (state.campaign ?? {}) as Record<string, unknown>;

  return {
    ...raw,
    schemaVersion: 10,
    state: {
      ...state,
      households: migratedHouseholds,
      campaign: {
        ...campaign,
        microareaRoundsCompleted:
          typeof campaign.microareaRoundsCompleted === 'number'
            ? campaign.microareaRoundsCompleted
            : 0,
      },
    },
  };
}
