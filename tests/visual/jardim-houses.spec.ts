import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const newHouses = [
  {
    key: 'ipe-06',
    street: 'travessa-do-ipe',
    interior: 'int-house-ipe-06',
    yard: 'yard-ipe-06',
    gateX: 7,
    gateChoices: ['dona-marli_gate_warm', 'dona-marli_gate_pass'],
    spots: [[5, 6, 'flip'], [11, 6, 'flip'], [14, 8, 'larvicide']],
  },
  {
    key: 'ipe-10',
    street: 'travessa-do-ipe',
    interior: 'int-house-ipe-10',
    yard: 'yard-ipe-10',
    gateX: 17,
    gateChoices: ['seu-benedito_gate_warm', 'seu-benedito_gate_pass'],
    spots: [[5, 6, 'flip'], [12, 5, 'larvicide'], [13, 8, 'safe_ignore']],
  },
  {
    key: 'ipe-15',
    street: 'travessa-do-ipe',
    interior: 'int-house-ipe-15',
    yard: 'yard-ipe-15',
    gateX: 29,
    gateChoices: ['tatiane_gate_warm', 'tatiane_gate_pass'],
    spots: [[6, 6, 'flip'], [13, 6, 'larvicide']],
  },
  {
    key: 'ipe-19',
    street: 'travessa-do-ipe',
    interior: 'int-house-ipe-19',
    yard: 'yard-ipe-19',
    gateX: 39,
    gateChoices: ['seu-oswaldo_gate_warm', 'seu-oswaldo_gate_pass'],
    spots: [[5, 6, 'flip'], [11, 5, 'larvicide'], [13, 8, 'safe_ignore']],
  },
  {
    key: 'saobento-05',
    street: 'rua-sao-bento',
    interior: 'int-house-saobento-05',
    yard: 'yard-saobento-05',
    gateX: 7,
    gateChoices: ['dona-ivete_gate_warm', 'dona-ivete_gate_pass'],
    spots: [[5, 6, 'flip'], [12, 5, 'larvicide'], [13, 8, 'safe_ignore']],
  },
  {
    key: 'saobento-11',
    street: 'rua-sao-bento',
    interior: 'int-house-saobento-11',
    yard: 'yard-saobento-11',
    gateX: 17,
    gateChoices: ['rogerio_gate_warm', 'rogerio_gate_pass'],
    spots: [[5, 6, 'flip'], [11, 5, 'larvicide'], [13, 8, 'flag_mutirao']],
  },
  {
    key: 'saobento-17',
    street: 'rua-sao-bento',
    interior: 'int-house-saobento-17',
    yard: 'yard-saobento-17',
    gateX: 29,
    gateChoices: ['dona-sonia_gate_warm', 'dona-sonia_gate_pass'],
    spots: [[5, 6, 'flip'], [12, 6, 'larvicide']],
  },
  {
    key: 'saobento-23',
    street: 'rua-sao-bento',
    interior: 'int-house-saobento-23',
    yard: 'yard-saobento-23',
    gateX: 39,
    gateChoices: ['renata_gate_warm', 'renata_gate_pass'],
    spots: [[5, 6, 'flip'], [11, 5, 'larvicide'], [13, 8, 'safe_ignore']],
  },
] as const;

test('8 novas casas (Travessa do Ipê & Rua São Bento) — fachadas, portões, interiores e quintais', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/');
  await page.getByTestId('menu-story').click();
  await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

  const teleport = (map: string, x: number, y: number) =>
    page.evaluate(
      ({ map, x, y }) => window.__SUSVENTURE_DEBUG__!.teleport(map, x, y, 'up'),
      { map, x, y },
    );

  // Refill supplies & set sunny morning
  await page.evaluate(() => {
    const dbg = window.__SUSVENTURE_DEBUG__!;
    dbg.setSeed('jardim-12-casas');
    dbg.setTime(1, 9 * 60 + 30);
    dbg.setWeather('sunny');
  });

  for (const house of newHouses) {
    const outDir = join(process.cwd(), 'artifacts', 'jardim-houses', house.key);
    mkdirSync(outDir, { recursive: true });

    // Refill larvicida na UBS (Mochila -> Reabastecer na UBS) para cada casa ter carga completa
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.teleport('ubs-jardim-esperanca', 14.5, 11.5, 'up');
      dbg.openBackpack();
    });
    await page.getByRole('button', { name: /Reabastecer Cargas/i }).click();
    await page.getByTestId('modal-close').click();

    // 1. Fachada na rua
    await teleport(house.street, house.gateX, 11.2);
    await page.waitForTimeout(300);
    await page.screenshot({ path: join(outDir, 'fachada.png') });

    // 2. Bater palmas no portão -> conquistar convite -> entrar no interior
    await teleport(house.street, house.gateX, 9.6);
    await expect(page.getByTestId('interact-prompt')).toContainText('Bater palmas');
    await page.keyboard.press('KeyE');
    for (const choiceId of house.gateChoices) {
      await page.getByTestId(`dialogue-choice-${choiceId}`).click();
    }
    await page.getByTestId('social-finish-btn').click();
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe(house.interior);

    // 3. Interior
    await teleport(house.interior, 9, 8.2);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(outDir, 'interior.png') });

    // 4. Ir para o quintal e vistoriar todos os focos
    await teleport(house.interior, 13, 4.3);
    await expect(page.getByTestId('interact-prompt')).toContainText(/quintal/i);
    await page.keyboard.press('KeyE');
    await expect.poll(() =>
      page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe(house.yard);

    await expect(page.getByTestId('yard-banner')).toBeVisible();
    await teleport(house.yard, 8, 8.5);
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(outDir, 'quintal.png') });

    for (const [sx, sy, action] of house.spots) {
      await teleport(house.yard, sx, sy + 1.1);
      await expect(page.getByTestId('interact-prompt')).toContainText('Vistoriar');
      await page.keyboard.press('KeyE');
      await expect(page.getByTestId('yard-action-modal')).toBeVisible();
      await page.getByTestId(`yard-act-${action}`).click();
      await expect(page.getByTestId('yard-action-modal')).toBeHidden();
    }
    await expect(page.getByTestId('yard-banner')).toContainText('concluída');
  }

  expect(errors).toEqual([]);
});
