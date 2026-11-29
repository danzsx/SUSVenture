import { z } from 'zod';

const hexColorSchema = z
  .string()
  .regex(/^#[0-9a-f]{6}$/, 'Use cor hexadecimal minúscula no formato #rrggbb')
  .refine(
    (c) => c !== '#000000' && c !== '#ffffff',
    'Proibido usar preto puro (#000000) ou branco puro (#ffffff) na Paleta Brasil Solar',
  );

export const PaletteRampSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  colors: z.array(hexColorSchema).min(2),
});

export const PaletteSchema = z.object({
  name: z.string().min(1),
  version: z.number().int().positive(),
  ramps: z.array(PaletteRampSchema).min(1),
});

export type PaletteData = z.infer<typeof PaletteSchema>;

export function extractPaletteColors(palette: PaletteData): Set<string> {
  const colors = new Set<string>();
  for (const ramp of palette.ramps) {
    for (const hex of ramp.colors) {
      colors.add(hex.toLowerCase());
    }
  }
  return colors;
}
