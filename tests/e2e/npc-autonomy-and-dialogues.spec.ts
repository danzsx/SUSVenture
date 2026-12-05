import { expect, test } from '@playwright/test';

test.describe('NPCs Vivos — Autonomia, Balões, Tópicos e Encontros Expandidos', () => {
  test('exibe balões espontâneos na UBS, tópicos interativos com Lúcia e encontro v2 com Seu Geraldo', async ({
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

    // 1. UBS de manhã: 6 NPCs juntos -> observa vida ambiental e balão espontâneo/dupla
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-npc-life');
      dbg.setTime(1, 8 * 60 + 20);
      dbg.setWeather('sunny');
      dbg.teleport('ubs-jardim-esperanca', 14.5, 10.5, 'up');
    });

    const anyBubble = page.locator('[data-testid^="npc-bubble-"]').first();
    await expect(anyBubble).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(260);
    await page.screenshot({ path: 'artifacts/npc-life/01-ubs-living-bubbles.png' });

    // 2. Conversa com Enfermeira Lúcia -> abre dialogue-box com tópicos interativos
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('ubs-jardim-esperanca', 10.5, 6.9, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('dialogue-box')).toBeVisible();
    await expect(page.getByTestId('dialogue-topics')).toBeVisible();

    const cafeTopic = page.getByTestId('dialogue-topic-lucia-cafe');
    await expect(cafeTopic).toBeVisible();
    await cafeTopic.click();
    await expect(page.getByTestId('dialogue-text')).toContainText('motor 2.0');
    await page.screenshot({ path: 'artifacts/npc-life/02-lucia-topics.png' });

    await page.getByTestId('dialogue-close').click();
    await expect(page.getByTestId('dialogue-box')).toBeHidden();

    // 3. Praça das Mangueiras -> primeiro encontro ramificado com Seu Geraldo (enc-seu-geraldo)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 10 * 60);
      dbg.teleport('praca-das-mangueiras', 10.5, 9.2, 'up');
    });
    await page.waitForTimeout(200);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('social-modal')).toBeVisible();
    await expect(page.getByTestId('social-modal')).toContainText('Seu Geraldo');
    await page.screenshot({ path: 'artifacts/npc-life/03-geraldo-encounter.png' });

    // Conclui o encontro escolhendo a 1ª opção em cada etapa
    for (let step = 0; step < 6; step += 1) {
      const isVisible = await page.getByTestId('social-modal').isVisible();
      if (!isVisible) break;
      const choiceBtn = page
        .locator('[data-testid^="dialogue-choice-"], [data-testid="social-finish-btn"]')
        .first();
      await choiceBtn.waitFor({ state: 'visible', timeout: 3000 });
      await choiceBtn.click();
      await page.waitForTimeout(320);
    }
    await expect(page.getByTestId('social-modal')).toBeHidden();

    const finalSnap = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(finalSnap.dialogueMemory['npc-seu-geraldo']?.flags).toContain('geraldo_intel_shared');
    expect(finalSnap.npcs['npc-seu-geraldo']?.talkedToday).toBe(true);
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
