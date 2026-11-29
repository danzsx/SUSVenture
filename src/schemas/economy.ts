import { z } from 'zod';

export const EquipmentEffectSchema = z.enum([
  'uv_shield',
  'rain_and_stamina',
  'backpack_5x3',
  'battery_saver',
  'morning_coffee_buff',
  'study_xp_boost',
]);

export const EquipmentItemSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  namePtBr: z.string().min(1),
  descriptionPtBr: z.string().min(1),
  price: z.number().int().positive(),
  effect: EquipmentEffectSchema,
});

export const EconomyConfigSchema = z.object({
  version: z.number().int().positive(),
  paydayIntervalDays: z.number().int().positive(),
  firstPaydayDay: z.number().int().positive(),
  baseSalary: z.number().int().positive(),
  campaignBonus: z.number().int().nonnegative(),
  rentCost: z.number().int().nonnegative(),
  tuitionCost: z.number().int().nonnegative(),
  livingCost: z.number().int().nonnegative(),
  equipment: z.array(EquipmentItemSchema).min(1),
});

export type EquipmentItem = z.infer<typeof EquipmentItemSchema>;
export type EconomyConfig = z.infer<typeof EconomyConfigSchema>;
