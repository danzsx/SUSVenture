import type {
  DialogueBeat,
  DialogueChoice,
  DialogueCondition,
  DialogueExpression,
  DialogueNode,
  SocialEncounterData,
  SocialMove,
} from '@schemas/dialogue';
import type { NpcDialogueMemory } from '@schemas/save';

export interface SocialEncounterState {
  encounterId: string;
  encounterKind: 'visit' | 'gate';
  npcId: string;
  householdId: string | null;
  mode: 'branching' | 'beats';
  beatIndex: number;
  currentNodeId: string | null;
  sessionFlags: string[];
  contextFlags: string[];
  npcTrust: number;
  persistentFlagsAdded: string[];
  persistentFlagsRemoved: string[];
  outcomeId: string | null;
  grantsHouseEntry: boolean;
  trustDeltaOverride: number | null;
  adherenceDeltaOverride: number | null;
  rhythmDeltaOverride: number | null;
  gossipSentiment: 'positive' | 'negative' | 'neutral' | null;
  gossipTopicPtBr: string | null;
  closingSummaryPtBr: string | null;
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

export interface ResolvedDialogueOption {
  id: string;
  textPtBr: string;
  moveHint?: SocialMove;
  isEndingAcknowledge?: boolean;
  entersHouseOnFinish?: boolean;
}

export interface ResolvedDialogueView {
  encounterId: string;
  encounterKind: 'visit' | 'gate';
  npcId: string;
  mode: 'branching' | 'beats';
  nodeId: string;
  speakerNamePtBr?: string;
  expression: DialogueExpression;
  pauseCuePtBr?: string;
  pauseMs: number;
  textPtBr: string;
  options: ResolvedDialogueOption[];
  isEnding: boolean;
  grantsHouseEntry: boolean;
  requiresTimingWindow: boolean;
}

export interface DialogueConditionContext {
  sessionFlags: ReadonlySet<string>;
  persistentFlags: ReadonlySet<string>;
  contextFlags: ReadonlySet<string>;
  npcTrust: number;
  lastOutcome: string | null;
  hasItem: (itemId: string) => boolean;
}

const DEFAULT_BEAT_CHOICE_TEXT: Record<SocialMove, string> = {
  validate: '“Eu entendo o lado da senhora. Pode me contar com calma.”',
  redirect: '“Aproveitando essa pausa, deixa eu só conferir um ponto rapidinho com você?”',
  present_fact: '“Trouxe uma informação da UBS que pode ajudar a esclarecer isso direitinho.”',
  close_warmly: '“Combinado, então. Obrigado pelo tempo — eu passo de novo outro dia.”',
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function isBranchingEncounter(encounter: SocialEncounterData): boolean {
  return Boolean(encounter.nodes && encounter.nodes.length > 0 && encounter.startNodeId);
}

export function selectEncounterForNpc(
  encounters: readonly SocialEncounterData[],
  npcId: string,
  memory?: NpcDialogueMemory,
): SocialEncounterData | null {
  const visitCount = memory?.visitCount ?? 0;
  const matching = encounters.filter((enc) => {
    if ((enc.encounterKind ?? 'visit') !== 'visit') return false;
    if (enc.npcId !== npcId) return false;
    if (visitCount < enc.minVisitCount) return false;
    if (enc.maxVisitCount !== null && visitCount > enc.maxVisitCount) return false;
    return true;
  });
  if (matching.length === 0) return null;
  // Prefer specific visit stages (first_visit / return_visit) over generic repeatable
  matching.sort((a, b) => {
    const scoreA = a.visitStage === 'repeatable' ? 0 : 1;
    const scoreB = b.visitStage === 'repeatable' ? 0 : 1;
    if (scoreA !== scoreB) return scoreB - scoreA;
    return b.minVisitCount - a.minVisitCount;
  });
  return matching[0] ?? null;
}

export function selectGateEncounterForHousehold(
  encounters: readonly SocialEncounterData[],
  householdId: string,
  npcId: string,
): SocialEncounterData | null {
  const byHouse = encounters.find(
    (enc) => (enc.encounterKind ?? 'visit') === 'gate' && enc.householdId === householdId,
  );
  if (byHouse) return byHouse;
  return (
    encounters.find(
      (enc) => (enc.encounterKind ?? 'visit') === 'gate' && enc.npcId === npcId,
    ) ?? null
  );
}

export function evaluateDialogueCondition(
  condition: DialogueCondition | undefined,
  ctx: DialogueConditionContext,
): boolean {
  if (!condition) return true;

  const hasFlag = (flag: string): boolean =>
    ctx.sessionFlags.has(flag) ||
    ctx.persistentFlags.has(flag) ||
    ctx.contextFlags.has(flag);

  if (condition.requireFlags) {
    for (const f of condition.requireFlags) {
      if (!hasFlag(f)) return false;
    }
  }
  if (condition.forbidFlags) {
    for (const f of condition.forbidFlags) {
      if (hasFlag(f)) return false;
    }
  }
  if (condition.requireAnyFlags && condition.requireAnyFlags.length > 0) {
    if (!condition.requireAnyFlags.some((f) => hasFlag(f))) return false;
  }
  if (condition.requireLastOutcome && condition.requireLastOutcome.length > 0) {
    if (!ctx.lastOutcome || !condition.requireLastOutcome.includes(ctx.lastOutcome)) return false;
  }
  if (condition.forbidLastOutcome && condition.forbidLastOutcome.length > 0) {
    if (ctx.lastOutcome && condition.forbidLastOutcome.includes(ctx.lastOutcome)) return false;
  }
  if (condition.requireItemId && !ctx.hasItem(condition.requireItemId)) {
    return false;
  }
  if (condition.minTrust !== undefined && ctx.npcTrust < condition.minTrust) {
    return false;
  }
  if (condition.maxTrust !== undefined && ctx.npcTrust > condition.maxTrust) {
    return false;
  }

  return true;
}

function buildContext(
  state: SocialEncounterState,
  memory?: NpcDialogueMemory,
  hasItem: (itemId: string) => boolean = () => true,
): DialogueConditionContext {
  const persistentFlags = new Set<string>(memory?.flags ?? []);
  for (const f of state.persistentFlagsAdded) persistentFlags.add(f);
  for (const f of state.persistentFlagsRemoved) persistentFlags.delete(f);
  return {
    sessionFlags: new Set(state.sessionFlags),
    persistentFlags,
    contextFlags: new Set(state.contextFlags),
    npcTrust: state.npcTrust,
    lastOutcome: memory?.lastOutcome ?? null,
    hasItem,
  };
}

function findNode(encounter: SocialEncounterData, nodeId: string | null): DialogueNode | null {
  if (!nodeId || !encounter.nodes) return null;
  return encounter.nodes.find((n) => n.id === nodeId) ?? null;
}

function resolveExpressionForBeat(beat: DialogueBeat): DialogueExpression {
  if (beat.expression) return beat.expression;
  if (beat.cue === 'resistance' || beat.cue === 'fake_news') return 'grumpy';
  if (beat.cue === 'vent' || beat.cue === 'clinical_hint') return 'worried';
  if (beat.cue === 'closing') return 'happy';
  return 'neutral';
}

export function startSocialEncounter(
  encounter: SocialEncounterData,
  initialTrustBonus = 0,
  memory?: NpcDialogueMemory,
  hasItem: (itemId: string) => boolean = () => true,
  contextFlags: readonly string[] = [],
): SocialEncounterState {
  const branching = isBranchingEncounter(encounter);
  const encounterKind = encounter.encounterKind ?? 'visit';
  const baseState: SocialEncounterState = {
    encounterId: encounter.id,
    encounterKind,
    npcId: encounter.npcId,
    householdId: encounter.householdId,
    mode: branching ? 'branching' : 'beats',
    beatIndex: 0,
    currentNodeId: null,
    sessionFlags: [],
    contextFlags: [...contextFlags],
    npcTrust: initialTrustBonus,
    persistentFlagsAdded: [],
    persistentFlagsRemoved: [],
    outcomeId: null,
    grantsHouseEntry: false,
    trustDeltaOverride: null,
    adherenceDeltaOverride: null,
    rhythmDeltaOverride: null,
    gossipSentiment: null,
    gossipTopicPtBr: null,
    closingSummaryPtBr: null,
    harmony: clamp(encounter.initialHarmony + initialTrustBonus * 6, 10, 90),
    patience: encounter.initialPatience,
    extraMinutesSpent: 0,
    lastFeedbackPtBr: '',
    finished: false,
    succeeded: false,
  };

  if (branching) {
    const ctx = buildContext(baseState, memory, hasItem);
    let startId = encounter.startNodeId ?? null;
    if (encounter.startRoutes) {
      for (const route of encounter.startRoutes) {
        if (evaluateDialogueCondition(route.when, ctx)) {
          startId = route.nextNodeId;
          break;
        }
      }
    }
    baseState.currentNodeId = startId;
  }

  return baseState;
}

export function getCurrentBeat(
  encounter: SocialEncounterData,
  state: SocialEncounterState,
): DialogueBeat | null {
  if (state.finished || state.mode === 'branching') return null;
  return encounter.beats[state.beatIndex] ?? null;
}

export function getCurrentDialogueNode(
  encounter: SocialEncounterData,
  state: SocialEncounterState,
): DialogueNode | null {
  if (state.finished || state.mode !== 'branching') return null;
  return findNode(encounter, state.currentNodeId);
}

export function resolveDialogueView(
  encounter: SocialEncounterData,
  state: SocialEncounterState,
  memory?: NpcDialogueMemory,
  hasItem: (itemId: string) => boolean = () => true,
): ResolvedDialogueView | null {
  if (state.finished) return null;

  if (state.mode === 'branching') {
    const node = findNode(encounter, state.currentNodeId);
    if (!node) return null;

    const ctx = buildContext(state, memory, hasItem);
    let textPtBr = node.textPtBr;
    let expression: DialogueExpression = node.expression;
    let pauseCuePtBr = node.pauseCuePtBr;
    let pauseMs = node.pauseMs;

    if (node.variants) {
      for (const variant of node.variants) {
        if (evaluateDialogueCondition(variant.when, ctx)) {
          textPtBr = variant.textPtBr;
          if (variant.expression) expression = variant.expression;
          if (variant.pauseCuePtBr !== undefined) pauseCuePtBr = variant.pauseCuePtBr;
          if (variant.pauseMs !== undefined) pauseMs = variant.pauseMs;
          break;
        }
      }
    }

    const visibleChoices = node.choices
      .filter((choice) => evaluateDialogueCondition(choice.when, ctx))
      .map<ResolvedDialogueOption>((choice) => {
        let choiceText = choice.textPtBr;
        if (choice.textVariants) {
          for (const tv of choice.textVariants) {
            if (evaluateDialogueCondition(tv.when, ctx)) {
              choiceText = tv.textPtBr;
              break;
            }
          }
        }
        return {
          id: choice.id,
          textPtBr: choiceText,
          moveHint: choice.fallbackMoveHint,
        };
      });

    const isEnding = node.isEnding || visibleChoices.length === 0;
    const grantsHouseEntry = Boolean(node.grantsHouseEntry);
    const options: ResolvedDialogueOption[] = isEnding
      ? grantsHouseEntry
        ? [
            {
              id: '__finish_enter__',
              textPtBr: node.endingChoiceLabelPtBr ?? '“Obrigado! Com licença.”',
              isEndingAcknowledge: true,
              entersHouseOnFinish: true,
            },
            {
              id: '__finish_stay__',
              textPtBr: '“Obrigado pelo convite! Passo já já.”',
              isEndingAcknowledge: true,
              entersHouseOnFinish: false,
            },
          ]
        : [
            {
              id: '__finish__',
              textPtBr: node.endingChoiceLabelPtBr ?? '“Até logo.”',
              isEndingAcknowledge: true,
            },
          ]
      : visibleChoices;

    return {
      encounterId: encounter.id,
      encounterKind: state.encounterKind,
      npcId: encounter.npcId,
      mode: 'branching',
      nodeId: node.id,
      speakerNamePtBr: node.speakerNamePtBr,
      expression,
      pauseCuePtBr,
      pauseMs,
      textPtBr,
      options,
      isEnding,
      grantsHouseEntry,
      requiresTimingWindow: false,
    };
  }

  const beat = getCurrentBeat(encounter, state);
  if (!beat) return null;

  const moves: SocialMove[] = ['validate', 'redirect', 'present_fact', 'close_warmly'];
  const options: ResolvedDialogueOption[] = moves.map((move) => ({
    id: move,
    textPtBr: beat.moveChoicesPtBr?.[move] ?? DEFAULT_BEAT_CHOICE_TEXT[move],
    moveHint: move,
  }));

  return {
    encounterId: encounter.id,
    encounterKind: state.encounterKind,
    npcId: encounter.npcId,
    mode: 'beats',
    nodeId: beat.id,
    expression: resolveExpressionForBeat(beat),
    pauseCuePtBr: beat.pauseCuePtBr,
    pauseMs: 0,
    textPtBr: beat.textPtBr,
    options,
    isEnding: false,
    grantsHouseEntry: false,
    requiresTimingWindow: beat.requiresTimingWindow,
  };
}

function finalizeBranchingEnding(
  encounter: SocialEncounterData,
  state: SocialEncounterState,
  node: DialogueNode,
): SocialMoveResolution {
  const succeeded = node.countsAsSuccess ?? (node.grantsHouseEntry ?? state.harmony >= 50);
  const grantsHouseEntry = Boolean(node.grantsHouseEntry);
  const trustDelta = node.trustDelta ?? (succeeded ? 1 : 0);
  const adherenceDelta = node.adherenceDelta ?? (succeeded ? 16 : 2);
  const rhythmDelta = node.rhythmDelta ?? (succeeded ? 0.2 : -0.15);

  const nextState: SocialEncounterState = {
    ...state,
    outcomeId: node.outcomeId ?? state.outcomeId ?? (succeeded ? 'completed' : 'strained'),
    grantsHouseEntry,
    trustDeltaOverride: trustDelta,
    adherenceDeltaOverride: adherenceDelta,
    rhythmDeltaOverride: rhythmDelta,
    gossipSentiment: node.gossipSentiment ?? (succeeded ? 'positive' : 'negative'),
    gossipTopicPtBr:
      node.gossipTopicPtBr ?? (succeeded ? 'conversa respeitosa' : 'visita tensa'),
    closingSummaryPtBr:
      node.closingSummaryPtBr ??
      (succeeded ? encounter.successSummaryPtBr : encounter.failSummaryPtBr),
    lastFeedbackPtBr:
      node.closingSummaryPtBr ??
      (succeeded ? encounter.successSummaryPtBr : encounter.failSummaryPtBr),
    finished: true,
    succeeded,
  };

  return {
    state: nextState,
    quality: succeeded ? 'great' : 'miss',
    trustDelta,
    adherenceDelta,
    rhythmDelta,
    consumedItemId: null,
  };
}

export function resolveDialogueChoice(
  encounter: SocialEncounterData,
  prevState: SocialEncounterState,
  choiceId: string,
  options: {
    memory?: NpcDialogueMemory;
    hasItem?: (itemId: string) => boolean;
    timingPosition?: number;
    timingMin?: number;
    timingMax?: number;
  } = {},
): SocialMoveResolution {
  if (prevState.finished) {
    return {
      state: { ...prevState },
      quality: 'ok',
      trustDelta: 0,
      adherenceDelta: 0,
      rhythmDelta: 0,
      consumedItemId: null,
    };
  }

  if (prevState.mode !== 'branching') {
    const move = choiceId as SocialMove;
    const beat = getCurrentBeat(encounter, prevState);
    const hasItem = options.hasItem ?? (() => true);
    return resolveSocialMove(encounter, prevState, move, {
      timingPosition: options.timingPosition,
      hasRequiredItem: beat?.requiresItemId ? hasItem(beat.requiresItemId) : true,
      timingMin: options.timingMin,
      timingMax: options.timingMax,
    });
  }

  const node = findNode(encounter, prevState.currentNodeId);
  if (!node) {
    return {
      state: { ...prevState, finished: true, succeeded: false },
      quality: 'ok',
      trustDelta: 0,
      adherenceDelta: 0,
      rhythmDelta: 0,
      consumedItemId: null,
    };
  }

  if (
    choiceId === '__finish__' ||
    choiceId === '__finish_enter__' ||
    choiceId === '__finish_stay__' ||
    node.isEnding
  ) {
    return finalizeBranchingEnding(encounter, prevState, node);
  }

  const hasItem = options.hasItem ?? (() => true);
  const ctxBefore = buildContext(prevState, options.memory, hasItem);
  const choice: DialogueChoice | undefined = node.choices.find(
    (c) => c.id === choiceId && evaluateDialogueCondition(c.when, ctxBefore),
  );

  if (!choice) {
    return {
      state: { ...prevState },
      quality: 'ok',
      trustDelta: 0,
      adherenceDelta: 0,
      rhythmDelta: 0,
      consumedItemId: null,
    };
  }

  const nextSessionFlags = new Set(prevState.sessionFlags);
  for (const f of choice.setSessionFlags ?? []) nextSessionFlags.add(f);
  for (const f of choice.clearSessionFlags ?? []) nextSessionFlags.delete(f);

  const nextPersistAdded = new Set(prevState.persistentFlagsAdded);
  const nextPersistRemoved = new Set(prevState.persistentFlagsRemoved);
  for (const f of choice.setPersistentFlags ?? []) {
    nextPersistAdded.add(f);
    nextPersistRemoved.delete(f);
  }
  for (const f of choice.clearPersistentFlags ?? []) {
    nextPersistRemoved.add(f);
    nextPersistAdded.delete(f);
  }

  const nextState: SocialEncounterState = {
    ...prevState,
    sessionFlags: [...nextSessionFlags],
    persistentFlagsAdded: [...nextPersistAdded],
    persistentFlagsRemoved: [...nextPersistRemoved],
    harmony: clamp(prevState.harmony + choice.harmonyDelta, 0, 100),
    patience: clamp(prevState.patience + choice.patienceDelta, 0, 100),
    extraMinutesSpent: prevState.extraMinutesSpent + choice.extraMinutes,
  };

  const ctxAfter = buildContext(nextState, options.memory, hasItem);
  let targetNodeId = choice.nextNodeId;
  if (choice.nextRoutes) {
    for (const route of choice.nextRoutes) {
      if (evaluateDialogueCondition(route.when, ctxAfter)) {
        targetNodeId = route.nextNodeId;
        break;
      }
    }
  }

  const consumedItemId =
    choice.consumesItemId && hasItem(choice.consumesItemId) ? choice.consumesItemId : null;

  if (!targetNodeId) {
    return {
      ...finalizeBranchingEnding(encounter, nextState, node),
      consumedItemId,
    };
  }

  nextState.currentNodeId = targetNodeId;
  const targetNode = findNode(encounter, targetNodeId);
  if (targetNode?.isEnding) {
    nextState.outcomeId = targetNode.outcomeId ?? null;
    nextState.grantsHouseEntry = Boolean(targetNode.grantsHouseEntry);
    nextState.closingSummaryPtBr = targetNode.closingSummaryPtBr ?? null;
  }

  const quality: 'great' | 'ok' | 'miss' =
    choice.harmonyDelta > 0 ? 'great' : choice.harmonyDelta < 0 ? 'miss' : 'ok';

  return {
    state: nextState,
    quality,
    trustDelta: 0,
    adherenceDelta: 0,
    rhythmDelta: 0,
    consumedItemId,
  };
}

export function findSameDayFollowUp(
  encounters: readonly SocialEncounterData[],
  npcId: string,
  memory?: NpcDialogueMemory,
): { textPtBr: string; expression: DialogueExpression } | null {
  if (!memory?.lastOutcome) return null;
  for (const enc of encounters) {
    if (enc.npcId !== npcId || !enc.nodes) continue;
    for (const node of enc.nodes) {
      if (node.outcomeId === memory.lastOutcome && node.sameDayFollowUpPtBr) {
        return {
          textPtBr: node.sameDayFollowUpPtBr,
          expression: node.sameDayFollowUpExpression ?? node.expression,
        };
      }
    }
  }
  return null;
}

/**
 * Resolve uma jogada em Sintonia do Papo (modo clássico por beats).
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
        'Você tentou entrar fora da pausa — perdeu 20 min ouvindo mais um causo, mas manteve a educação.';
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
