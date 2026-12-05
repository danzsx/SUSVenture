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
import luciaRaw from '@content/npcs/npc-lucia.json';
import terezaRaw from '@content/npcs/npc-tereza.json';
import silvioRaw from '@content/npcs/npc-silvio.json';
import donaNairRaw from '@content/npcs/npc-dona-nair.json';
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
const QUESTS = QuestCatalogSchema.parse(quests12Raw).quests;
const NPCS = [
  NpcSchema.parse(luciaRaw),
  NpcSchema.parse(terezaRaw),
  NpcSchema.parse(silvioRaw),
  NpcSchema.parse(donaNairRaw),
];

function createSim(seed = 'unit-act1-narrative'): GameSimulation {
  return new GameSimulation(createInitialGameState(seed, NPCS, HOUSEHOLDS), {
    npcs: NPCS,
    households: HOUSEHOLDS,
    items: ITEMS,
    encounters: ENCOUNTERS,
    charts: CHARTS,
    economy: ECONOMY,
    events: EVENTS,
    quests: QUESTS,
  });
}

describe('Narrativa, Clímax, Fechamento do Ato I & Novo Jogo', () => {
  it('conclui o Prólogo ("O Concurso Errado"), aplica postura inicial e reseta limpo em Novo Jogo', () => {
    const sim = createSim();
    expect(sim.getState().flags.prologue_seen).toBeFalsy();

    const moodBefore = sim.getState().player.mood;
    const outcome = sim.completePrologue('humored');
    expect(outcome.flagKey).toBe('prologue_stance_humored');
    expect(sim.getState().flags.prologue_seen).toBe(true);
    expect(sim.getState().player.mood).toBeGreaterThan(moodBefore);

    // Novo jogo limpa flags, dia e retorna à Kitnet no Dia 1
    sim.setTime(10, 12 * 60);
    sim.travelToZone('rua-das-acacias', 20, 11, 'down');
    sim.resetToNewGame('fresh-seed');
    const reset = sim.getState();
    expect(reset.clock.day).toBe(1);
    expect(reset.player.zoneId).toBe('kitnet-alex');
    expect(reset.flags.prologue_seen).toBeFalsy();
  });

  it('bloqueia zonas de Atos II–IV durante o Ato I e libera Alto da Vista / Av. Brasilinha após concluir Ato I', () => {
    const sim = createSim();
    expect(sim.getZoneUnlockStatus('rua-das-acacias').allowed).toBe(true);
    expect(sim.getZoneUnlockStatus('travessa-do-ipe').allowed).toBe(true);
    expect(sim.getZoneUnlockStatus('rua-sao-bento').allowed).toBe(true);
    expect(sim.getZoneUnlockStatus('alto-da-vista').allowed).toBe(false);
    expect(sim.getZoneUnlockStatus('av-brasilinha').allowed).toBe(false);
    expect(sim.getZoneUnlockStatus('vila-do-corrego').allowed).toBe(false);
    expect(sim.getZoneUnlockStatus('parque-das-flores').allowed).toBe(false);

    sim.setTime(16, 17 * 60);
    expect(sim.canConcludeAct1()).toBe(true);
    const report = sim.evaluateAct1Closing(true);
    expect(report.bonusScore).toBeGreaterThan(0);
    expect(sim.getState().flags.act1_completed).toBe(true);
    expect(sim.getState().campaign.currentAct).toBe(2);
    expect(sim.getState().clock.day).toBe(17);
    expect(sim.getZoneUnlockStatus('alto-da-vista').allowed).toBe(true);
    expect(sim.getZoneUnlockStatus('av-brasilinha').allowed).toBe(true);
    expect(sim.getZoneUnlockStatus('vila-do-corrego').allowed).toBe(false);
  });

  it('dispara Clímax do Ato I no Dia 8 (Dona Nair na UPA) e libera retorno prioritário furando o cooldown mensal', () => {
    const sim = createSim();
    // Visita Dona Nair no Dia 1
    sim.beginSocialEncounter('npc-dona-nair');
    sim.playDialogueChoice('v1_open_warm');
    sim.playDialogueChoice('v1_coffee_who_reads');
    sim.playDialogueChoice('v1_priv_clarify_and_pace');
    sim.playDialogueChoice('v1_openup_practical_no_lecture');
    sim.playDialogueChoice('__finish__');

    // Dia 8: normalmente bloqueada pelo giro/cooldown mensal
    sim.setTime(8, 9 * 60);
    expect(sim.getHouseholdVisitEligibility('house-acacias-14').allowed).toBe(false);
    expect(sim.shouldTriggerAct1Climax()).toBe(true);

    // Resolve clímax com Enfermeira Lúcia -> libera retorno prioritário imediato na Casa 14!
    const climaxRes = sim.resolveAct1Climax('ask_autonomy_help');
    expect(climaxRes.probationDelta).toBe(55);
    expect(sim.getState().flags.act1_nair_upa_resolved).toBe(true);
    expect(sim.getState().flags.nair_upa_followup_urgent).toBe(true);
    expect(sim.getHouseholdVisitEligibility('house-acacias-14').allowed).toBe(true);

    // Retorno pós-UPA conclui a reconciliação com Dona Nair
    const ret = sim.beginSocialEncounter('npc-dona-nair');
    expect(ret?.encounter.id).toBe('enc-dona-nair-return');
    sim.playSocialMove('validate');
    sim.playSocialMove('present_fact');
    sim.playSocialMove('close_warmly');
    sim.playSocialMove('close_warmly');
    expect(sim.getState().flags.act1_nair_reconciled).toBe(true);
    expect(sim.getState().flags.nair_upa_followup_urgent).toBe(false);
  });
});
