import type { HouseholdData } from '@schemas/household';
import type { NpcData } from '@schemas/npc';
import type { GameState } from '@schemas/save';
import { createEmptyRoutePlan } from '../minigames/route-planner';
import { createStarterBackpack } from '../player/backpack';
import { createDefaultSettings } from '../player/difficulty';
import { createInitialEconomyState } from '../player/economy';
import { createInitialCampaignState } from '../world/outbreak-system';
import { DAY_START_MINUTE, getSeasonForDay } from '../time/clock';
import { rollWeatherForSeason } from '../time/weather';
import { SeededRNG } from '../utils/rng';

export const DEFAULT_START_ZONE = 'kitnet-alex';
export const DEFAULT_START_SEED = 'serra-clara-01';

export function createInitialGameState(
  seed = DEFAULT_START_SEED,
  npcCatalog: readonly NpcData[] = [],
  householdCatalog: readonly HouseholdData[] = [],
): GameState {
  const rng = new SeededRNG(seed);
  const season = getSeasonForDay(1);
  const tomorrowForecast = rollWeatherForSeason(season, rng);

  const npcs: GameState['npcs'] = {};
  for (const npc of npcCatalog) {
    npcs[npc.id] = {
      trust: npc.initialTrust,
      adherence: npc.initialAdherence,
      talkedToday: false,
    };
  }

  const households: GameState['households'] = {};
  for (const h of householdCatalog) {
    households[h.id] = {
      invitedToday: false,
      everInvited: false,
      gateRefusalsToday: 0,
      lastVisitDay: 0,
      visitedInCurrentRound: false,
      visitedToday: false,
      yardInspectedToday: false,
      yardClearedPerfectly: false,
      chartAuditedToday: false,
      syncedToday: false,
      pendingSync: false,
      resolvedSlotIds: [],
    };
  }

  return {
    seed,
    rngState: rng.getState(),
    clock: {
      day: 1,
      minuteOfDay: DAY_START_MINUTE + 15, // 07:15 — acordando na Kitnet do Alex
      season,
    },
    weather: {
      current: 'sunny',
      tomorrowForecast,
    },
    player: {
      zoneId: DEFAULT_START_ZONE,
      tileX: 7,
      tileY: 7,
      facing: 'down',
      stamina: 95,
      hydration: 92,
      mood: 84,
      rhythmMultiplier: 1.0,
      sunscreenMinutesLeft: 0,
      tabletBattery: 100,
      money: 320,
      sleepLateDebuff: false,
      attributes: {
        clinicalEye: 1,
        socialFlow: 1,
        streetStamina: 1,
        organization: 1,
      },
    },
    backpack: createStarterBackpack(),
    npcs,
    households,
    routePlan: createEmptyRoutePlan(),
    daily: {
      visitsCompleted: 0,
      yardsCleared: 0,
      chartsAudited: 0,
      recordsSynced: 0,
      probationScore: 0,
      brutusBefriendedToday: false,
    },
    economy: createInitialEconomyState(),
    campaign: createInitialCampaignState(),
    gossipLog: [],
    arcadeRecords: {
      bestScore: 0,
      bestRank: 'none',
      runsCompleted: 0,
      history: [],
      unlockedCosmetics: [],
      equippedCosmetic: null,
      unlockedArenas: ['rua-das-acacias'],
    },
    settings: createDefaultSettings(),
    notebook: {
      unlockedEntryIds: ['nb-causo-concurso'],
      unlockedAchievementIds: [],
    },
    dialogueMemory: {},
    flags: {
      probation_started: true,
    },
  };
}
