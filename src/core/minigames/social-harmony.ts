import type { DialogueBeat, SocialEncounterData, SocialMove } from '@schemas/dialogue';

export interface SocialEncounterState {
  encounterId: string;
  npcId: string;
  householdId: string | null;
  beatIndex: number;
  harmony: number;
  patience: number;
  extraMinutesSpent: number;
  lastFeedbackPtBr: string;
  finished: boolean;
  succeeded: boolean;
}

export interface SocialMoveResolution {
  state: SocialEncounterState;
  quality: 'great' | 'ok' | 'miss';
  trustDelta: number;
  adherenceDelta: number;
  rhythmDelta: number;
  consumedItemId: string | null;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function startSocialEncounter(
  encounter: SocialEncounterData,
  initialTrustBonus = 0,
): SocialEncounterState {
  return {
    encounterId: encounter.id,
    npcId: encounter.npcId,
    householdId: encounter.householdId,
    beatIndex: 0,
    harmony: clamp(encounter.initialHarmony + initialTrustBonus * 6, 10, 90),
    patience: encounter.initialPatience,
    extraMinutesSpent: 0,
    lastFeedbackPtBr: '',
    finished: false,
    succeeded: false,
  };
}

export function getCurrentBeat(
  encounter: SocialEncounterData,
  state: SocialEncounterState,
): DialogueBeat | null {
  if (state.finished) return null;
  return encounter.beats[state.beatIndex] ?? null;
}

/**
 * Resolve uma jogada em Sintonia do Papo.
 * timingPosition: 0..100 (zona verde de pausa de saída fica entre 36 e 64).
 */
export function resolveSocialMove(
  encounter: SocialEncounterData,
  prevState: SocialEncounterState,
  move: SocialMove,
  options: {
    timingPosition?: number;
    hasRequiredItem?: boolean;
    timingMin?: number;
    timingMax?: number;
  } = {},
): SocialMoveResolution {
  const state: SocialEncounterState = { ...prevState };
  const beat = getCurrentBeat(encounter, state);

  if (!beat || state.finished) {
    return {
      state,
      quality: 'ok',
      trustDelta: 0,
      adherenceDelta: 0,
      rhythmDelta: 0,
      consumedItemId: null,
    };
  }

  const timing = options.timingPosition ?? 50;
  const tMin = options.timingMin ?? 35;
  const tMax = options.timingMax ?? 65;
  const hitPauseWindow = timing >= tMin && timing <= tMax;
  const hasItem = options.hasRequiredItem ?? true;

  let quality: 'great' | 'ok' | 'miss' = 'miss';
  let consumedItemId: string | null = null;

  if (move === beat.bestMove) {
    if (beat.requiresTimingWindow && !hitPauseWindow) {
      quality = 'ok';
      state.harmony = clamp(state.harmony + 8, 0, 100);
      state.extraMinutesSpent += 20;
      state.lastFeedbackPtBr =
        'Você tentou cortar fora da pausa — perdeu 20 min ouvindo mais um causo, mas manteve a educação.';
    } else if (beat.requiresItemId && !hasItem) {
      quality = 'ok';
      state.harmony = clamp(state.harmony + 10, 0, 100);
      state.lastFeedbackPtBr =
        'Explicou na conversa (sem folheto na mochila). Funcionou parcialmente!';
    } else {
      quality = 'great';
      state.harmony = clamp(state.harmony + 22, 0, 100);
      state.patience = clamp(state.patience + 6, 0, 100);
      state.lastFeedbackPtBr = beat.successReplyPtBr;
      if (beat.requiresItemId) {
        consumedItemId = beat.requiresItemId;
      }
    }
  } else if (beat.acceptableMove && move === beat.acceptableMove) {
    quality = 'ok';
    state.harmony = clamp(state.harmony + 10, 0, 100);
    state.patience = clamp(state.patience - 8, 0, 100);
    state.extraMinutesSpent += beat.cue === 'rambling' ? 25 : 5;
    state.lastFeedbackPtBr = beat.successReplyPtBr;
  } else {
    quality = 'miss';
    state.patience = clamp(state.patience - 28, 0, 100);
    state.harmony = clamp(state.harmony - 8, 0, 100);
    state.extraMinutesSpent += beat.cue === 'rambling' ? 30 : 10;
    state.lastFeedbackPtBr = beat.failReplyPtBr;
  }

  const isLastBeat = state.beatIndex >= encounter.beats.length - 1;
  if (state.patience <= 0) {
    state.finished = true;
    state.succeeded = false;
    state.lastFeedbackPtBr = `${state.lastFeedbackPtBr} ${encounter.failSummaryPtBr}`;
  } else if (isLastBeat) {
    state.finished = true;
    state.succeeded = state.harmony >= 50;
    state.lastFeedbackPtBr = state.succeeded
      ? `${state.lastFeedbackPtBr} ${encounter.successSummaryPtBr}`
      : `${state.lastFeedbackPtBr} ${encounter.failSummaryPtBr}`;
  } else {
    state.beatIndex += 1;
  }

  const trustDelta = state.finished ? (state.succeeded ? 1 : 0) : 0;
  const adherenceDelta = state.finished ? (state.succeeded ? 18 : 4) : 0;
  const rhythmDelta = state.finished ? (state.succeeded ? 0.25 : -0.15) : 0;

  return {
    state,
    quality,
    trustDelta,
    adherenceDelta,
    rhythmDelta,
    consumedItemId,
  };
}
