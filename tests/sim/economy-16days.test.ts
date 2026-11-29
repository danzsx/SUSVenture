import { describe, expect, it } from 'vitest';
import { GameSimulation } from '@core/simulation';
import { createInitialGameState } from '@core/state/game-state';
import economyRaw from '@content/balance/economy.json';
import itemsRaw from '@content/items/items.json';
import householdsRaw from '@content/households/households.json';
import dialoguesRaw from '@content/dialogues/dialogues.json';
import chartsRaw from '@content/charts/charts.json';
import { ChartCatalogSchema } from '@schemas/chart';
import { DialogueCatalogSchema } from '@schemas/dialogue';
import { EconomyConfigSchema } from '@schemas/economy';
import { HouseholdCatalogSchema } from '@schemas/household';
import { ItemCatalogSchema, type ItemDefinition } from '@schemas/item';

const ECONOMY = EconomyConfigSchema.parse(economyRaw);
const ITEMS = Object.fromEntries(
  ItemCatalogSchema.parse(itemsRaw).items.map((it) => [it.id, it]),
) as Record<string, ItemDefinition>;
const HOUSEHOLDS = HouseholdCatalogSchema.parse(householdsRaw).households;
const ENCOUNTERS = DialogueCatalogSchema.parse(dialoguesRaw).encounters;
const CHARTS = ChartCatalogSchema.parse(chartsRaw).charts;

describe('Simulação Headless de 16 Dias — Economia & Balanceamento (SV-019)', () => {
  it('mantém solvência e evolução real nos perfis Errático, Médio e Otimizador sem soft-lock', () => {
    const profiles = ['erratic', 'average', 'optimizer'] as const;

    for (const profile of profiles) {
      const sim = new GameSimulation(createInitialGameState(`sim-${profile}`, [], HOUSEHOLDS), {
        npcs: [],
        households: HOUSEHOLDS,
        items: ITEMS,
        encounters: ENCOUNTERS,
        charts: CHARTS,
        economy: ECONOMY,
      });

      let paydayCount = 0;

      for (let day = 1; day <= 16; day += 1) {
        if (profile !== 'erratic') {
          sim.submitChartAudit('house-acacias-14', {
            flaggedFieldIds: ['nair_meds', 'nair_bp_check'],
            referralChecked: true,
          });
          sim.syncTabletAtUbs();
        }
        if (profile === 'optimizer') {
          sim.applyPlazaCampaignReward(5, 320);
          sim.studyForCollege('streetStamina');
        } else if (profile === 'average' && day % 2 === 0) {
          sim.studyForCollege('clinicalEye');
        }

        // Compra equipamentos quando tiver margem confortável
        if (sim.getState().player.money >= 350 && !sim.getState().economy.ownedEquipment.includes('mochila-5x3')) {
          sim.purchaseEquipment('mochila-5x3');
        }
        if (sim.getState().player.money >= 250 && !sim.getState().economy.ownedEquipment.includes('bone-uv')) {
          sim.purchaseEquipment('bone-uv');
        }

        const summary = sim.sleepToNextDay();
        if (summary.paydayReport) paydayCount += 1;
        expect(sim.getState().player.money).toBeGreaterThanOrEqual(50);
      }

      expect(paydayCount).toBe(1); // 5º dia útil processado exatamente 1 vez no ciclo de 16 dias
      if (profile === 'optimizer') {
        expect(sim.getState().economy.ownedEquipment).toContain('mochila-5x3');
        expect(sim.getState().economy.collegeStanding).toBeGreaterThanOrEqual(95);
        expect(sim.getState().backpack.cols).toBe(5);
      }
    }
  });
});
