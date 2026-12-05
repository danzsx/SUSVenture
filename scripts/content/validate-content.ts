import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';
import { PaletteSchema, extractPaletteColors } from '../../src/schemas/palette';
import { AmbientLifeCatalogSchema } from '../../src/schemas/ambient-life';
import { NpcSchema, type NpcData } from '../../src/schemas/npc';
import { ItemCatalogSchema } from '../../src/schemas/item';
import { HouseholdCatalogSchema } from '../../src/schemas/household';
import { DialogueCatalogSchema } from '../../src/schemas/dialogue';
import { ChartCatalogSchema } from '../../src/schemas/chart';
import { EconomyConfigSchema } from '../../src/schemas/economy';
import { ArcadeConfigSchema } from '../../src/schemas/arcade';
import { WorldEventCatalogSchema } from '../../src/schemas/event';
import { NotebookCatalogSchema } from '../../src/schemas/notebook';
import { QuestCatalogSchema } from '../../src/schemas/quest';
import { TiledMapSchema, getTiledProp, type TiledMapData } from '../../src/schemas/tiled';

const ROOT = process.cwd();
const CONTENT_DIR = join(ROOT, 'content');
const PUBLIC_ASSETS_DIR = join(ROOT, 'public', 'assets');

export interface ValidationReport {
  paletteColors: number;
  itemsValidated: number;
  householdsValidated: number;
  encountersValidated: number;
  chartsValidated: number;
  eventsValidated: number;
  questsValidated: number;
  notebookEntriesValidated: number;
  achievementsValidated: number;
  npcsValidated: number;
  mapsValidated: number;
  portalsChecked: number;
  errors: string[];
}

export function validateAllContent(): ValidationReport {
  const errors: string[] = [];
  let paletteColors = 0;
  let itemsValidated = 0;
  let householdsValidated = 0;
  let encountersValidated = 0;
  let chartsValidated = 0;
  let eventsValidated = 0;
  let questsValidated = 0;
  let notebookEntriesValidated = 0;
  let achievementsValidated = 0;
  let npcsValidated = 0;
  let mapsValidated = 0;
  let portalsChecked = 0;

  // 1. Paleta Brasil Solar
  const palettePath = join(CONTENT_DIR, 'palette.json');
  if (!existsSync(palettePath)) {
    errors.push('Arquivo obrigatório ausente: content/palette.json');
  } else {
    const raw = JSON.parse(readFileSync(palettePath, 'utf-8'));
    const parsed = PaletteSchema.safeParse(raw);
    if (!parsed.success) {
      errors.push(`palette.json inválido: ${parsed.error.message}`);
    } else {
      paletteColors = extractPaletteColors(parsed.data).size;
      if (paletteColors < 40) {
        errors.push(`palette.json possui apenas ${paletteColors} cores; esperado >= 40`);
      }
    }
  }

  // 2. Catálogo de Itens
  const itemIds = new Set<string>();
  const itemsPath = join(CONTENT_DIR, 'items', 'items.json');
  if (!existsSync(itemsPath)) {
    errors.push('Arquivo obrigatório ausente: content/items/items.json');
  } else {
    const parsed = ItemCatalogSchema.safeParse(JSON.parse(readFileSync(itemsPath, 'utf-8')));
    if (!parsed.success) {
      errors.push(`items.json inválido: ${parsed.error.message}`);
    } else {
      itemsValidated = parsed.data.items.length;
      for (const item of parsed.data.items) {
        itemIds.add(item.id);
      }
    }
  }

  // 3. Mapas Tiled (.tmj)
  const mapsDir = join(CONTENT_DIR, 'maps');
  const mapsById = new Map<string, TiledMapData>();
  const spawnsByMap = new Map<string, Set<string>>();
  const anchorsByMap = new Map<string, Set<string>>();
  const breedingSpotsByMap = new Map<string, Set<string>>();
  const sceneryFile = join(PUBLIC_ASSETS_DIR, 'atlases', 'scenery.json');
  const sceneryFrames = new Set<string>(
    existsSync(sceneryFile) ? Object.keys(JSON.parse(readFileSync(sceneryFile, 'utf-8')).frames) : [],
  );

  if (existsSync(mapsDir)) {
    const mapFiles = readdirSync(mapsDir).filter((f) => f.endsWith('.tmj'));
    for (const file of mapFiles) {
      const mapId = basename(file, '.tmj');
      const fullPath = join(mapsDir, file);
      const raw = JSON.parse(readFileSync(fullPath, 'utf-8'));
      const parsed = TiledMapSchema.safeParse(raw);
      if (!parsed.success) {
        errors.push(`Mapa ${file} inválido: ${parsed.error.message}`);
        continue;
      }
      mapsValidated += 1;
      mapsById.set(mapId, parsed.data);

      const spawns = new Set<string>();
      const anchors = new Set<string>();
      const spots = new Set<string>();
      for (const layer of parsed.data.layers) {
        if (layer.type !== 'objectgroup') continue;
        for (const obj of layer.objects) {
          if (obj.type === 'prop_ysort') {
            const frame = getTiledProp(obj.properties, 'frame');
            if (typeof frame !== 'string' || !sceneryFrames.has(frame)) {
              errors.push(`Mapa ${file}: peça de cenário #${obj.id} sem quadro correspondente no atlas`);
            }
          }
          if (obj.type === 'spawn') {
            const spawnId = getTiledProp(obj.properties, 'spawnId');
            if (typeof spawnId === 'string' && spawnId.length > 0) spawns.add(spawnId);
            else errors.push(`Mapa ${file}: spawn #${obj.id} sem 'spawnId'`);
          }
          if (obj.type === 'npc_anchor') {
            const anchorId = getTiledProp(obj.properties, 'anchorId');
            if (typeof anchorId === 'string' && anchorId.length > 0) anchors.add(anchorId);
            else errors.push(`Mapa ${file}: npc_anchor #${obj.id} sem 'anchorId'`);
          }
          if (obj.type === 'breeding_spot') {
            const slotId = getTiledProp(obj.properties, 'slotId');
            if (typeof slotId === 'string' && slotId.length > 0) spots.add(slotId);
            else errors.push(`Mapa ${file}: breeding_spot #${obj.id} sem 'slotId'`);
          }
        }
      }
      spawnsByMap.set(mapId, spawns);
      anchorsByMap.set(mapId, anchors);
      breedingSpotsByMap.set(mapId, spots);
    }
  } else {
    errors.push('Diretório obrigatório ausente: content/maps');
  }

  // 4. Referências cruzadas de portais
  for (const [mapId, map] of mapsById.entries()) {
    for (const layer of map.layers) {
      if (layer.type !== 'objectgroup') continue;
      for (const obj of layer.objects) {
        if (obj.type !== 'portal') continue;
        portalsChecked += 1;
        const targetMap = getTiledProp(obj.properties, 'targetMap');
        const targetSpawn = getTiledProp(obj.properties, 'targetSpawn');
        if (typeof targetMap !== 'string' || typeof targetSpawn !== 'string') {
          errors.push(`Mapa ${mapId}: portal #${obj.id} precisa de targetMap e targetSpawn`);
          continue;
        }
        const targetSpawns = spawnsByMap.get(targetMap);
        if (!targetSpawns) {
          errors.push(`Mapa ${mapId}: portal #${obj.id} aponta para mapa inexistente '${targetMap}'`);
        } else if (!targetSpawns.has(targetSpawn)) {
          errors.push(
            `Mapa ${mapId}: portal #${obj.id} aponta para spawn inexistente '${targetSpawn}' em '${targetMap}'`,
          );
        }
      }
    }
  }

  // 5. NPCs
  const npcsDir = join(CONTENT_DIR, 'npcs');
  const npcs: NpcData[] = [];
  const npcIds = new Set<string>();
  if (existsSync(npcsDir)) {
    for (const file of readdirSync(npcsDir).filter((f) => f.startsWith('npc-') && f.endsWith('.json'))) {
      const parsed = NpcSchema.safeParse(JSON.parse(readFileSync(join(npcsDir, file), 'utf-8')));
      if (!parsed.success) {
        errors.push(`NPC ${file} inválido: ${parsed.error.message}`);
        continue;
      }
      npcsValidated += 1;
      npcs.push(parsed.data);
      npcIds.add(parsed.data.id);
    }
  }

  // 5b. Vida Ambiental dos NPCs (barks, tópicos interativos e conversas em dupla)
  const ambientLifePath = join(npcsDir, 'ambient-life.json');
  if (existsSync(ambientLifePath)) {
    const parsedAmbient = AmbientLifeCatalogSchema.safeParse(
      JSON.parse(readFileSync(ambientLifePath, 'utf-8')),
    );
    if (!parsedAmbient.success) {
      errors.push(`ambient-life.json inválido: ${parsedAmbient.error.message}`);
    } else {
      const ambient = parsedAmbient.data;
      for (const npcId of Object.keys(ambient.profiles)) {
        if (!npcIds.has(npcId)) errors.push(`ambient-life.json: profile para NPC inexistente '${npcId}'`);
      }
      for (const npcId of Object.keys(ambient.barksByNpcId)) {
        if (!npcIds.has(npcId)) errors.push(`ambient-life.json: barks para NPC inexistente '${npcId}'`);
      }
      for (const npcId of Object.keys(ambient.topicsByNpcId)) {
        if (!npcIds.has(npcId)) errors.push(`ambient-life.json: topics para NPC inexistente '${npcId}'`);
      }
      for (const npc of npcs) {
        if (!ambient.barksByNpcId[npc.id]?.length) {
          errors.push(`ambient-life.json: NPC '${npc.id}' sem falas espontâneas (barks)`);
        }
        if (!ambient.topicsByNpcId[npc.id]?.length) {
          errors.push(`ambient-life.json: NPC '${npc.id}' sem tópicos de conversa`);
        }
      }
      for (const pair of ambient.ambientPairs) {
        if (!mapsById.has(pair.zoneId)) {
          errors.push(`ambient-life.json: par '${pair.id}' referencia zona inexistente '${pair.zoneId}'`);
        }
        if (!npcIds.has(pair.npcA) || !npcIds.has(pair.npcB)) {
          errors.push(`ambient-life.json: par '${pair.id}' referencia NPC inexistente`);
        }
        for (const turn of pair.turns) {
          if (turn.npcId !== pair.npcA && turn.npcId !== pair.npcB) {
            errors.push(`ambient-life.json: turno do par '${pair.id}' usa NPC fora da dupla ('${turn.npcId}')`);
          }
        }
      }
    }
  }

  for (const npc of npcs) {
    for (const link of npc.socialLinks) {
      if (!npcIds.has(link.targetNpcId)) {
        errors.push(`NPC ${npc.id}: socialLink aponta para NPC inexistente '${link.targetNpcId}'`);
      }
    }
    for (const slot of npc.schedule) {
      const anchors = anchorsByMap.get(slot.zoneId);
      if (!anchors) {
        errors.push(`NPC ${npc.id}: rotina aponta para zona inexistente '${slot.zoneId}'`);
      } else if (!anchors.has(slot.anchor)) {
        errors.push(`NPC ${npc.id}: rotina aponta para anchor inexistente '${slot.anchor}' em '${slot.zoneId}'`);
      }
    }
    const spriteFile = join(PUBLIC_ASSETS_DIR, 'sprites', `${npc.appearance.spriteKey}.png`);
    if (existsSync(PUBLIC_ASSETS_DIR) && !existsSync(spriteFile)) {
      errors.push(`NPC ${npc.id}: sprite ausente em public/assets/sprites/${npc.appearance.spriteKey}.png`);
    }
  }

  // 6. Residências & breeding_spots nos quintais
  const householdIds = new Set<string>();
  const householdsPath = join(CONTENT_DIR, 'households', 'households.json');
  if (existsSync(householdsPath)) {
    const parsed = HouseholdCatalogSchema.safeParse(JSON.parse(readFileSync(householdsPath, 'utf-8')));
    if (!parsed.success) {
      errors.push(`households.json inválido: ${parsed.error.message}`);
    } else {
      householdsValidated = parsed.data.households.length;
      for (const h of parsed.data.households) {
        householdIds.add(h.id);
        if (!mapsById.has(h.interiorMapId)) {
          errors.push(`Residência ${h.id}: interiorMapId inexistente '${h.interiorMapId}'`);
        }
        if (!mapsById.has(h.yardMapId)) {
          errors.push(`Residência ${h.id}: yardMapId inexistente '${h.yardMapId}'`);
        } else {
          const yardSpots = breedingSpotsByMap.get(h.yardMapId) ?? new Set<string>();
          for (const slot of h.yardBreedingSlots) {
            if (!yardSpots.has(slot.slotId)) {
              errors.push(`Residência ${h.id}: slot '${slot.slotId}' ausente em '${h.yardMapId}.tmj'`);
            }
          }
        }
        if (!npcIds.has(h.primaryNpcId)) {
          errors.push(`Residência ${h.id}: primaryNpcId inexistente '${h.primaryNpcId}'`);
        }
      }
    }
  } else {
    errors.push('Arquivo obrigatório ausente: content/households/households.json');
  }

  // 7. Diálogos (Sintonia do Papo)
  const dialoguesPath = join(CONTENT_DIR, 'dialogues', 'dialogues.json');
  if (existsSync(dialoguesPath)) {
    const parsed = DialogueCatalogSchema.safeParse(JSON.parse(readFileSync(dialoguesPath, 'utf-8')));
    if (!parsed.success) {
      errors.push(`dialogues.json inválido: ${parsed.error.message}`);
    } else {
      encountersValidated = parsed.data.encounters.length;
      const gateHouseholdsCovered = new Set<string>();
      for (const enc of parsed.data.encounters) {
        if (!npcIds.has(enc.npcId)) {
          errors.push(`Encontro ${enc.id}: npcId inexistente '${enc.npcId}'`);
        }
        if (enc.householdId && !householdIds.has(enc.householdId)) {
          errors.push(`Encontro ${enc.id}: householdId inexistente '${enc.householdId}'`);
        }
        if (enc.encounterKind === 'gate') {
          if (enc.householdId) gateHouseholdsCovered.add(enc.householdId);
          const hasInviteEnding = (enc.nodes ?? []).some((n) => n.isEnding && n.grantsHouseEntry === true);
          if (!hasInviteEnding) {
            errors.push(`Encontro de portão ${enc.id}: precisa de ao menos um nó final com grantsHouseEntry: true`);
          }
        }
        for (const beat of enc.beats) {
          if (beat.requiresItemId && !itemIds.has(beat.requiresItemId)) {
            errors.push(`Encontro ${enc.id} (${beat.id}): requiresItemId inexistente '${beat.requiresItemId}'`);
          }
        }
        if (enc.nodes && enc.nodes.length > 0) {
          const nodeIds = new Set(enc.nodes.map((n) => n.id));
          if (!enc.startNodeId || !nodeIds.has(enc.startNodeId)) {
            errors.push(`Encontro ${enc.id}: startNodeId inexistente '${enc.startNodeId ?? ''}'`);
          }
          for (const route of enc.startRoutes ?? []) {
            if (!nodeIds.has(route.nextNodeId)) {
              errors.push(`Encontro ${enc.id}: startRoute aponta para nó inexistente '${route.nextNodeId}'`);
            }
          }
          for (const node of enc.nodes) {
            if (!node.isEnding && node.choices.length === 0) {
              errors.push(`Encontro ${enc.id} (${node.id}): nó não terminal sem opções de fala`);
            }
            for (const choice of node.choices) {
              if (choice.nextNodeId && !nodeIds.has(choice.nextNodeId)) {
                errors.push(
                  `Encontro ${enc.id} (${node.id}/${choice.id}): nextNodeId inexistente '${choice.nextNodeId}'`,
                );
              }
              for (const r of choice.nextRoutes ?? []) {
                if (!nodeIds.has(r.nextNodeId)) {
                  errors.push(
                    `Encontro ${enc.id} (${node.id}/${choice.id}): nextRoute aponta para nó inexistente '${r.nextNodeId}'`,
                  );
                }
              }
              if (choice.consumesItemId && !itemIds.has(choice.consumesItemId)) {
                errors.push(
                  `Encontro ${enc.id} (${node.id}/${choice.id}): consumesItemId inexistente '${choice.consumesItemId}'`,
                );
              }
              if (choice.when?.requireItemId && !itemIds.has(choice.when.requireItemId)) {
                errors.push(
                  `Encontro ${enc.id} (${node.id}/${choice.id}): requireItemId inexistente '${choice.when.requireItemId}'`,
                );
              }
            }
          }
        }
      }
      for (const hId of householdIds) {
        if (!gateHouseholdsCovered.has(hId)) {
          errors.push(`Residência ${hId}: sem encontro de portão (encounterKind: 'gate') em dialogues.json`);
        }
      }
    }
  } else {
    errors.push('Arquivo obrigatório ausente: content/dialogues/dialogues.json');
  }

  // 8. Prontuários (Detetive do e-SUS)
  const chartsPath = join(CONTENT_DIR, 'charts', 'charts.json');
  if (existsSync(chartsPath)) {
    const parsed = ChartCatalogSchema.safeParse(JSON.parse(readFileSync(chartsPath, 'utf-8')));
    if (!parsed.success) {
      errors.push(`charts.json inválido: ${parsed.error.message}`);
    } else {
      chartsValidated = parsed.data.charts.length;
      for (const ch of parsed.data.charts) {
        if (!householdIds.has(ch.householdId)) {
          errors.push(`Prontuário ${ch.id}: householdId inexistente '${ch.householdId}'`);
        }
        if (!npcIds.has(ch.npcId)) {
          errors.push(`Prontuário ${ch.id}: npcId inexistente '${ch.npcId}'`);
        }
      }
    }
  } else {
    errors.push('Arquivo obrigatório ausente: content/charts/charts.json');
  }

  // 9. Economia & Modo Arcade
  const economyPath = join(CONTENT_DIR, 'balance', 'economy.json');
  if (!existsSync(economyPath)) {
    errors.push('Arquivo obrigatório ausente: content/balance/economy.json');
  } else {
    const parsed = EconomyConfigSchema.safeParse(JSON.parse(readFileSync(economyPath, 'utf-8')));
    if (!parsed.success) errors.push(`economy.json inválido: ${parsed.error.message}`);
  }

  const arcadePath = join(CONTENT_DIR, 'arcade', 'arcade-config.json');
  if (!existsSync(arcadePath)) {
    errors.push('Arquivo obrigatório ausente: content/arcade/arcade-config.json');
  } else {
    const parsed = ArcadeConfigSchema.safeParse(JSON.parse(readFileSync(arcadePath, 'utf-8')));
    if (!parsed.success) errors.push(`arcade-config.json inválido: ${parsed.error.message}`);
  }

  // 10. Grandes Eventos (SV-024)
  const eventsPath = join(CONTENT_DIR, 'events', 'events.json');
  if (!existsSync(eventsPath)) {
    errors.push('Arquivo obrigatório ausente: content/events/events.json');
  } else {
    const parsed = WorldEventCatalogSchema.safeParse(JSON.parse(readFileSync(eventsPath, 'utf-8')));
    if (!parsed.success) {
      errors.push(`events.json inválido: ${parsed.error.message}`);
    } else {
      eventsValidated = parsed.data.events.length;
    }
  }

  // 11. Missões Atos I a IV (SV-024 & SV-026)
  for (const questFile of ['acts-1-2.json', 'acts-3-4.json']) {
    const questsPath = join(CONTENT_DIR, 'quests', questFile);
    if (!existsSync(questsPath)) {
      errors.push(`Arquivo obrigatório ausente: content/quests/${questFile}`);
    } else {
      const parsed = QuestCatalogSchema.safeParse(JSON.parse(readFileSync(questsPath, 'utf-8')));
      if (!parsed.success) {
        errors.push(`${questFile} inválido: ${parsed.error.message}`);
      } else {
        questsValidated += parsed.data.quests.length;
        for (const q of parsed.data.quests) {
          if (q.condition.type === 'visit_zone' && !mapsById.has(q.condition.zoneId)) {
            errors.push(`Missão ${q.id}: visit_zone aponta para zona inexistente '${q.condition.zoneId}'`);
          }
        }
      }
    }
  }

  // 12. Caderno de Campo & Conquistas (SV-028)
  const notebookPath = join(CONTENT_DIR, 'notebook', 'caderno.json');
  if (!existsSync(notebookPath)) {
    errors.push('Arquivo obrigatório ausente: content/notebook/caderno.json');
  } else {
    const parsed = NotebookCatalogSchema.safeParse(JSON.parse(readFileSync(notebookPath, 'utf-8')));
    if (!parsed.success) {
      errors.push(`caderno.json inválido: ${parsed.error.message}`);
    } else {
      notebookEntriesValidated = parsed.data.entries.length;
      achievementsValidated = parsed.data.achievements.length;
      for (const item of [...parsed.data.entries, ...parsed.data.achievements]) {
        if (item.trigger.type === 'visit_zone' && !mapsById.has(item.trigger.zoneId)) {
          errors.push(`Caderno/Conquista ${item.id}: visit_zone aponta para zona inexistente '${item.trigger.zoneId}'`);
        }
      }
    }
  }

  return {
    paletteColors,
    itemsValidated,
    householdsValidated,
    encountersValidated,
    chartsValidated,
    eventsValidated,
    questsValidated,
    notebookEntriesValidated,
    achievementsValidated,
    npcsValidated,
    mapsValidated,
    portalsChecked,
    errors,
  };
}

const isDirectRun =
  process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/content/validate-content.ts') ?? false;

if (isDirectRun) {
  const report = validateAllContent();
  if (report.errors.length > 0) {
    console.error('❌ Falha na validação de conteúdo:');
    for (const err of report.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `✅ Conteúdo válido: ${report.paletteColors} cores, ${report.itemsValidated} itens, ${report.householdsValidated} residências, ${report.encountersValidated} encontros, ${report.chartsValidated} prontuários, ${report.eventsValidated} eventos, ${report.questsValidated} missões, ${report.notebookEntriesValidated} entradas Caderno, ${report.achievementsValidated} conquistas, ${report.mapsValidated} mapas (.tmj), ${report.portalsChecked} portais, ${report.npcsValidated} NPCs.`,
  );
}
