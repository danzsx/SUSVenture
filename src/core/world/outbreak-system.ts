import type { WorldEventData } from '@schemas/event';
import type { WeatherType } from '@schemas/npc';
import type { CampaignProgressState } from '@schemas/save';

export function getActForDay(day: number): number {
  if (day <= 16) return 1;
  if (day <= 32) return 2;
  if (day <= 48) return 3;
  return 4;
}

export function createInitialCampaignState(): CampaignProgressState {
  return {
    currentAct: 1,
    dengueRiskLevel: 20,
    hortaStage: 0,
    endingAchieved: 'none',
    postGameUnlocked: false,
    visitedZones: ['kitnet-alex'],
    totalVisitsCompleted: 0,
    totalYardsCleared: 0,
    microareaRoundsCompleted: 0,
    completedQuestIds: [],
    activeEventIds: [],
  };
}

export function resolveActiveWorldEvents(
  day: number,
  flags: Readonly<Record<string, boolean>>,
  catalog: readonly WorldEventData[],
): WorldEventData[] {
  return catalog.filter((evt) => {
    if (day < evt.startDay || day > evt.endDay) return false;
    if (evt.resolvedByFlag && flags[evt.resolvedByFlag]) return false;
    return true;
  });
}

export function computeNextDayDengueRisk(
  currentRisk: number,
  yesterdayWeather: WeatherType,
  yardsClearedYesterday: number,
): number {
  const rainBoost = yesterdayWeather === 'heavy_rain' ? 10 : yesterdayWeather === 'light_rain' ? 6 : 2;
  const mitigation = yardsClearedYesterday * 14;
  return Math.max(0, Math.min(100, currentRisk + rainBoost - mitigation));
}

export function getEventModifiersSummary(activeEvents: readonly WorldEventData[]): {
  socialHarmonyPenalty: number;
  plazaScoreMultiplier: number;
  yardPointsBonus: number;
  forcedWeather: WeatherType | null;
} {
  let socialHarmonyPenalty = 0;
  let plazaScoreMultiplier = 1;
  let yardPointsBonus = 0;
  let forcedWeather: WeatherType | null = null;

  for (const evt of activeEvents) {
    socialHarmonyPenalty += evt.socialHarmonyPenalty;
    plazaScoreMultiplier = Math.max(plazaScoreMultiplier, evt.plazaScoreMultiplier);
    yardPointsBonus += evt.yardPointsBonus;
    if (evt.forcedWeather) forcedWeather = evt.forcedWeather;
  }

  return {
    socialHarmonyPenalty,
    plazaScoreMultiplier,
    yardPointsBonus,
    forcedWeather,
  };
}
