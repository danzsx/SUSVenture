import { z } from 'zod';

export const SocialCueSchema = z.enum([
  'vent',
  'rambling',
  'fake_news',
  'resistance',
  'clinical_hint',
  'closing',
]);

export const SocialMoveSchema = z.enum([
  'validate',
  'redirect',
  'present_fact',
  'close_warmly',
]);

export const DialogueExpressionSchema = z.enum([
  'neutral',
  'happy',
  'worried',
  'grumpy',
]);

export const DialogueVisitStageSchema = z.enum([
  'first_visit',
  'return_visit',
  'repeatable',
]);

export const DialogueEncounterKindSchema = z.enum(['visit', 'gate']);

export type SocialCue = z.infer<typeof SocialCueSchema>;
export type SocialMove = z.infer<typeof SocialMoveSchema>;
export type DialogueExpression = z.infer<typeof DialogueExpressionSchema>;
export type DialogueVisitStage = z.infer<typeof DialogueVisitStageSchema>;
export type DialogueEncounterKind = z.infer<typeof DialogueEncounterKindSchema>;

export const DialogueConditionSchema = z.object({
  requireFlags: z.array(z.string().min(1)).optional(),
  forbidFlags: z.array(z.string().min(1)).optional(),
  requireAnyFlags: z.array(z.string().min(1)).optional(),
  requireLastOutcome: z.array(z.string().min(1)).optional(),
  forbidLastOutcome: z.array(z.string().min(1)).optional(),
  requireItemId: z.string().min(1).optional(),
  minTrust: z.number().int().min(0).max(5).optional(),
  maxTrust: z.number().int().min(0).max(5).optional(),
});

export const DialogueVariantSchema = z.object({
  when: DialogueConditionSchema,
  expression: DialogueExpressionSchema.optional(),
  pauseCuePtBr: z.string().min(1).optional(),
  pauseMs: z.number().int().min(0).max(2500).optional(),
  textPtBr: z.string().min(1),
});

export const DialogueChoiceTextVariantSchema = z.object({
  when: DialogueConditionSchema,
  textPtBr: z.string().min(1),
});

export const DialogueRouteSchema = z.object({
  when: DialogueConditionSchema,
  nextNodeId: z.string().min(1),
});

export const DialogueChoiceSchema = z.object({
  id: z.string().min(1),
  textPtBr: z.string().min(1),
  when: DialogueConditionSchema.optional(),
  textVariants: z.array(DialogueChoiceTextVariantSchema).optional(),
  nextNodeId: z.string().min(1).nullable(),
  nextRoutes: z.array(DialogueRouteSchema).optional(),
  setSessionFlags: z.array(z.string().min(1)).optional(),
  clearSessionFlags: z.array(z.string().min(1)).optional(),
  setPersistentFlags: z.array(z.string().min(1)).optional(),
  clearPersistentFlags: z.array(z.string().min(1)).optional(),
  harmonyDelta: z.number().int().default(0),
  patienceDelta: z.number().int().default(0),
  extraMinutes: z.number().int().min(0).default(0),
  consumesItemId: z.string().min(1).optional(),
  fallbackMoveHint: SocialMoveSchema.optional(),
});

export const DialogueNodeSchema = z.object({
  id: z.string().min(1),
  speakerNamePtBr: z.string().min(1).optional(),
  expression: DialogueExpressionSchema.default('neutral'),
  pauseCuePtBr: z.string().min(1).optional(),
  pauseMs: z.number().int().min(0).max(2500).default(0),
  textPtBr: z.string().min(1),
  variants: z.array(DialogueVariantSchema).optional(),
  choices: z.array(DialogueChoiceSchema).default([]),
  isEnding: z.boolean().default(false),
  endingChoiceLabelPtBr: z.string().min(1).optional(),
  grantsHouseEntry: z.boolean().optional(),
  outcomeId: z.string().min(1).optional(),
  countsAsSuccess: z.boolean().optional(),
  trustDelta: z.number().int().min(-2).max(2).optional(),
  adherenceDelta: z.number().int().min(-10).max(40).optional(),
  rhythmDelta: z.number().min(-0.3).max(0.5).optional(),
  gossipSentiment: z.enum(['positive', 'negative', 'neutral']).optional(),
  gossipTopicPtBr: z.string().min(1).optional(),
  closingSummaryPtBr: z.string().min(1).optional(),
  sameDayFollowUpPtBr: z.string().min(1).optional(),
  sameDayFollowUpExpression: DialogueExpressionSchema.optional(),
});

export const DialogueBeatSchema = z.object({
  id: z.string().min(1),
  cue: SocialCueSchema,
  cueLabelPtBr: z.string().min(1),
  textPtBr: z.string().min(1),
  expression: DialogueExpressionSchema.optional(),
  pauseCuePtBr: z.string().min(1).optional(),
  bestMove: SocialMoveSchema,
  acceptableMove: SocialMoveSchema.optional(),
  requiresTimingWindow: z.boolean().default(false),
  requiresItemId: z.string().optional(),
  moveChoicesPtBr: z.record(SocialMoveSchema, z.string().min(1)).optional(),
  successReplyPtBr: z.string().min(1),
  failReplyPtBr: z.string().min(1),
});

export const SocialEncounterSchema = z
  .object({
    id: z.string().min(1),
    npcId: z.string().min(1),
    householdId: z.string().nullable(),
    encounterKind: DialogueEncounterKindSchema.default('visit'),
    titlePtBr: z.string().min(1),
    visitStage: DialogueVisitStageSchema.default('repeatable'),
    minVisitCount: z.number().int().min(0).default(0),
    maxVisitCount: z.number().int().min(0).nullable().default(null),
    initialHarmony: z.number().int().min(10).max(80),
    initialPatience: z.number().int().min(40).max(100),
    beats: z.array(DialogueBeatSchema).default([]),
    startNodeId: z.string().min(1).optional(),
    startRoutes: z.array(DialogueRouteSchema).optional(),
    nodes: z.array(DialogueNodeSchema).optional(),
    successSummaryPtBr: z.string().min(1),
    failSummaryPtBr: z.string().min(1),
  })
  .refine(
    (enc) =>
      (enc.nodes !== undefined && enc.nodes.length > 0 && Boolean(enc.startNodeId)) ||
      enc.beats.length >= 2,
    {
      message: 'Encontro precisa definir grafo (startNodeId + nodes) ou ao menos 2 beats.',
    },
  );

export const DialogueCatalogSchema = z.object({
  version: z.number().int().positive(),
  encounters: z.array(SocialEncounterSchema).min(1),
});

export type DialogueCondition = z.infer<typeof DialogueConditionSchema>;
export type DialogueVariant = z.infer<typeof DialogueVariantSchema>;
export type DialogueRoute = z.infer<typeof DialogueRouteSchema>;
export type DialogueChoice = z.infer<typeof DialogueChoiceSchema>;
export type DialogueNode = z.infer<typeof DialogueNodeSchema>;
export type DialogueBeat = z.infer<typeof DialogueBeatSchema>;
export type SocialEncounterData = z.infer<typeof SocialEncounterSchema>;
export type DialogueCatalog = z.infer<typeof DialogueCatalogSchema>;
