import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

test('crachá, ficha de campo e respostas de Dona Nair funcionam com mouse e teclado', async ({ page }) => {
  test.setTimeout(90_000);
  const output = join(process.cwd(), 'artifacts', 'interface-de-campo');
  mkdirSync(output, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto('/');
  await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
  await expect(page.getByTestId('menu-story')).toBeFocused();
  await page.getByTestId('hud-settings-btn').click();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('menu-story')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.evaluate(() => {
    const debug = window.__SUSVENTURE_DEBUG__!;
    debug.setTime(1, 570);
    debug.setWeather('sunny');
    debug.teleport('rua-das-acacias', 12, 13, 'up');
  });
  await expect(page.getByTestId('hud-panel')).toBeVisible();
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(output, 'hud-depois.png') });

  await page.keyboard.press('Tab');
  const tablet = page.getByTestId('tablet-modal');
  await expect(tablet).toBeVisible();
  await expect(page.getByTestId('tablet-visits-btn')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('tablet-route-btn')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByTestId('route-stop-house-acacias-18').click();
  await expect(page.getByTestId('route-stop-house-acacias-18')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('tablet-visits-btn').click();
  await page.getByTestId('tablet-house-house-acacias-20').click();
  await expect(tablet.locator('.resident-hero')).toContainText('Camila');
  await page.getByTestId('tablet-house-house-acacias-14').click();
  await expect(tablet.locator('.resident-hero')).toContainText('Dona Nair');
  await expect(page.getByTestId('tablet-sync-btn')).toBeDisabled();
  await page.screenshot({ path: join(output, 'tablet-depois.png') });

  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 29, 10.4, 'up'));
  const prompt = page.getByTestId('interact-prompt');
  await expect(prompt).toBeVisible();
  await expect(prompt).toContainText('Bater palmas');
  await page.waitForTimeout(450);
  await page.screenshot({ path: join(output, 'hud-no-portao.png') });
  await prompt.click();
  await page.getByTestId('dialogue-choice-nair_gate_polite_intro').click();
  await page.getByTestId('dialogue-choice-nair_gate_respect_home').click();
  await page.getByTestId('social-finish-btn').click();
  await expect.poll(() => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId)).toBe('int-house-acacias-14');
  await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.teleport('int-house-acacias-14', 7.5, 7.6, 'up'));
  await expect(prompt).toContainText('Dona Nair');
  await page.keyboard.press('KeyT');
  await tablet.getByRole('button', { name: 'Conversar com Dona Nair' }).click();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByTestId('dialogue-choice-v1_open_daughter')).toBeFocused();
  await page.waitForTimeout(160);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'worried');
  await page.mouse.move(5, 5);
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(output, 'conversa-depois.png') });
  await page.setViewportSize({ width: 480, height: 270 });
  const dialogue = page.getByTestId('social-modal');
  expect(await dialogue.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.getByTestId('dialogue-choice-v1_push_put_tablet_away').click();
  await expect(dialogue).toHaveAttribute('data-node-id', 'nair_v1_repair_tablet');
  expect(errors).toEqual([]);
});

test('abas, lista de visitas e ações permanecem acessíveis da resolução virtual ao 4K', async ({ page }) => {
  await page.goto('/');
  await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
  await page.getByTestId('menu-story').click();
  await page.getByTestId('quick-tablet').click();
  const tablet = page.getByTestId('tablet-modal');
  for (const [width, height] of [[480,270],[960,540],[1440,810],[1920,1080],[3840,2160]] as const) {
    await page.setViewportSize({ width, height });
    expect(await tablet.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    expect(await tablet.locator('.device-screen').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await tablet.getByRole('button', { name: 'Planejar rota' }).click();
    await expect(page.getByTestId('route-modal')).toBeVisible();
    await page.getByTestId('tablet-missions-btn').click();
    await expect(page.getByTestId('tablet-campaign-section')).toContainText('Primeiro Expediente');
    await page.getByTestId('tablet-visits-btn').click();
  }

});
