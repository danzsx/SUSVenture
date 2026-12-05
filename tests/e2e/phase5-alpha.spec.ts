import { expect, test } from '@playwright/test';

test.describe('Fase 5 — Versão Alpha (Alto da Vista, Av. Brasilinha, Eventos & Missões Atos I–II)', () => {
  test('ativa Ato II + Onda de Boatos, resolve fake news com Jéssica, usa Av. Brasilinha e persiste save v5', async ({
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

    // 1. Avança para Dia 18 (Ato II) -> Onda de Boatos aparece no banner do HUD!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('alpha-e2e-v5');
      dbg.setTime(18, 9 * 60 + 30);
    });
    await expect(page.getByTestId('hud-date')).toContainText('Ato II');
    await expect(page.getByTestId('hud-event-banner')).toBeVisible();
    await expect(page.getByTestId('hud-event-banner')).toContainText('ONDA DE BOATOS');

    // 2. Sobe para o Alto da Vista e vence Sintonia do Papo da Jéssica (com Folheto na mochila!)
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('alto-da-vista', 16, 9, 'up');
    });
    await expect(page.getByTestId('zone-banner')).toContainText('Alto da Vista');
    await page.waitForTimeout(150);

    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());
    await expect(page.getByTestId('social-modal')).toBeVisible();
    await page.getByTestId('move-validate').click();
    await page.getByTestId('move-present_fact').click();
    await page.getByTestId('move-close_warmly').click();
    await page.getByTestId('social-finish-btn').click();
    await expect(page.getByTestId('social-modal')).not.toBeVisible();

    // Onda de Boatos desarmada! Banner some e missões q-act2-01 e q-act2-02 concluídas
    await expect(page.getByTestId('hud-event-banner')).not.toBeVisible();
    const afterJessica = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterJessica.flags.fake_news_resolved).toBe(true);
    expect(afterJessica.campaign.completedQuestIds).toContain('q-act2-01');
    expect(afterJessica.campaign.completedQuestIds).toContain('q-act2-02');

    // 3. Vai à Av. Brasilinha (conclui q-act2-03 com +R$ 35), compra Pastel do Bigode (-R$ 14) e assiste aula no Campus Noturno
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('av-brasilinha', 26, 9.2, 'up');
    });
    await expect(page.getByTestId('zone-banner')).toContainText('Avenida Brasilinha');
    await page.waitForTimeout(150);
    const afterArrival = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterArrival.campaign.completedQuestIds).toContain('q-act2-03');
    const moneyBeforePastel = afterArrival.player.money;
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());

    const afterPastel = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterPastel.player.money).toBe(moneyBeforePastel - 14);

    // Aula Noturna no Campus Serra Clara
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('av-brasilinha', 37.5, 9.2, 'up');
    });
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());

    // 4. Confere Missões e Alertas no Tablet e-SUS
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.openTablet());
    await page.getByTestId('tablet-missions-btn').click();
    await expect(page.getByTestId('tablet-campaign-section')).toBeVisible();
    await expect(page.getByTestId('tablet-quest-q-act2-02')).toContainText('Concluída');
    await expect(page.getByTestId('tablet-quest-q-act2-03')).toContainText('Concluída');
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.closeModals());

    // 5. Salva e recarrega (Save v5)
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
    await page.reload();
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const reloaded = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(reloaded.flags.fake_news_resolved).toBe(true);
    expect(reloaded.campaign.visitedZones).toContain('alto-da-vista');
    expect(reloaded.campaign.visitedZones).toContain('av-brasilinha');
    expect(reloaded.campaign.completedQuestIds).toContain('q-act2-02');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
