import { z } from 'zod';
import { DialogueExpressionSchema } from './dialogue';
import { WeatherTypeSchema } from './npc';

export const TimeOfDaySlotSchema = z.enum(['morning', 'afternoon', 'evening']);
export type TimeOfDaySlot = z.infer<typeof TimeOfDaySlotSchema>;

export const NpcBehaviorProfileSchema = z.object({
  wanderRadiusPx: z.number().min(0).max(72).default(24),
  moveSpeedPx: z.number().min(12).max(48).default(26),
  pauseMinMs: z.number().int().min(800).max(12000).default(2200),
  pauseMaxMs: z.number().int().min(1200).max(20000).default(5200),
});
export type NpcBehaviorProfile = z.infer<typeof NpcBehaviorProfileSchema>;

export const NpcBarkSchema = z.object({
  textPtBr: z.string().min(2).max(160),
  weather: z.array(WeatherTypeSchema).optional(),
  timeOfDay: z.array(TimeOfDaySlotSchema).optional(),
  minTrust: z.number().int().min(0).max(5).optional(),
  zoneId: z.string().min(1).optional(),
  eventId: z.string().min(1).optional(),
});
export type NpcBark = z.infer<typeof NpcBarkSchema>;

export const NpcDialogueTopicSchema = z.object({
  id: z.string().min(1),
  labelPtBr: z.string().min(2).max(48),
  replyPtBr: z.string().min(4).max(380),
  expression: DialogueExpressionSchema.default('neutral'),
  moodDelta: z.number().int().min(-5).max(10).optional(),
  trustDelta: z.number().int().min(0).max(1).optional(),
  minTrust: z.number().int().min(0).max(5).optional(),
  weather: z.array(WeatherTypeSchema).optional(),
  timeOfDay: z.array(TimeOfDaySlotSchema).optional(),
  eventId: z.string().min(1).optional(),
});
export type NpcDialogueTopic = z.infer<typeof NpcDialogueTopicSchema>;

export const NpcAmbientPairTurnSchema = z.object({
  npcId: z.string().regex(/^npc-[a-z0-9-]+$/),
  textPtBr: z.string().min(2).max(160),
});
export type NpcAmbientPairTurn = z.infer<typeof NpcAmbientPairTurnSchema>;

export const NpcAmbientPairSchema = z.object({
  id: z.string().min(1),
  zoneId: z.string().min(1),
  npcA: z.string().regex(/^npc-[a-z0-9-]+$/),
  npcB: z.string().regex(/^npc-[a-z0-9-]+$/),
  weatherExclude: z.array(WeatherTypeSchema).optional(),
  turns: z.array(NpcAmbientPairTurnSchema).min(2).max(4),
});
export type NpcAmbientPair = z.infer<typeof NpcAmbientPairSchema>;

export const AmbientLifeCatalogSchema = z.object({
  profiles: z.record(z.string(), NpcBehaviorProfileSchema).default({}),
  barksByNpcId: z.record(z.string(), z.array(NpcBarkSchema).min(1)),
  topicsByNpcId: z.record(z.string(), z.array(NpcDialogueTopicSchema).min(1)),
  ambientPairs: z.array(NpcAmbientPairSchema),
});
export type AmbientLifeCatalog = z.infer<typeof AmbientLifeCatalogSchema>;
