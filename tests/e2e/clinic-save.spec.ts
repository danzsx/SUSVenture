import { expect, test } from '@playwright/test';

test('a reforma da UBS preserva a posição livre e recupera um save dentro da nova divisória', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('menu-story').click();
  await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
  await page.evaluate(() => {
    const debug = window.__SUSVENTURE_DEBUG__!;
    debug.teleport('ubs-jardim-esperanca', 18, 9);
  });
  const player = () => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player);
  await expect.poll(async () => (await player()).tileX).toBe(18.5);
  const before = await player();
  await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
  await page.reload();
  await page.getByTestId('menu-story').click();
  await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
  await expect.poll(player).toMatchObject({ tileX: before.tileX, tileY: before.tileY, facing: before.facing });

  // Este ponto era piso transitável da UBS antiga e agora é uma parede entre as salas.
  await page.evaluate(() => {
    const debug = window.__SUSVENTURE_DEBUG__!;
    debug.teleport('ubs-jardim-esperanca', 15.5, 7.5);
    debug.saveGame();
    debug.loadGame();
  });
  await expect.poll(player).toMatchObject({ zoneId: before.zoneId, tileX: 14.5, tileY: 13.75, money: before.money });
  await page.keyboard.down('KeyW');
  try {
    await expect.poll(async () => (await player()).tileY).toBeLessThan(12);
  } finally {
    await page.keyboard.up('KeyW');
  }
});
