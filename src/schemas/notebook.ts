import { z } from 'zod';

export const NotebookCategorySchema = z.enum(['receita', 'causo', 'selo', 'polaroid']);
export type NotebookCategory = z.infer<typeof NotebookCategorySchema>;

export const NotebookTriggerSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('always') }),
  z.object({ type: z.literal('visit_zone'), zoneId: z.string().min(1) }),
  z.object({ type: z.literal('min_yards_total'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('min_visits_total'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('flag_true'), flag: z.string().min(1) }),
  z.object({ type: z.literal('horta_stage'), minStage: z.number().int().min(1).max(3) }),
  z.object({ type: z.literal('arcade_runs'), count: z.number().int().min(1) }),
  z.object({ type: z.literal('arcade_rank_min'), rank: z.enum(['B', 'A', 'S', 'S+']) }),
  z.object({ type: z.literal('post_game') }),
]);

export const NotebookEntrySchema = z.object({
  id: z.string().regex(/^nb-[a-z0-9-]+$/),
  category: NotebookCategorySchema,
  titlePtBr: z.string().min(1),
  authorPtBr: z.string().min(1),
  bodyPtBr: z.string().min(1),
  trigger: NotebookTriggerSchema,
});

export const AchievementSchema = z.object({
  id: z.string().regex(/^ach-[a-z0-9-]+$/),
  icon: z.string().min(1),
  titlePtBr: z.string().min(1),
  descriptionPtBr: z.string().min(1),
  trigger: NotebookTriggerSchema,
});

export const NotebookCatalogSchema = z.object({
  version: z.number().int().positive(),
  entries: z.array(NotebookEntrySchema).min(6),
  achievements: z.array(AchievementSchema).min(6),
});

export type NotebookTrigger = z.infer<typeof NotebookTriggerSchema>;
export type NotebookEntry = z.infer<typeof NotebookEntrySchema>;
export type AchievementData = z.infer<typeof AchievementSchema>;
export type NotebookCatalog = z.infer<typeof NotebookCatalogSchema>;
