import { z } from 'zod';

export const ItemCategorySchema = z.enum([
  'essential',
  'hydration',
  'protection',
  'field_tool',
  'social',
]);

export const ItemDefinitionSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  namePtBr: z.string().min(1),
  shortLabelPtBr: z.string().min(1),
  descriptionPtBr: z.string().min(1),
  category: ItemCategorySchema,
  width: z.number().int().min(1).max(3),
  height: z.number().int().min(1).max(3),
  weightGrams: z.number().int().min(50).max(2000),
  maxCharges: z.number().int().min(0).max(10),
  colorHex: z.string().regex(/^#[0-9a-f]{6}$/),
  removable: z.boolean().default(true),
});

export const ItemCatalogSchema = z.object({
  version: z.number().int().positive(),
  items: z.array(ItemDefinitionSchema).min(1),
});

export type ItemDefinition = z.infer<typeof ItemDefinitionSchema>;
export type ItemCatalog = z.infer<typeof ItemCatalogSchema>;
