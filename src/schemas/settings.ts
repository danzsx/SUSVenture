import { z } from 'zod';

export const DifficultyProfileSchema = z.enum(['tranquilo', 'padrao', 'plantao_pesado']);
export type DifficultyProfile = z.infer<typeof DifficultyProfileSchema>;

export const AccessibilitySettingsSchema = z.object({
  cleanFont: z.boolean().default(false),
  highContrastClues: z.boolean().default(false),
  reducedMotion: z.boolean().default(false),
  musicVolume: z.number().min(0).max(1).default(0.7),
  sfxVolume: z.number().min(0).max(1).default(0.85),
});

export const PlayerSettingsSchema = z.object({
  difficulty: DifficultyProfileSchema.default('padrao'),
  accessibility: AccessibilitySettingsSchema.default({
    cleanFont: false,
    highContrastClues: false,
    reducedMotion: false,
    musicVolume: 0.7,
    sfxVolume: 0.85,
  }),
});

export type AccessibilitySettings = z.infer<typeof AccessibilitySettingsSchema>;
export type PlayerSettings = z.infer<typeof PlayerSettingsSchema>;
