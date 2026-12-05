import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';

const OUT_DIR = join(process.cwd(), 'artifacts', 'golden-scenes');

test.describe('Golden Scenes — Fase 3 Vertical Slice (Suíte Completa GS-01 a GS-08)', () => {
  test.beforeAll(() => {
    mkdirSync(OUT_DIR, { recursive: true });
  });

  test('captura todas as 8 Golden Scenes determinísticas da Fase 3', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    await page.getByTestId('menu-story').click();
    await page.waitForFunction(() => Boolean(window.__SUSVENTURE_DEBUG__?.isReady()));

    // GS-01: UBS Completa (08:15 — Carla, Lúcia, Bruno, Tereza e Geladeira de Vacinas)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.setSeed('golden-vs-f3');
      dbg.setTime(1, 8 * 60 + 15);
      dbg.setWeather('sunny');
      dbg.teleport('ubs-jardim-esperanca', 14.5, 11.2, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-01-ubs-manha.png') });

    // GS-05b: Diálogo com Enfermeira Lúcia na UBS (retrato 64x64 + caixa pergaminho!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(false);
      dbg.teleport('ubs-jardim-esperanca', 10.5, 6.9, 'up');
    });
    await page.waitForTimeout(150);
    await page.keyboard.press('KeyE');
    await expect(page.getByTestId('dialogue-box')).toBeVisible();
    await page.waitForTimeout(180);
    await page.screenshot({ path: join(OUT_DIR, 'GS-05-dialogo-lucia.png') });
    await page.getByTestId('dialogue-close').click();

    // GS-07b: Mochila Tática 4x3 com ícones pixel art!
    await page.getByTestId('quick-backpack').click();
    await expect(page.getByTestId('backpack-modal')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(OUT_DIR, 'GS-07-mochila-tatica.png') });
    await page.getByTestId('modal-close').click();

    // GS-08b: Kitnet do Alex (interior reformulado!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.setTime(1, 7 * 60 + 15);
      dbg.teleport('kitnet-alex', 7.5, 7.6, 'down');
    });
    await page.waitForTimeout(220);
    await page.screenshot({ path: join(OUT_DIR, 'GS-08-kitnet-alex.png') });

    // GS-02: Rua das Acácias — Sol do Meio-Dia (12:00 c/ Brutus & casas)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 12 * 60);
      dbg.setWeather('sunny');
      dbg.teleport('rua-das-acacias', 54.5, 12.2, 'right');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-02-rua-acacias-sol.png') });

    // GS-03: Rua das Acácias — Chuva da Tarde (15:30 c/ gotas e respingos)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 15 * 60 + 30);
      dbg.setWeather('heavy_rain');
      dbg.teleport('rua-das-acacias', 24.5, 12.2, 'down');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-03-chuva-tarde.png') });

    // GS-04: Praça das Mangueiras — Noite (20:30 c/ Coreto, Bruno, postes e halos quentes!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 20 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('praca-das-mangueiras', 17.5, 13.5, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-04-praca-noite.png') });

    // GS-05: Casa 14 + Nova Interface de Diálogo Inferior com Dona Nair (momento do print!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(false);
      dbg.setTime(1, 9 * 60 + 30);
      dbg.teleport('int-house-acacias-14', 7.5, 7.6, 'up');
    });
    await page.waitForTimeout(150);
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());
    await expect(page.getByTestId('social-modal')).toBeVisible();
    await page.getByTestId('dialogue-choice-v1_open_daughter').click();
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(260);
    await page.screenshot({ path: join(OUT_DIR, 'GS-05-sintonia-papo.png') });
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.closeModals());

    // GS-06: Quintal Casa 22 — Caça ao Foco
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.setTime(1, 12 * 60);
      dbg.teleport('yard-acacias-22', 8.5, 8.2, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-06-vistoria-quintal.png') });

    // GS-07: Detetive do e-SUS (Prontuário Dona Nair)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.teleport('int-house-acacias-14', 12.5, 8.5, 'right');
      dbg.openChartAudit('house-acacias-14');
    });
    await expect(page.getByTestId('chart-modal')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(OUT_DIR, 'GS-07-detetive-esus.png') });
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.closeModals());

    // GS-08: Padaria do Seu Zeca (interior acolhedor + Seu Zeca + balcão de pães!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 8 * 60);
      dbg.teleport('padaria-seu-zeca', 7.5, 8.2, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-08-padaria-zeca.png') });

    // GS-09: Modo Arcade — Plantão Turbo (Seed Diária com Modificadores ativos!)
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.openArcadeHub());
    await expect(page.getByTestId('arcade-modal')).toBeVisible();
    await page.getByTestId('arcade-start-daily').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(OUT_DIR, 'GS-09-arcade-plantao.png') });
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.closeModals());

    // GS-10: Ritmo da Praça (Ação Coletiva na Praça das Mangueiras!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 14 * 60);
      dbg.teleport('praca-das-mangueiras', 17.5, 13.4, 'up');
      dbg.openPlazaRhythm();
    });
    await expect(page.getByTestId('plaza-modal')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(OUT_DIR, 'GS-10-ritmo-praca.png') });
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.closeModals());

    // GS-11: Alto da Vista — Ladeira, Caixas d'Água, Jéssica, Dona Neide & Alerta Ato II
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.setTime(18, 10 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('alto-da-vista', 17.5, 9.6, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-11-alto-da-vista.png') });

    // GS-12: Avenida Brasilinha — Entardecer / Noite (Pastelaria, Campus Noturno & Marina!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.setTime(18, 19 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('av-brasilinha', 29.5, 9.8, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-12-av-brasilinha.png') });

    // GS-13: Vila do Córrego — Horta Comunitária Florida (Estágio 3!), Córrego & Ponte de Madeira
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(false);
      dbg.setTime(52, 10 * 60);
      dbg.setWeather('sunny');
      dbg.teleport('vila-do-corrego', 18.5, 9.2, 'up');
    });
    await page.waitForTimeout(150);
    for (let i = 0; i < 3; i += 1) {
      await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.triggerNearestInteraction());
      await page.waitForTimeout(60);
    }
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.teleport('vila-do-corrego', 18.5, 10.0, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-13-vila-corrego-horta.png') });

    // GS-14: Conjunto Parque das Flores — Entardecer (Blocos A & B, Interfones, Dona Cleusa & Dr. Rafael!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setPaused(true);
      dbg.setTime(60, 19 * 60 + 15);
      dbg.setWeather('sunny');
      dbg.teleport('parque-das-flores', 17.2, 12.2, 'up');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-14-parque-das-flores.png') });

    // GS-15: Caderno de Campo & Acessibilidade 1.0 (Fonte Limpa + Alto Contraste!)
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.teleport('ubs-jardim-esperanca', 14, 12, 'up');
      dbg.teleport('int-house-acacias-14', 8, 10, 'up');
      dbg.openSettings();
    });
    await page.getByTestId('a11y-clean-font').check();
    await page.getByTestId('a11y-high-contrast').check();
    await page.getByTestId('phase7-close').click();
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.openNotebook());
    await expect(page.getByTestId('notebook-modal')).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: join(OUT_DIR, 'GS-15-caderno-e-acessibilidade.png') });
    await page.evaluate(() => window.__SUSVENTURE_DEBUG__!.closeModals());

    // GS-16: Validação 1920x1080 Full HD (Rua das Acácias & UBS — Versão 1.0!)
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      const dbg = window.__SUSVENTURE_DEBUG__!;
      dbg.setTime(1, 10 * 60 + 30);
      dbg.setWeather('sunny');
      dbg.teleport('rua-das-acacias', 17.5, 11.2, 'down');
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: join(OUT_DIR, 'GS-16-release-1080p.png') });
  });
});
