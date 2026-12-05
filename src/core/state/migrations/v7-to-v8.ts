export function migrateV7ToV8(raw: Record<string, unknown>): Record<string, unknown> {
  const state = (raw.state ?? {}) as Record<string, unknown>;

  return {
    ...raw,
    schemaVersion: 8,
    state: {
      ...state,
      dialogueMemory: state.dialogueMemory ?? {},
    },
  };
}
