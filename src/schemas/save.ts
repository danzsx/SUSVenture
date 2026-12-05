import { z } from 'zod';
import { ArcadeRecordSchema } from './arcade';
import { WeatherTypeSchema } from './npc';
import { PlayerSettingsSchema } from './settings';

export const SeasonSchema = z.enum(['verao', 'outono', 'inverno', 'primavera']);
export type SeasonId = z.infer<typeof SeasonSchema>;

export const FacingSchema = z.enum(['down', 'up', 'left', 'right']);
export type FacingDirection = z.infer<typeof FacingSchema>;

export const PlayerAttributesSchema = z.object({
  clinicalEye: z.number().int().min(1).max(10),
  socialFlow: z.number().int().min(1).max(10),
  streetStamina: z.number().int().min(1).max(10),
  organization: z.number().int().min(1).max(10),
});

export const PlayerStateSchema = z.object({
  zoneId: z.string().min(1),
  tileX: z.number(),
  tileY: z.number(),
  facing: FacingSchema,
  stamina: z.number().min(0).max(100),
  hydration: z.number().min(0).max(100),
  mood: z.number().min(0).max(100),
  rhythmMultiplier: z.number().min(1).max(3),
  sunscreenMinutesLeft: z.number().min(0).max(480),
  tabletBattery: z.number().min(0).max(100).default(100),
  money: z.number().int(),
  sleepLateDebuff: z.boolean(),
  attributes: PlayerAttributesSchema,
});

export const ClockStateSchema = z.object({
  day: z.number().int().min(1),
  minuteOfDay: z.number().min(0).max(1440),
  season: SeasonSchema,
});

export const WeatherStateSchema = z.object({
  current: WeatherTypeSchema,
  tomorrowForecast: WeatherTypeSchema,
});

export const NpcRuntimeStateSchema = z.object({
  trust: z.number().int().min(0).max(5),
  adherence: z.number().int().min(0).max(100),
  talkedToday: z.boolean(),
});

export const BackpackItemPlacementSchema = z.object({
  instanceId: z.string().min(1),
  itemId: z.string().min(1),
  x: z.number().int().min(0),
  y: z.number().int().min(0),
  rotated: z.boolean(),
  charges: z.number().int().min(0),
});

export const BackpackStateSchema = z.object({
  cols: z.number().int().min(3).max(6),
  rows: z.number().int().min(3).max(5),
  items: z.array(BackpackItemPlacementSchema),
});

export const HouseholdRuntimeStateSchema = z.object({
  invitedToday: z.boolean().default(false),
  everInvited: z.boolean().default(false),
  gateRefusalsToday: z.number().int().min(0).default(0),
  lastVisitDay: z.number().int().min(0).default(0),
  visitedInCurrentRound: z.boolean().default(false),
  visitedToday: z.boolean(),
  yardInspectedToday: z.boolean(),
  yardClearedPerfectly: z.boolean(),
  chartAuditedToday: z.boolean().default(false),
  syncedToday: z.boolean(),
  pendingSync: z.boolean(),
  resolvedSlotIds: z.array(z.string()),
});

export const RoutePlanStateSchema = z.object({
  stops: z.array(z.string()),
  completedIndex: z.number().int().min(0),
  bonusAwarded: z.boolean(),
});

export const DailyProgressSchema = z.object({
  visitsCompleted: z.number().int().min(0),
  yardsCleared: z.number().int().min(0),
  chartsAudited: z.number().int().min(0).default(0),
  recordsSynced: z.number().int().min(0),
  probationScore: z.number().int().min(0),
  brutusBefriendedToday: z.boolean(),
});

export const GossipEntrySchema = z.object({
  day: z.number().int().min(1),
  sourceNpcId: z.string().min(1),
  targetNpcId: z.string().min(1),
  textPtBr: z.string().min(1),
  sentiment: z.enum(['positive', 'negative']),
});

export const EconomyRuntimeStateSchema = z.object({
  ownedEquipment: z.array(z.string()),
  collegeStanding: z.number().int().min(0).max(100),
  studiedToday: z.boolean(),
  installmentDebt: z.number().int().min(0),
  lastPaydayProcessed: z.number().int().min(0),
});

export const ArcadeRecordsStateSchema = z.object({
  bestScore: z.number().int().min(0),
  bestRank: z.enum(['none', 'C', 'B', 'A', 'S', 'S+']),
  runsCompleted: z.number().int().min(0),
  history: z.array(ArcadeRecordSchema),
  unlockedCosmetics: z.array(z.string()).default([]),
  equippedCosmetic: z.string().nullable().default(null),
  unlockedArenas: z.array(z.string()).default(['rua-das-acacias']),
});

export const CampaignEndingIdSchema = z.enum([
  'none',
  'ouro_comunitario',
  'equilibrio_serra_clara',
  'sobrevivencia_probatorio',
]);

export const CampaignProgressStateSchema = z.object({
  currentAct: z.number().int().min(1).max(4),
  dengueRiskLevel: z.number().int().min(0).max(100),
  hortaStage: z.number().int().min(0).max(3).default(0),
  endingAchieved: CampaignEndingIdSchema.default('none'),
  postGameUnlocked: z.boolean().default(false),
  visitedZones: z.array(z.string()),
  totalVisitsCompleted: z.number().int().min(0),
  totalYardsCleared: z.number().int().min(0),
  microareaRoundsCompleted: z.number().int().min(0).default(0),
  completedQuestIds: z.array(z.string()),
  activeEventIds: z.array(z.string()),
});

export const NotebookRuntimeStateSchema = z.object({
  unlockedEntryIds: z.array(z.string()).default(['nb-causo-concurso']),
  unlockedAchievementIds: z.array(z.string()).default([]),
});

export const NpcDialogueMemorySchema = z.object({
  visitCount: z.number().int().min(0).default(0),
  lastVisitDay: z.number().int().min(0).default(0),
  lastOutcome: z.string().nullable().default(null),
  flags: z.array(z.string()).default([]),
});

export const GameStateSchema = z.object({
  seed: z.string().min(1),
  rngState: z.number().int().nonnegative(),
  clock: ClockStateSchema,
  weather: WeatherStateSchema,
  player: PlayerStateSchema,
  backpack: BackpackStateSchema,
  npcs: z.record(z.string(), NpcRuntimeStateSchema),
  households: z.record(z.string(), HouseholdRuntimeStateSchema),
  routePlan: RoutePlanStateSchema,
  daily: DailyProgressSchema,
  economy: EconomyRuntimeStateSchema,
  campaign: CampaignProgressStateSchema,
  gossipLog: z.array(GossipEntrySchema),
  arcadeRecords: ArcadeRecordsStateSchema,
  settings: PlayerSettingsSchema,
  notebook: NotebookRuntimeStateSchema,
  dialogueMemory: z.record(z.string(), NpcDialogueMemorySchema).default({}),
  flags: z.record(z.string(), z.boolean()),
});

export const SaveEnvelopeV10Schema = z.object({
  schemaVersion: z.literal(10),
  savedAtDay: z.number().int().min(1),
  savedAtMinute: z.number().min(0).max(1440),
  state: GameStateSchema,
});

export type GameState = z.infer<typeof GameStateSchema>;
export type PlayerState = z.infer<typeof PlayerStateSchema>;
export type ClockState = z.infer<typeof ClockStateSchema>;
export type WeatherState = z.infer<typeof WeatherStateSchema>;
export type NpcRuntimeState = z.infer<typeof NpcRuntimeStateSchema>;
export type BackpackItemPlacement = z.infer<typeof BackpackItemPlacementSchema>;
export type BackpackState = z.infer<typeof BackpackStateSchema>;
export type HouseholdRuntimeState = z.infer<typeof HouseholdRuntimeStateSchema>;
export type RoutePlanState = z.infer<typeof RoutePlanStateSchema>;
export type DailyProgress = z.infer<typeof DailyProgressSchema>;
export type GossipEntry = z.infer<typeof GossipEntrySchema>;
export type EconomyRuntimeState = z.infer<typeof EconomyRuntimeStateSchema>;
export type CampaignEndingId = z.infer<typeof CampaignEndingIdSchema>;
export type CampaignProgressState = z.infer<typeof CampaignProgressStateSchema>;
export type ArcadeRecordsState = z.infer<typeof ArcadeRecordsStateSchema>;
export type NotebookRuntimeState = z.infer<typeof NotebookRuntimeStateSchema>;
export type NpcDialogueMemory = z.infer<typeof NpcDialogueMemorySchema>;
export type SaveEnvelopeV10 = z.infer<typeof SaveEnvelopeV10Schema>;
export type SaveEnvelopeV9 = SaveEnvelopeV10;
export type SaveEnvelopeV8 = SaveEnvelopeV10;
export type SaveEnvelopeV7 = SaveEnvelopeV10;
