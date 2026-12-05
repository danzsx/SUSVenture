import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const OUT_DIR = join(process.cwd(), 'artifacts', 'gate-invitation');

test.describe('Portão das Residências — Bater Palmas, Confiança e Convite (E2E)', () => {
  test.beforeAll(() => {
    mkdirSync(OUT_DIR, { recursive: true });
  });

  test('impede entrada direta, exige bater palmas, bloqueia quando recusado, libera após conquistar confiança e persiste retorno no Dia 2', async ({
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

    // 1. Aproxima do portão da Casa 14 (Dona Nair) às 09:30 -> prompt deve pedir "Bater palmas" (não "Entrar")
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('e2e-gate-invitation');
      dbg.setTime(1, 9 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('rua-das-acacias', 29, 10.4, 'up');
    });

    const prompt = page.getByTestId('interact-prompt');
    await expect(prompt).toBeVisible();
    await expect(prompt).toContainText('Bater palmas');
    await expect(prompt).toContainText('Casa 14');
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(OUT_DIR, '01-portao-antes-bater-palmas.png') });

    // 2. Bate palmas -> abre diálogo no portão (NÃO entra direto na casa!)
    await page.keyboard.press('KeyE');
    const dialog = page.getByTestId('social-modal');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('data-encounter-kind', 'gate');
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_gate_first');
    await expect(page.getByTestId('social-speaker')).toHaveText('Dona Nair');

    const zoneWhileAtGate = await page.evaluate(
      () => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId,
    );
    expect(zoneWhileAtGate).toBe('rua-das-acacias');
    await page.waitForTimeout(260);
    await page.screenshot({ path: join(OUT_DIR, '02-dona-nair-no-portao.png') });

    // 3. Abordagem burocrática/invasiva -> Dona Nair RECUSA entrada e portão continua fechado!
    await page.getByTestId('dialogue-choice-nair_gate_pushy').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_gate_guarded');
    await page.getByTestId('dialogue-choice-nair_gate_insist').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_gate_refused');
    await page.getByTestId('social-finish-btn').click();
    await expect(dialog).toBeHidden();

    const afterRefusal = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterRefusal.player.zoneId).toBe('rua-das-acacias');
    expect(afterRefusal.households['house-acacias-14']?.invitedToday).toBe(false);
    expect(afterRefusal.households['house-acacias-14']?.gateRefusalsToday).toBe(1);
    await expect(prompt).toContainText('Bater palmas');

    // 4. Bate palmas de novo, pede desculpa e conquista a confiança -> Dona Nair convida a entrar!
    await page.keyboard.press('KeyE');
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_gate_retry');
    await page.getByTestId('dialogue-choice-nair_gate_retry_humble').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_gate_invited');
    await expect(page.getByTestId('social-finish-btn')).toBeVisible();
    await expect(page.getByTestId('social-finish-stay-btn')).toBeVisible();
    await page.waitForTimeout(240);
    await page.screenshot({ path: join(OUT_DIR, '03-convite-para-entrar.png') });

    // Aceita o convite ("Com licença") -> entra na Casa 14 automaticamente!
    await page.getByTestId('social-finish-btn').click();
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('int-house-acacias-14');

    const insideState = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(insideState.households['house-acacias-14']?.invitedToday).toBe(true);
    expect(insideState.households['house-acacias-14']?.everInvited).toBe(true);
    expect(insideState.npcs['npc-dona-nair']?.talkedToday).toBe(false);

    // 5. Dentro da casa, a conversa principal da Dona Nair continua intacta!
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('int-house-acacias-14', 7.5, 7.6, 'up');
    });
    await expect(prompt).toContainText('Conversar com Dona Nair');
    await page.keyboard.press('KeyE');
    await expect(dialog).toHaveAttribute('data-encounter-id', 'enc-dona-nair');
    await expect(dialog).toHaveAttribute('data-encounter-kind', 'visit');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // 6. De volta à rua no mesmo dia, o portão agora mostra "Entrar" e permite entrar direto!
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 29, 10.4, 'up');
    });
    await expect(prompt).toContainText('Entrar — Casa 14');
    await page.keyboard.press('KeyE');
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('int-house-acacias-14');

    // 7. Testa Casa 22 (Seu Valdir) após acalmar o Brutus -> variante de diálogo + convite!
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 57.5, 11.4, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE'); // Petisco pro Brutus
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 58, 9.4, 'up');
    });
    await expect(prompt).toContainText('Bater palmas');
    await page.keyboard.press('KeyE');
    await expect(dialog).toHaveAttribute('data-encounter-id', 'gate-seu-valdir');
    await expect(page.getByTestId('social-text')).toContainText('Brutus');
    await page.getByTestId('dialogue-choice-valdir_gate_respect_workshop').click();
    await page.getByTestId('dialogue-choice-valdir_gate_promise_respect').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'valdir_gate_invited');
    await page.getByTestId('social-finish-btn').click();
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('int-house-acacias-22');

    // 8. Dia 2 -> precisa bater palmas de novo, mas com confiança conquistada recebe boas-vindas calorosas!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.sleepToNextDay();
      dbg.setTime(2, 9 * 60 + 30);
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
