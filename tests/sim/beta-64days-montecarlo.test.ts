import { describe, expect, it } from 'vitest';
import { GameSimulation } from '@core/simulation';
import { createInitialGameState } from '@core/state/game-state';
import itemsRaw from '@content/items/items.json';
import householdsRaw from '@content/households/households.json';
import dialoguesRaw from '@content/dialogues/dialogues.json';
import chartsRaw from '@content/charts/charts.json';
import economyRaw from '@content/balance/economy.json';
import eventsRaw from '@content/events/events.json';
import quests12Raw from '@content/quests/acts-1-2.json';
import quests34Raw from '@content/quests/acts-3-4.json';
import jessicaRaw from '@content/npcs/npc-jessica.json';
import donaNairRaw from '@content/npcs/npc-dona-nair.json';
import seuAntonioRaw from '@content/npcs/npc-seu-antonio.json';
import terezaRaw from '@content/npcs/npc-tereza.json';
import donaNeideRaw from '@content/npcs/npc-dona-neide.json';
import donaCleusaRaw from '@content/npcs/npc-dona-cleusa.json';
import seuRaimundoRaw from '@content/npcs/npc-seu-raimundo.json';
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
const QUESTS = [
  ...QuestCatalogSchema.parse(quests12Raw).quests,
  ...QuestCatalogSchema.parse(quests34Raw).quests,
];
const NPCS = [
  NpcSchema.parse(terezaRaw),
  NpcSchema.parse(donaNairRaw),
  NpcSchema.parse(seuAntonioRaw),
  NpcSchema.parse(jessicaRaw),
  NpcSchema.parse(donaNeideRaw),
  NpcSchema.parse(donaCleusaRaw),
  NpcSchema.parse(seuRaimundoRaw),
];

function simulateFull64DayYear(seed: string, profile: 'diligent' | 'minimalist') {
  const sim = new GameSimulation(createInitialGameState(seed, NPCS, HOUSEHOLDS), {
    npcs: NPCS,
    households: HOUSEHOLDS,
    items: ITEMS,
    encounters: ENCOUNTERS,
    charts: CHARTS,
    economy: ECONOMY,
    events: EVENTS,
    quests: QUESTS,
  });

  const seasonsSeen = new Set<string>();
  const actsSeen = new Set<number>();
  let minMoney = sim.getState().player.money;
  let paydays = 0;
  let sawAct3Crisis = false;
  let sawAct4SpringFair = false;

  for (let day = 1; day <= 64; day += 1) {
    const st = sim.getState();
    seasonsSeen.add(st.clock.season);
    actsSeen.add(st.campaign.currentAct);
    if (st.campaign.activeEventIds.includes('evt-crise-respiratoria')) sawAct3Crisis = true;
    if (st.campaign.activeEventIds.includes('evt-feira-primavera')) sawAct4SpringFair = true;

    sim.travelToZone('ubs-jardim-esperanca', 14, 12, 'up');
    sim.drinkCoffee();
    sim.applySunscreen();
    sim.refillSuppliesAtUbs();

    if (profile === 'diligent') {
      // Giro mensal realista pela microárea: 1 das 12 residências por dia útil (Dias 1–12 de cada ciclo de 16 dias!)
      const dayInMonth = ((day - 1) % 16) + 1;
      const targetHouse = HOUSEHOLDS[dayInMonth - 1];
      if (targetHouse) {
        for (const slot of targetHouse.yardBreedingSlots) {
          sim.resolveYardSpot(targetHouse.id, slot.slotId, slot.correctAction);
        }
        const chart = CHARTS.find((c) => c.householdId === targetHouse.id);
        if (chart) {
          sim.submitChartAudit(targetHouse.id, {
            flaggedFieldIds: chart.fields.filter((f) => f.hasDiscrepancy).map((f) => f.fieldId),
            referralChecked: chart.referralNeeded,
          });
        }
        sim.syncTabletAtUbs();
      }

      if (day === 18) {
        sim.travelToZone('alto-da-vista', 16, 9, 'up');
        sim.beginSocialEncounter('npc-jessica');
        sim.playSocialMove('validate');
        sim.playSocialMove('present_fact');
        sim.playSocialMove('close_warmly');
      }
      if (day === 19) {
        sim.travelToZone('av-brasilinha', 36, 9, 'up');
        sim.buyCommercialService('faculdade_aula');
      }
      if (day === 34) {
        sim.travelToZone('vila-do-corrego', 18, 9, 'up');
        sim.advanceHortaMutirao(); // Estágio 1
      }
      if (day === 42) {
        sim.travelToZone('vila-do-corrego', 18, 9, 'up');
        sim.advanceHortaMutirao(); // Estágio 2
      }
      if (day === 50) {
        sim.travelToZone('parque-das-flores', 19, 13, 'up');
        sim.useIntercomAtParque('bloco_a');
        sim.beginSocialEncounter('npc-dona-cleusa');
        sim.playSocialMove('validate');
        sim.playSocialMove('present_fact');
        sim.playSocialMove('close_warmly');
      }
      if (day === 52) {
        sim.travelToZone('vila-do-corrego', 18, 9, 'up');
        sim.advanceHortaMutirao(); // Estágio 3 (Horta Comunitária Florida!)
      }
      if (day % 3 === 0) {
        sim.interactWithNpc('npc-tereza');
        sim.interactWithNpc('npc-seu-raimundo');
        sim.interactWithNpc('npc-dona-neide');
      }
      if (day % 5 === 0 && sim.getState().player.stamina >= 30) {
        sim.studyForCollege('clinicalEye');
      }
    } else {
      if (day % 3 === 0) {
        sim.beginSocialEncounter('npc-dona-nair');
        sim.playSocialMove('validate');
        sim.playSocialMove('present_fact');
        sim.playSocialMove('close_warmly');
        sim.syncTabletAtUbs();
      }
    }

    if (day === 64) {
      sim.evaluateFinalProbationEnding();
    }

    minMoney = Math.min(minMoney, sim.getState().player.money);
    if (day < 64) {
      const summary = sim.sleepToNextDay();
      if (summary.paydayReport) paydays += 1;
      minMoney = Math.min(minMoney, sim.getState().player.money);
    }
  }

  return {
    finalState: sim.getState(),
    seasonsSeen: [...seasonsSeen],
    actsSeen: [...actsSeen],
    minMoney,
    paydays,
    sawAct3Crisis,
    sawAct4SpringFair,
  };
}

describe('Monte Carlo Beta — 64 Dias (4 Estações, 4 Atos, Zero Soft-Lock — SV-026)', () => {
  const seeds = ['mc-serra-01', 'mc-serra-02', 'mc-serra-03', 'mc-serra-04', 'mc-serra-05'];

  it('executa 5 seeds diligentes de 64 dias alcançando Final Ouro Comunitário e 13/13 missões', () => {
    for (const seed of seeds) {
      const res = simulateFull64DayYear(seed, 'diligent');
      expect(res.seasonsSeen).toEqual(['verao', 'outono', 'inverno', 'primavera']);
      expect(res.actsSeen).toEqual([1, 2, 3, 4]);
      expect(res.paydays).toBe(4);
      expect(res.minMoney).toBeGreaterThanOrEqual(50);
      expect(res.sawAct3Crisis).toBe(true);
      expect(res.sawAct4SpringFair).toBe(true);
      expect(res.finalState.campaign.hortaStage).toBe(3);
      expect(res.finalState.campaign.completedQuestIds.length).toBe(13);
      expect(res.finalState.campaign.endingAchieved).toBe('ouro_comunitario');
      expect(res.finalState.campaign.postGameUnlocked).toBe(true);
    }
  });

  it('executa 5 seeds minimalistas de 64 dias com zero falência econômica e epílogo válido', () => {
    for (const seed of seeds) {
      const res = simulateFull64DayYear(seed, 'minimalist');
      expect(res.paydays).toBe(4);
      expect(res.minMoney).toBeGreaterThanOrEqual(50);
      expect(['equilibrio_serra_clara', 'sobrevivencia_probatorio']).toContain(
        res.finalState.campaign.endingAchieved,
      );
      expect(res.finalState.campaign.postGameUnlocked).toBe(true);
    }
  });
});
