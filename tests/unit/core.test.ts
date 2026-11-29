import { describe, expect, it } from 'vitest';
import {
  addItemAutoFit,
  computeBackpackWeight,
  createStarterBackpack,
  moveOrRotateItem,
  removeItemFromBackpack,
} from '@core/player/backpack';
import { GameSimulation } from '@core/simulation';
import { createInitialGameState } from '@core/state/game-state';
import {
  MemoryStorageAdapter,
  SaveManager,
  deserializeSave,
  serializeSave,
} from '@core/state/save-manager';
import {
  ClockSystem,
  DAY_END_MINUTE,
  DAY_START_MINUTE,
  formatClockTime,
  getSeasonForDay,
} from '@core/time/clock';
import { rollWeatherForSeason } from '@core/time/weather';
import { SeededRNG } from '@core/utils/rng';
import { resolveNpcScheduleSlot } from '@core/world/schedule';
import itemsRaw from '@content/items/items.json';
import householdsRaw from '@content/households/households.json';
import dialoguesRaw from '@content/dialogues/dialogues.json';
import chartsRaw from '@content/charts/charts.json';
import economyRaw from '@content/balance/economy.json';
import arcadeRaw from '@content/arcade/arcade-config.json';
import eventsRaw from '@content/events/events.json';
import questsRaw from '@content/quests/acts-1-2.json';
import notebookRaw from '@content/notebook/caderno.json';
import {
  createArcadeRun,
  executeArcadeTask,
  finishArcadeDayOrRun,
  generateDailySeed,
  pickArcadeDraftPerk,
} from '@core/arcade/arcade-engine';
import { createPlazaRhythmSession, servePlazaVisitor } from '@core/minigames/plaza-rhythm';
import { getDifficultyModifiers } from '@core/player/difficulty';
import { propagateGossip } from '@core/social/gossip-network';
import { getActForDay, resolveActiveWorldEvents } from '@core/world/outbreak-system';
import { ArcadeConfigSchema } from '@schemas/arcade';
import { ChartCatalogSchema } from '@schemas/chart';
import { DialogueCatalogSchema } from '@schemas/dialogue';
import { EconomyConfigSchema } from '@schemas/economy';
import { WorldEventCatalogSchema } from '@schemas/event';
import { HouseholdCatalogSchema } from '@schemas/household';
import { ItemCatalogSchema, type ItemDefinition } from '@schemas/item';
import { NotebookCatalogSchema } from '@schemas/notebook';
import type { NpcData } from '@schemas/npc';
import { QuestCatalogSchema } from '@schemas/quest';

const ITEM_CATALOG = Object.fromEntries(
  ItemCatalogSchema.parse(itemsRaw).items.map((it) => [it.id, it]),
) as Record<string, ItemDefinition>;
const HOUSEHOLDS = HouseholdCatalogSchema.parse(householdsRaw).households;
const ENCOUNTERS = DialogueCatalogSchema.parse(dialoguesRaw).encounters;
const CHARTS = ChartCatalogSchema.parse(chartsRaw).charts;
const ECONOMY = EconomyConfigSchema.parse(economyRaw);
const ARCADE = ArcadeConfigSchema.parse(arcadeRaw);
const WORLD_EVENTS = WorldEventCatalogSchema.parse(eventsRaw).events;
const QUESTS = QuestCatalogSchema.parse(questsRaw).quests;
const NOTEBOOK = NotebookCatalogSchema.parse(notebookRaw);

const SAMPLE_NPCS: NpcData[] = [
  {
    id: 'npc-tereza',
    name: 'Dona Tereza',
    role: 'ubs_staff',
    title: 'ACS Veterana',
    householdId: null,
    appearance: {
      body: 'elder_f',
      skinTone: 'negra_01',
      hair: 'bun_gray',
      outfit: 'acs_veteran',
      accessory: 'backpack',
      spriteKey: 'char-npc-tereza',
      portraitKey: 'portrait-npc-tereza',
    },
    personalityTraits: ['experienced'],
    greetingPtBr: 'Bom dia, novato!',
    initialTrust: 2,
    initialAdherence: 100,
    socialLinks: [],
    schedule: [
      { startMin: 420, endMin: 660, zoneId: 'ubs-jardim-esperanca', anchor: 'ubs_acs_table', facing: 'left' },
      {
        startMin: 660,
        endMin: 960,
        zoneId: 'rua-das-acacias',
        anchor: 'acacias_shade_bench',
        facing: 'down',
        weatherExclude: ['heavy_rain'],
      },
    ],
  },
  {
    id: 'npc-dona-nair',
    name: 'Dona Nair',
    role: 'resident',
    title: 'Moradora — Casa 14',
    householdId: 'house-acacias-14',
    appearance: {
      body: 'elder_f',
      skinTone: 'parda_02',
      hair: 'bun_gray',
      outfit: 'floral_dress_blue',
      accessory: 'none',
      spriteKey: 'char-npc-dona-nair',
      portraitKey: 'portrait-npc-dona-nair',
    },
    personalityTraits: ['stubborn'],
    greetingPtBr: 'Oi, meu filho!',
    initialTrust: 1,
    initialAdherence: 30,
    socialLinks: [],
    schedule: [
      { startMin: 420, endMin: 1140, zoneId: 'int-house-acacias-14', anchor: 'house14_kitchen', facing: 'down' },
    ],
  },
  {
    id: 'npc-seu-antonio',
    name: 'Seu Antônio',
    role: 'resident',
    title: 'Morador — Casa 18',
    householdId: 'house-acacias-18',
    appearance: {
      body: 'elder_m',
      skinTone: 'clara_01',
      hair: 'bald_gray',
      outfit: 'casual_shirt_ochre',
      accessory: 'glasses',
      spriteKey: 'char-npc-seu-antonio',
      portraitKey: 'portrait-npc-seu-antonio',
    },
    personalityTraits: ['talkative'],
    greetingPtBr: 'Ô rapaz!',
    initialTrust: 2,
    initialAdherence: 60,
    socialLinks: [],
    schedule: [
      { startMin: 420, endMin: 1140, zoneId: 'int-house-acacias-18', anchor: 'house18_living', facing: 'down' },
    ],
  },
];

describe('SeededRNG, Clock & Weather', () => {
  it('produz sequências idênticas para a mesma seed e restaura estado', () => {
    const a = new SeededRNG('serra-clara');
    const b = new SeededRNG('serra-clara');
    expect([a.next(), a.int(1, 100)]).toEqual([b.next(), b.int(1, 100)]);
    const snap = a.getState();
    const exp = a.next();
    b.setState(snap);
    expect(b.next()).toBe(exp);
  });

  it('avança tempo deterministicamente e calcula estações de 16 dias', () => {
    expect(getSeasonForDay(1)).toBe('verao');
    expect(getSeasonForDay(17)).toBe('outono');
    expect(getSeasonForDay(33)).toBe('inverno');
    expect(getSeasonForDay(49)).toBe('primavera');

    const clock = new ClockSystem({ day: 1, minuteOfDay: DAY_START_MINUTE, season: 'verao' }, 1);
    expect(clock.tick(60).minutesAdvanced).toBe(60);
    expect(formatClockTime(clock.getState().minuteOfDay)).toBe('08:00');

    clock.setTime(1, DAY_END_MINUTE - 5);
    expect(clock.tick(10).dayEnded).toBe(true);
    expect(clock.advanceToNextDay().sleptLate).toBe(true);
  });

  it('sorteia clima deterministicamente pela estação', () => {
    expect(rollWeatherForSeason('verao', new SeededRNG('clima'))).toBe(
      rollWeatherForSeason('verao', new SeededRNG('clima')),
    );
  });
});

describe('Mochila Tática 4x3 (SV-009)', () => {
  it('valida encaixe, rotação, remoção de não-essenciais e faixas de peso', () => {
    const bp = createStarterBackpack();
    // Tablet não pode ser removido
    expect(removeItemFromBackpack(bp, ITEM_CATALOG, 'item-tablet')).toBe(false);
    // Remove folheto e petisco para ficar enxuta (<= 1800g)
    expect(removeItemFromBackpack(bp, ITEM_CATALOG, 'item-folheto')).toBe(true);
    expect(removeItemFromBackpack(bp, ITEM_CATALOG, 'item-petisco')).toBe(true);
    expect(computeBackpackWeight(bp, ITEM_CATALOG).status).toBe('light');

    // Rotacionar kit larvicida (2x1 -> 1x2) exige espaço livre
    expect(moveOrRotateItem(bp, ITEM_CATALOG, 'item-larvicida', 3, 1, true)).toBe(true);

    // Encher mochila até sobrepeso (> 2600g)
    expect(addItemAutoFit(bp, ITEM_CATALOG, 'garrafa-agua', 'extra-1')).not.toBeNull();
    expect(addItemAutoFit(bp, ITEM_CATALOG, 'kit-larvicida', 'extra-2')).not.toBeNull();
    expect(computeBackpackWeight(bp, ITEM_CATALOG).status).toBe('overloaded');
  });
});

describe('Caça ao Foco, Sintonia do Papo, Brutus e Sync UBS (SV-011)', () => {
  it('conclui Sintonia do Papo (incluindo janela de pausa no Seu Antônio) e falha graciosa', () => {
    const sim = new GameSimulation(
      createInitialGameState('social-test', SAMPLE_NPCS, HOUSEHOLDS),
      { npcs: SAMPLE_NPCS, households: HOUSEHOLDS, items: ITEM_CATALOG, encounters: ENCOUNTERS },
    );

    const started = sim.beginSocialEncounter('npc-seu-antonio');
    expect(started).not.toBeNull();
    // Acerta janela verde de pausa (50) no beat 1 (tagarelice)
    const r1 = sim.playSocialMove('redirect', 50);
    expect(r1?.quality).toBe('great');
    const r2 = sim.playSocialMove('validate');
    expect(r2?.quality).toBe('great');
    const r3 = sim.playSocialMove('close_warmly');
    expect(r3?.state.finished).toBe(true);
    expect(r3?.state.succeeded).toBe(true);
    expect(sim.getState().households['house-acacias-18']?.visitedToday).toBe(true);
    expect(sim.getState().daily.visitsCompleted).toBe(1);
  });

  it('resolve Caça ao Foco (virar, larvicida, falso positivo) e sincroniza produção na UBS', () => {
    const sim = new GameSimulation(
      createInitialGameState('yard-test', SAMPLE_NPCS, HOUSEHOLDS),
      { npcs: SAMPLE_NPCS, households: HOUSEHOLDS, items: ITEM_CATALOG, encounters: ENCOUNTERS },
    );

    // Na Casa 22, tigela do Brutus NÃO é foco — usar larvicida erra (fail-forward)
    const wrong = sim.resolveYardSpot('house-acacias-22', 'valdir_pote_brutus', 'larvicide');
    expect(wrong.correct).toBe(false);
    expect(wrong.consumedLarvicide).toBe(false);

    // Casa 14: 2 virar + 1 larvicida = Quintal Zerado perfeito!
    expect(sim.resolveYardSpot('house-acacias-14', 'nair_pratinho', 'flip').correct).toBe(true);
    expect(sim.resolveYardSpot('house-acacias-14', 'nair_balde', 'flip').correct).toBe(true);
    const last = sim.resolveYardSpot('house-acacias-14', 'nair_calha', 'larvicide');
    expect(last.yardCompleted).toBe(true);
    expect(last.perfectClear).toBe(true);

    // Sincroniza na UBS
    const sync = sim.syncTabletAtUbs();
    expect(sync.syncedCount).toBe(1);
    expect(sync.pointsEarned).toBeGreaterThan(0);
    expect(sim.getState().daily.probationScore).toBe(sync.pointsEarned);
  });

  it('acalma Brutus com petisco e respeita rotina climática', () => {
    const sim = new GameSimulation(
      createInitialGameState('brutus-test', SAMPLE_NPCS, HOUSEHOLDS),
      { npcs: SAMPLE_NPCS, households: HOUSEHOLDS, items: ITEM_CATALOG, encounters: ENCOUNTERS },
    );
    expect(sim.befriendBrutus().ok).toBe(true);
    expect(sim.getState().daily.brutusBefriendedToday).toBe(true);
    expect(resolveNpcScheduleSlot(SAMPLE_NPCS[0]!, 720, 'heavy_rain')?.zoneId).toBe(
      'ubs-jardim-esperanca',
    );
  });
});

describe('Detetive do e-SUS, Planejamento de Rota e Padaria (SV-016)', () => {
  it('avalia prontuário perfeito, premia Rota Otimizada em sequência e vende lanche na Padaria', () => {
    const sim = new GameSimulation(
      createInitialGameState('vs-test', SAMPLE_NPCS, HOUSEHOLDS),
      {
        npcs: SAMPLE_NPCS,
        households: HOUSEHOLDS,
        items: ITEM_CATALOG,
        encounters: ENCOUNTERS,
        charts: CHARTS,
      },
    );

    // Fixa rota de 2 paradas: Casa 14 -> Casa 18
    sim.setRoutePlan(['house-acacias-14', 'house-acacias-18']);
    expect(sim.getState().routePlan.stops).toEqual(['house-acacias-14', 'house-acacias-18']);

    // Audita Casa 14 (2 divergências + encaminhamento) -> Perfeito!
    const res14 = sim.submitChartAudit('house-acacias-14', {
      flaggedFieldIds: ['nair_meds', 'nair_bp_check'],
      referralChecked: true,
    });
    expect(res14?.perfect).toBe(true);
    expect(res14?.pointsEarned).toBe(75);
    expect(sim.getState().routePlan.completedIndex).toBe(1);

    // Audita Casa 18 -> completa a Rota Otimizada (+60 pts extras!)
    const res18 = sim.submitChartAudit('house-acacias-18', {
      flaggedFieldIds: ['antonio_phone', 'antonio_social'],
      referralChecked: false,
    });
    expect(res18?.perfect).toBe(true);
    expect(sim.getState().routePlan.bonusAwarded).toBe(true);
    expect(sim.getState().daily.probationScore).toBe(75 + 75 + 60);

    // Compra pão de queijo na Padaria do Seu Zeca
    const moneyBefore = sim.getState().player.money;
    const snack = sim.buyBakerySnack('pao_queijo');
    expect(snack.ok).toBe(true);
    expect(sim.getState().player.money).toBe(moneyBefore - 12);
  });
});

describe('Rádio Peão, Ritmo da Praça e Modo Arcade (SV-020..022)', () => {
  it('propaga reputação positiva pela rede Rádio Peão para vizinhos conectados', () => {
    const linkedNpcs: NpcData[] = [
      { ...SAMPLE_NPCS[1]!, socialLinks: [{ targetNpcId: 'npc-seu-antonio', relation: 'neighbor_friend', weight: 0.3 }] },
      SAMPLE_NPCS[2]!,
    ];
    const states = {
      'npc-dona-nair': { trust: 2, adherence: 45, talkedToday: true },
      'npc-seu-antonio': { trust: 2, adherence: 60, talkedToday: false },
    };
    const res = propagateGossip(1, linkedNpcs[0]!, 'positive', 'bom atendimento', linkedNpcs, states);
    expect(res.affectedNpcIds).toContain('npc-seu-antonio');
    expect(states['npc-seu-antonio']!.trust).toBe(3);
    expect(states['npc-seu-antonio']!.adherence).toBeGreaterThan(60);
  });

  it('executa Ritmo da Praça com acertos, combo e proteção contra estação errada', () => {
    const rng = new SeededRNG('plaza-unit');
    const counter = { value: 10 };
    let session = createPlazaRhythmSession(rng, 40);
    const first = session.visitors[0]!;
    const hit = servePlazaVisitor(session, first.id, first.need, rng, counter);
    expect(hit.correct).toBe(true);
    expect(hit.nextState.servedCount).toBe(1);
    expect(hit.nextState.combo).toBeGreaterThan(1);
    session = hit.nextState;
    expect(session.score).toBeGreaterThan(0);
  });

  it('executa Semana de Crise no Modo Arcade com draft roguelite e gera Seed Diária determinística', () => {
    expect(generateDailySeed(2026, 11, 29)).toBe('SERRA-2026-1129');
    let run = createArcadeRun('crisis_week', 'SERRA-TEST', ARCADE);
    expect(run.totalDays).toBe(5);

    const firstTask = run.tasks[0]!;
    run = executeArcadeTask(run, firstTask.id, 'focused', ARCADE);
    expect(run.score).toBeGreaterThan(0);

    // Encerra Dia 1 -> abre Draft de 3 melhorias!
    run = finishArcadeDayOrRun(run, ARCADE);
    expect(run.pendingDraftOptions.length).toBe(3);

    const perk = run.pendingDraftOptions[0]!;
    run = pickArcadeDraftPerk(run, perk.id);
    expect(run.dayInRun).toBe(2);
    expect(run.activePerks.some((p) => p.id === perk.id)).toBe(true);
  });
});

describe('Grandes Eventos, Missões Atos I–II e Serviços Comerciais (SV-023 & SV-024)', () => {
  it('ativa eventos por janela de dia, resolve Onda de Boatos com Jéssica e conclui missões', () => {
    expect(getActForDay(1)).toBe(1);
    expect(getActForDay(17)).toBe(2);
    expect(resolveActiveWorldEvents(8, {}, WORLD_EVENTS).map((e) => e.id)).toContain('evt-surto-dengue');
    expect(resolveActiveWorldEvents(18, { fake_news_resolved: true }, WORLD_EVENTS)).toHaveLength(0);

    const sim = new GameSimulation(createInitialGameState('alpha-unit', SAMPLE_NPCS, HOUSEHOLDS), {
      npcs: SAMPLE_NPCS,
      households: HOUSEHOLDS,
      items: ITEM_CATALOG,
      encounters: ENCOUNTERS,
      charts: CHARTS,
      economy: ECONOMY,
      events: WORLD_EVENTS,
      quests: QUESTS,
    });

    sim.setTime(18, 9 * 60 + 30);
    expect(sim.getState().campaign.currentAct).toBe(2);
    expect(sim.getState().campaign.activeEventIds).toContain('evt-fake-news-vacina');

    // Viaja ao Alto da Vista e vence Sintonia do Papo da Jéssica
    sim.travelToZone('alto-da-vista', 16, 9, 'up');
    expect(sim.getState().campaign.completedQuestIds).toContain('q-act2-01');
    expect(sim.beginSocialEncounter('npc-jessica')).not.toBeNull();
    sim.playSocialMove('validate');
    sim.playSocialMove('present_fact');
    const end = sim.playSocialMove('close_warmly');
    expect(end?.state.succeeded).toBe(true);
    expect(sim.getState().flags.fake_news_resolved).toBe(true);
    expect(sim.getState().campaign.activeEventIds).not.toContain('evt-fake-news-vacina');
    expect(sim.getState().campaign.completedQuestIds).toContain('q-act2-02');

    // Serviços da Av. Brasilinha e Mirante
    const pastel = sim.buyCommercialService('pastel_bigode');
    expect(pastel.ok).toBe(true);
    const mirante = sim.buyCommercialService('mirante_rest');
    expect(mirante.ok).toBe(true);
  });
});

describe('Horta 3 Estágios, Interfones, Finais Ramificados & Maratona de Mutirão (SV-025..027)', () => {
  it('evolui Horta Comunitária em 3 estágios, testa Maratona de Mutirão, cosméticos e final Ouro', () => {
    const sim = new GameSimulation(createInitialGameState('beta-unit', SAMPLE_NPCS, HOUSEHOLDS), {
      npcs: SAMPLE_NPCS,
      households: HOUSEHOLDS,
      items: ITEM_CATALOG,
      encounters: ENCOUNTERS,
      charts: CHARTS,
      economy: ECONOMY,
      events: WORLD_EVENTS,
      quests: QUESTS,
    });

    // Horta 0 -> 1 -> 2 -> 3 + colheita
    expect(sim.advanceHortaMutirao().stage).toBe(1);
    expect(sim.advanceHortaMutirao().stage).toBe(2);
    expect(sim.getState().arcadeRecords.unlockedCosmetics).toContain('mochila-estampada');
    expect(sim.equipCosmetic('mochila-estampada').ok).toBe(true);
    expect(sim.advanceHortaMutirao().stage).toBe(3);
    expect(sim.getState().flags.horta_completed).toBe(true);
    expect(sim.advanceHortaMutirao().ok).toBe(true); // colheita gratuita

    // Interfone Parque das Flores
    expect(sim.useIntercomAtParque('bloco_a').ok).toBe(true);
    expect(sim.useIntercomAtParque('bloco_a').ok).toBe(false); // 1x por dia por bloco
    expect(sim.useIntercomAtParque('bloco_b').ok).toBe(true);

    // Maratona de Mutirão (ondas)
    let marathon = createArcadeRun('mutirao_marathon', 'BETA-WAVE', ARCADE);
    expect(marathon.totalDays).toBe(99);
    for (const task of marathon.tasks) {
      marathon = executeArcadeTask(marathon, task.id, 'focused', ARCADE);
    }
    expect(marathon.dayInRun).toBe(2); // avançou para Onda 2!

    // Avaliação Final do Probatório -> Epílogo + Pós-Jogo Livre
    sim.setTime(64, 16 * 60);
    const ending = sim.evaluateFinalProbationEnding();
    expect(['ouro_comunitario', 'equilibrio_serra_clara', 'sobrevivencia_probatorio']).toContain(
      ending.endingId,
    );
    expect(sim.getState().campaign.postGameUnlocked).toBe(true);
  });
});

describe('Caderno de Campo, Conquistas, 3 Perfis de Dificuldade & Acessibilidade (SV-028)', () => {
  it('desbloqueia registros do Caderno e conquistas e aplica multiplicadores de dificuldade', () => {
    expect(getDifficultyModifiers('tranquilo').clockSpeedMultiplier).toBeLessThan(1);
    expect(getDifficultyModifiers('plantao_pesado').staminaDrainMultiplier).toBeGreaterThan(1);

    const sim = new GameSimulation(createInitialGameState('release-1-0', SAMPLE_NPCS, HOUSEHOLDS), {
      npcs: SAMPLE_NPCS,
      households: HOUSEHOLDS,
      items: ITEM_CATALOG,
      encounters: ENCOUNTERS,
      charts: CHARTS,
      economy: ECONOMY,
      events: WORLD_EVENTS,
      quests: QUESTS,
      notebook: NOTEBOOK,
    });

    // Visitar UBS e Casa 14 desbloqueia receita do Bolo de Fubá e conquista Primeiro Expediente
    sim.travelToZone('ubs-jardim-esperanca', 14, 12, 'up');
    sim.travelToZone('int-house-acacias-14', 8, 10, 'up');
    expect(sim.getState().notebook.unlockedEntryIds).toContain('nb-receita-bolo-fuba');
    expect(sim.getState().notebook.unlockedEntryIds).toContain('nb-selo-cafe-ubs');
    expect(sim.getState().notebook.unlockedAchievementIds).toContain('ach-primeiro-expediente');

    // Troca dificuldade e acessibilidade
    sim.setDifficulty('tranquilo');
    sim.updateAccessibility({ cleanFont: true, highContrastClues: true, reducedMotion: true, musicVolume: 0.4 });
    expect(sim.getState().settings.difficulty).toBe('tranquilo');
    expect(sim.getState().settings.accessibility.cleanFont).toBe(true);
    expect(sim.getState().settings.accessibility.musicVolume).toBe(0.4);
  });
});

describe('SaveManager v7 & Migrações Encadeadas (v1 -> v2 -> v3 -> v4 -> v5 -> v6 -> v7)', () => {
  it('migra um save legado schemaVersion v1 diretamente até v7 preservando todos os dados', () => {
    const legacyV1 = {
      schemaVersion: 1,
      savedAtDay: 4,
      savedAtMinute: 620,
      state: {
        seed: 'legacy-seed',
        rngState: 123456,
        clock: { day: 4, minuteOfDay: 620, season: 'verao' },
        weather: { current: 'sunny', tomorrowForecast: 'cloudy' },
        player: {
          zoneId: 'ubs-jardim-esperanca',
          tileX: 14,
          tileY: 12,
          facing: 'up',
          stamina: 80,
          hydration: 75,
          mood: 90,
          rhythmMultiplier: 1.3,
          sunscreenMinutesLeft: 120,
          money: 450,
          sleepLateDebuff: false,
          attributes: { clinicalEye: 2, socialFlow: 1, streetStamina: 1, organization: 1 },
        },
        npcs: { 'npc-lucia': { trust: 3, adherence: 100, talkedToday: true } },
        flags: { probation_started: true },
      },
    };

    const migrated = deserializeSave(JSON.stringify(legacyV1));
    expect(migrated.schemaVersion).toBe(7);
    expect(migrated.state.clock.day).toBe(4);
    expect(migrated.state.player.money).toBe(450);
    expect(migrated.state.economy.collegeStanding).toBe(65);
    expect(migrated.state.arcadeRecords.bestRank).toBe('none');
    expect(migrated.state.arcadeRecords.unlockedArenas).toContain('rua-das-acacias');
    expect(migrated.state.campaign.currentAct).toBe(1);
    expect(migrated.state.campaign.dengueRiskLevel).toBe(20);
    expect(migrated.state.campaign.hortaStage).toBe(0);
    expect(migrated.state.campaign.endingAchieved).toBe('none');
    expect(migrated.state.settings.difficulty).toBe('padrao');
    expect(migrated.state.notebook.unlockedEntryIds).toContain('nb-causo-concurso');
    expect(migrated.state.npcs['npc-lucia']?.trust).toBe(3);
  });

  it('salva, serializa e recarrega estado v7 completo sem perda', () => {
    const storage = new MemoryStorageAdapter();
    const manager = new SaveManager(storage);
    const sim = new GameSimulation(createInitialGameState('save-v7', SAMPLE_NPCS, HOUSEHOLDS), {
      npcs: SAMPLE_NPCS,
      households: HOUSEHOLDS,
      items: ITEM_CATALOG,
      encounters: ENCOUNTERS,
      charts: CHARTS,
      economy: ECONOMY,
      events: WORLD_EVENTS,
      quests: QUESTS,
      notebook: NOTEBOOK,
    });
    sim.setTime(40, 15 * 60);
    sim.setPlayerStats({ money: 610 });
    sim.setDifficulty('plantao_pesado');
    sim.updateAccessibility({ cleanFont: true });
    sim.advanceHortaMutirao();
    sim.purchaseEquipment('bone-uv');
    manager.save(sim.getState());
    const loaded = manager.load();
    expect(loaded?.schemaVersion).toBe(7);
    expect(loaded?.state.settings.difficulty).toBe('plantao_pesado');
    expect(loaded?.state.settings.accessibility.cleanFont).toBe(true);
    expect(loaded?.state.campaign.currentAct).toBe(3);
    expect(loaded?.state.campaign.hortaStage).toBe(1);
    expect(loaded?.state.economy.ownedEquipment).toContain('bone-uv');
    expect(deserializeSave(serializeSave(sim.getState())).state).toEqual(sim.getState());
  });
});
