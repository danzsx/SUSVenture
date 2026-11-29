import { z } from 'zod';

export const REQUIRED_TILED_LAYERS = [
  'ground_base',
  'ground_detail',
  'collisions',
  'props_low',
  'entities_y_sort',
  'overhead',
  'objects',
] as const;

export const TiledPropertySchema = z.object({
  name: z.string().min(1),
  type: z.enum(['string', 'int', 'float', 'bool', 'color', 'file']).default('string'),
  value: z.union([z.string(), z.number(), z.boolean()]),
});

export const TiledObjectSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  type: z.enum([
    'spawn',
    'portal',
    'interactable',
    'breeding_spot',
    'shade_zone',
    'light_source',
    'npc_anchor',
    'prop_ysort',
    'dog_zone',
  ]),
  x: z.number(),
  y: z.number(),
  width: z.number().min(0),
  height: z.number().min(0),
  properties: z.array(TiledPropertySchema).optional().default([]),
});

export const TiledTileLayerSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  type: z.literal('tilelayer'),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  visible: z.boolean().default(true),
  opacity: z.number().min(0).max(1).default(1),
  x: z.number().default(0),
  y: z.number().default(0),
  data: z.array(z.number().int().min(0)),
});

export const TiledObjectLayerSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  type: z.literal('objectgroup'),
  visible: z.boolean().default(true),
  opacity: z.number().min(0).max(1).default(1),
  x: z.number().default(0),
  y: z.number().default(0),
  draworder: z.string().default('topdown'),
  objects: z.array(TiledObjectSchema),
});

export const TiledTilesetRefSchema = z.object({
  firstgid: z.number().int().positive(),
  name: z.string().min(1),
  image: z.string().min(1),
  imagewidth: z.number().int().positive(),
  imageheight: z.number().int().positive(),
  tilewidth: z.literal(16),
  tileheight: z.literal(16),
  tilecount: z.number().int().positive(),
  columns: z.number().int().positive(),
  margin: z.number().int().min(0).default(0),
  spacing: z.number().int().min(0).default(0),
});

export const TiledMapSchema = z
  .object({
    compressionlevel: z.number().int().default(-1),
    height: z.number().int().positive(),
    width: z.number().int().positive(),
    infinite: z.literal(false),
    orientation: z.literal('orthogonal'),
    renderorder: z.literal('right-down'),
    tileheight: z.literal(16),
    tilewidth: z.literal(16),
    type: z.literal('map'),
    tiledversion: z.string().min(1),
    version: z.string().min(1),
    properties: z.array(TiledPropertySchema).optional().default([]),
    tilesets: z.array(TiledTilesetRefSchema).min(1),
    layers: z.array(z.union([TiledTileLayerSchema, TiledObjectLayerSchema])).min(1),
  })
  .superRefine((map, ctx) => {
    const layerNames = new Set(map.layers.map((l) => l.name));
    for (const required of REQUIRED_TILED_LAYERS) {
      if (!layerNames.has(required)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Camada obrigatória ausente no mapa Tiled: ${required}`,
        });
      }
    }
    for (const layer of map.layers) {
      if (layer.type === 'tilelayer') {
        const expected = map.width * map.height;
        if (layer.data.length !== expected) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Camada '${layer.name}' possui ${layer.data.length} tiles, esperado ${expected}`,
          });
        }
      }
    }
  });

export type TiledMapData = z.infer<typeof TiledMapSchema>;
export type TiledObjectData = z.infer<typeof TiledObjectSchema>;
export type TiledPropertyData = z.infer<typeof TiledPropertySchema>;

export function getTiledProp(
  props: readonly TiledPropertyData[] | undefined,
  name: string,
): string | number | boolean | undefined {
  return props?.find((p) => p.name === name)?.value;
}
