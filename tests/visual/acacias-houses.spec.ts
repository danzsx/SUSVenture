import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const houses = [
  {
    number: 18,
    gate: 39,
    gateChoices: ['antonio_gate_warm', 'antonio_gate_patient'],
    spots: [[5, 6, 'flip'], [12, 6, 'safe_ignore']],
  },
  {
    number: 20,
    gate: 49,
    gateChoices: ['camila_gate_empathy', 'camila_gate_respect_time'],
    spots: [[6, 6, 'flip'], [13, 5, 'larvicide']],
  },
  {
    number: 22,
    gate: 58,
    gateChoices: ['valdir_gate_respect_workshop', 'valdir_gate_promise_respect'],
    spots: [[4, 5, 'larvicide'], [10, 5, 'flag_mutirao'], [13, 8, 'safe_ignore']],
  },
] as const;

for (const house of houses) {
  test(`Casa ${house.number} — portais, movimento e vistoria completa`, async ({ page }) => {
    const output = join(process.cwd(), 'artifacts', 'acacias', String(house.number));
    mkdirSync(output, { recursive: true });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error') errors.push(message.text());
    });

    await page.goto('/');

    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => window.__SUSVENTURE_DEBUG__?.isReady());
    await page.evaluate(() => {
      const debug = window.__SUSVENTURE_DEBUG__!;
      debug.setSeed('visita-acacias');
      debug.setTime(1, 600);
      debug.setWeather('sunny');
    });
    const teleport = (map: string, x: number, y: number) =>
      page.evaluate(({ map, x, y }) => window.__SUSVENTURE_DEBUG__!.teleport(map, x, y, 'up'), { map, x, y });
    const enter = async (prompt: RegExp, zone: string) => {
      await expect(page.getByTestId('interact-prompt')).toContainText(prompt);
      await page.keyboard.press('KeyE');
      await expect.poll(() => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId)).toBe(zone);
    };
    const capture = (area: string) => page.screenshot({ path: join(output, area + '.png') });
    const street = 'rua-das-acacias';
    const interior = 'int-house-acacias-' + house.number;
    const yard = 'yard-acacias-' + house.number;
    await teleport(street, house.gate - 4.5, 7);
    await page.waitForTimeout(800);
    await capture('fachada');
    await teleport(street, house.gate, 9.4);
    await expect(page.getByTestId('interact-prompt')).toContainText('Bater palmas');
    await page.keyboard.press('KeyE');
    for (const choiceId of house.gateChoices) {
      await page.getByTestId('dialogue-choice-' + choiceId).click();
    }
    await page.getByTestId('social-finish-btn').click();
    await expect.poll(() => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId)).toBe(interior);
    await teleport(interior, 9, 8);
    await page.keyboard.down('ArrowRight');
    await expect.poll(() => page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.tileX)).toBeGreaterThan(10);
    await page.keyboard.up('ArrowRight');
    await teleport(interior, 9, 8);
    await page.waitForTimeout(350);
    await capture('interior');
    // Contorna a escrivaninha pela lateral livre e cruza sua linha de profundidade.
    await teleport(interior, 13, 7.05);
    await page.waitForTimeout(120);
    await capture('atras-da-escrivaninha');
    for (const [key, axis, target, sign] of [
      ['ArrowLeft', 'tileX', 12.25, -1],
      ['ArrowDown', 'tileY', 9.7, 1],
      ['ArrowRight', 'tileX', 13.5, 1],
    ] as const) {
      await page.keyboard.down(key);
      await page.waitForFunction(({ axis, target, sign }) =>
        (window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player[axis] - target) * sign >= 0,
      { axis, target, sign });
      await page.keyboard.up(key);
    }
    await capture('frente-da-escrivaninha');
    await teleport(interior, 13, 4.3);
    await enter(/quintal/i, yard);
    await expect(page.getByTestId('yard-banner')).toBeVisible();
    await teleport(yard, 8, 8.5);
    await page.waitForTimeout(350);
    await capture('quintal');
    for (const [x, y, action] of house.spots) {
      await teleport(yard, x, y + 1.1);
      await expect(page.getByTestId('interact-prompt')).toContainText('Vistoriar');
      await page.keyboard.press('KeyE');
      await expect(page.getByTestId('yard-action-modal')).toBeVisible();
      await page.getByTestId('yard-act-' + action).click();
      await expect(page.getByTestId('yard-action-modal')).toBeHidden();
    }
    await expect(page.getByTestId('yard-banner')).toContainText('concluída');
    await teleport(yard, 8, 10.5);
    await enter(/dentro da casa/i, interior);
    await teleport(interior, 8, 10.5);
    await enter(/Rua das Acácias/i, street);
    expect(errors).toEqual([]);

  });
}
