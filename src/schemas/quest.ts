import { z } from 'zod';

export const QuestConditionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('visit_zone'), zoneId: z.string().min(1) }),
  z.object({ type: z.literal('min_visits_total'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('min_yards_total'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('min_probation_score'), score: z.number().int().min(1) }),
  z.object({ type: z.literal('min_college_standing'), standing: z.number().int().min(1).max(100) }),
  z.object({ type: z.literal('horta_stage'), minStage: z.number().int().min(1).max(3) }),
  z.object({ type: z.literal('min_day'), day: z.number().int().min(1) }),
  z.object({ type: z.literal('flag_true'), flag: z.string().min(1) }),
]);

export const QuestDefinitionSchema = z.object({
  id: z.string().regex(/^q-act[1-4]-[0-9]+$/),
  act: z.number().int().min(1).max(4),
  titlePtBr: z.string().min(1),
  summaryPtBr: z.string().min(1),
  rewardProbationScore: z.number().int().min(0),
  rewardMoney: z.number().int().min(0),
  condition: QuestConditionSchema,
});

export const QuestCatalogSchema = z.object({
  version: z.number().int().positive(),
  quests: z.array(QuestDefinitionSchema).min(1),
});

export type QuestCondition = z.infer<typeof QuestConditionSchema>;
export type QuestDefinition = z.infer<typeof QuestDefinitionSchema>;
export type QuestCatalog = z.infer<typeof QuestCatalogSchema>;
