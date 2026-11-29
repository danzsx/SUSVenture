import { z } from 'zod';
import { WeatherTypeSchema } from './npc';

export const WorldEventKindSchema = z.enum([
  'dengue_outbreak',
  'heatwave_alert',
  'fake_news_wave',
  'ubs_shortage',
  'audit_pressure',
  'vaccine_campaign',
  'respiratory_crisis',
  'flood_alert',
]);

export const WorldEventSchema = z.object({
  id: z.string().regex(/^evt-[a-z0-9-]+$/),
  kind: WorldEventKindSchema,
  titlePtBr: z.string().min(1),
  bannerPtBr: z.string().min(1),
  descriptionPtBr: z.string().min(1),
  startDay: z.number().int().min(1),
  endDay: z.number().int().min(1),
  forcedWeather: WeatherTypeSchema.optional(),
  socialHarmonyPenalty: z.number().int().min(-30).max(0).default(0),
  plazaScoreMultiplier: z.number().min(1).max(2.5).default(1),
  yardPointsBonus: z.number().int().min(0).max(100).default(0),
  requiresMaskForElders: z.boolean().default(false),
  resolvedByFlag: z.string().optional(),
});

export const WorldEventCatalogSchema = z.object({
  version: z.number().int().positive(),
  events: z.array(WorldEventSchema).min(1),
});

export type WorldEventKind = z.infer<typeof WorldEventKindSchema>;
export type WorldEventData = z.infer<typeof WorldEventSchema>;
export type WorldEventCatalog = z.infer<typeof WorldEventCatalogSchema>;
