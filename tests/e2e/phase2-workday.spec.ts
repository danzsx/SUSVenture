import { expect, test } from '@playwright/test';

test.describe('Fase 2 — Expediente Completo Determinístico (SV-012)', () => {
  test('joga ciclo completo: Kitnet -> UBS/Mochila -> Casa 14 (Sintonia + Caça ao Foco) -> Brutus -> Sync UBS -> Dormir Dia 2 + Save', async ({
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

    // 1. Acorda na Kitnet do Alex (07:15)
    await expect(page.getByTestId('zone-banner')).toHaveText('Kitnet do Alex');

    // 2. Vai à UBS, abre Mochila Tática 4x3, adiciona Capa de Chuva e reabastece
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-phase2-workday');
      dbg.setTime(1, 8 * 60 + 15);
      dbg.setWeather('sunny');
      dbg.teleport('ubs-jardim-esperanca', 21, 10, 'up');
    });
    await expect(page.getByTestId('zone-banner')).toHaveText('UBS Jardim Esperança');

    await page.getByTestId('quick-backpack').click();
    await expect(page.getByTestId('backpack-modal')).toBeVisible();
    await page.locator('[data-add-item="capa-chuva"]').click();
    await page.getByTestId('bp-refill').click();
    await page.getByTestId('modal-close').click();
    await expect(page.getByTestId('backpack-modal')).toBeHidden();

    // 3. Vai para Casa 14 (Dona Nair) e completa a primeira visita na nova interface inferior
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('int-house-acacias-14', 7.5, 7.6, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('social-modal')).toBeVisible();
    await expect(page.getByTestId('social-speaker')).toHaveText('Dona Nair');

    await page.getByTestId('dialogue-choice-v1_open_warm').click();
    await page.getByTestId('dialogue-choice-v1_coffee_who_reads').click();
    await page.getByTestId('dialogue-choice-v1_priv_clarify_and_pace').click();
    await page.getByTestId('dialogue-choice-v1_openup_show_leaflet').click();
    await expect(page.getByTestId('social-result')).toContainText('quintal');
    await page.getByTestId('social-finish-btn').click();
    await expect(page.getByTestId('social-modal')).toBeHidden();

    // 4. Entra no Quintal da Casa 14 e completa Caça ao Foco (3/3 perfeito!)
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('yard-acacias-14', 4.5, 7.2, 'up');
    });
    await expect(page.getByTestId('yard-banner')).toBeVisible();
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('yard-action-modal')).toBeVisible();
    await page.getByTestId('yard-act-flip').click();

    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('yard-acacias-14', 9.5, 6.2, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await page.getByTestId('yard-act-flip').click();

    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('yard-acacias-14', 14.5, 7.2, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await page.getByTestId('yard-act-larvicide').click();

    await expect(page.getByTestId('yard-banner')).toContainText('concluída (3/3)');

    // 5. Acalma Brutus com Petisco na Rua das Acácias
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 57.5, 11.4, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    const afterBrutus = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterBrutus.daily.brutusBefriendedToday).toBe(true);

    // 6. Volta à UBS, abre Tablet e-SUS e sincroniza produção
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('ubs-jardim-esperanca', 20, 10, 'up');
    });
    await page.getByTestId('quick-tablet').click();
    await expect(page.getByTestId('tablet-modal')).toBeVisible();
    await page.getByTestId('tablet-sync-btn').click();
    await page.getByTestId('modal-close').click();

    const syncedState = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(syncedState.daily.recordsSynced).toBe(1);
    expect(syncedState.daily.probationScore).toBeGreaterThan(0);

    // 7. Volta à Kitnet, dorme na cama -> Resumo do Dia -> Dia 2 -> recarrega página e valida persistência
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('kitnet-alex', 4.4, 5.2, 'left');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('day-summary-modal')).toBeVisible();
    await page.getByTestId('day-summary-continue').click();
    await expect(page.getByTestId('day-summary-modal')).toBeHidden();

    await page.reload();

    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const day2 = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(day2.clock.day).toBe(2);
    expect(day2.daily.probationScore).toBeGreaterThan(0);
    expect(day2.player.zoneId).toBe('kitnet-alex');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
