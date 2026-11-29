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

export type SocialCue = z.infer<typeof SocialCueSchema>;
export type SocialMove = z.infer<typeof SocialMoveSchema>;

export const DialogueBeatSchema = z.object({
  id: z.string().min(1),
  cue: SocialCueSchema,
  cueLabelPtBr: z.string().min(1),
  textPtBr: z.string().min(1),
  bestMove: SocialMoveSchema,
  acceptableMove: SocialMoveSchema.optional(),
  requiresTimingWindow: z.boolean().default(false),
  requiresItemId: z.string().optional(),
  successReplyPtBr: z.string().min(1),
  failReplyPtBr: z.string().min(1),
});

export const SocialEncounterSchema = z.object({
  id: z.string().min(1),
  npcId: z.string().min(1),
  householdId: z.string().nullable(),
  titlePtBr: z.string().min(1),
  initialHarmony: z.number().int().min(10).max(80),
  initialPatience: z.number().int().min(40).max(100),
  beats: z.array(DialogueBeatSchema).min(2),
  successSummaryPtBr: z.string().min(1),
  failSummaryPtBr: z.string().min(1),
});

export const DialogueCatalogSchema = z.object({
  version: z.number().int().positive(),
  encounters: z.array(SocialEncounterSchema).min(1),
});

export type DialogueBeat = z.infer<typeof DialogueBeatSchema>;
export type SocialEncounterData = z.infer<typeof SocialEncounterSchema>;
export type DialogueCatalog = z.infer<typeof DialogueCatalogSchema>;
