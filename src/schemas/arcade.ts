import { z } from 'zod';

export const ArcadeSubmodeSchema = z.enum([
  'lightning',
  'daily_seed',
  'crisis_week',
  'mutirao_marathon',
]);
export type ArcadeSubmode = z.infer<typeof ArcadeSubmodeSchema>;

export const ArcadeRankSchema = z.enum(['C', 'B', 'A', 'S', 'S+']);
export type ArcadeRank = z.infer<typeof ArcadeRankSchema>;

export const ArcadeModifierSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  namePtBr: z.string().min(1),
  descriptionPtBr: z.string().min(1),
  scoreMultiplier: z.number().min(1).max(2),
  difficultyWeight: z.number().int().min(1).max(3),
});

export const ArcadePerkSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  namePtBr: z.string().min(1),
  descriptionPtBr: z.string().min(1),
  effectType: z.enum([
    'speed_boost',
    'extra_harmony',
    'light_pack',
    'double_rhythm',
    'chart_bonus',
    'extra_time',
  ]),
});

export const ArcadeConfigSchema = z.object({
  version: z.number().int().positive(),
  modifiers: z.array(ArcadeModifierSchema).min(3),
  perks: z.array(ArcadePerkSchema).min(3),
  rankThresholds: z.object({
    B: z.number().int().positive(),
    A: z.number().int().positive(),
    S: z.number().int().positive(),
    SPlus: z.number().int().positive(),
  }),
});

export const ArcadeRecordSchema = z.object({
  submode: ArcadeSubmodeSchema,
  seed: z.string().min(1),
  score: z.number().int().nonnegative(),
  rank: ArcadeRankSchema,
  medals: z.array(z.string()),
});

export type ArcadeModifier = z.infer<typeof ArcadeModifierSchema>;
export type ArcadePerk = z.infer<typeof ArcadePerkSchema>;
export type ArcadeConfig = z.infer<typeof ArcadeConfigSchema>;
export type ArcadeRecord = z.infer<typeof ArcadeRecordSchema>;
