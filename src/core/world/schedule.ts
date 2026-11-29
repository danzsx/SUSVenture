import type { NpcData, NpcScheduleEntry, WeatherType } from '@schemas/npc';

export interface ResolvedNpcPlacement {
  npcId: string;
  zoneId: string;
  anchor: string;
  facing: 'down' | 'up' | 'left' | 'right';
}

export function resolveNpcScheduleSlot(
  npc: NpcData,
  minuteOfDay: number,
  weather: WeatherType,
): NpcScheduleEntry | null {
  const minute = Math.floor(minuteOfDay);
  const matching = npc.schedule.filter((entry) => {
    if (minute < entry.startMin || minute >= entry.endMin) {
      return false;
    }
    if (entry.weatherExclude?.includes(weather)) {
      return false;
    }
    return true;
  });

  if (matching.length > 0) {
    return matching[0] ?? null;
  }

  // Fallback: se o clima excluiu a rotina externa, procura a primeira rotina sem exclusão climática
  const fallback = npc.schedule.find((entry) => !entry.weatherExclude?.includes(weather));
  return fallback ?? npc.schedule[0] ?? null;
}

export function getNpcsInZone(
  npcs: readonly NpcData[],
  zoneId: string,
  minuteOfDay: number,
  weather: WeatherType,
): ResolvedNpcPlacement[] {
  const placements: ResolvedNpcPlacement[] = [];
  for (const npc of npcs) {
    const slot = resolveNpcScheduleSlot(npc, minuteOfDay, weather);
    if (slot && slot.zoneId === zoneId) {
      placements.push({
        npcId: npc.id,
        zoneId: slot.zoneId,
        anchor: slot.anchor,
        facing: slot.facing,
      });
    }
  }
  return placements;
}
