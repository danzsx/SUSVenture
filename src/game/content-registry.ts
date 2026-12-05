import kitnetMapRaw from '@content/maps/kitnet-alex.tmj';
import ubsMapRaw from '@content/maps/ubs-jardim-esperanca.tmj';
import acaciasMapRaw from '@content/maps/rua-das-acacias.tmj';
import travessaIpeMapRaw from '@content/maps/travessa-do-ipe.tmj';
import ruaSaoBentoMapRaw from '@content/maps/rua-sao-bento.tmj';
import pracaMapRaw from '@content/maps/praca-das-mangueiras.tmj';
import padariaMapRaw from '@content/maps/padaria-seu-zeca.tmj';
import altoDaVistaRaw from '@content/maps/alto-da-vista.tmj';
import avBrasilinhaRaw from '@content/maps/av-brasilinha.tmj';
import vilaDoCorregoRaw from '@content/maps/vila-do-corrego.tmj';
import parqueDasFloresRaw from '@content/maps/parque-das-flores.tmj';
import int14Raw from '@content/maps/int-house-acacias-14.tmj';
import int18Raw from '@content/maps/int-house-acacias-18.tmj';
import int20Raw from '@content/maps/int-house-acacias-20.tmj';
import int22Raw from '@content/maps/int-house-acacias-22.tmj';
import intIpe06Raw from '@content/maps/int-house-ipe-06.tmj';
import intIpe10Raw from '@content/maps/int-house-ipe-10.tmj';
import intIpe15Raw from '@content/maps/int-house-ipe-15.tmj';
import intIpe19Raw from '@content/maps/int-house-ipe-19.tmj';
import intSb05Raw from '@content/maps/int-house-saobento-05.tmj';
import intSb11Raw from '@content/maps/int-house-saobento-11.tmj';
import intSb17Raw from '@content/maps/int-house-saobento-17.tmj';
import intSb23Raw from '@content/maps/int-house-saobento-23.tmj';
import yard14Raw from '@content/maps/yard-acacias-14.tmj';
import yard18Raw from '@content/maps/yard-acacias-18.tmj';
import yard20Raw from '@content/maps/yard-acacias-20.tmj';
import yard22Raw from '@content/maps/yard-acacias-22.tmj';
import yardIpe06Raw from '@content/maps/yard-ipe-06.tmj';
import yardIpe10Raw from '@content/maps/yard-ipe-10.tmj';
import yardIpe15Raw from '@content/maps/yard-ipe-15.tmj';
import yardIpe19Raw from '@content/maps/yard-ipe-19.tmj';
import yardSb05Raw from '@content/maps/yard-saobento-05.tmj';
import yardSb11Raw from '@content/maps/yard-saobento-11.tmj';
import yardSb17Raw from '@content/maps/yard-saobento-17.tmj';
import yardSb23Raw from '@content/maps/yard-saobento-23.tmj';

import luciaRaw from '@content/npcs/npc-lucia.json';
import terezaRaw from '@content/npcs/npc-tereza.json';
import carlaRaw from '@content/npcs/npc-carla.json';
import brunoRaw from '@content/npcs/npc-bruno.json';
import donaNairRaw from '@content/npcs/npc-dona-nair.json';
import seuAntonioRaw from '@content/npcs/npc-seu-antonio.json';
import camilaRaw from '@content/npcs/npc-camila.json';
import seuValdirRaw from '@content/npcs/npc-seu-valdir.json';
import seuZecaRaw from '@content/npcs/npc-seu-zeca.json';
import seuGeraldoRaw from '@content/npcs/npc-seu-geraldo.json';
import jessicaRaw from '@content/npcs/npc-jessica.json';
import donaNeideRaw from '@content/npcs/npc-dona-neide.json';
import marinaRaw from '@content/npcs/npc-marina.json';
import silvioRaw from '@content/npcs/npc-silvio.json';
import drRafaelRaw from '@content/npcs/npc-dr-rafael.json';
import seuRaimundoRaw from '@content/npcs/npc-seu-raimundo.json';
import lucasRaw from '@content/npcs/npc-lucas.json';
import donaCleusaRaw from '@content/npcs/npc-dona-cleusa.json';
import donaMarliRaw from '@content/npcs/npc-dona-marli.json';
import seuBeneditoRaw from '@content/npcs/npc-seu-benedito.json';
import tatianeRaw from '@content/npcs/npc-tatiane.json';
import seuOswaldoRaw from '@content/npcs/npc-seu-oswaldo.json';
import donaIveteRaw from '@content/npcs/npc-dona-ivete.json';
import rogerioRaw from '@content/npcs/npc-rogerio.json';
import donaSoniaRaw from '@content/npcs/npc-dona-sonia.json';
import renataRaw from '@content/npcs/npc-renata.json';

import itemsRaw from '@content/items/items.json';
import householdsRaw from '@content/households/households.json';
import dialoguesRaw from '@content/dialogues/dialogues.json';
import chartsRaw from '@content/charts/charts.json';
import economyRaw from '@content/balance/economy.json';
import arcadeRaw from '@content/arcade/arcade-config.json';
import eventsRaw from '@content/events/events.json';
import questsRaw from '@content/quests/acts-1-2.json';
import quests34Raw from '@content/quests/acts-3-4.json';
import notebookRaw from '@content/notebook/caderno.json';
import paletteRaw from '@content/palette.json';
import ambientLifeRaw from '@content/npcs/ambient-life.json';

import { AmbientLifeCatalogSchema, type AmbientLifeCatalog } from '@schemas/ambient-life';
import { ArcadeConfigSchema, type ArcadeConfig } from '@schemas/arcade';
import { ChartCatalogSchema, type ClinicalChartCase } from '@schemas/chart';
import { DialogueCatalogSchema, type SocialEncounterData } from '@schemas/dialogue';
import { EconomyConfigSchema, type EconomyConfig } from '@schemas/economy';
import { WorldEventCatalogSchema, type WorldEventData } from '@schemas/event';
import { HouseholdCatalogSchema, type HouseholdData } from '@schemas/household';
import { ItemCatalogSchema, type ItemDefinition } from '@schemas/item';
import { NotebookCatalogSchema, type NotebookCatalog } from '@schemas/notebook';
import { NpcSchema, type NpcData } from '@schemas/npc';
import { PaletteSchema, type PaletteData } from '@schemas/palette';
import { QuestCatalogSchema, type QuestDefinition } from '@schemas/quest';
import { TiledMapSchema, type TiledMapData } from '@schemas/tiled';

export interface ContentRegistry {
  palette: PaletteData;
  maps: Record<string, TiledMapData>;
  npcs: NpcData[];
  npcsById: Record<string, NpcData>;
  items: ItemDefinition[];
  itemsById: Record<string, ItemDefinition>;
  households: HouseholdData[];
  householdsById: Record<string, HouseholdData>;
  encounters: SocialEncounterData[];
  charts: ClinicalChartCase[];
  chartsByHouseholdId: Record<string, ClinicalChartCase>;
  economy: EconomyConfig;
  arcade: ArcadeConfig;
  events: WorldEventData[];
  quests: QuestDefinition[];
  notebook: NotebookCatalog;
  ambientLife: AmbientLifeCatalog;
}

let cachedRegistry: ContentRegistry | null = null;

export function getContentRegistry(): ContentRegistry {
  if (cachedRegistry) return cachedRegistry;

  const palette = PaletteSchema.parse(paletteRaw);
  const maps: Record<string, TiledMapData> = {
    'kitnet-alex': TiledMapSchema.parse(kitnetMapRaw),
    'ubs-jardim-esperanca': TiledMapSchema.parse(ubsMapRaw),
    'rua-das-acacias': TiledMapSchema.parse(acaciasMapRaw),
    'travessa-do-ipe': TiledMapSchema.parse(travessaIpeMapRaw),
    'rua-sao-bento': TiledMapSchema.parse(ruaSaoBentoMapRaw),
    'praca-das-mangueiras': TiledMapSchema.parse(pracaMapRaw),
    'padaria-seu-zeca': TiledMapSchema.parse(padariaMapRaw),
    'alto-da-vista': TiledMapSchema.parse(altoDaVistaRaw),
    'av-brasilinha': TiledMapSchema.parse(avBrasilinhaRaw),
    'vila-do-corrego': TiledMapSchema.parse(vilaDoCorregoRaw),
    'parque-das-flores': TiledMapSchema.parse(parqueDasFloresRaw),
    'int-house-acacias-14': TiledMapSchema.parse(int14Raw),
    'int-house-acacias-18': TiledMapSchema.parse(int18Raw),
    'int-house-acacias-20': TiledMapSchema.parse(int20Raw),
    'int-house-acacias-22': TiledMapSchema.parse(int22Raw),
    'int-house-ipe-06': TiledMapSchema.parse(intIpe06Raw),
    'int-house-ipe-10': TiledMapSchema.parse(intIpe10Raw),
    'int-house-ipe-15': TiledMapSchema.parse(intIpe15Raw),
    'int-house-ipe-19': TiledMapSchema.parse(intIpe19Raw),
    'int-house-saobento-05': TiledMapSchema.parse(intSb05Raw),
    'int-house-saobento-11': TiledMapSchema.parse(intSb11Raw),
    'int-house-saobento-17': TiledMapSchema.parse(intSb17Raw),
    'int-house-saobento-23': TiledMapSchema.parse(intSb23Raw),
    'yard-acacias-14': TiledMapSchema.parse(yard14Raw),
    'yard-acacias-18': TiledMapSchema.parse(yard18Raw),
    'yard-acacias-20': TiledMapSchema.parse(yard20Raw),
    'yard-acacias-22': TiledMapSchema.parse(yard22Raw),
    'yard-ipe-06': TiledMapSchema.parse(yardIpe06Raw),
    'yard-ipe-10': TiledMapSchema.parse(yardIpe10Raw),
    'yard-ipe-15': TiledMapSchema.parse(yardIpe15Raw),
    'yard-ipe-19': TiledMapSchema.parse(yardIpe19Raw),
    'yard-saobento-05': TiledMapSchema.parse(yardSb05Raw),
    'yard-saobento-11': TiledMapSchema.parse(yardSb11Raw),
    'yard-saobento-17': TiledMapSchema.parse(yardSb17Raw),
    'yard-saobento-23': TiledMapSchema.parse(yardSb23Raw),
  };

  const npcs = [
    NpcSchema.parse(luciaRaw),
    NpcSchema.parse(terezaRaw),
    NpcSchema.parse(carlaRaw),
    NpcSchema.parse(brunoRaw),
    NpcSchema.parse(donaNairRaw),
    NpcSchema.parse(seuAntonioRaw),
    NpcSchema.parse(camilaRaw),
    NpcSchema.parse(seuValdirRaw),
    NpcSchema.parse(seuZecaRaw),
    NpcSchema.parse(seuGeraldoRaw),
    NpcSchema.parse(jessicaRaw),
    NpcSchema.parse(donaNeideRaw),
    NpcSchema.parse(marinaRaw),
    NpcSchema.parse(silvioRaw),
    NpcSchema.parse(drRafaelRaw),
    NpcSchema.parse(seuRaimundoRaw),
    NpcSchema.parse(lucasRaw),
    NpcSchema.parse(donaCleusaRaw),
    NpcSchema.parse(donaMarliRaw),
    NpcSchema.parse(seuBeneditoRaw),
    NpcSchema.parse(tatianeRaw),
    NpcSchema.parse(seuOswaldoRaw),
    NpcSchema.parse(donaIveteRaw),
    NpcSchema.parse(rogerioRaw),
    NpcSchema.parse(donaSoniaRaw),
    NpcSchema.parse(renataRaw),
  ];
  const npcsById: Record<string, NpcData> = {};
  for (const npc of npcs) npcsById[npc.id] = npc;

  const itemCatalog = ItemCatalogSchema.parse(itemsRaw);
  const itemsById: Record<string, ItemDefinition> = {};
  for (const it of itemCatalog.items) itemsById[it.id] = it;

  const householdCatalog = HouseholdCatalogSchema.parse(householdsRaw);
  const householdsById: Record<string, HouseholdData> = {};
  for (const h of householdCatalog.households) householdsById[h.id] = h;

  const dialogueCatalog = DialogueCatalogSchema.parse(dialoguesRaw);
  const chartCatalog = ChartCatalogSchema.parse(chartsRaw);
  const chartsByHouseholdId: Record<string, ClinicalChartCase> = {};
  for (const ch of chartCatalog.charts) chartsByHouseholdId[ch.householdId] = ch;
  const economy = EconomyConfigSchema.parse(economyRaw);
  const arcade = ArcadeConfigSchema.parse(arcadeRaw);
  const eventsCatalog = WorldEventCatalogSchema.parse(eventsRaw);
  const questsCatalog12 = QuestCatalogSchema.parse(questsRaw);
  const questsCatalog34 = QuestCatalogSchema.parse(quests34Raw);
  const notebook = NotebookCatalogSchema.parse(notebookRaw);
  const ambientLife = AmbientLifeCatalogSchema.parse(ambientLifeRaw);

  cachedRegistry = {
    palette,
    maps,
    npcs,
    npcsById,
    items: itemCatalog.items,
    itemsById,
    households: householdCatalog.households,
    householdsById,
    encounters: dialogueCatalog.encounters,
    charts: chartCatalog.charts,
    chartsByHouseholdId,
    economy,
    arcade,
    events: eventsCatalog.events,
    quests: [...questsCatalog12.quests, ...questsCatalog34.quests],
    notebook,
    ambientLife,
  };
  return cachedRegistry;
}
