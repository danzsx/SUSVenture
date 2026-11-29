import type { AchievementData, NotebookCatalog, NotebookEntry, NotebookTrigger } from '@schemas/notebook';
import type { GameState } from '@schemas/save';

const RANK_WEIGHT: Record<string, number> = {
  none: 0,
  C: 1,
  B: 2,
  A: 3,
  S: 4,
  'S+': 5,
};

export function isNotebookTriggerMet(trigger: NotebookTrigger, state: GameState): boolean {
  switch (trigger.type) {
    case 'always':
      return true;
    case 'visit_zone':
      return state.campaign.visitedZones.includes(trigger.zoneId);
    case 'min_yards_total':
      return state.campaign.totalYardsCleared >= trigger.count;
    case 'min_visits_total':
      return state.campaign.totalVisitsCompleted >= trigger.count;
    case 'flag_true':
      return Boolean(state.flags[trigger.flag]);
    case 'horta_stage':
      return state.campaign.hortaStage >= trigger.minStage;
    case 'arcade_runs':
      return state.arcadeRecords.runsCompleted >= trigger.count;
    case 'arcade_rank_min':
      return (RANK_WEIGHT[state.arcadeRecords.bestRank] ?? 0) >= (RANK_WEIGHT[trigger.rank] ?? 99);
    case 'post_game':
      return state.campaign.postGameUnlocked;
  }
}

export function evaluateNotebookAndAchievements(
  state: GameState,
  catalog: NotebookCatalog | undefined,
): {
  newlyUnlockedEntries: NotebookEntry[];
  newlyUnlockedAchievements: AchievementData[];
} {
  if (!catalog) {
    return { newlyUnlockedEntries: [], newlyUnlockedAchievements: [] };
  }

  const newlyUnlockedEntries: NotebookEntry[] = [];
  for (const entry of catalog.entries) {
    if (state.notebook.unlockedEntryIds.includes(entry.id)) continue;
    if (isNotebookTriggerMet(entry.trigger, state)) {
      newlyUnlockedEntries.push(entry);
    }
  }

  const newlyUnlockedAchievements: AchievementData[] = [];
  for (const ach of catalog.achievements) {
    if (state.notebook.unlockedAchievementIds.includes(ach.id)) continue;
    if (isNotebookTriggerMet(ach.trigger, state)) {
      newlyUnlockedAchievements.push(ach);
    }
  }

  return { newlyUnlockedEntries, newlyUnlockedAchievements };
}
