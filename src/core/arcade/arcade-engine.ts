import type {
  ArcadeConfig,
  ArcadeModifier,
  ArcadePerk,
  ArcadeRank,
  ArcadeRecord,
  ArcadeSubmode,
} from '@schemas/arcade';
import { SeededRNG } from '../utils/rng';

export type ArcadeTaskKind = 'visit' | 'yard' | 'chart' | 'plaza';

export interface ArcadeTask {
  id: string;
  kind: ArcadeTaskKind;
  labelPtBr: string;
  timeCostSec: number;
  basePoints: number;
  completed: boolean;
  perfect: boolean;
}

export interface ArcadeRunState {
  submode: ArcadeSubmode;
  seed: string;
  dayInRun: number;
  totalDays: number;
  timeRemainingSec: number;
  rhythm: number;
  hydration: number;
  score: number;
  outbreakPressure: number;
  activeModifiers: ArcadeModifier[];
  activePerks: ArcadePerk[];
  pendingDraftOptions: ArcadePerk[];
  tasks: ArcadeTask[];
  mistakes: number;
  finished: boolean;
  finalRank: ArcadeRank;
  medals: string[];
  lastEventPtBr: string;
}

export function generateDailySeed(year: number, month: number, day: number): string {
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `SERRA-${year}-${mm}${dd}`;
}

export function calculateArcadeRank(score: number, config: ArcadeConfig): ArcadeRank {
  if (score >= config.rankThresholds.SPlus) return 'S+';
  if (score >= config.rankThresholds.S) return 'S';
  if (score >= config.rankThresholds.A) return 'A';
  if (score >= config.rankThresholds.B) return 'B';
  return 'C';
}

function buildDayTasks(day: number, rng: SeededRNG, pressure: number): ArcadeTask[] {
  const pool: readonly { kind: ArcadeTaskKind; labelPtBr: string; timeCostSec: number; basePoints: number }[] = [
    { kind: 'visit', labelPtBr: 'Visita Rápida — Casa 14 (Hipertensão)', timeCostSec: 12, basePoints: 160 },
    { kind: 'yard', labelPtBr: 'Caça ao Foco — Quintal Casa 22', timeCostSec: 14, basePoints: 200 },
    { kind: 'chart', labelPtBr: 'Detetive e-SUS — Conferência Urgente', timeCostSec: 10, basePoints: 180 },
    { kind: 'visit', labelPtBr: 'Sintonia do Papo — Morador Tagarela', timeCostSec: 13, basePoints: 170 },
    { kind: 'plaza', labelPtBr: 'Apoio na Fila — Praça das Mangueiras', timeCostSec: 15, basePoints: 220 },
    { kind: 'yard', labelPtBr: 'Vistoria Pós-Chuva — Travessa do Ipê', timeCostSec: 12, basePoints: 190 },
  ];

  const count = Math.min(6, 4 + Math.floor(day / 2) + (pressure >= 40 ? 1 : 0));
  const chosen: ArcadeTask[] = [];
  for (let i = 0; i < count; i += 1) {
    const base = pool[(i + rng.int(0, pool.length - 1)) % pool.length]!;
    chosen.push({
      id: `arc-d${day}-t${i + 1}`,
      ...base,
      completed: false,
      perfect: false,
    });
  }
  return chosen;
}

export function createArcadeRun(
  submode: ArcadeSubmode,
  seed: string,
  config: ArcadeConfig,
): ArcadeRunState {
  const rng = new SeededRNG(`${submode}:${seed}`);
  const activeModifiers: ArcadeModifier[] = [];

  if (submode === 'daily_seed') {
    const first = rng.pick(config.modifiers);
    activeModifiers.push(first);
    const secondPool = config.modifiers.filter((m) => m.id !== first.id);
    if (secondPool.length > 0) activeModifiers.push(rng.pick(secondPool));
  } else if (submode === 'crisis_week' || submode === 'mutirao_marathon') {
    activeModifiers.push(rng.pick(config.modifiers));
  }

  const totalDays = submode === 'crisis_week' ? 5 : submode === 'mutirao_marathon' ? 99 : 1;
  return {
    submode,
    seed,
    dayInRun: 1,
    totalDays,
    timeRemainingSec: submode === 'mutirao_marathon' ? 75 : 95,
    rhythm: 1.0,
    hydration: 100,
    score: 0,
    outbreakPressure: 10,
    activeModifiers,
    activePerks: [],
    pendingDraftOptions: [],
    tasks: buildDayTasks(1, rng, 10),
    mistakes: 0,
    finished: false,
    finalRank: 'C',
    medals: [],
    lastEventPtBr:
      submode === 'mutirao_marathon'
        ? 'Maratona de Mutirão iniciada! Feche ondas seguidas na Praça das Mangueiras para escalar o multiplicador!'
        : 'Plantão Turbo iniciado! Execute demandas em sequência para escalar o multiplicador.',
  };
}

export function executeArcadeTask(
  run: ArcadeRunState,
  taskId: string,
  approach: 'focused' | 'rushed',
  config: ArcadeConfig,
): ArcadeRunState {
  if (run.finished || run.pendingDraftOptions.length > 0) return run;

  const taskIdx = run.tasks.findIndex((t) => t.id === taskId && !t.completed);
  if (taskIdx === -1) return run;
  const task = run.tasks[taskIdx]!;

  const hasSpeed = run.activePerks.some((p) => p.effectType === 'speed_boost');
  const hasDoubleRhythm = run.activePerks.some((p) => p.effectType === 'double_rhythm');
  const hasChartBonus = run.activePerks.some((p) => p.effectType === 'chart_bonus');
  const hasLightPack = run.activePerks.some((p) => p.effectType === 'light_pack');
  const hasHeatMod = run.activeModifiers.some((m) => m.id === 'calor-41');

  const timeMult = (approach === 'rushed' ? 0.72 : 1.0) * (hasSpeed ? 0.85 : 1.0);
  const timeSpent = Math.max(5, Math.round(task.timeCostSec * timeMult));
  const hydrationCost = Math.round((hasHeatMod ? 18 : 10) * (hasLightPack ? 0.7 : 1.0));
  const modMult = run.activeModifiers.reduce((acc, m) => acc * m.scoreMultiplier, 1.0);

  const isPerfect = approach === 'focused';
  const qualityMult = isPerfect ? 1.2 : 0.85;
  const perkExtra = task.kind === 'chart' && hasChartBonus ? 90 : 0;
  const points = Math.round((task.basePoints * qualityMult + perkExtra) * run.rhythm * modMult);

  const nextTasks = run.tasks.map((t, i) =>
    i === taskIdx ? { ...t, completed: true, perfect: isPerfect } : t,
  );
  const nextRhythm = Math.min(
    3.0,
    Number((run.rhythm + (isPerfect ? (hasDoubleRhythm ? 0.5 : 0.25) : 0.1)).toFixed(2)),
  );
  const nextTime = Math.max(0, run.timeRemainingSec - timeSpent);
  const nextHydration = Math.max(0, run.hydration - hydrationCost);

  const updated: ArcadeRunState = {
    ...run,
    timeRemainingSec: nextTime,
    hydration: nextHydration,
    rhythm: nextRhythm,
    score: run.score + points,
    tasks: nextTasks,
    lastEventPtBr: `${task.labelPtBr} concluída (${isPerfect ? 'Precisão ★' : 'Expressa'})! +${points} pts`,
  };

  const allDone = nextTasks.every((t) => t.completed);
  if (run.submode === 'mutirao_marathon' && allDone && nextTime > 0) {
    // Onda vencida na Maratona de Mutirão -> gera próxima onda + bônus de tempo!
    const nextWave = run.dayInRun + 1;
    const rng = new SeededRNG(`${run.seed}:wave:${nextWave}`);
    return {
      ...updated,
      dayInRun: nextWave,
      timeRemainingSec: Math.min(95, nextTime + 25),
      score: updated.score + 200 * run.dayInRun,
      tasks: buildDayTasks(nextWave, rng, run.outbreakPressure + nextWave * 8),
      lastEventPtBr: `🌊 Onda ${run.dayInRun} do Mutirão vencida (+${200 * run.dayInRun} pts, +25s)! Onda ${nextWave} chegando!`,
    };
  }
  if (allDone || nextTime <= 0) {
    return finishArcadeDayOrRun(updated, config);
  }
  return updated;
}

export function drinkArcadeShadeBreak(run: ArcadeRunState): ArcadeRunState {
  if (run.finished || run.pendingDraftOptions.length > 0) return run;
  return {
    ...run,
    timeRemainingSec: Math.max(0, run.timeRemainingSec - 6),
    hydration: Math.min(100, run.hydration + 35),
    lastEventPtBr: 'Pausa na sombra + água gelada (-6s, +35 Hidratação)!',
  };
}

export function finishArcadeDayOrRun(run: ArcadeRunState, config: ArcadeConfig): ArcadeRunState {
  const skipped = run.tasks.filter((t) => !t.completed).length;
  const nextPressure = Math.min(100, run.outbreakPressure + skipped * 20);

  if (run.submode === 'crisis_week' && run.dayInRun < run.totalDays) {
    // Draft 3 perks únicos para escolher entre dias!
    const rng = new SeededRNG(`${run.seed}:draft:${run.dayInRun}`);
    const available = config.perks.filter((p) => !run.activePerks.some((ap) => ap.id === p.id));
    const draft: ArcadePerk[] = [];
    const pool = [...available];
    while (draft.length < 3 && pool.length > 0) {
      const pick = rng.pick(pool);
      draft.push(pick);
      pool.splice(pool.indexOf(pick), 1);
    }
    return {
      ...run,
      outbreakPressure: nextPressure,
      pendingDraftOptions: draft,
      lastEventPtBr: `Dia ${run.dayInRun}/${run.totalDays} encerrado! Escolha 1 Melhoria de Turno para o Dia ${run.dayInRun + 1}.`,
    };
  }

  // Encerramento final da Run — calcula medalhas + Rank C..S+
  const medals: string[] = [];
  let bonus = 0;
  if (run.hydration >= 25) {
    medals.push('Sombra & Água Fresca (+500)');
    bonus += 500;
  }
  if (run.tasks.every((t) => !t.completed || t.perfect) && run.tasks.some((t) => t.completed)) {
    medals.push('Zero Ficha Errada (+750)');
    bonus += 750;
  }
  if (run.tasks.filter((t) => t.kind === 'yard').every((t) => t.completed)) {
    medals.push('Quintal Zerado (+600)');
    bonus += 600;
  }
  if (run.timeRemainingSec >= 10) {
    medals.push('Pontualidade na UBS (+400)');
    bonus += 400;
  }

  const finalScore = run.score + bonus;
  const finalRank = calculateArcadeRank(finalScore, config);

  return {
    ...run,
    score: finalScore,
    outbreakPressure: nextPressure,
    finished: true,
    finalRank,
    medals,
    lastEventPtBr: `Plantão encerrado! Rank ${finalRank} — ${finalScore} pontos.`,
  };
}

export function pickArcadeDraftPerk(
  run: ArcadeRunState,
  perkId: string,
): ArcadeRunState {
  const chosen = run.pendingDraftOptions.find((p) => p.id === perkId);
  if (!chosen) return run;

  const nextDay = run.dayInRun + 1;
  const rng = new SeededRNG(`${run.seed}:day:${nextDay}`);
  const hasExtraTime = chosen.effectType === 'extra_time' || run.activePerks.some((p) => p.effectType === 'extra_time');

  return {
    ...run,
    dayInRun: nextDay,
    timeRemainingSec: hasExtraTime ? 110 : 95,
    hydration: 100,
    activePerks: [...run.activePerks, chosen],
    pendingDraftOptions: [],
    tasks: buildDayTasks(nextDay, rng, run.outbreakPressure),
    lastEventPtBr: `Melhoria "${chosen.namePtBr}" ativada! Dia ${nextDay}/${run.totalDays} em andamento.`,
  };
}

export function toArcadeRecord(run: ArcadeRunState): ArcadeRecord {
  return {
    submode: run.submode,
    seed: run.seed,
    score: run.score,
    rank: run.finalRank,
    medals: [...run.medals],
  };
}

export function computeCrossUnlocks(
  bestRank: 'none' | ArcadeRank,
  runsCompleted: number,
  visitedZones: readonly string[],
  hortaStage: number,
  endingAchieved: string,
): { unlockedArenas: string[]; unlockedCosmetics: string[] } {
  const rankWeight: Record<string, number> = { none: 0, C: 1, B: 2, A: 3, S: 4, 'S+': 5 };
  const rw = rankWeight[bestRank] ?? 0;

  const arenas = new Set<string>(['rua-das-acacias']);
  if (visitedZones.includes('alto-da-vista') || rw >= 2) arenas.add('alto-da-vista');
  if (visitedZones.includes('vila-do-corrego') || rw >= 3) arenas.add('vila-do-corrego');
  if (visitedZones.includes('parque-das-flores') || rw >= 4) arenas.add('parque-das-flores');

  const cosmetics = new Set<string>();
  if (rw >= 2) cosmetics.add('colete-retro');
  if (rw >= 3) cosmetics.add('bone-praca');
  if (hortaStage >= 2 || runsCompleted >= 2) cosmetics.add('mochila-estampada');
  if (rw >= 4 || endingAchieved === 'ouro_comunitario') cosmetics.add('cracha-dourado');

  return {
    unlockedArenas: [...arenas],
    unlockedCosmetics: [...cosmetics],
  };
}
