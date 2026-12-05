import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

test('ipê entre as casas 14 e 18 e acesso pela escadaria', async ({ page }) => {
  const output = join(process.cwd(), 'artifacts/acacias-divisas/depois');
  mkdirSync(output, { recursive: true });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 1104, height: 840 });
  await page.goto('/');
  await page.getByTestId('menu-story').click();
  await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
  await page.evaluate(() => {
    const debug = window.__SUSVENTURE_DEBUG__!;
    debug.setTime(1, 586);
    debug.setWeather('sunny');
    debug.teleport('rua-das-acacias', 32.45, 9.6, 'up');
    debug.setPaused(true);
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(output, 'casas-14-18.png') });

  await page.evaluate(() => {
    const debug = window.__SUSVENTURE_DEBUG__!;
    debug.setPaused(false);
    debug.teleport('rua-das-acacias', 37, 9.8, 'left');
  });
  const playerX = () => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.tileX);
  await page.keyboard.down('ArrowLeft');
  try {
    await expect.poll(playerX).toBeLessThan(36.45);
    await page.waitForTimeout(350);
    expect(await playerX()).toBeGreaterThan(36);
  } finally {
    await page.keyboard.up('ArrowLeft');
  }
  // Sobe pelo lado esquerdo (no Ato II, quando o Alto da Vista libera), onde antes havia uma planta no meio do degrau.
  await page.evaluate(() => {
    const debug = window.__SUSVENTURE_DEBUG__!;
    debug.setTime(17, 586);
    debug.teleport('rua-das-acacias', 24, 10, 'up');
  });
  await page.keyboard.down('ArrowUp');
  try {
    await expect(page.getByTestId('interact-prompt')).toContainText('Alto da Vista');
  } finally {
    await page.keyboard.up('ArrowUp');
  }
  await page.keyboard.press('KeyE');
  await expect.poll(() => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId))
    .toBe('alto-da-vista');
  expect(errors).toEqual([]);
});
