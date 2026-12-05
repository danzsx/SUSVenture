import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const OUT_DIR = join(process.cwd(), 'artifacts', 'act1-narrative');

test.describe('Novo Jogo, Cena Inicial do Alex (Prólogo), Clímax e Fechamento do Ato I (E2E)', () => {
  test.beforeAll(() => {
    mkdirSync(OUT_DIR, { recursive: true });
  });

  test('executa fluxo completo: Novo Jogo -> Prólogo -> Trava Ato I -> Clímax UPA (Dia 8) -> Fechamento Ato I (Dia 16) -> Reset Novo Jogo', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');

    // 1. Menu Inicial exibe botão "Novo Jogo" e inicia a Cena Inicial do Alex (Prólogo)
    await expect(page.getByTestId('menu-new-game')).toBeVisible();
    await page.screenshot({ path: join(OUT_DIR, '01-menu-novo-jogo.png') });
    await page.getByTestId('menu-new-game').click();

    const prologue = page.getByTestId('prologue-modal');
    await expect(prologue).toBeVisible();
    await expect(prologue).toContainText('O Concurso Errado');
    await page.screenshot({ path: join(OUT_DIR, '02-prologo-cena-1.png') });

    await page.getByTestId('prologue-next-btn').click();
    await expect(prologue).toContainText(/kitnet do alex/i);
    await page.getByTestId('prologue-next-btn').click();
    await page.getByTestId('prologue-stance-humored').click();
    await expect(prologue).toContainText('Bem-Vindo ao Jardim Esperança');
    await page.screenshot({ path: join(OUT_DIR, '03-prologo-lucia.png') });
    await page.getByTestId('prologue-finish-btn').click();
    await expect(prologue).toBeHidden();

    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));
    const afterPrologue = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterPrologue.flags.prologue_seen).toBe(true);
    expect(afterPrologue.player.zoneId).toBe('kitnet-alex');

    // 2. Durante o Ato I (Dia 1), escadaria para o Alto da Vista fica bloqueada com aviso claro
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 24.5, 1.5, 'up');
    });
    await expect(page.getByTestId('interact-prompt')).toContainText('Libera no Ato 2');
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('hud-toast')).toContainText('Ato II');
    expect(
      await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot().player.zoneId),
    ).toBe('rua-das-acacias');

    // 3. Clímax Dramático do Ato I (Dia 8 — Dona Nair na UPA + Bronca da Enfermeira Lúcia)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(8, 9 * 60);
      dbg.teleport('ubs-jardim-esperanca', 14.5, 11.5, 'up');
    });
    const climax = page.getByTestId('act1-climax-modal');
    await expect(climax).toBeVisible();
    await expect(climax).toContainText('Dona Nair Foi Parar na UPA');
    await page.screenshot({ path: join(OUT_DIR, '04-climax-dona-nair-upa.png') });

    await page.getByTestId('climax-choice-ask_autonomy_help').click();
    await expect(climax).toContainText('Cada Ficha Tem Uma Pessoa Dentro');
    await page.getByTestId('act1-climax-finish-btn').click();
    await expect(climax).toBeHidden();

    const afterClimax = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterClimax.flags.act1_nair_upa_resolved).toBe(true);
    expect(afterClimax.flags.nair_upa_followup_urgent).toBe(true);

    // 4. Dia 16: Tempestade & Fechamento do Ato I (1ª Avaliação do Probatório no Tablet -> desbloqueia Ato II!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(16, 15 * 60);
      dbg.teleport('ubs-jardim-esperanca', 14.5, 11.5, 'up');
    });
    await page.keyboard.press('Tab');
    await page.getByTestId('tablet-missions-btn').click();
    await expect(page.getByTestId('act1-milestones')).toBeVisible();
    await expect(page.getByTestId('tablet-act1-eval-btn')).toBeVisible();
    await page.getByTestId('tablet-act1-eval-btn').click();

    const closing = page.getByTestId('act1-closing-modal');
    await expect(closing).toBeVisible();
    await expect(page.getByTestId('act1-closing-title')).toContainText('Ato I Concluído');
    await expect(page.getByTestId('act2-unlock-banner')).toContainText('ATO II DESBLOQUEADO');
    await page.screenshot({ path: join(OUT_DIR, '05-fechamento-ato1.png') });

    await page.getByTestId('act1-closing-continue').click();
    await expect(closing).toBeHidden();

    const inAct2 = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(inAct2.flags.act1_completed).toBe(true);
    expect(inAct2.campaign.currentAct).toBe(2);
    expect(inAct2.clock.day).toBe(17);

    // Confirma que Alto da Vista agora abre normalmente!
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 24.5, 1.5, 'up');
    });
    await expect(page.getByTestId('interact-prompt')).not.toContainText('Libera no Ato');

    // 5. Recarrega página com save ativo -> confirma botão Novo Jogo com confirmação -> reseta para Dia 1 + Prólogo!
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
    await page.reload();
    await expect(page.getByTestId('menu-story')).toContainText('Continuar História');
    await page.getByTestId('menu-new-game').click();
    await expect(page.getByTestId('new-game-confirm-box')).toBeVisible();
    await page.getByTestId('menu-new-game-confirm').click();
    await expect(page.getByTestId('prologue-modal')).toBeVisible();

    const afterReset = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(afterReset.clock.day).toBe(1);
    expect(afterReset.campaign.currentAct).toBe(1);
    expect(afterReset.flags.act1_completed).toBeFalsy();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
