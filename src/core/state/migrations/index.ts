import { SaveEnvelopeV10Schema, type SaveEnvelopeV10 } from '@schemas/save';
import { migrateV1ToV2 } from './v1-to-v2';
import { migrateV2ToV3 } from './v2-to-v3';
import { migrateV3ToV4 } from './v3-to-v4';
import { migrateV4ToV5 } from './v4-to-v5';
import { migrateV5ToV6 } from './v5-to-v6';
import { migrateV6ToV7 } from './v6-to-v7';
import { migrateV7ToV8 } from './v7-to-v8';
import { migrateV8ToV9 } from './v8-to-v9';
import { migrateV9ToV10 } from './v9-to-v10';

export const CURRENT_SCHEMA_VERSION = 10;

export type SaveMigrationFn = (raw: Record<string, unknown>) => Record<string, unknown>;

const MIGRATIONS: Record<number, SaveMigrationFn> = {
  1: migrateV1ToV2,
  2: migrateV2ToV3,
  3: migrateV3ToV4,
  4: migrateV4ToV5,
  5: migrateV5ToV6,
  6: migrateV6ToV7,
  7: migrateV7ToV8,
  8: migrateV8ToV9,
  9: migrateV9ToV10,
};

export function migrateAndValidateSave(rawInput: unknown): SaveEnvelopeV10 {
  if (typeof rawInput !== 'object' || rawInput === null || Array.isArray(rawInput)) {
    throw new Error('Save inválido: raiz precisa ser um objeto JSON.');
  }

  let working: Record<string, unknown> = { ...(rawInput as Record<string, unknown>) };
  const versionValue = working.schemaVersion;
  if (typeof versionValue !== 'number' || !Number.isInteger(versionValue) || versionValue < 1) {
    throw new Error('Save inválido: campo schemaVersion ausente ou malformado.');
  }

  let version = versionValue;
  if (version > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Save de versão mais recente (v${version}) que o suportado (v${CURRENT_SCHEMA_VERSION}).`,
    );
  }

  while (version < CURRENT_SCHEMA_VERSION) {
    const migrate = MIGRATIONS[version];
    if (!migrate) {
      throw new Error(`Migração ausente para schemaVersion v${version} -> v${version + 1}`);
    }
    working = migrate(working);
    version += 1;
    working.schemaVersion = version;
  }

  return SaveEnvelopeV10Schema.parse(working);
}
