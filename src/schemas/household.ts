import { z } from 'zod';

export const BreedingActionSchema = z.enum(['flip', 'larvicide', 'flag_mutirao', 'safe_ignore']);
export type BreedingAction = z.infer<typeof BreedingActionSchema>;

export const YardBreedingSlotSchema = z.object({
  slotId: z.string().min(1),
  labelPtBr: z.string().min(1),
  hintPtBr: z.string().min(1),
  correctAction: BreedingActionSchema,
  isHazard: z.boolean(),
});

export const HouseholdSchema = z.object({
  id: z.string().regex(/^house-[a-z0-9-]+$/),
  address: z.string().min(1),
  zoneId: z.string().min(1),
  interiorMapId: z.string().min(1),
  yardMapId: z.string().min(1),
  primaryNpcId: z.string().min(1),
  residentIds: z.array(z.string().min(1)).min(1),
  urgent: z.boolean().optional(),
  priorityLabelPtBr: z.string().min(1),
  clinicalFlags: z.array(z.string().min(1)),
  hasGuardDog: z.boolean().default(false),
  visitIntervalDays: z.number().int().min(1).max(64).default(16),
  yardBreedingSlots: z.array(YardBreedingSlotSchema).min(1),
});

export const HouseholdCatalogSchema = z.object({
  version: z.number().int().positive(),
  households: z.array(HouseholdSchema).min(1),
});

export type YardBreedingSlot = z.infer<typeof YardBreedingSlotSchema>;
export type HouseholdData = z.infer<typeof HouseholdSchema>;
export type HouseholdCatalog = z.infer<typeof HouseholdCatalogSchema>;
