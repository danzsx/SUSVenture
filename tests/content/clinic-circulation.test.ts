import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { TiledMapSchema } from '../../src/schemas/tiled';

it('conecta todos os pisos livres e os postos dos profissionais à entrada da UBS', () => {
  const file = new URL('../../content/maps/ubs-jardim-esperanca.tmj', import.meta.url);
  const map = TiledMapSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  const walls = map.layers.find(layer => layer.name === 'collisions');
  const objects = map.layers.find(layer => layer.type === 'objectgroup')?.objects ?? [];
  const entrance = objects.find(obj => obj.type === 'spawn' && obj.name === 'from_street');
  if (!entrance || walls?.type !== 'tilelayer') throw new Error('Entrada ou colisões ausentes');

  const start = Math.floor(entrance.y / 16) * map.width + Math.floor(entrance.x / 16);
  expect(walls.data[start]).toBe(0);
  const reachable = new Set([start]);
  for (const index of reachable) {
    const x = index % map.width;
    const y = Math.floor(index / map.width);
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      const column = x + dx;
      const row = y + dy;
      const next = row * map.width + column;
      if (column >= 0 && column < map.width && row >= 0 && row < map.height && walls.data[next] === 0) {
        reachable.add(next);
      }
    }
  }
  expect(reachable.size).toBe(walls.data.filter(gid => gid === 0).length);
  for (const anchor of objects.filter(obj => obj.type === 'npc_anchor')) {
    const foot = Math.floor((anchor.y + 12) / 16) * map.width + Math.floor((anchor.x + 8) / 16);
    expect(reachable.has(foot), anchor.name).toBe(true);
  }
});
