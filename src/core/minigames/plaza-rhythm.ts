import type { SeededRNG } from '../utils/rng';

export type PlazaNeedType = 'elder_priority' | 'scared_kid' | 'rumor_doubt' | 'thirsty_wait';

export interface PlazaVisitor {
  id: string;
  namePtBr: string;
  need: PlazaNeedType;
  needLabelPtBr: string;
  patience: number; // 0..100
}

export interface PlazaRhythmState {
  timeRemainingSec: number;
  tumult: number; // 0..100 (100 = tumulto estoura, fim antecipado gracioso)
  servedCount: number;
  mistakes: number;
  combo: number;
  score: number;
  visitors: PlazaVisitor[];
  finished: boolean;
  lastFeedbackPtBr: string;
}

const VISITOR_TEMPLATES: readonly {
  namePtBr: string;
  need: PlazaNeedType;
  needLabelPtBr: string;
}[] = [
  { namePtBr: 'Dona Lourdes (76)', need: 'elder_priority', needLabelPtBr: 'Idosa cansada na fila — Prioridade & Cadeira!' },
  { namePtBr: 'Enzo (6 anos)', need: 'scared_kid', needLabelPtBr: 'Criança assustada c/ agulha — Acalmar & Adesivo!' },
  { namePtBr: 'Vizinho c/ Zap', need: 'rumor_doubt', needLabelPtBr: 'Dúvida de boato na fila — Esclarecer c/ Jeito!' },
  { namePtBr: 'Fila sob o sol', need: 'thirsty_wait', needLabelPtBr: 'Calor apertando — Distribuir Copo d\'Água!' },
];

export function createPlazaRhythmSession(rng: SeededRNG, durationSec = 40): PlazaRhythmState {
  const visitors: PlazaVisitor[] = [];
  for (let i = 0; i < 3; i += 1) {
    const tpl = rng.pick(VISITOR_TEMPLATES);
    visitors.push({
      id: `pv-${i + 1}`,
      ...tpl,
      patience: 100 - i * 8,
    });
  }
  return {
    timeRemainingSec: durationSec,
    tumult: 10,
    servedCount: 0,
    mistakes: 0,
    combo: 1.0,
    score: 0,
    visitors,
    finished: false,
    lastFeedbackPtBr: 'Campanha na Praça aberta! Atenda cada morador na estação certa.',
  };
}

export function tickPlazaRhythm(
  state: PlazaRhythmState,
  deltaSec: number,
  rng: SeededRNG,
  nextIdCounter: { value: number },
): PlazaRhythmState {
  if (state.finished) return state;

  const next: PlazaRhythmState = {
    ...state,
    timeRemainingSec: Math.max(0, state.timeRemainingSec - deltaSec),
    visitors: state.visitors.map((v) => ({ ...v, patience: Math.max(0, v.patience - deltaSec * 6.5) })),
  };

  // Moradores que perderam a paciência elevam tumulto
  const expired = next.visitors.filter((v) => v.patience <= 0);
  if (expired.length > 0) {
    next.tumult = Math.min(100, next.tumult + expired.length * 22);
    next.combo = 1.0;
    next.visitors = next.visitors.filter((v) => v.patience > 0);
    next.lastFeedbackPtBr = 'Alguém cansou de esperar na fila! Tumulto subiu.';
  }

  // Repõe fila até 3 pessoas
  while (next.visitors.length < 3 && next.timeRemainingSec > 2) {
    nextIdCounter.value += 1;
    const tpl = rng.pick(VISITOR_TEMPLATES);
    next.visitors.push({
      id: `pv-${nextIdCounter.value}`,
      ...tpl,
      patience: 100,
    });
  }

  if (next.timeRemainingSec <= 0 || next.tumult >= 100) {
    next.finished = true;
    next.lastFeedbackPtBr =
      next.tumult >= 100
        ? 'O tumulto dispersou parte da fila, mas muitos moradores foram atendidos!'
        : `★ Ação Coletiva concluída! ${next.servedCount} moradores atendidos (${next.score} pts)!`;
  }
  return next;
}

export function servePlazaVisitor(
  state: PlazaRhythmState,
  visitorId: string,
  stationAction: PlazaNeedType,
  rng: SeededRNG,
  nextIdCounter: { value: number },
): { nextState: PlazaRhythmState; correct: boolean } {
  if (state.finished) return { nextState: state, correct: false };
  const idx = state.visitors.findIndex((v) => v.id === visitorId);
  if (idx === -1) return { nextState: state, correct: false };
  const visitor = state.visitors[idx]!;

  const next: PlazaRhythmState = {
    ...state,
    visitors: state.visitors.map((v) => ({ ...v })),
  };

  if (visitor.need === stationAction) {
    const pts = Math.round(45 * next.combo);
    next.score += pts;
    next.servedCount += 1;
    next.combo = Math.min(3.0, Number((next.combo + 0.25).toFixed(2)));
    next.tumult = Math.max(0, next.tumult - 6);
    next.visitors.splice(idx, 1);
    next.lastFeedbackPtBr = `${visitor.namePtBr} atendido(a)! +${pts} pts (Combo x${next.combo.toFixed(2)})`;

    if (next.timeRemainingSec > 1) {
      nextIdCounter.value += 1;
      const tpl = rng.pick(VISITOR_TEMPLATES);
      next.visitors.push({ id: `pv-${nextIdCounter.value}`, ...tpl, patience: 100 });
    }
    return { nextState: next, correct: true };
  }

  next.mistakes += 1;
  next.combo = 1.0;
  next.tumult = Math.min(100, next.tumult + 14);
  next.lastFeedbackPtBr = `Estação errada para ${visitor.namePtBr}! Confira o balão de necessidade.`;
  if (next.tumult >= 100) {
    next.finished = true;
  }
  return { nextState: next, correct: false };
}
