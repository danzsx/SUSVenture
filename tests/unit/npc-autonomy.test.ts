import { describe, expect, it } from 'vitest';
import {
  createNpcAutonomyState,
  DEFAULT_NPC_BEHAVIOR,
  getAvailableTopicsForNpc,
  pickAmbientPairForZone,
  pickContextualBark,
  stepNpcAutonomy,
} from '@core/world/npc-autonomy';
import { GameSimulation } from '@core/simulation';
import { AmbientLifeCatalogSchema } from '@schemas/ambient-life';
import { DialogueCatalogSchema } from '@schemas/dialogue';
import { HouseholdCatalogSchema } from '@schemas/household';
import { ItemCatalogSchema } from '@schemas/item';
import { NpcSchema } from '@schemas/npc';
import ambientLifeRaw from '@content/npcs/ambient-life.json';
import luciaRaw from '@content/npcs/npc-lucia.json';
import brunoRaw from '@content/npcs/npc-bruno.json';
import carlaRaw from '@content/npcs/npc-carla.json';
import geraldoRaw from '@content/npcs/npc-seu-geraldo.json';
import itemsRaw from '@content/items/items.json';
import householdsRaw from '@content/households/households.json';
import dialoguesRaw from '@content/dialogues/dialogues.json';

const ambientLife = AmbientLifeCatalogSchema.parse(ambientLifeRaw);

describe('Autonomia e Vida Ambiental dos NPCs', () => {
  it('simula vagueio e pausas de forma 100% determinística a partir da seed', () => {
    let a = createNpcAutonomyState('npc-bruno', 120, 100, 'down', 'seed-1:d1:ubs');
    let b = createNpcAutonomyState('npc-bruno', 120, 100, 'down', 'seed-1:d1:ubs');

    let walked = false;
    for (let i = 0; i < 120; i += 1) {
      const ra = stepNpcAutonomy(
        a,
        { deltaMs: 100, x: a.x, y: a.y, playerX: 300, playerY: 300, paused: false, inDialogue: false },
        DEFAULT_NPC_BEHAVIOR,
      );
      const rb = stepNpcAutonomy(
        b,
        { deltaMs: 100, x: b.x, y: b.y, playerX: 300, playerY: 300, paused: false, inDialogue: false },
        DEFAULT_NPC_BEHAVIOR,
      );
      a = { ...ra.state, x: ra.state.x + ra.state.vx * 0.1, y: ra.state.y + ra.state.vy * 0.1 };
      b = { ...rb.state, x: rb.state.x + rb.state.vx * 0.1, y: rb.state.y + rb.state.vy * 0.1 };
      if (a.mode === 'wandering') walked = true;
    }

    expect(walked).toBe(true);
    expect(a.x).toBeCloseTo(b.x, 5);
    expect(a.y).toBeCloseTo(b.y, 5);
    expect(a.facing).toBe(b.facing);
  });

  it('reage ao jogador próximo virando para Alex e solicitando cumprimento', () => {
    const state = createNpcAutonomyState('npc-lucia', 100, 100, 'down', 'seed-greet');
    state.greetCooldownMs = 0;

    const res = stepNpcAutonomy(
      state,
      { deltaMs: 100, x: 100, y: 100, playerX: 124, playerY: 100, paused: false, inDialogue: false },
      DEFAULT_NPC_BEHAVIOR,
    );

    expect(res.state.mode).toBe('reacting');
    expect(res.state.facing).toBe('right');
    expect(res.state.vx).toBe(0);
    expect(res.events.requestBubbleKind).toBe('greet');
  });

  it('seleciona barks contextuais por clima e pares ambientais por zona', () => {
    const rainBark = pickContextualBark(
      'npc-lucia',
      ambientLife,
      { weather: 'heavy_rain', minuteOfDay: 600, zoneId: 'ubs-jardim-esperanca', trust: 1, activeEventIds: [] },
      1,
    );
    expect(rainBark).toBeTruthy();

    const pair = pickAmbientPairForZone(
      'ubs-jardim-esperanca',
      ['npc-bruno', 'npc-carla'],
      ambientLife,
      'sunny',
      0,
    );
    expect(pair?.id).toBe('pair-ubs-bruno-carla');
    expect(pair?.turns.length).toBeGreaterThanOrEqual(2);
  });

  it('expõe tópicos interativos e aplica bônus de ânimo/vínculo no máximo uma vez por dia por NPC', () => {
    const items = Object.fromEntries(ItemCatalogSchema.parse(itemsRaw).items.map((it) => [it.id, it]));
    const sim = new GameSimulation(undefined, {
      npcs: [
        NpcSchema.parse(luciaRaw),
        NpcSchema.parse(brunoRaw),
        NpcSchema.parse(carlaRaw),
        NpcSchema.parse(geraldoRaw),
      ],
      households: HouseholdCatalogSchema.parse(householdsRaw).households,
      items,
      encounters: DialogueCatalogSchema.parse(dialoguesRaw).encounters,
      charts: [],
      events: [],
      quests: [],
      ambientLife,
    });

    const topics = getAvailableTopicsForNpc('npc-lucia', ambientLife, {
      weather: 'sunny',
      minuteOfDay: 500,
      zoneId: 'ubs-jardim-esperanca',
      trust: 1,
      activeEventIds: [],
    });
    expect(topics.length).toBeGreaterThanOrEqual(2);

    const first = sim.selectNpcDialogueTopic('npc-lucia', 'lucia-cafe');
    expect(first).not.toBeNull();
    expect(first?.expression).toBe('happy');
    expect(first?.moodBonus).toBeGreaterThan(0);

    // Segunda vez no mesmo dia ainda responde, mas sem farming infinito de bônus
    const second = sim.selectNpcDialogueTopic('npc-lucia', 'lucia-cafe');
    expect(second?.replyPtBr).toBe(first?.replyPtBr);
    expect(second?.moodBonus).toBe(0);
    expect(second?.trustBonus).toBe(0);
  });
});
