import type { QuestDefinition } from '@schemas/quest';
import type { GameState } from '@schemas/save';

export function isQuestConditionMet(quest: QuestDefinition, state: GameState): boolean {
  const cond = quest.condition;
  switch (cond.type) {
    case 'visit_zone':
      return state.campaign.visitedZones.includes(cond.zoneId);
    case 'min_visits_total':
      return state.campaign.totalVisitsCompleted >= cond.count;
    case 'min_yards_total':
      return state.campaign.totalYardsCleared >= cond.count;
    case 'min_probation_score':
      return state.daily.probationScore >= cond.score;
    case 'min_college_standing':
      return state.economy.collegeStanding >= cond.standing;
    case 'horta_stage':
      return state.campaign.hortaStage >= cond.minStage;
    case 'min_day':
      return state.clock.day >= cond.day;
    case 'flag_true':
      return Boolean(state.flags[cond.flag]);
  }
}

export function evaluateQuests(
  quests: readonly QuestDefinition[],
  state: GameState,
): { newlyCompleted: QuestDefinition[] } {
  const newlyCompleted: QuestDefinition[] = [];
  for (const q of quests) {
    if (q.act > state.campaign.currentAct) continue;
    if (state.campaign.completedQuestIds.includes(q.id)) continue;
    if (isQuestConditionMet(q, state)) {
      newlyCompleted.push(q);
    }
  }
  return { newlyCompleted };
}
