import type { GameState, SaveEnvelopeV10 } from '@schemas/save';
import { CURRENT_SCHEMA_VERSION, migrateAndValidateSave } from './migrations';

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export class MemoryStorageAdapter implements StorageAdapter {
  private readonly store = new Map<string, string>();

  public getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  public setItem(key: string, value: string): void {
    this.store.set(key, value);
  }

  public removeItem(key: string): void {
    this.store.delete(key);
  }
}

export const DEFAULT_SAVE_KEY = 'susventure_save_slot_1';

export function serializeSave(state: GameState): string {
  const envelope: SaveEnvelopeV10 = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    savedAtDay: state.clock.day,
    savedAtMinute: Math.floor(state.clock.minuteOfDay),
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

export function deserializeSave(rawJson: string): SaveEnvelopeV10 {
  const parsed: unknown = JSON.parse(rawJson);
  return migrateAndValidateSave(parsed);
}

export class SaveManager {
  private readonly storage: StorageAdapter;
  private readonly key: string;

  constructor(storage: StorageAdapter, key = DEFAULT_SAVE_KEY) {
    this.storage = storage;
    this.key = key;
  }

  public save(state: GameState): SaveEnvelopeV10 {
    const json = serializeSave(state);
    this.storage.setItem(this.key, json);
    return deserializeSave(json);
  }

  public load(): SaveEnvelopeV10 | null {
    const raw = this.storage.getItem(this.key);
    if (!raw) return null;
    return deserializeSave(raw);
  }

  public clear(): void {
    this.storage.removeItem(this.key);
  }
}
