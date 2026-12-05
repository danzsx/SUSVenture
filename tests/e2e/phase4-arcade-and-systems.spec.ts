import { expect, test } from '@playwright/test';

test.describe('Fase 4 — Sistemas Centrais & Modo Arcade Plantão Turbo (SV-019..022)', () => {
  test('estuda p/ faculdade, compra Mochila 5x3, joga Ritmo da Praça e completa run Arcade com recorde salvo', async ({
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

    // 1. Faculdade & Loja: estuda Olho Clínico e compra Mochila Ergonômica 5x3!
    await page.getByTestId('hud-menu').click();
    await page.getByTestId('hud-life-btn').click();
    await expect(page.getByTestId('study-shop-modal')).toBeVisible();
    await page.getByTestId('study-clinicalEye').click();
    await page.getByTestId('buy-mochila-5x3').click();
    await page.getByTestId('phase4-close').click();

    const afterShop = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterShop.player.attributes.clinicalEye).toBe(2);
    expect(afterShop.backpack.cols).toBe(5);
    expect(afterShop.economy.ownedEquipment).toContain('mochila-5x3');

    // 2. Praça das Mangueiras: inicia Ritmo da Praça no Coreto, atende fila e encerra
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 14 * 60);
      dbg.teleport('praca-das-mangueiras', 17.5, 13.4, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('plaza-modal')).toBeVisible();
    await page.getByTestId('plaza-end-early').click();
    await page.getByTestId('plaza-finish-btn').click();

    const afterPlaza = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterPlaza.gossipLog.length).toBeGreaterThanOrEqual(1);

    // 3. Modo Arcade — Plantão Turbo (Expediente Relâmpago completo + gravação de recorde!)
    await page.getByTestId('hud-menu').click();
    await page.getByTestId('hud-arcade-btn').click();
    await expect(page.getByTestId('arcade-modal')).toBeVisible();
    await page.getByTestId('arcade-start-lightning').click();

    // Executa 2 demandas em precisão e encerra o turno
    const focusButtons = page.locator('[data-arc-approach="focused"]');
    await focusButtons.first().click();
    await focusButtons.first().click();
    await page.getByTestId('arcade-sync-finish').click();

    await expect(page.getByTestId('arcade-final-rank')).toBeVisible();
    const scoreText = await page.getByTestId('arcade-final-score').textContent();
    expect(scoreText).toContain('pts');

    await page.getByTestId('phase4-close').click();
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
    await page.reload();
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const reloaded = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(reloaded.arcadeRecords.runsCompleted).toBeGreaterThanOrEqual(1);
    expect(reloaded.arcadeRecords.bestScore).toBeGreaterThan(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
