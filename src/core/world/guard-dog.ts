export type GuardDogMode = 'idle' | 'alert' | 'chasing' | 'cooldown' | 'returning';

export interface GuardDogConfig {
  /** Semi-eixo horizontal (px) do radar elíptico no chão. */
  radarRx: number;
  /** Semi-eixo vertical (px) do radar elíptico no chão. */
  radarRy: number;
  /** Velocidade de perseguição em px/s (mais rápida que caminhada do Alex, alcançável se não correr). */
  chaseSpeed: number;
  /** Velocidade de retorno ao posto em px/s. */
  returnSpeed: number;
  /** Distância em px para alcançar/encostar no Alex e aplicar susto + perda de energia. */
  catchRadius: number;
  /** Distância máxima em px a partir do ponto inicial antes de desistir da perseguição. */
  leashRadius: number;
  /** Breve telegrafia de latido/alerta antes da disparada (ms). */
  alertDurationMs: number;
  /** Duração máxima contínua de uma perseguição (ms). */
  maxChaseDurationMs: number;
  /** Pausa após alcançar o Alex antes de voltar ou perseguir novamente (ms). */
  biteCooldownMs: number;
  /** Perda contínua de fôlego/energia do Alex por segundo enquanto perseguido. */
  chaseStaminaDrainPerSec: number;
}

export const DEFAULT_GUARD_DOG_CONFIG: Readonly<GuardDogConfig> = {
  radarRx: 34,
  radarRy: 24,
  chaseSpeed: 88,
  returnSpeed: 62,
  catchRadius: 15,
  leashRadius: 150,
  alertDurationMs: 180,
  maxChaseDurationMs: 5500,
  biteCooldownMs: 1400,
  chaseStaminaDrainPerSec: 4.5,
};

export interface GuardDogState {
  mode: GuardDogMode;
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingRight: boolean;
  modeTimerMs: number;
  chaseElapsedMs: number;
  cooldownRemainingMs: number;
  inRadar: boolean;
}

export interface GuardDogStepInput {
  deltaMs: number;
  dogX: number;
  dogY: number;
  playerX: number;
  playerY: number;
  befriended: boolean;
  paused: boolean;
}

export interface GuardDogStepEvents {
  alerted: boolean;
  caughtPlayer: boolean;
  staminaDrain: number;
}

export interface GuardDogStepResult {
  state: GuardDogState;
  events: GuardDogStepEvents;
}

export function createGuardDogState(homeX: number, homeY: number): GuardDogState {
  return {
    mode: 'idle',
    homeX,
    homeY,
    x: homeX,
    y: homeY,
    vx: 0,
    vy: 0,
    facingRight: false,
    modeTimerMs: 0,
    chaseElapsedMs: 0,
    cooldownRemainingMs: 0,
    inRadar: false,
  };
}

export function isPointInDogRadar(
  playerX: number,
  playerY: number,
  centerX: number,
  centerY: number,
  radarRx: number,
  radarRy: number,
): boolean {
  if (radarRx <= 0 || radarRy <= 0) return false;
  const nx = (playerX - centerX) / radarRx;
  const ny = (playerY - centerY) / radarRy;
  return nx * nx + ny * ny <= 1;
}

export function stepGuardDog(
  prev: GuardDogState,
  input: GuardDogStepInput,
  config: GuardDogConfig = DEFAULT_GUARD_DOG_CONFIG,
): GuardDogStepResult {
  const deltaMs = Math.max(0, input.deltaMs);
  const next: GuardDogState = {
    ...prev,
    x: input.dogX,
    y: input.dogY,
  };
  const events: GuardDogStepEvents = {
    alerted: false,
    caughtPlayer: false,
    staminaDrain: 0,
  };

  const inRadar =
    !input.befriended &&
    isPointInDogRadar(input.playerX, input.playerY, next.x, next.y, config.radarRx, config.radarRy);
  next.inRadar = inRadar;

  if (input.paused || deltaMs === 0) {
    next.vx = 0;
    next.vy = 0;
    return { state: next, events };
  }

  if (next.cooldownRemainingMs > 0) {
    next.cooldownRemainingMs = Math.max(0, next.cooldownRemainingMs - deltaMs);
  }

  if (input.befriended) {
    next.chaseElapsedMs = 0;
    return moveTowardHome(next, events, config.returnSpeed);
  }

  const dxPlayer = input.playerX - next.x;
  const dyPlayer = input.playerY - next.y;
  const distToPlayer = Math.hypot(dxPlayer, dyPlayer);
  const distFromHome = Math.hypot(next.x - next.homeX, next.y - next.homeY);

  if (next.mode === 'idle') {
    next.vx = 0;
    next.vy = 0;
    next.chaseElapsedMs = 0;
    if (inRadar && next.cooldownRemainingMs <= 0) {
      next.mode = 'alert';
      next.modeTimerMs = config.alertDurationMs;
      next.facingRight = dxPlayer > 0;
      events.alerted = true;
    }
    return { state: next, events };
  }

  if (next.mode === 'alert') {
    next.vx = 0;
    next.vy = 0;
    next.facingRight = dxPlayer > 0;
    next.modeTimerMs = Math.max(0, next.modeTimerMs - deltaMs);
    if (next.modeTimerMs <= 0) {
      next.mode = 'chasing';
      next.chaseElapsedMs = 0;
    }
    return { state: next, events };
  }

  if (next.mode === 'chasing') {
    next.chaseElapsedMs += deltaMs;
    next.facingRight = dxPlayer > 0;
    events.staminaDrain = (config.chaseStaminaDrainPerSec * deltaMs) / 1000;

    if (distToPlayer <= config.catchRadius) {
      next.mode = 'cooldown';
      next.modeTimerMs = config.biteCooldownMs;
      next.cooldownRemainingMs = config.biteCooldownMs;
      next.vx = 0;
      next.vy = 0;
      events.caughtPlayer = true;
      return { state: next, events };
    }

    if (distFromHome > config.leashRadius || next.chaseElapsedMs >= config.maxChaseDurationMs) {
      next.mode = 'returning';
      next.modeTimerMs = 0;
      next.chaseElapsedMs = 0;
      return moveTowardHome(next, events, config.returnSpeed);
    }

    if (distToPlayer > 0.001) {
      next.vx = (dxPlayer / distToPlayer) * config.chaseSpeed;
      next.vy = (dyPlayer / distToPlayer) * config.chaseSpeed;
    } else {
      next.vx = 0;
      next.vy = 0;
    }
    return { state: next, events };
  }

  if (next.mode === 'cooldown') {
    next.vx = 0;
    next.vy = 0;
    next.facingRight = dxPlayer > 0;
    next.modeTimerMs = Math.max(0, next.modeTimerMs - deltaMs);
    if (next.modeTimerMs <= 0) {
      if (inRadar && distFromHome <= config.leashRadius) {
        next.mode = 'chasing';
        next.chaseElapsedMs = 0;
      } else {
        next.mode = 'returning';
        next.chaseElapsedMs = 0;
      }
    }
    return { state: next, events };
  }

  // mode === 'returning'
  if (inRadar && next.cooldownRemainingMs <= 0) {
    next.mode = 'alert';
    next.modeTimerMs = config.alertDurationMs;
    next.vx = 0;
    next.vy = 0;
    next.facingRight = dxPlayer > 0;
    events.alerted = true;
    return { state: next, events };
  }

  return moveTowardHome(next, events, config.returnSpeed);
}

function moveTowardHome(
  state: GuardDogState,
  events: GuardDogStepEvents,
  returnSpeed: number,
): GuardDogStepResult {
  const dxHome = state.homeX - state.x;
  const dyHome = state.homeY - state.y;
  const distHome = Math.hypot(dxHome, dyHome);

  if (distHome <= 3) {
    state.mode = 'idle';
    state.x = state.homeX;
    state.y = state.homeY;
    state.vx = 0;
    state.vy = 0;
    state.facingRight = false;
    state.modeTimerMs = 0;
    return { state, events };
  }

  state.mode = 'returning';
  state.vx = (dxHome / distHome) * returnSpeed;
  state.vy = (dyHome / distHome) * returnSpeed;
  state.facingRight = dxHome > 0;
  return { state, events };
}
