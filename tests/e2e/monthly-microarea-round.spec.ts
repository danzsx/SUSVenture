import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const OUT_DIR = join(process.cwd(), 'artifacts', 'monthly-microarea');

test.describe('Visitas Mensais (16 dias) & Volta na Microárea (E2E)', () => {
  test.beforeAll(() => {
    mkdirSync(OUT_DIR, { recursive: true });
  });

  test('impede repetir visita em curto intervalo, exige dar a volta na microárea e libera novo ciclo mensal no Dia 17', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const prompt = page.getByTestId('interact-prompt');
    const dialog = page.getByTestId('social-modal');

    // 1. Dia 1: bate palmas na Casa 14, conquista confiança, entra e conclui visita com Dona Nair
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-monthly-microarea');
      dbg.setTime(1, 9 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('rua-das-acacias', 29, 10.4, 'up');
    });
    await expect(prompt).toContainText('Bater palmas');
    await page.keyboard.press('KeyE');
    await page.getByTestId('dialogue-choice-nair_gate_polite_intro').click();
    await page.getByTestId('dialogue-choice-nair_gate_respect_home').click();
    await page.getByTestId('social-finish-btn').click();
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('int-house-acacias-14');

    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('int-house-acacias-14', 7.5, 7.6, 'up');
    });
    await expect(prompt).toContainText('Conversar com Dona Nair');
    await page.keyboard.press('KeyE');
    await page.getByTestId('dialogue-choice-v1_open_warm').click();
    await page.getByTestId('dialogue-choice-v1_coffee_who_reads').click();
    await page.getByTestId('dialogue-choice-v1_priv_clarify_and_pace').click();
    await page.getByTestId('dialogue-choice-v1_openup_practical_no_lecture').click();
    await page.getByTestId('social-finish-btn').click();
    await expect(dialog).toBeHidden();

    // 2. Dia 2: tenta voltar à Casa 14 -> bloqueado porque precisa dar a volta na microárea!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.sleepToNextDay();
      dbg.setTime(2, 9 * 60 + 30);
      dbg.teleport('rua-das-acacias', 29, 10.4, 'up');
    });
    await expect(prompt).toContainText('complete a microárea');
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(OUT_DIR, '01-portao-bloqueado-microarea.png') });

    await page.keyboard.press('KeyE');
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('hud-toast')).toContainText('volta da microárea');
    expect(
      await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('rua-das-acacias');

    // 3. Abre Tablet e-SUS: mostra Giro 1/12, status em dia da Casa 14 e bloqueia Casa 14 na Rota
    await page.keyboard.press('Tab');
    await expect(page.getByTestId('tablet-round-progress')).toHaveText('1/12');
    await expect(page.getByTestId('tablet-visit-cooldown')).toContainText('Dia 17');
    await page.waitForTimeout(200);
    await page.screenshot({ path: join(OUT_DIR, '02-tablet-giro-microarea.png') });
    await page.getByTestId('tablet-route-btn').click();
    await expect(page.getByTestId('route-stop-house-acacias-14')).toBeDisabled();
    await expect(page.getByTestId('route-stop-house-acacias-18')).toBeEnabled();
    await page.keyboard.press('Escape');

    // 4. Dá a volta completa na microárea visitando as outras 11 residências -> conclui Volta #1!
    for (const [houseMap, moves] of [
      ['int-house-acacias-18', ['redirect', 'validate', 'close_warmly']],
      ['int-house-acacias-20', ['validate', 'present_fact', 'close_warmly']],
      ['int-house-acacias-22', ['validate', 'present_fact', 'close_warmly']],
    ] as const) {
      await page.evaluate((mapId) => {
        window.__SUSVENTURE_DEBUG__!.teleport(mapId, 7.5, 7.6, 'up');
      }, houseMap);
      await page.waitForTimeout(120);
      await page.keyboard.press('KeyE');
      await expect(dialog).toBeVisible();
      for (const move of moves) {
        await page.getByTestId(`move-${move}`).click();
      }
      await page.getByTestId('social-finish-btn').click();
      await expect(dialog).toBeHidden();
    }
    for (const [houseMap, choices] of [
      ['int-house-ipe-06', ['dona-marli_v_open_warm', 'dona-marli_v_deep_good']],
      ['int-house-ipe-10', ['seu-benedito_v_open_warm', 'seu-benedito_v_deep_good']],
      ['int-house-ipe-15', ['tatiane_v_open_warm', 'tatiane_v_deep_good']],
      ['int-house-ipe-19', ['seu-oswaldo_v_open_warm', 'seu-oswaldo_v_deep_good']],
      ['int-house-saobento-05', ['dona-ivete_v_open_warm', 'dona-ivete_v_deep_good']],
      ['int-house-saobento-11', ['rogerio_v_open_warm', 'rogerio_v_deep_good']],
      ['int-house-saobento-17', ['dona-sonia_v_open_warm', 'dona-sonia_v_deep_good']],
      ['int-house-saobento-23', ['renata_v_open_warm', 'renata_v_deep_good']],
    ] as const) {
      await page.evaluate((mapId) => {
        window.__SUSVENTURE_DEBUG__!.teleport(mapId, 7.5, 7.6, 'up');
      }, houseMap);
      await page.waitForTimeout(120);
      await page.keyboard.press('KeyE');
      await expect(dialog).toBeVisible();
      for (const choiceId of choices) {
        await page.getByTestId(`dialogue-choice-${choiceId}`).click();
      }
      await page.getByTestId('social-finish-btn').click();
      await expect(dialog).toBeHidden();
    }

    const afterRound = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterRound.campaign.microareaRoundsCompleted).toBe(1);

    // 5. Dia 10: mesmo com a volta concluída, o intervalo mensal (16 dias) impede repetir antes do Dia 17!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(10, 9 * 60 + 30);
      dbg.teleport('rua-das-acacias', 29, 10.4, 'up');
    });
    await expect(prompt).toContainText('Dia 17');
    await page.keyboard.press('KeyE');
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('hud-toast')).toContainText('Dia 17');

    // 6. Dia 17 (Mês 2): intervalo mensal cumprido -> Casa 14 libera novamente para visita de retorno!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(17, 9 * 60 + 30);
      dbg.teleport('rua-das-acacias', 29, 10.4, 'up');
    });
    await expect(prompt).toContainText('Bater palmas');
    await page.keyboard.press('KeyE');
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_gate_warm_return');
    await page.getByTestId('social-finish-btn').click();
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('int-house-acacias-14');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
