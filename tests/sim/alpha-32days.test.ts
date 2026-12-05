import { describe, expect, it } from 'vitest';
import { GameSimulation } from '@core/simulation';
import { createInitialGameState } from '@core/state/game-state';
import itemsRaw from '@content/items/items.json';
import householdsRaw from '@content/households/households.json';
import dialoguesRaw from '@content/dialogues/dialogues.json';
import chartsRaw from '@content/charts/charts.json';
import economyRaw from '@content/balance/economy.json';
import eventsRaw from '@content/events/events.json';
import questsRaw from '@content/quests/acts-1-2.json';
import jessicaRaw from '@content/npcs/npc-jessica.json';
import donaNairRaw from '@content/npcs/npc-dona-nair.json';
import seuAntonioRaw from '@content/npcs/npc-seu-antonio.json';
import terezaRaw from '@content/npcs/npc-tereza.json';
import donaNeideRaw from '@content/npcs/npc-dona-neide.json';
import { ChartCatalogSchema } from '@schemas/chart';
import { DialogueCatalogSchema } from '@schemas/dialogue';
import { EconomyConfigSchema } from '@schemas/economy';
import { WorldEventCatalogSchema } from '@schemas/event';
import { HouseholdCatalogSchema } from '@schemas/household';
import { ItemCatalogSchema, type ItemDefinition } from '@schemas/item';
import { NpcSchema } from '@schemas/npc';
import { QuestCatalogSchema } from '@schemas/quest';

const ITEMS = Object.fromEntries(
  ItemCatalogSchema.parse(itemsRaw).items.map((it) => [it.id, it]),
) as Record<string, ItemDefinition>;
const HOUSEHOLDS = HouseholdCatalogSchema.parse(householdsRaw).households;
const ENCOUNTERS = DialogueCatalogSchema.parse(dialoguesRaw).encounters;
const CHARTS = ChartCatalogSchema.parse(chartsRaw).charts;
const ECONOMY = EconomyConfigSchema.parse(economyRaw);
const EVENTS = WorldEventCatalogSchema.parse(eventsRaw).events;
const QUESTS = QuestCatalogSchema.parse(questsRaw).quests;
const NPCS = [
  NpcSchema.parse(terezaRaw),
  NpcSchema.parse(donaNairRaw),
  NpcSchema.parse(seuAntonioRaw),
  NpcSchema.parse(jessicaRaw),
  NpcSchema.parse(donaNeideRaw),
];

function run32DayCampaign(profile: 'diligent' | 'minimalist') {
  const sim = new GameSimulation(createInitialGameState(`alpha-32-${profile}`, NPCS, HOUSEHOLDS), {
    npcs: NPCS,
    households: HOUSEHOLDS,
    items: ITEMS,
    encounters: ENCOUNTERS,
    charts: CHARTS,
    economy: ECONOMY,
    events: EVENTS,
    quests: QUESTS,
  });

  let minMoney = sim.getState().player.money;
  let paydaysCount = 0;
  let sawDengueOutbreak = false;
  let sawHeatwaveForced = false;
  let sawFakeNewsWave = false;
  let sawVaccineCampaign = false;

  for (let day = 1; day <= 32; day += 1) {
    const stateStart = sim.getState();
    const activeIds = stateStart.campaign.activeEventIds;
    if (activeIds.includes('evt-surto-dengue')) sawDengueOutbreak = true;
    if (day === 14 && stateStart.weather.current === 'heatwave') sawHeatwaveForced = true;
    if (activeIds.includes('evt-fake-news-vacina')) sawFakeNewsWave = true;
    if (activeIds.includes('evt-campanha-vacina')) sawVaccineCampaign = true;

    // Início do dia na UBS
    sim.travelToZone('ubs-jardim-esperanca', 14, 12, 'up');
    sim.drinkCoffee();
    sim.applySunscreen();
    sim.refillSuppliesAtUbs();

    if (profile === 'diligent') {
      // Dá a volta mensal na microárea: 1 casa diferente por janela dentro de cada ciclo de 16 dias
      const dayInMonth = ((day - 1) % 16) + 1;
      if (dayInMonth === 1) {
        sim.resolveYardSpot('house-acacias-14', 'nair_pratinho', 'flip');
        sim.resolveYardSpot('house-acacias-14', 'nair_balde', 'flip');
        sim.resolveYardSpot('house-acacias-14', 'nair_calha', 'larvicide');
        sim.submitChartAudit('house-acacias-14', {
          flaggedFieldIds: ['nair_meds', 'nair_bp_check'],
          referralChecked: true,
        });
        sim.syncTabletAtUbs();
      } else if (dayInMonth === 4) {
        sim.resolveYardSpot('house-acacias-18', 'antonio_garrafas', 'flip');
        sim.resolveYardSpot('house-acacias-18', 'antonio_regador', 'safe_ignore');
        sim.submitChartAudit('house-acacias-18', {
          flaggedFieldIds: ['antonio_phone', 'antonio_social'],
          referralChecked: false,
        });
        sim.syncTabletAtUbs();
      } else if (dayInMonth === 8) {
        sim.resolveYardSpot('house-acacias-20', 'camila_brinquedo', 'flip');
        sim.resolveYardSpot('house-acacias-20', 'camila_caixa', 'larvicide');
        sim.syncTabletAtUbs();
      } else if (dayInMonth === 12) {
        sim.resolveYardSpot('house-acacias-22', 'valdir_pneus', 'larvicide');
        sim.resolveYardSpot('house-acacias-22', 'valdir_sucata', 'flag_mutirao');
        sim.resolveYardSpot('house-acacias-22', 'valdir_pote_brutus', 'safe_ignore');
        sim.syncTabletAtUbs();
      }

      // No Ato II (Dia 18), sobe o Alto da Vista e resolve a onda de boatos com Jéssica
      if (day === 18) {
        sim.travelToZone('alto-da-vista', 16, 9, 'up');
        sim.beginSocialEncounter('npc-jessica');
        sim.playSocialMove('validate');
        sim.playSocialMove('present_fact');
        sim.playSocialMove('close_warmly');
      }

      // No Dia 19, visita a Av. Brasilinha e assiste aula noturna
      if (day === 19) {
        sim.travelToZone('av-brasilinha', 36, 9, 'up');
        sim.buyCommercialService('faculdade_aula');
      }

      // Dia D de Vacinação na Praça (Dia 29)
      if (day === 29) {
        sim.applyPlazaCampaignReward(5, 220);
      }

      if (day % 4 === 0 && sim.getState().player.stamina >= 30) {
        sim.studyForCollege('clinicalEye');
      }
    } else {
      // Minimalista: só sincroniza visita básica a cada 2 dias
      if (day % 2 === 0) {
        sim.beginSocialEncounter('npc-dona-nair');
        sim.playSocialMove('validate');
        sim.playSocialMove('present_fact');
        sim.playSocialMove('close_warmly');
        sim.syncTabletAtUbs();
      }
    }

    minMoney = Math.min(minMoney, sim.getState().player.money);
    const summary = sim.sleepToNextDay();
    if (summary.paydayReport) paydaysCount += 1;
    minMoney = Math.min(minMoney, sim.getState().player.money);
  }

  return {
    finalState: sim.getState(),
    minMoney,
    paydaysCount,
    sawDengueOutbreak,
    sawHeatwaveForced,
    sawFakeNewsWave,
    sawVaccineCampaign,
  };
}

describe('Simulação Headless Alpha de 32 Dias — Atos I e II (SV-024)', () => {
  it('perfil diligente atravessa Atos I e II sem soft-lock, completa as 7 missões e controla a dengue', () => {
    const res = run32DayCampaign('diligent');
    expect(res.paydaysCount).toBe(2); // Dia 5 e Dia 21
    expect(res.minMoney).toBeGreaterThanOrEqual(50);
    expect(res.sawDengueOutbreak).toBe(true);
    expect(res.sawHeatwaveForced).toBe(true);
    expect(res.sawFakeNewsWave).toBe(true);
    expect(res.sawVaccineCampaign).toBe(true);
    expect(res.finalState.flags.fake_news_resolved).toBe(true);
    expect(res.finalState.campaign.completedQuestIds.length).toBe(7);
    expect(res.finalState.campaign.dengueRiskLevel).toBeLessThanOrEqual(65);
    expect(res.finalState.daily.probationScore).toBeGreaterThanOrEqual(500);
  });

  it('perfil minimalista sobrevive aos 32 dias sem falência (zero soft-lock econômico)', () => {
    const res = run32DayCampaign('minimalist');
    expect(res.paydaysCount).toBe(2);
    expect(res.minMoney).toBeGreaterThanOrEqual(50);
    expect(res.finalState.campaign.currentAct).toBeGreaterThanOrEqual(2);
  });
});
