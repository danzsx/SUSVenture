import { expect, test } from '@playwright/test';

test.describe('Fase 6 — Versão Beta (Vila do Córrego, Horta 3 Estágios, Parque das Flores, Maratona & Finais)', () => {
  test('percorre Atos III–IV, evolui Horta 0->3, interage no Parque das Flores, joga Maratona, vê Epílogo e salva v6', async ({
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

    // 1. Ato III (Dia 40) -> Banner da Crise Sanitária visível!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('beta-e2e-v6');
      dbg.setTime(40, 10 * 60);
    });
    await expect(page.getByTestId('hud-date')).toContainText('Ato III');
    await expect(page.getByTestId('hud-event-banner')).toContainText('CRISE SANITÁRIA');

    // 2. Vila do Córrego -> Evolui Horta Comunitária em 3 estágios (0 -> 1 -> 2 -> 3)!
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('vila-do-corrego', 18.5, 9.2, 'up');
    });
    await expect(page.getByTestId('zone-banner')).toContainText('Vila do Córrego');
    await page.waitForTimeout(150);

    for (let i = 0; i < 3; i += 1) {
      await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());
      await page.waitForTimeout(80);
    }

    const afterHorta = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterHorta.campaign.hortaStage).toBe(3);
    expect(afterHorta.flags.horta_completed).toBe(true);
    expect(afterHorta.arcadeRecords.unlockedCosmetics).toContain('mochila-estampada');

    // 3. Ato IV (Dia 60) -> Feira da Primavera + Conjunto Parque das Flores!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(60, 11 * 60);
      dbg.teleport('parque-das-flores', 12, 9.5, 'up');
    });
    await expect(page.getByTestId('hud-date')).toContainText('Ato IV');
    await expect(page.getByTestId('zone-banner')).toContainText('Parque das Flores');
    await page.waitForTimeout(150);

    // Interfone Bloco A
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());

    // Conversa (Sintonia do Papo) com Dona Cleusa no pátio
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('parque-das-flores', 19, 13.8, 'up');
    });
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());
    await expect(page.getByTestId('social-modal')).toBeVisible();
    await page.getByTestId('move-validate').click();
    await page.getByTestId('move-present_fact').click();
    await page.getByTestId('move-close_warmly').click();
    await page.getByTestId('social-finish-btn').click();

    // 4. Modo Arcade: equipa cosmético desbloqueado + joga Maratona de Mutirão
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.openArcadeHub());
    await expect(page.getByTestId('arcade-modal')).toBeVisible();
    await page.getByTestId('equip-cosmetic-mochila-estampada').click();
    await page.getByTestId('arcade-start-mutirao').click();
    await page.getByTestId('arcade-sync-finish').click();
    await expect(page.getByTestId('arcade-final-rank')).toBeVisible();
    await page.getByTestId('phase4-close').click();

    // 5. Abre Tablet e-SUS e aciona Avaliação Final do Estágio Probatório -> Epílogo Ramificado!
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.openTablet());
    await page.getByTestId('tablet-missions-btn').click();
    await expect(page.getByTestId('tablet-final-eval-btn')).toBeVisible();
    await page.getByTestId('tablet-final-eval-btn').click();
    await expect(page.getByTestId('ending-modal')).toBeVisible();
    await expect(page.getByTestId('ending-title')).toContainText('Final');
    await page.getByTestId('ending-continue-btn').click();
    await expect(page.getByTestId('ending-modal')).not.toBeVisible();

    // 6. Salva (Save v6) e recarrega validando persistência total!
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
    await page.reload();
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const reloaded = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(reloaded.campaign.hortaStage).toBe(3);
    expect(reloaded.campaign.postGameUnlocked).toBe(true);
    expect(reloaded.campaign.endingAchieved).not.toBe('none');
    expect(reloaded.arcadeRecords.equippedCosmetic).toBe('mochila-estampada');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
