import { expect, test } from '@playwright/test';

test.describe('Fase 1 — Fluxo Base (UBS -> Rua das Acácias -> Lúcia -> Save)', () => {
  test('carrega sem erros, movimenta Alex, conversa com Lúcia, atravessa portal e persiste save', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');

    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-phase1');
      dbg.setTime(1, 8 * 60 + 15);
      dbg.setWeather('sunny');
      dbg.teleport('ubs-jardim-esperanca', 14.5, 11.5, 'up');
    });

    await expect(page.getByTestId('zone-banner')).toHaveText('UBS Jardim Esperança');
    await expect(page.getByTestId('hud-clock')).toHaveText('08:15');

    const beforeY = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.tileY);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(350);
    await page.keyboard.up('KeyW');
    const afterY = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.tileY);
    expect(afterY).toBeLessThan(beforeY);

    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('ubs-jardim-esperanca', 10.5, 6.9, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('dialogue-box')).toBeVisible();
    await expect(page.getByTestId('dialogue-name')).toHaveText('Enfermeira Lúcia');
    await page.getByTestId('dialogue-close').click();
    await expect(page.getByTestId('dialogue-box')).toBeHidden();

    await page.getByTestId('quick-sunscreen').click();
    await expect(page.getByTestId('hud-sunscreen')).toBeVisible();

    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('ubs-jardim-esperanca', 14.5, 14.9, 'down');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('zone-banner')).toHaveText('Rua das Acácias — Jardim Esperança');

    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
    await page.reload();
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const reloaded = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(reloaded.player.zoneId).toBe('rua-das-acacias');
    expect(reloaded.npcs['npc-lucia']?.trust).toBe(2);
    expect(reloaded.player.sunscreenMinutesLeft).toBeGreaterThan(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
