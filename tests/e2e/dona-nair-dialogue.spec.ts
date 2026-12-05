import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const OUT_DIR = join(process.cwd(), 'artifacts', 'dialogue-redesign');

test.describe('Redesign de Diálogo — Dona Nair (Primeira Visita + Retorno Jogável)', () => {
  test.beforeAll(() => {
    mkdirSync(OUT_DIR, { recursive: true });
  });

  test('mantém cena visível, remove rótulos/porcentagens, move foco amarelo e conecta 1ª visita ao retorno', async ({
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

    // Posiciona Alex na cozinha da Casa 14 diante de Dona Nair (09:30, ensolarado)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setSeed('dona-nair-sprint');
      dbg.setTime(1, 9 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('int-house-acacias-14', 7.5, 7.6, 'up');
    });
    await expect(page.getByTestId('interact-prompt')).toContainText('Conversar com Dona Nair');
    await expect(page.getByTestId('interact-prompt')).toBeVisible();
    await page.keyboard.press('KeyE');

    const dialog = page.getByTestId('social-modal');
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId('social-speaker')).toHaveText('Dona Nair');

    // Nenhum rótulo mecânico de resistência nem porcentagens de sintonia/paciência
    await expect(page.getByTestId('social-cue')).toHaveCount(0);
    await expect(page.getByTestId('social-harmony')).toHaveCount(0);
    await expect(page.getByTestId('social-patience')).toHaveCount(0);
    await expect(dialog).not.toContainText('Sintonia:');
    await expect(dialog).not.toContainText('Paciência:');
    await expect(dialog).not.toContainText('Resistência');

    // Caixa na parte inferior deixando os personagens visíveis acima; fundo transparente; barra rápida oculta
    const box = await dialog.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThan(360);
    expect(box!.y + box!.height).toBeGreaterThan(660);
    await expect(page.getByTestId('quickbar')).toBeHidden();

    const backdropBg = await page.getByTestId('modal-backdrop').evaluate((el) => {
      return window.getComputedStyle(el).backgroundColor;
    });
    expect(backdropBg).toBe('rgba(0, 0, 0, 0)');

    // Apenas 1 opção em foco por vez; seta para baixo move o destaque amarelo
    await expect(page.locator('.dialogue-choice-btn.is-focused')).toHaveCount(1);
    await expect(page.getByTestId('dialogue-choice-v1_open_warm')).toHaveClass(/is-focused/);

    await page.screenshot({ path: join(OUT_DIR, '01-visita1-abertura.png') });

    // Alex se precipita mencionando a filha -> dispara o momento do print
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('dialogue-choice-v1_open_daughter')).toHaveClass(/is-focused/);
    await expect(page.locator('.dialogue-choice-btn.is-focused')).toHaveCount(1);
    await page.getByTestId('dialogue-choice-v1_open_daughter').click();

    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v1_pushback');
    await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'worried');
    await expect(page.getByTestId('social-pause-cue')).toBeVisible();
    await expect(page.getByTestId('social-text')).toContainText('Não precisa anotar, meu filho');
    await expect(page.getByTestId('dialogue-choice-v1_push_ask_daughter')).toBeVisible();
    await expect(page.getByTestId('dialogue-choice-v1_push_who_reads')).toBeVisible();
    await expect(page.getByTestId('dialogue-choice-v1_push_put_tablet_away')).toBeVisible();

    // Move foco para a 2ª opção ("Quem a senhora acha que vai ler o que eu anotar?") para validar destaque amarelo
    await page.keyboard.press('ArrowDown');
    await expect(page.getByTestId('dialogue-choice-v1_push_who_reads')).toHaveClass(/is-focused/);
    await page.waitForTimeout(260);
    await page.screenshot({ path: join(OUT_DIR, '02-visita1-momento-referencia.png') });

    // Alex tenta reparar guardando o tablet e depois respeita a recusa dela
    await page.getByTestId('dialogue-choice-v1_push_put_tablet_away').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v1_repair_tablet');
    await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'neutral');

    await page.getByTestId('dialogue-choice-v1_rep_leave_door_open').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v1_end_refusal_respected');
    await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'happy');
    await expect(page.getByTestId('social-result')).toContainText('respeitou meu tempo');
    await page.waitForTimeout(240);
    await page.screenshot({ path: join(OUT_DIR, '03-visita1-recusa-respeitada.png') });

    await page.getByTestId('social-finish-btn').click();
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId('quickbar')).toBeVisible();

    // Completa a volta na microárea (Casas 18, 20 e 22) para liberar o próximo ciclo mensal!
    for (const [houseMap, moves] of [
      ['int-house-acacias-18', ['redirect', 'validate', 'close_warmly']],
      ['int-house-acacias-20', ['validate', 'present_fact', 'close_warmly']],
      ['int-house-acacias-22', ['validate', 'present_fact', 'close_warmly']],
    ] as const) {
      await page.evaluate((mapId) => {
        window.__SUSVENTURE_DEBUG__!.teleport(mapId, 7.5, 7.6, 'up');
      }, houseMap);
      await page.waitForTimeout(150);
      await page.keyboard.press('KeyE');
      await expect(dialog).toBeVisible();
      for (const move of moves) {
        await page.getByTestId(`move-${move}`).click();
      }
      await page.getByTestId('social-finish-btn').click();
      await expect(dialog).toBeHidden();
    }

    // Avança para o próximo ciclo mensal (Dia 17), salva e recarrega para garantir persistência da memória
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.sleepToNextDay();
      dbg.setTime(17, 9 * 60 + 30);
      dbg.saveGame();
    });
    await page.reload();
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    // Volta à Casa 14 no Mês 2 (Dia 17) -> abre o Retorno Jogável reagindo à recusa respeitada!
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(17, 9 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('int-house-acacias-14', 7.5, 7.6, 'up');
    });
    await expect(page.getByTestId('interact-prompt')).toContainText('Conversar com Dona Nair');
    await expect(page.getByTestId('interact-prompt')).toBeVisible();
    await page.keyboard.press('KeyE');

    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute('data-encounter-id', 'enc-dona-nair-return');
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v2_start_from_refusal');
    await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'happy');
    await expect(page.getByTestId('social-text')).toContainText('guardou a pressa');
    await page.waitForTimeout(240);
    await page.screenshot({ path: join(OUT_DIR, '04-retorno-jogavel-abertura.png') });

    // No retorno, ela confessa o chá e fecha parceria tranquila para ir à UBS
    await page.getByTestId('dialogue-choice-v2_ref_tablet_check').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v2_tea_confession');
    await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'worried');

    await page.getByTestId('dialogue-choice-v2_tea_validate_adjust').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v2_care_plan');

    await page.getByTestId('dialogue-choice-v2_plan_confirm').click();
    await expect(dialog).toHaveAttribute('data-node-id', 'nair_v2_end_partnership');
    await expect(page.getByTestId('social-portrait')).toHaveAttribute('data-expression', 'happy');
    await page.getByTestId('social-finish-btn').click();
    await expect(dialog).toBeHidden();

    const finalSnap = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(finalSnap.dialogueMemory['npc-dona-nair']?.visitCount).toBe(2);
    expect(finalSnap.dialogueMemory['npc-dona-nair']?.lastOutcome).toBe('return_partnership');

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
