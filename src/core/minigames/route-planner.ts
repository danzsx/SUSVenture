import type { RoutePlanState } from '@schemas/save';

export const MAX_ROUTE_STOPS = 3;

export function createEmptyRoutePlan(): RoutePlanState {
  return {
    stops: [],
    completedIndex: 0,
    bonusAwarded: false,
  };
}

export function setPlannedRoute(stops: readonly string[]): RoutePlanState {
  const unique: string[] = [];
  for (const s of stops) {
    if (!unique.includes(s) && unique.length < MAX_ROUTE_STOPS) {
      unique.push(s);
    }
  }
  return {
    stops: unique,
    completedIndex: 0,
    bonusAwarded: false,
  };
}

/**
 * Registra uma parada cumprida (householdId) na ordem planejada.
 * Se cumprir todas as paradas marcadas (>= 2) em sequência, concede bônus de Rota Otimizada!
 */
export function recordRouteStopProgress(
  plan: RoutePlanState,
  stopId: string,
): { nextPlan: RoutePlanState; advanced: boolean; completedBonusNow: boolean } {
  if (plan.stops.length === 0 || plan.bonusAwarded) {
    return { nextPlan: { ...plan, stops: [...plan.stops] }, advanced: false, completedBonusNow: false };
  }

  const expected = plan.stops[plan.completedIndex];
  if (expected !== stopId) {
    return { nextPlan: { ...plan, stops: [...plan.stops] }, advanced: false, completedBonusNow: false };
  }

  const nextIndex = plan.completedIndex + 1;
  const completedBonusNow = nextIndex >= plan.stops.length && plan.stops.length >= 2;
  return {
    nextPlan: {
      stops: [...plan.stops],
      completedIndex: nextIndex,
      bonusAwarded: completedBonusNow,
    },
    advanced: true,
    completedBonusNow,
  };
}
