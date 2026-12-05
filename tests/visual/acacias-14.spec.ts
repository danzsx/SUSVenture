import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

test('Casa 14 — visita da rua à área de serviço e volta', async ({ page }) => {
  const output = join(process.cwd(), 'artifacts', 'acacias-14');
  mkdirSync(output, { recursive: true });
  const errors: string[] = [];
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await page.getByTestId('menu-story').click();
  await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
  await page.evaluate(() => {
    const dbg = window.__SUSVENTURE_DEBUG__!;
    dbg.setTime(1, 9 * 60 + 30);
    dbg.setWeather('sunny');
    dbg.teleport('rua-das-acacias', 34, 7, 'left');
  });
  const visit = async (zone: string, x: number, y: number, destination: string) => {
    await page.evaluate(([map, tx, ty]: [string, number, number]) =>
      window.__SUSVENTURE_DEBUG__!.teleport(map, tx, ty, 'up'), [zone, x, y] as [string, number, number]);
    await expect(page.getByTestId('interact-prompt')).toBeVisible();
    await page.keyboard.press('KeyE');
    await expect.poll(() => page.evaluate(() =>
      window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId)).toBe(destination);
  };
  // Aguarda a câmera alcançar o jogador após a aproximação pela lateral.
  await page.waitForTimeout(750);
  await page.screenshot({ path: join(output, 'fachada.png') });
  await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 29, 10.4, 'up'));
  await expect(page.getByTestId('interact-prompt')).toContainText('Bater palmas');
  await page.keyboard.press('KeyE');
  await page.getByTestId('dialogue-choice-nair_gate_polite_intro').click();
  await page.getByTestId('dialogue-choice-nair_gate_respect_home').click();
  await page.getByTestId('social-finish-btn').click();
  await expect.poll(() => page.evaluate(() =>
    window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId)).toBe('int-house-acacias-14');
  await page.keyboard.down('ArrowLeft');
  await page.waitForTimeout(290);
  await page.keyboard.up('ArrowLeft');
  await expect.poll(() => page.evaluate(() =>
    window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.tileX)).toBeLessThan(8);
  await page.screenshot({ path: join(output, 'interior.png') });
  await visit('int-house-acacias-14', 13, 4.5, 'yard-acacias-14');
  await expect(page.getByTestId('yard-banner')).toBeVisible();
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(output, 'quintal.png') });
  await visit('yard-acacias-14', 8, 10.5, 'int-house-acacias-14');
  await visit('int-house-acacias-14', 8, 10.5, 'rua-das-acacias');
  expect(errors).toEqual([]);
});
