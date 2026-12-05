import { describe, expect, it } from 'vitest';
import { GameSimulation } from '@core/simulation';
import { createInitialGameState } from '@core/state/game-state';
import {
  createGuardDogState,
  DEFAULT_GUARD_DOG_CONFIG,
  isPointInDogRadar,
  stepGuardDog,
} from '@core/world/guard-dog';

describe('GuardDog — Radar, Perseguição e Perda de Energia', () => {
  it('detecta corretamente quando Alex está dentro ou fora da elipse do radar', () => {
    const cx = 928;
    const cy = 172;
    const { radarRx, radarRy } = DEFAULT_GUARD_DOG_CONFIG;

    expect(isPointInDogRadar(cx, cy, cx, cy, radarRx, radarRy)).toBe(true);
    expect(isPointInDogRadar(cx + radarRx - 1, cy, cx, cy, radarRx, radarRy)).toBe(true);
    expect(isPointInDogRadar(cx, cy + radarRy - 1, cx, cy, radarRx, radarRy)).toBe(true);
    expect(isPointInDogRadar(cx + radarRx + 4, cy, cx, cy, radarRx, radarRy)).toBe(false);
    expect(isPointInDogRadar(cx, cy + radarRy + 4, cx, cy, radarRx, radarRy)).toBe(false);
  });

  it('entra em alerta e persegue Alex quando ele entra no radar, drenando energia', () => {
    let dog = createGuardDogState(928, 172);

    // Fora do radar: permanece parado
    const idleStep = stepGuardDog(dog, {
      deltaMs: 100,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 840,
      playerY: 220,
      befriended: false,
      paused: false,
    });
    expect(idleStep.state.mode).toBe('idle');
    expect(idleStep.events.alerted).toBe(false);
    expect(idleStep.events.staminaDrain).toBe(0);
    dog = idleStep.state;

    // Entra no radar à esquerda: dispara alerta e latido
    const alertStep = stepGuardDog(dog, {
      deltaMs: 50,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 902,
      playerY: 180,
      befriended: false,
      paused: false,
    });
    expect(alertStep.state.mode).toBe('alert');
    expect(alertStep.events.alerted).toBe(true);
    expect(alertStep.state.facingRight).toBe(false);
    dog = alertStep.state;

    // Conclui telegrafia de alerta -> entra em perseguição
    const toChase = stepGuardDog(dog, {
      deltaMs: DEFAULT_GUARD_DOG_CONFIG.alertDurationMs,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 896,
      playerY: 182,
      befriended: false,
      paused: false,
    });
    expect(toChase.state.mode).toBe('chasing');
    dog = toChase.state;

    // Durante a perseguição: corre na direção do Alex e gera dreno de energia
    const chaseStep = stepGuardDog(dog, {
      deltaMs: 200,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 890,
      playerY: 184,
      befriended: false,
      paused: false,
    });
    expect(chaseStep.state.mode).toBe('chasing');
    expect(chaseStep.state.vx).toBeLessThan(0);
    expect(chaseStep.state.vy).toBeGreaterThan(0);
    expect(Math.hypot(chaseStep.state.vx, chaseStep.state.vy)).toBeCloseTo(
      DEFAULT_GUARD_DOG_CONFIG.chaseSpeed,
      1,
    );
    expect(chaseStep.events.staminaDrain).toBeGreaterThan(0);
  });

  it('alcança Alex dentro do catchRadius e entra em cooldown, drenando energia na simulação', () => {
    const sim = new GameSimulation(createInitialGameState('dog-catch-test', [], []));
    const staminaBefore = sim.getState().player.stamina;

    let dog = createGuardDogState(928, 172);
    dog = stepGuardDog(dog, {
      deltaMs: 50,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 918,
      playerY: 176,
      befriended: false,
      paused: false,
    }).state;
    dog = stepGuardDog(dog, {
      deltaMs: DEFAULT_GUARD_DOG_CONFIG.alertDurationMs,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 918,
      playerY: 176,
      befriended: false,
      paused: false,
    }).state;

    const catchRes = stepGuardDog(dog, {
      deltaMs: 100,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 918,
      playerY: 176,
      befriended: false,
      paused: false,
    });
    expect(catchRes.events.caughtPlayer).toBe(true);
    expect(catchRes.state.mode).toBe('cooldown');

    sim.drainStaminaFromChase(catchRes.events.staminaDrain);
    sim.triggerBrutusScare();
    expect(sim.getState().player.stamina).toBeLessThan(staminaBefore - 7);
  });

  it('desiste e retorna ao posto se Alex fugir além do leashRadius', () => {
    const dog = createGuardDogState(928, 172);
    dog.mode = 'chasing';
    dog.x = 928 - DEFAULT_GUARD_DOG_CONFIG.leashRadius - 10;
    dog.y = 172;

    const giveUp = stepGuardDog(dog, {
      deltaMs: 100,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 700,
      playerY: 172,
      befriended: false,
      paused: false,
    });
    expect(giveUp.state.mode).toBe('returning');
    expect(giveUp.state.vx).toBeGreaterThan(0);
    expect(giveUp.state.facingRight).toBe(true);

    const arrived = stepGuardDog(giveUp.state, {
      deltaMs: 100,
      dogX: 927,
      dogY: 172,
      playerX: 700,
      playerY: 172,
      befriended: false,
      paused: false,
    });
    expect(arrived.state.mode).toBe('idle');
    expect(arrived.state.x).toBe(928);
    expect(arrived.state.y).toBe(172);
  });

  it('acalma imediatamente e volta ao posto quando recebe petisco (befriended)', () => {
    const dog = createGuardDogState(928, 172);
    dog.mode = 'chasing';
    dog.x = 890;
    dog.y = 180;

    const calmed = stepGuardDog(dog, {
      deltaMs: 100,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 880,
      playerY: 180,
      befriended: true,
      paused: false,
    });
    expect(calmed.state.mode).toBe('returning');
    expect(calmed.events.staminaDrain).toBe(0);
    expect(calmed.events.caughtPlayer).toBe(false);
    expect(calmed.state.vx).toBeGreaterThan(0);
  });

  it('congela movimento e dreno quando o jogo está pausado', () => {
    const dog = createGuardDogState(928, 172);
    dog.mode = 'chasing';
    const paused = stepGuardDog(dog, {
      deltaMs: 250,
      dogX: dog.x,
      dogY: dog.y,
      playerX: 910,
      playerY: 172,
      befriended: false,
      paused: true,
    });
    expect(paused.state.vx).toBe(0);
    expect(paused.state.vy).toBe(0);
    expect(paused.events.staminaDrain).toBe(0);
    expect(paused.events.caughtPlayer).toBe(false);
  });
});
