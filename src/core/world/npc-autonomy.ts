import type {
  AmbientLifeCatalog,
  NpcAmbientPair,
  NpcBehaviorProfile,
  NpcDialogueTopic,
  TimeOfDaySlot,
} from '@schemas/ambient-life';
import type { WeatherType } from '@schemas/npc';
import type { FacingDirection } from '@schemas/save';

export type NpcAutonomyMode = 'idle' | 'looking' | 'wandering' | 'reacting' | 'chatting';

export interface ActiveSpeechBubble {
  textPtBr: string;
  remainingMs: number;
  kind: 'bark' | 'greet' | 'pair';
}

export interface NpcAutonomyState {
  npcId: string;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: FacingDirection;
  defaultFacing: FacingDirection;
  mode: NpcAutonomyMode;
  modeTimerMs: number;
  targetX: number;
  targetY: number;
  stuckCheckMs: number;
  lastCheckX: number;
  lastCheckY: number;
  barkCooldownMs: number;
  greetCooldownMs: number;
  activeBubble: ActiveSpeechBubble | null;
  rngState: number;
}

export interface NpcAutonomyStepInput {
  deltaMs: number;
  x: number;
  y: number;
  playerX: number;
  playerY: number;
  paused: boolean;
  inDialogue: boolean;
}

export interface NpcAutonomyStepEvents {
  requestBubbleKind: 'bark' | 'greet' | null;
}

export interface NpcAutonomyStepResult {
  state: NpcAutonomyState;
  events: NpcAutonomyStepEvents;
}

export const DEFAULT_NPC_BEHAVIOR: Readonly<NpcBehaviorProfile> = {
  wanderRadiusPx: 24,
  moveSpeedPx: 26,
  pauseMinMs: 2200,
  pauseMaxMs: 5200,
};

const FACINGS: readonly FacingDirection[] = ['down', 'left', 'right', 'up'];

export function hashNpcSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 1;
}

function nextRand(rngState: number): { value: number; nextState: number } {
  const nextState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0;
  return { value: nextState / 0x100000000, nextState };
}

export function facingBetween(fromX: number, fromY: number, toX: number, toY: number): FacingDirection {
  const dx = toX - fromX;
  const dy = toY - fromY;
  if (Math.abs(dx) > Math.abs(dy)) {
    return dx < 0 ? 'left' : 'right';
  }
  return dy < 0 ? 'up' : 'down';
}

export function getTimeOfDaySlot(minuteOfDay: number): TimeOfDaySlot {
  if (minuteOfDay < 12 * 60) return 'morning';
  if (minuteOfDay < 18 * 60) return 'afternoon';
  return 'evening';
}

export function createNpcAutonomyState(
  npcId: string,
  homeX: number,
  homeY: number,
  defaultFacing: FacingDirection,
  seedKey: string,
): NpcAutonomyState {
  const initialRng = hashNpcSeed(`${seedKey}:${npcId}`);
  const r1 = nextRand(initialRng);
  const r2 = nextRand(r1.nextState);
  return {
    npcId,
    homeX,
    homeY,
    x: homeX,
    y: homeY,
    vx: 0,
    vy: 0,
    facing: defaultFacing,
    defaultFacing,
    mode: 'idle',
    modeTimerMs: 1400 + Math.round(r1.value * 2600),
    targetX: homeX,
    targetY: homeY,
    stuckCheckMs: 0,
    lastCheckX: homeX,
    lastCheckY: homeY,
    barkCooldownMs: 4500 + Math.round(r2.value * 9000),
    greetCooldownMs: 2500,
    activeBubble: null,
    rngState: r2.nextState,
  };
}

export function stepNpcAutonomy(
  prev: NpcAutonomyState,
  input: NpcAutonomyStepInput,
  profile: NpcBehaviorProfile = DEFAULT_NPC_BEHAVIOR,
): NpcAutonomyStepResult {
  const deltaMs = Math.max(0, input.deltaMs);
  const next: NpcAutonomyState = {
    ...prev,
    x: input.x,
    y: input.y,
    activeBubble: prev.activeBubble ? { ...prev.activeBubble } : null,
  };
  const events: NpcAutonomyStepEvents = { requestBubbleKind: null };

  if (input.inDialogue) {
    next.vx = 0;
    next.vy = 0;
    next.activeBubble = null;
    return { state: next, events };
  }

  if (input.paused || deltaMs === 0) {
    next.vx = 0;
    next.vy = 0;
    return { state: next, events };
  }

  if (next.activeBubble) {
    next.activeBubble.remainingMs -= deltaMs;
    if (next.activeBubble.remainingMs <= 0) {
      next.activeBubble = null;
    }
  }
  if (next.barkCooldownMs > 0) {
    next.barkCooldownMs = Math.max(0, next.barkCooldownMs - deltaMs);
  }
  if (next.greetCooldownMs > 0) {
    next.greetCooldownMs = Math.max(0, next.greetCooldownMs - deltaMs);
  }

  // Modo conversa em par: aguarda o coordenador encerrar os turnos
  if (next.mode === 'chatting') {
    next.vx = 0;
    next.vy = 0;
    next.modeTimerMs = Math.max(0, next.modeTimerMs - deltaMs);
    if (next.modeTimerMs <= 0) {
      next.mode = 'idle';
      next.modeTimerMs = profile.pauseMinMs;
      next.facing = next.defaultFacing;
    }
    return { state: next, events };
  }

  const distToPlayer = Math.hypot(input.playerX - next.x, input.playerY - next.y);
  const playerClose = distToPlayer <= 44;

  // Reação espontânea quando Alex se aproxima
  if (playerClose) {
    next.vx = 0;
    next.vy = 0;
    next.facing = facingBetween(next.x, next.y, input.playerX, input.playerY);
    if (next.mode !== 'reacting') {
      next.mode = 'reacting';
      next.modeTimerMs = 1200;
      if (next.greetCooldownMs <= 0 && !next.activeBubble) {
        events.requestBubbleKind = 'greet';
        next.greetCooldownMs = 20000;
        next.barkCooldownMs = Math.max(next.barkCooldownMs, 10000);
      }
    }
    return { state: next, events };
  }

  if (next.mode === 'reacting') {
    next.mode = 'idle';
    next.modeTimerMs = profile.pauseMinMs;
    next.facing = next.defaultFacing;
  }

  if (next.mode === 'wandering') {
    const dx = next.targetX - next.x;
    const dy = next.targetY - next.y;
    const dist = Math.hypot(dx, dy);
    next.modeTimerMs -= deltaMs;
    next.stuckCheckMs += deltaMs;

    let stuck = false;
    if (next.stuckCheckMs >= 320) {
      const moved = Math.hypot(next.x - next.lastCheckX, next.y - next.lastCheckY);
      stuck = moved < 1.5;
      next.stuckCheckMs = 0;
      next.lastCheckX = next.x;
      next.lastCheckY = next.y;
    }

    if (dist <= 3 || next.modeTimerMs <= 0 || stuck) {
      next.vx = 0;
      next.vy = 0;
      next.mode = 'idle';
      const r = nextRand(next.rngState);
      next.rngState = r.nextState;
      next.modeTimerMs =
        profile.pauseMinMs + Math.round(r.value * (profile.pauseMaxMs - profile.pauseMinMs));
      return { state: next, events };
    }

    const speed = profile.moveSpeedPx;
    next.vx = (dx / dist) * speed;
    next.vy = (dy / dist) * speed;
    next.facing = facingBetween(next.x, next.y, next.targetX, next.targetY);
    return { state: next, events };
  }

  // Idle ou Looking
  next.vx = 0;
  next.vy = 0;
  next.modeTimerMs -= deltaMs;
  if (next.modeTimerMs > 0) {
    return { state: next, events };
  }

  const rAction = nextRand(next.rngState);
  const rDetail = nextRand(rAction.nextState);
  const rAngle = nextRand(rDetail.nextState);
  const rDist = nextRand(rAngle.nextState);
  next.rngState = rDist.nextState;

  // Chance de soltar uma fala espontânea no ambiente
  if (next.barkCooldownMs <= 0 && !next.activeBubble && rDetail.value < 0.42) {
    events.requestBubbleKind = 'bark';
    next.barkCooldownMs = 15000 + Math.round(rDist.value * 12000);
  }

  if (profile.wanderRadiusPx >= 8 && rAction.value < 0.56) {
    const angle = rAngle.value * Math.PI * 2;
    const radius = 8 + rDist.value * Math.max(2, profile.wanderRadiusPx - 8);
    next.targetX = next.homeX + Math.cos(angle) * radius;
    next.targetY = next.homeY + Math.sin(angle) * radius * 0.75;
    next.mode = 'wandering';
    next.modeTimerMs = 3400;
    next.stuckCheckMs = 0;
    next.lastCheckX = next.x;
    next.lastCheckY = next.y;
    next.facing = facingBetween(next.x, next.y, next.targetX, next.targetY);
  } else {
    next.mode = 'looking';
    const faceIdx = Math.floor(rAngle.value * FACINGS.length) % FACINGS.length;
    next.facing = FACINGS[faceIdx] ?? next.defaultFacing;
    next.modeTimerMs = 1800 + Math.round(rDist.value * 2400);
  }

  return { state: next, events };
}

export interface AmbientContext {
  weather: WeatherType;
  minuteOfDay: number;
  zoneId: string;
  trust: number;
  activeEventIds: readonly string[];
}

export function pickContextualBark(
  npcId: string,
  catalog: AmbientLifeCatalog,
  ctx: AmbientContext,
  rollSeed: number,
): string | null {
  const list = catalog.barksByNpcId[npcId];
  if (!list || list.length === 0) return null;
  const slot = getTimeOfDaySlot(ctx.minuteOfDay);

  // Prioriza falas que casam com condições específicas (clima, evento, horário, zona)
  const matching = list.filter((b) => {
    if (b.weather && !b.weather.includes(ctx.weather)) return false;
    if (b.timeOfDay && !b.timeOfDay.includes(slot)) return false;
    if (b.minTrust !== undefined && ctx.trust < b.minTrust) return false;
    if (b.zoneId && b.zoneId !== ctx.zoneId) return false;
    if (b.eventId && !ctx.activeEventIds.includes(b.eventId)) return false;
    return true;
  });

  const pool = matching.length > 0 ? matching : list.filter((b) => !b.weather && !b.eventId && !b.zoneId);
  const finalPool = pool.length > 0 ? pool : list;

  // Dá leve preferência a falas específicas (com filtro) se houver
  const specific = finalPool.filter((b) => Boolean(b.weather || b.eventId || b.zoneId || b.timeOfDay));
  const chosenPool = specific.length > 0 && rollSeed % 3 !== 0 ? specific : finalPool;
  const idx = Math.abs(rollSeed) % chosenPool.length;
  return chosenPool[idx]?.textPtBr ?? null;
}

export function getAvailableTopicsForNpc(
  npcId: string,
  catalog: AmbientLifeCatalog,
  ctx: AmbientContext,
): NpcDialogueTopic[] {
  const list = catalog.topicsByNpcId[npcId];
  if (!list || list.length === 0) return [];
  const slot = getTimeOfDaySlot(ctx.minuteOfDay);

  return list
    .filter((t) => {
      if (t.minTrust !== undefined && ctx.trust < t.minTrust) return false;
      if (t.weather && !t.weather.includes(ctx.weather)) return false;
      if (t.timeOfDay && !t.timeOfDay.includes(slot)) return false;
      if (t.eventId && !ctx.activeEventIds.includes(t.eventId)) return false;
      return true;
    })
    .slice(0, 4);
}

export function pickAmbientPairForZone(
  zoneId: string,
  presentNpcIds: readonly string[],
  catalog: AmbientLifeCatalog,
  weather: WeatherType,
  rollSeed: number,
): NpcAmbientPair | null {
  const present = new Set(presentNpcIds);
  const candidates = catalog.ambientPairs.filter((pair) => {
    if (pair.zoneId !== zoneId) return false;
    if (!present.has(pair.npcA) || !present.has(pair.npcB)) return false;
    if (pair.weatherExclude?.includes(weather)) return false;
    return true;
  });
  if (candidates.length === 0) return null;
  return candidates[Math.abs(rollSeed) % candidates.length] ?? null;
}
