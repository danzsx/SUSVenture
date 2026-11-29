import { getDifficultyModifiers } from '@core/player/difficulty';
import type { GameSimulation } from '@core/simulation';
import type { ContentRegistry } from '@game/content-registry';
import type { DifficultyProfile } from '@schemas/settings';

export interface Phase7ModalCallbacks {
  onPauseChange: (paused: boolean) => void;
  onToast: (msg: string) => void;
  onSettingsChanged: () => void;
  onPlaySfx: (kind: 'click' | 'stamp' | 'success' | 'error' | 'door' | 'bark' | 'water') => void;
}

export class Phase7ModalManager {
  private readonly backdropEl: HTMLElement;
  private readonly contentEl: HTMLElement;
  private readonly sim: GameSimulation;
  private readonly registry: ContentRegistry;
  private readonly cb: Phase7ModalCallbacks;

  private activeMode: 'none' | 'notebook' | 'settings' = 'none';

  constructor(
    root: HTMLElement,
    sim: GameSimulation,
    registry: ContentRegistry,
    cb: Phase7ModalCallbacks,
  ) {
    this.sim = sim;
    this.registry = registry;
    this.cb = cb;

    this.backdropEl = document.createElement('div');
    this.backdropEl.className = 'modal-backdrop';
    this.backdropEl.dataset.testid = 'phase7-backdrop';
    this.contentEl = document.createElement('div');
    this.contentEl.className = 'modal-shell';
    this.backdropEl.appendChild(this.contentEl);
    root.appendChild(this.backdropEl);

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeMode !== 'none') {
        this.close();
      }
    });
  }

  public close(): void {
    this.activeMode = 'none';
    this.backdropEl.classList.remove('open');
    this.contentEl.innerHTML = '';
    this.cb.onPauseChange(false);
    this.cb.onSettingsChanged();
  }

  // --- 1. CADERNO DE CAMPO & CONQUISTAS (SV-028) ---
  public openNotebook(): void {
    this.activeMode = 'notebook';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderNotebook();
  }

  private renderNotebook(): void {
    const state = this.sim.getState();
    const unlockedEntries = new Set(state.notebook.unlockedEntryIds);
    const unlockedAch = new Set(state.notebook.unlockedAchievementIds);
    const catalog = this.registry.notebook;

    const categoryLabels: Record<string, string> = {
      receita: '🍲 Receita',
      causo: '📖 Causo',
      selo: '🏅 Selo',
      polaroid: '📷 Polaroid',
    };

    const entriesHtml = catalog.entries
      .map((entry) => {
        const isUnlocked = unlockedEntries.has(entry.id);
        return `
          <article class="notebook-card ${isUnlocked ? 'unlocked' : 'locked'}" data-testid="notebook-entry-${entry.id}">
            <div class="notebook-meta">
              <span class="pill ${isUnlocked ? 'done' : ''}">${categoryLabels[entry.category] ?? entry.category}</span>
              <span class="tablet-sub">${isUnlocked ? entry.authorPtBr : 'Bloqueado — continue explorando Serra Clara'}</span>
            </div>
            <strong>${isUnlocked ? entry.titlePtBr : '???'}</strong>
            <p>${isUnlocked ? entry.bodyPtBr : 'Descubra este registro visitando moradores, quintais ou eventos da comunidade.'}</p>
          </article>
        `;
      })
      .join('');

    const achHtml = catalog.achievements
      .map((ach) => {
        const done = unlockedAch.has(ach.id);
        return `
          <div class="equip-row ${done ? 'ach-done' : ''}" data-testid="ach-${ach.id}">
            <div>
              <strong>${ach.icon} ${ach.titlePtBr}</strong>
              <div class="tablet-sub">${ach.descriptionPtBr}</div>
            </div>
            <span class="pill ${done ? 'done' : ''}">${done ? 'Desbloqueada ✓' : 'Pendente'}</span>
          </div>
        `;
      })
      .join('');

    this.contentEl.innerHTML = `
      <div class="modal-card wide scrollable-modal" data-testid="notebook-modal">
        <header class="modal-header">
          <div>
            <h3>Caderno de Campo do Alex & Conquistas</h3>
            <span class="badge">Registros: ${unlockedEntries.size}/${catalog.entries.length} • Conquistas: ${unlockedAch.size}/${catalog.achievements.length} • Versão 1.0</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="phase7-close">Fechar [Esc]</button>
        </header>

        <section class="p4-section">
          <h4>Receitas, Causos, Selos & Polaroids de Serra Clara</h4>
          <div class="notebook-grid">${entriesHtml}</div>
        </section>

        <section class="p4-section">
          <h4>Conquistas da Microárea 04</h4>
          <div class="equip-list">${achHtml}</div>
        </section>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="phase7-close"]')?.addEventListener('click', () => this.close());
  }

  // --- 2. DIFICULDADE, ACESSIBILIDADE & ÁUDIO (SV-028) ---
  public openSettings(): void {
    this.activeMode = 'settings';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderSettings();
  }

  private renderSettings(): void {
    const settings = this.sim.getState().settings;
    const profiles: DifficultyProfile[] = ['tranquilo', 'padrao', 'plantao_pesado'];

    const diffHtml = profiles
      .map((prof) => {
        const info = getDifficultyModifiers(prof);
        const active = settings.difficulty === prof;
        return `
          <button
            type="button"
            class="route-card ${active ? 'selected' : ''}"
            data-set-diff="${prof}"
            data-testid="diff-${prof}"
          >
            <strong>${active ? '✓ ' : ''}${info.labelPtBr}</strong>
            <span>${info.descriptionPtBr}</span>
          </button>
        `;
      })
      .join('');

    const a11y = settings.accessibility;
    const musicPct = Math.round(a11y.musicVolume * 100);
    const sfxPct = Math.round(a11y.sfxVolume * 100);

    this.contentEl.innerHTML = `
      <div class="modal-card wide scrollable-modal" data-testid="settings-modal">
        <header class="modal-header">
          <div>
            <h3>Opções — Dificuldade, Acessibilidade & Áudio (v1.0)</h3>
            <span class="badge">Ajustável a qualquer momento sem perder progresso</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="phase7-close">Fechar [Esc]</button>
        </header>

        <section class="p4-section">
          <h4>Perfil de Dificuldade</h4>
          <div class="settings-diff-grid">${diffHtml}</div>
        </section>

        <section class="p4-section">
          <h4>Acessibilidade Visual & Conforto</h4>
          <div class="a11y-list">
            <label class="chart-referral">
              <input type="checkbox" data-a11y="cleanFont" data-testid="a11y-clean-font" ${a11y.cleanFont ? 'checked' : ''} />
              <span><strong>Fonte Limpa (Sans-Serif)</strong> — aumenta a legibilidade em diálogos longos, Tablet e Caderno de Campo.</span>
            </label>
            <label class="chart-referral">
              <input type="checkbox" data-a11y="highContrastClues" data-testid="a11y-high-contrast" ${a11y.highContrastClues ? 'checked' : ''} />
              <span><strong>Alto Contraste de Pistas & UI</strong> — reforça bordas de interface e círculos de criadouros nos quintais.</span>
            </label>
            <label class="chart-referral">
              <input type="checkbox" data-a11y="reducedMotion" data-testid="a11y-reduced-motion" ${a11y.reducedMotion ? 'checked' : ''} />
              <span><strong>Redução de Movimento & Flashes</strong> — desativa fades de transição de porta e pulsos de animação.</span>
            </label>
          </div>
        </section>

        <section class="p4-section">
          <h4>Mixagem de Áudio Independente</h4>
          <div class="summary-grid">
            <label class="volume-row">
              <span>Música / Trilha: <strong data-testid="vol-music-val">${musicPct}%</strong></span>
              <input type="range" min="0" max="100" value="${musicPct}" data-vol="musicVolume" data-testid="vol-music" />
            </label>
            <label class="volume-row">
              <span>Efeitos Sonoros (SFX): <strong data-testid="vol-sfx-val">${sfxPct}%</strong></span>
              <input type="range" min="0" max="100" value="${sfxPct}" data-vol="sfxVolume" data-testid="vol-sfx" />
            </label>
          </div>
        </section>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="phase7-close"]')?.addEventListener('click', () => this.close());

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-set-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prof = btn.dataset.setDiff as DifficultyProfile;
        this.sim.setDifficulty(prof);
        this.cb.onPlaySfx('stamp');
        this.cb.onSettingsChanged();
        this.cb.onToast(`Dificuldade alterada para: ${getDifficultyModifiers(prof).labelPtBr}`);
        this.renderSettings();
      });
    });

    this.contentEl.querySelectorAll<HTMLInputElement>('[data-a11y]').forEach((input) => {
      input.addEventListener('change', () => {
        const key = input.dataset.a11y as 'cleanFont' | 'highContrastClues' | 'reducedMotion';
        this.sim.updateAccessibility({ [key]: Boolean(input.checked) });
        this.cb.onPlaySfx('click');
        this.cb.onSettingsChanged();
      });
    });

    this.contentEl.querySelectorAll<HTMLInputElement>('[data-vol]').forEach((slider) => {
      slider.addEventListener('input', () => {
        const key = slider.dataset.vol as 'musicVolume' | 'sfxVolume';
        const val = Number(slider.value) / 100;
        this.sim.updateAccessibility({ [key]: val });
        const label = this.contentEl.querySelector(
          key === 'musicVolume' ? '[data-testid="vol-music-val"]' : '[data-testid="vol-sfx-val"]',
        );
        if (label) label.textContent = `${slider.value}%`;
        this.cb.onSettingsChanged();
      });
    });
  }
}
