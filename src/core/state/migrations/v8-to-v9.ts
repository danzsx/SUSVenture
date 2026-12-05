export function migrateV8ToV9(raw: Record<string, unknown>): Record<string, unknown> {
  const state = (raw.state ?? {}) as Record<string, unknown>;
  const rawHouseholds = (state.households ?? {}) as Record<string, Record<string, unknown>>;
  const migratedHouseholds: Record<string, Record<string, unknown>> = {};

  for (const [houseId, house] of Object.entries(rawHouseholds)) {
    const visitedToday = Boolean(house?.visitedToday);
    migratedHouseholds[houseId] = {
      ...house,
      invitedToday: typeof house?.invitedToday === 'boolean' ? house.invitedToday : visitedToday,
      everInvited: typeof house?.everInvited === 'boolean' ? house.everInvited : visitedToday,
      gateRefusalsToday: typeof house?.gateRefusalsToday === 'number' ? house.gateRefusalsToday : 0,
    };
  }

  return {
    ...raw,
    schemaVersion: 9,
    state: {
      ...state,
      households: migratedHouseholds,
    },
  };
}
