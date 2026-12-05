import { expect, test } from '@playwright/test';

test.describe('Fase 3 — Vertical Slice E2E (Rota + Detetive e-SUS + Praça + Padaria + Som)', () => {
  test('planeja rota no mural da UBS, audita prontuários, fecha Rota Otimizada e visita Praça + Padaria do Seu Zeca', async ({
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

    // 1. UBS completa: planeja Rota no Mural (Casa 14 -> Casa 18)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-phase3-vs');
      dbg.setTime(1, 8 * 60 + 20);
      dbg.setWeather('sunny');
      dbg.teleport('ubs-jardim-esperanca', 19, 4.5, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('route-modal')).toBeVisible();
    await page.getByTestId('route-stop-house-acacias-14').click();
    await page.getByTestId('route-stop-house-acacias-18').click();
    await page.getByTestId('route-save-btn').click();
    await expect(page.getByTestId('hud-route')).toContainText('0/2');

    // 2. Casa 14: abre Detetive do e-SUS na mesa de prontuário e carimba com perfeição
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('int-house-acacias-14', 13.5, 9.2, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('chart-modal')).toBeVisible();
    await page.getByTestId('chart-flag-nair_meds').click();
    await page.getByTestId('chart-flag-nair_bp_check').click();
    await page.getByTestId('chart-referral-check').check();
    await page.getByTestId('chart-submit-btn').click();

    // 3. Casa 18: audita prontuário e conclui a Rota Otimizada!
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('int-house-acacias-18', 13.5, 9.2, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('chart-modal')).toBeVisible();
    await page.getByTestId('chart-flag-antonio_phone').click();
    await page.getByTestId('chart-flag-antonio_social').click();
    await page.getByTestId('chart-submit-btn').click();
    await expect(page.getByTestId('hud-route')).toContainText('Rota Otimizada');

    // 4. Praça das Mangueiras: conversa com Seu Geraldo no dominó
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 14 * 60);
      dbg.teleport('praca-das-mangueiras', 10.5, 9.4, 'up');
    });
    await expect(page.getByTestId('zone-banner')).toHaveText('Praça das Mangueiras');
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('dialogue-box')).toBeVisible();
    await expect(page.getByTestId('dialogue-name')).toHaveText('Seu Geraldo');
    await page.getByTestId('dialogue-close').click();

    // 5. Padaria do Seu Zeca: compra Pão de Queijo + Pingado (R$ 12)
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('padaria-seu-zeca', 6, 7.3, 'up');
    });
    await expect(page.getByTestId('zone-banner')).toHaveText('Padaria do Seu Zeca');
    const moneyBefore = await page.evaluate(
      () => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.money,
    );
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    const moneyAfter = await page.evaluate(
      () => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.money,
    );
    expect(moneyAfter).toBe(moneyBefore - 12);

    // 6. Toggle de áudio no HUD
    await page.getByTestId('hud-menu').click();
    await page.getByTestId('hud-audio-toggle').click();
    await expect(page.getByTestId('hud-audio-toggle')).toHaveText('Som desligado');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
