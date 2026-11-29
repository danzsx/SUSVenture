import type { ItemDefinition } from '@schemas/item';
import type { BackpackItemPlacement, BackpackState } from '@schemas/save';

export const LIGHT_LOAD_GRAMS = 1800;
export const OVERLOAD_GRAMS = 2600;

export interface BackpackWeightStats {
  totalGrams: number;
  status: 'light' | 'balanced' | 'overloaded';
  labelPtBr: string;
  moveSpeedMultiplier: number;
  staminaDrainMultiplier: number;
}

export function getItemDimensions(
  def: ItemDefinition,
  rotated: boolean,
): { width: number; height: number } {
  return rotated ? { width: def.height, height: def.width } : { width: def.width, height: def.height };
}

export function canPlaceItem(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
  itemId: string,
  x: number,
  y: number,
  rotated: boolean,
  ignoreInstanceId?: string,
): boolean {
  const def = catalog[itemId];
  if (!def) return false;
  const { width, height } = getItemDimensions(def, rotated);

  if (x < 0 || y < 0 || x + width > backpack.cols || y + height > backpack.rows) {
    return false;
  }

  for (const existing of backpack.items) {
    if (ignoreInstanceId && existing.instanceId === ignoreInstanceId) continue;
    const exDef = catalog[existing.itemId];
    if (!exDef) continue;
    const exDim = getItemDimensions(exDef, existing.rotated);
    const overlapsX = x < existing.x + exDim.width && x + width > existing.x;
    const overlapsY = y < existing.y + exDim.height && y + height > existing.y;
    if (overlapsX && overlapsY) {
      return false;
    }
  }
  return true;
}

export function findFirstFitSlot(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
  itemId: string,
): { x: number; y: number; rotated: boolean } | null {
  for (const rotated of [false, true]) {
    for (let y = 0; y < backpack.rows; y += 1) {
      for (let x = 0; x < backpack.cols; x += 1) {
        if (canPlaceItem(backpack, catalog, itemId, x, y, rotated)) {
          return { x, y, rotated };
        }
      }
    }
  }
  return null;
}

export function addItemAutoFit(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
  itemId: string,
  instanceId: string,
): BackpackItemPlacement | null {
  const def = catalog[itemId];
  if (!def) return null;
  const fit = findFirstFitSlot(backpack, catalog, itemId);
  if (!fit) return null;
  const placement: BackpackItemPlacement = {
    instanceId,
    itemId,
    x: fit.x,
    y: fit.y,
    rotated: fit.rotated,
    charges: def.maxCharges,
  };
  backpack.items.push(placement);
  return placement;
}

export function moveOrRotateItem(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
  instanceId: string,
  x: number,
  y: number,
  rotated: boolean,
): boolean {
  const item = backpack.items.find((i) => i.instanceId === instanceId);
  if (!item) return false;
  if (!canPlaceItem(backpack, catalog, item.itemId, x, y, rotated, instanceId)) {
    return false;
  }
  item.x = x;
  item.y = y;
  item.rotated = rotated;
  return true;
}

export function removeItemFromBackpack(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
  instanceId: string,
): boolean {
  const idx = backpack.items.findIndex((i) => i.instanceId === instanceId);
  if (idx === -1) return false;
  const entry = backpack.items[idx];
  if (!entry) return false;
  const def = catalog[entry.itemId];
  if (def && !def.removable) return false;
  backpack.items.splice(idx, 1);
  return true;
}

export function hasBackpackItem(backpack: BackpackState, itemId: string, minCharges = 0): boolean {
  return backpack.items.some((i) => i.itemId === itemId && i.charges >= minCharges);
}

export function consumeBackpackCharge(backpack: BackpackState, itemId: string): boolean {
  const entry = backpack.items.find((i) => i.itemId === itemId && i.charges > 0);
  if (!entry) return false;
  entry.charges -= 1;
  return true;
}

export function refillBackpackConsumables(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
): void {
  for (const entry of backpack.items) {
    const def = catalog[entry.itemId];
    if (def && def.maxCharges > 0) {
      entry.charges = def.maxCharges;
    }
  }
}

export function computeBackpackWeight(
  backpack: BackpackState,
  catalog: Readonly<Record<string, ItemDefinition>>,
  overloadGrams = OVERLOAD_GRAMS,
): BackpackWeightStats {
  let totalGrams = 0;
  for (const entry of backpack.items) {
    const def = catalog[entry.itemId];
    if (def) {
      totalGrams += def.weightGrams;
    }
  }

  if (totalGrams <= LIGHT_LOAD_GRAMS) {
    return {
      totalGrams,
      status: 'light',
      labelPtBr: 'Mochila Enxuta (+10% passo)',
      moveSpeedMultiplier: 1.1,
      staminaDrainMultiplier: 0.9,
    };
  }
  if (totalGrams > overloadGrams) {
    return {
      totalGrams,
      status: 'overloaded',
      labelPtBr: 'Sobrepeso (-15% passo)',
      moveSpeedMultiplier: 0.85,
      staminaDrainMultiplier: 1.35,
    };
  }
  return {
    totalGrams,
    status: 'balanced',
    labelPtBr: 'Peso Equilibrado',
    moveSpeedMultiplier: 1.0,
    staminaDrainMultiplier: 1.0,
  };
}

export function createStarterBackpack(): BackpackState {
  return {
    cols: 4,
    rows: 3,
    items: [
      { instanceId: 'item-tablet', itemId: 'tablet-esus', x: 0, y: 0, rotated: false, charges: 0 },
      { instanceId: 'item-agua', itemId: 'garrafa-agua', x: 1, y: 0, rotated: false, charges: 2 },
      { instanceId: 'item-protetor', itemId: 'protetor-solar', x: 2, y: 0, rotated: false, charges: 2 },
      { instanceId: 'item-petisco', itemId: 'petisco-cao', x: 3, y: 0, rotated: false, charges: 2 },
      { instanceId: 'item-larvicida', itemId: 'kit-larvicida', x: 2, y: 1, rotated: false, charges: 3 },
      { instanceId: 'item-folheto', itemId: 'folheto-saude', x: 0, y: 2, rotated: false, charges: 2 },
    ],
  };
}
