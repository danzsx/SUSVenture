import { z } from 'zod';

export const WeatherTypeSchema = z.enum([
  'sunny',
  'cloudy',
  'light_rain',
  'heavy_rain',
  'heatwave',
]);

export type WeatherType = z.infer<typeof WeatherTypeSchema>;

export const NpcAppearanceSchema = z.object({
  body: z.enum(['adult_m', 'adult_f', 'elder_f', 'elder_m']),
  skinTone: z.enum(['clara_01', 'parda_01', 'parda_02', 'negra_01']),
  hair: z.enum([
    'short_dark',
    'bun_gray',
    'bob_brown',
    'curly_dark',
    'bald_gray',
    'ponytail_dark',
  ]),
  outfit: z.enum([
    'acs_vest_blue',
    'nurse_white',
    'acs_veteran',
    'floral_dress_blue',
    'casual_shirt_ochre',
    'mechanic_overall',
    'work_apron_coral',
    'reception_teal',
    'tech_scrubs_blue',
    'bakery_apron',
    'influencer_purple',
    'student_jacket',
    'manager_shirt',
    'doctor_coat',
    'horta_overalls',
    'syndic_blazer',
  ]),
  accessory: z.enum(['none', 'backpack', 'glasses', 'cap_blue']).default('none'),
  spriteKey: z.string().min(1),
  portraitKey: z.string().min(1),
});

export const NpcScheduleEntrySchema = z
  .object({
    startMin: z.number().int().min(0).max(1440),
    endMin: z.number().int().min(0).max(1440),
    zoneId: z.string().min(1),
    anchor: z.string().min(1),
    facing: z.enum(['down', 'up', 'left', 'right']).default('down'),
    weatherExclude: z.array(WeatherTypeSchema).optional(),
  })
  .refine((entry) => entry.endMin > entry.startMin, {
    message: 'endMin deve ser maior que startMin na rotina do NPC',
  });

export const NpcSocialLinkSchema = z.object({
  targetNpcId: z.string().min(1),
  relation: z.enum(['coworker', 'neighbor_friend', 'family', 'customer', 'rival']),
  weight: z.number().min(-1).max(1),
});

export const NpcSchema = z.object({
  id: z.string().regex(/^npc-[a-z0-9-]+$/),
  name: z.string().min(1),
  role: z.enum(['protagonist', 'ubs_staff', 'resident', 'merchant']),
  title: z.string().min(1),
  householdId: z.string().min(1).nullable(),
  appearance: NpcAppearanceSchema,
  personalityTraits: z.array(z.string().min(1)).min(1),
  greetingPtBr: z.string().min(1),
  initialTrust: z.number().int().min(0).max(5),
  initialAdherence: z.number().int().min(0).max(100),
  socialLinks: z.array(NpcSocialLinkSchema),
  schedule: z.array(NpcScheduleEntrySchema).min(1),
});

export type NpcData = z.infer<typeof NpcSchema>;
export type NpcScheduleEntry = z.infer<typeof NpcScheduleEntrySchema>;
