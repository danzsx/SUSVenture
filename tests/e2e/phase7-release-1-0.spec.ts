import { expect, test } from '@playwright/test';

test.describe('Fase 7 — Versão 1.0 (Caderno de Campo, Conquistas, Acessibilidade, Dificuldade & 1080p)', () => {
  test('desbloqueia Caderno & Conquistas, testa 3 dificuldades, acessibilidade e valida 1280x720 + 1920x1080', async ({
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

    // 1. Visita UBS + Casa 14 -> desbloqueia entradas do Caderno e conquista Primeiro Expediente
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.teleport('ubs-jardim-esperanca', 14, 12, 'up');
      dbg.teleport('int-house-acacias-14', 8, 10, 'up');
    });

    await page.getByTestId('hud-menu').click();
    await page.getByTestId('hud-notebook-btn').click();
    await expect(page.getByTestId('notebook-modal')).toBeVisible();
    await expect(page.getByTestId('notebook-entry-nb-receita-bolo-fuba')).toContainText('Bolo de Fubá');
    await expect(page.getByTestId('ach-ach-primeiro-expediente')).toContainText('Desbloqueada');
    await page.getByTestId('phase7-close').click();
    await expect(page.getByTestId('notebook-modal')).not.toBeVisible();

    // 2. Abre Opções -> testa os 3 perfis de dificuldade e toggles de acessibilidade
    await page.getByTestId('hud-menu').click();
    await page.getByTestId('hud-settings-btn').click();
    await expect(page.getByTestId('settings-modal')).toBeVisible();

    await page.getByTestId('diff-tranquilo').click();
    await page.getByTestId('diff-plantao_pesado').click();
    await page.getByTestId('diff-tranquilo').click();

    await page.getByTestId('a11y-clean-font').check();
    await page.getByTestId('a11y-high-contrast').check();
    await page.getByTestId('a11y-reduced-motion').check();
    await page.getByTestId('phase7-close').click();

    // Confirma classes CSS de acessibilidade aplicadas no <body>
    await expect(page.locator('body')).toHaveClass(/a11y-clean-font/);
    await expect(page.locator('body')).toHaveClass(/a11y-high-contrast/);
    await expect(page.locator('body')).toHaveClass(/a11y-reduced-motion/);

    // 3. Salva (Save v7), recarrega e valida persistência das configurações + Caderno
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.saveGame());
    await page.reload();
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    const reloaded = await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.getStateSnapshot());
    expect(reloaded.settings.difficulty).toBe('tranquilo');
    expect(reloaded.settings.accessibility.cleanFont).toBe(true);
    expect(reloaded.settings.accessibility.highContrastClues).toBe(true);
    expect(reloaded.settings.accessibility.reducedMotion).toBe(true);
    expect(reloaded.notebook.unlockedEntryIds).toContain('nb-receita-bolo-fuba');
    expect(reloaded.notebook.unlockedAchievementIds).toContain('ach-primeiro-expediente');
    await expect(page.locator('body')).toHaveClass(/a11y-clean-font/);

    // 4. Valida resolução desktop Full HD (1920x1080) sem quebra de layout
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      window.__SUSVENTURE_DEBUG__!.teleport('rua-das-acacias', 17.5, 11.2, 'down');
    });
    await expect(page.locator('#game-root canvas')).toBeVisible();
    await expect(page.getByTestId('hud-panel')).toBeVisible();
    await expect(page.getByTestId('quickbar')).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});
