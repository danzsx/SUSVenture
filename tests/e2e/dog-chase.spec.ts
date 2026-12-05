import { expect, test } from '@playwright/test';

test.describe('Brutus — Radar, Perseguição e Perda de Energia', () => {
  test('Brutus corre atrás do Alex ao entrar no radar e Alex perde energia', async ({ page }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    // Posiciona Alex na calçada da Rua das Acácias, logo à esquerda do radar do Brutus
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-brutus-chase');
      dbg.setTime(1, 10 * 60);
      dbg.setWeather('sunny');
      dbg.setPlayerStats({ stamina: 95 });
      dbg.teleport('rua-das-acacias', 54.5, 10.6, 'right');
    });
    await page.waitForTimeout(150);

    const beforeDog = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getDogStatus());
    expect(beforeDog).not.toBeNull();
    expect(beforeDog!.mode).toBe('idle');
    const staminaBefore = await page.evaluate(
      () => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.stamina,
    );

    // Caminha para a direita (sem Shift!) entrando no radar do Brutus
    await page.keyboard.down('KeyD');
    await page.waitForFunction(() => {
      const dog = window.__SUSVENTURE_DEBUG__?.getDogStatus();
      return Boolean(dog && (dog.mode === 'alert' || dog.mode === 'chasing'));
    });
    await page.keyboard.up('KeyD');

    // Agora foge andando para a esquerda enquanto Brutus corre atrás do Alex
    await page.keyboard.down('KeyA');
    await page.waitForFunction(() => {
      const dog = window.__SUSVENTURE_DEBUG__?.getDogStatus();
      return Boolean(dog && dog.mode === 'chasing' && dog.x < dog.homeX - 8);
    });

    // Deixa Brutus perseguir por ~900ms para confirmar deslocamento real e perda de energia
    await page.waitForTimeout(900);
    await page.keyboard.up('KeyA');

    const duringChase = await page.evaluate(() => ({
      dog: window.__SUSVENTURE_DEBUG__!.getDogStatus(),
      state: window.__SUSVENTURE_DEBUG__!.getStateSnapshot(),
    }));

    expect(duringChase.dog).not.toBeNull();
    // Brutus saiu do posto inicial para correr atrás do Alex
    expect(Math.hypot(duringChase.dog!.x - duringChase.dog!.homeX, duringChase.dog!.y - duringChase.dog!.homeY)).toBeGreaterThan(
      12,
    );
    // Alex perdeu energia significativamente (tanto no estado quanto no HUD)
    expect(duringChase.state.player.stamina).toBeLessThan(staminaBefore - 3);
    const hudStaminaText = await page.getByTestId('val-stamina').textContent();
    expect(Number(hudStaminaText)).toBeLessThan(Math.round(staminaBefore) - 2);

    // Dando petisco pelo atalho [5], Brutus se acalma e volta para casa sem drenar energia
    await page.keyboard.press('Digit5');
    await page.waitForFunction(() => {
      const s = window.__SUSVENTURE_DEBUG__?.getStateSnapshot();
      return Boolean(s?.daily.brutusBefriendedToday);
    });
    const calmedDog = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getDogStatus());
    expect(calmedDog?.mode === 'returning' || calmedDog?.mode === 'idle').toBe(true);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
