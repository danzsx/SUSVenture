import type { CampaignEndingReport } from '@core/campaign/ending-system';
import { getItemDimensions } from '@core/player/backpack';
import { getCurrentBeat } from '@core/minigames/social-harmony';
import type { DayEndSummary, GameSimulation } from '@core/simulation';
import { getWeatherModifiers } from '@core/time/weather';
import type { SocialMove } from '@schemas/dialogue';
import type { BreedingAction, HouseholdData, YardBreedingSlot } from '@schemas/household';
import type { ContentRegistry } from '@game/content-registry';

export interface OverlayCallbacks {
  onPauseChange: (paused: boolean) => void;
  onToast: (messagePtBr: string) => void;
  onStateUpdated: () => void;
  onAfterDayAdvance: () => void;
  onPlaySfx: (kind: 'click' | 'stamp' | 'success' | 'error' | 'door' | 'bark' | 'water') => void;
}

export class OverlayManager {
  private readonly host: HTMLElement;
  private readonly sim: GameSimulation;
  private readonly registry: ContentRegistry;
  private readonly cb: OverlayCallbacks;

  private activeModal:
    | 'none'
    | 'backpack'
    | 'tablet'
    | 'social'
    | 'yard'
    | 'chart'
    | 'route'
    | 'day-summary'
    | 'ending' = 'none';
  private selectedInstanceId: string | null = null;
  private activeYardTarget: { household: HouseholdData; slot: YardBreedingSlot } | null = null;
  private activeChartHouseholdId: string | null = null;
  private chartFlaggedIds = new Set<string>();
  private chartReferralChecked = false;
  private routeDraftStops: string[] = [];
  private timingValue = 50;
  private timingDir = 1;
  private timingTimer: number | null = null;

  private backdropEl!: HTMLElement;
  private contentEl!: HTMLElement;

  constructor(
    root: HTMLElement,
    sim: GameSimulation,
    registry: ContentRegistry,
    cb: OverlayCallbacks,
  ) {
    this.host = root;
    this.sim = sim;
    this.registry = registry;
    this.cb = cb;
    this.mount();
  }

  private mount(): void {
    this.backdropEl = document.createElement('div');
    this.backdropEl.className = 'modal-backdrop';
    this.backdropEl.dataset.testid = 'modal-backdrop';
    this.contentEl = document.createElement('div');
    this.contentEl.className = 'modal-shell';
    this.backdropEl.appendChild(this.contentEl);
    this.host.appendChild(this.backdropEl);

    window.addEventListener('keydown', (e) => {
      if (this.activeModal === 'none') return;
      if (e.key === 'Escape' && this.activeModal !== 'day-summary') {
        this.close();
      } else if ((e.key === 'r' || e.key === 'R') && this.activeModal === 'backpack') {
        this.rotateSelectedBackpackItem();
      }
    });
  }

  public isOpen(): boolean {
    return this.activeModal !== 'none';
  }

  public close(): void {
    if (this.timingTimer !== null) {
      window.clearInterval(this.timingTimer);
      this.timingTimer = null;
    }
    if (this.activeModal === 'social') {
      this.sim.cancelSocialEncounter();
    }
    this.activeModal = 'none';
    this.activeYardTarget = null;
    this.backdropEl.classList.remove('open');
    this.contentEl.innerHTML = '';
    this.cb.onPauseChange(false);
    this.cb.onStateUpdated();
  }

  // --- 1. MOCHILA TÁTICA 4x3 ---
  public openBackpack(): void {
    if (this.activeModal === 'backpack') {
      this.close();
      return;
    }
    this.activeModal = 'backpack';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderBackpack();
  }

  private renderBackpack(): void {
    const state = this.sim.getState();
    const bp = state.backpack;
    const weight = this.sim.getBackpackWeightStats();
    const inUbs = state.player.zoneId === 'ubs-jardim-esperanca';

    const selected = bp.items.find((i) => i.instanceId === this.selectedInstanceId) ?? bp.items[0] ?? null;
    this.selectedInstanceId = selected?.instanceId ?? null;
    const selectedDef = selected ? this.registry.itemsById[selected.itemId] : null;

    const cellsHtml: string[] = [];
    for (let y = 0; y < bp.rows; y += 1) {
      for (let x = 0; x < bp.cols; x += 1) {
        cellsHtml.push(
          `<button type="button" class="bp-cell" data-x="${x}" data-y="${y}" style="grid-column: ${x + 1}; grid-row: ${y + 1};" title="Mover item selecionado para (${x},${y})"></button>`,
        );
      }
    }

    const itemsHtml = bp.items
      .map((entry) => {
        const def = this.registry.itemsById[entry.itemId];
        if (!def) return '';
        const dim = getItemDimensions(def, entry.rotated);
        const isSel = entry.instanceId === this.selectedInstanceId;
        const chargesText = def.maxCharges > 0 ? `${entry.charges}/${def.maxCharges}` : '';
        return `
          <button
            type="button"
            class="bp-item ${isSel ? 'selected' : ''}"
            data-testid="bp-item-${entry.itemId}"
            data-instance="${entry.instanceId}"
            style="
              grid-column: ${entry.x + 1} / span ${dim.width};
              grid-row: ${entry.y + 1} / span ${dim.height};
              --item-accent: ${def.colorHex};
            "
          >
            ${chargesText ? `<span class="bp-item-charges">${chargesText}</span>` : ''}
            <img class="px-icon bp-item-icon" src="/assets/ui/item-${entry.itemId}.png" alt="" />
            <span class="bp-item-name">${def.shortLabelPtBr}</span>
            <span class="bp-item-weight">${def.weightGrams}g</span>
          </button>
        `;
      })
      .join('');

    const stashHtml = inUbs
      ? `
        <div class="bp-stash">
          <h4>Armário de Insumos da UBS</h4>
          <div class="bp-stash-list">
            ${this.registry.items
              .filter((it) => it.removable)
              .map(
                (it) => `
                  <button type="button" class="pixel-btn small stash-btn" data-add-item="${it.id}">
                    <img class="px-icon mini-icon" src="/assets/ui/item-${it.id}.png" alt="" />
                    <span>+ ${it.shortLabelPtBr} (${it.width}×${it.height})</span>
                  </button>
                `,
              )
              .join('')}
          </div>
          <button type="button" class="pixel-btn accent" data-testid="bp-refill">
            Reabastecer Cargas & Bateria (UBS)
          </button>
        </div>
      `
      : `<p class="modal-hint">Dica: visite a UBS Jardim Esperança para adicionar ou reabastecer insumos.</p>`;

    this.contentEl.innerHTML = `
      <div class="modal-card wide" data-testid="backpack-modal">
        <header class="modal-header">
          <div>
            <h3>Mochila Tática (${bp.cols}×${bp.rows})</h3>
            <span class="badge weight-${weight.status}" data-testid="bp-weight">
              ${weight.totalGrams}g / 2600g • ${weight.labelPtBr}
            </span>
          </div>
          <button type="button" class="pixel-btn" data-testid="modal-close">Fechar [Esc]</button>
        </header>

        <div class="bp-layout">
          <div class="bp-grid-wrap">
            <div class="bp-grid" style="grid-template-columns: repeat(${bp.cols}, 68px); grid-template-rows: repeat(${bp.rows}, 58px);">
              ${cellsHtml.join('')}
              ${itemsHtml}
            </div>
            <p class="modal-hint">Clique num item para selecionar; clique numa célula vazia para reposicionar ou gire com [R].</p>
          </div>

          <div class="bp-side">
            ${
              selected && selectedDef
                ? `
                  <div class="bp-detail">
                    <h4>${selectedDef.namePtBr}</h4>
                    <p>${selectedDef.descriptionPtBr}</p>
                    <p class="bp-meta">Tamanho: ${selectedDef.width}×${selectedDef.height} • Peso: ${selectedDef.weightGrams}g</p>
                    <div class="bp-actions">
                      <button type="button" class="pixel-btn" data-testid="bp-rotate">Girar [R]</button>
                      ${
                        selectedDef.removable
                          ? `<button type="button" class="pixel-btn danger" data-testid="bp-remove">Remover</button>`
                          : `<span class="badge">Item Essencial</span>`
                      }
                    </div>
                  </div>
                `
                : '<p>Selecione um item na grade.</p>'
            }
            ${stashHtml}
          </div>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());

    this.contentEl.querySelectorAll<HTMLButtonElement>('.bp-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedInstanceId = btn.dataset.instance ?? null;
        this.renderBackpack();
      });
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('.bp-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        if (!this.selectedInstanceId) return;
        const x = Number(cell.dataset.x);
        const y = Number(cell.dataset.y);
        const cur = this.sim.getState().backpack.items.find((i) => i.instanceId === this.selectedInstanceId);
        if (!cur) return;
        const ok = this.sim.moveBackpackItem(cur.instanceId, x, y, cur.rotated);
        if (!ok) this.cb.onToast('Não cabe nessa posição! Tente girar [R] ou abrir espaço.');
        this.renderBackpack();
      });
    });

    this.contentEl.querySelector('[data-testid="bp-rotate"]')?.addEventListener('click', () => {
      this.rotateSelectedBackpackItem();
    });

    this.contentEl.querySelector('[data-testid="bp-remove"]')?.addEventListener('click', () => {
      if (!this.selectedInstanceId) return;
      this.sim.removeBackpackItem(this.selectedInstanceId);
      this.selectedInstanceId = null;
      this.renderBackpack();
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-add-item]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const itemId = btn.dataset.addItem ?? '';
        const ok = this.sim.addBackpackItem(itemId);
        if (!ok) this.cb.onToast('Sem espaço livre na grade 4×3! Remova ou reorganize itens.');
        this.renderBackpack();
      });
    });

    this.contentEl.querySelector('[data-testid="bp-refill"]')?.addEventListener('click', () => {
      this.sim.refillSuppliesAtUbs();
      this.cb.onToast('Insumos reabastecidos e bateria do Tablet em 100%!');
      this.renderBackpack();
    });
  }

  private rotateSelectedBackpackItem(): void {
    if (!this.selectedInstanceId) return;
    const cur = this.sim.getState().backpack.items.find((i) => i.instanceId === this.selectedInstanceId);
    if (!cur) return;
    const ok = this.sim.moveBackpackItem(cur.instanceId, cur.x, cur.y, !cur.rotated);
    if (!ok) {
      this.cb.onToast('Sem espaço para girar nesse canto da grade!');
    }
    this.renderBackpack();
  }

  // --- 2. TABLET e-SUS ---
  public openTablet(): void {
    if (this.activeModal === 'tablet') {
      this.close();
      return;
    }
    this.activeModal = 'tablet';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderTablet();
  }

  private renderTablet(): void {
    const state = this.sim.getState();
    const inUbs = state.player.zoneId === 'ubs-jardim-esperanca';
    const pendingCount = Object.values(state.households).filter((h) => h.pendingSync).length;

    const rowsHtml = this.registry.households
      .map((h) => {
        const rt = state.households[h.id];
        const visitBadge = rt?.visitedToday ? '✓ Visita' : '○ Visita';
        const yardBadge = rt?.yardInspectedToday
          ? rt.yardClearedPerfectly
            ? '★ Quintal 100%'
            : '✓ Quintal'
          : '○ Quintal';
        const chartBadge = rt?.chartAuditedToday ? '✓ Prontuário' : '○ Prontuário';
        const syncBadge = rt?.syncedToday
          ? 'Sincronizado'
          : rt?.pendingSync
            ? 'Pendente Sync'
            : 'A visitar';
        return `
          <div class="tablet-row" data-testid="tablet-house-${h.id}">
            <div>
              <strong>${h.address}</strong> — ${this.registry.npcsById[h.primaryNpcId]?.name ?? ''}
              <div class="tablet-sub">${h.priorityLabelPtBr}</div>
            </div>
            <div class="tablet-badges">
              <span class="pill ${rt?.visitedToday ? 'done' : ''}">${visitBadge}</span>
              <span class="pill ${rt?.yardInspectedToday ? 'done' : ''}">${yardBadge}</span>
              <span class="pill ${rt?.chartAuditedToday ? 'done' : ''}">${chartBadge}</span>
              <span class="pill ${rt?.syncedToday ? 'done' : rt?.pendingSync ? 'warn' : ''}">${syncBadge}</span>
            </div>
          </div>
        `;
      })
      .join('');

    const activeEvents = this.sim.getActiveWorldEvents();
    const completedSet = new Set(state.campaign.completedQuestIds);
    const visibleQuests = this.registry.quests.filter(
      (q) => q.act <= state.campaign.currentAct || completedSet.has(q.id),
    );
    const questsHtml = visibleQuests
      .map((q) => {
        const done = completedSet.has(q.id);
        return `
          <div class="tablet-quest-row ${done ? 'done' : ''}" data-testid="tablet-quest-${q.id}">
            <div>
              <strong>${done ? '✓' : '○'} [Ato ${q.act}] ${q.titlePtBr}</strong>
              <div class="tablet-sub">${q.summaryPtBr}</div>
            </div>
            <span class="pill ${done ? 'done' : ''}">${done ? 'Concluída' : `+${q.rewardProbationScore} pts`}</span>
          </div>
        `;
      })
      .join('');

    const eventsHtml =
      activeEvents.length > 0
        ? activeEvents
            .map(
              (ev) => `
                <div class="tablet-alert-banner" data-testid="tablet-event-${ev.id}">
                  <strong>${ev.titlePtBr}</strong> — ${ev.descriptionPtBr}
                </div>
              `,
            )
            .join('')
        : `<div class="tablet-sub">Sem alertas epidemiológicos ativos hoje. Índice de risco de dengue: ${state.campaign.dengueRiskLevel}%.</div>`;

    const canEvaluateEnding = state.campaign.currentAct >= 4 || state.clock.day >= 49;

    this.contentEl.innerHTML = `
      <div class="modal-card wide scrollable-modal" data-testid="tablet-modal">
        <header class="modal-header">
          <div>
            <h3>Tablet e-SUS • Microárea 04 (Ato ${state.campaign.currentAct})</h3>
            <span class="badge">Bateria: ${Math.round(state.player.tabletBattery)}% • Probatório: ${state.daily.probationScore} pts • Dengue: ${state.campaign.dengueRiskLevel}% • Horta: ${state.campaign.hortaStage}/3</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="modal-close">Fechar [Esc]</button>
        </header>

        <div class="tablet-list">${rowsHtml}</div>

        <section class="tablet-campaign" data-testid="tablet-campaign-section">
          <h4>Alertas & Missões da Campanha (Atos I a IV)</h4>
          ${eventsHtml}
          <div class="tablet-quest-list">${questsHtml}</div>
        </section>

        <footer class="tablet-footer">
          <span>Visitas: <strong>${state.daily.visitsCompleted}/4</strong> • Quintais: <strong>${state.daily.yardsCleared}/4</strong> • Prontuários: <strong>${state.daily.chartsAudited}/4</strong></span>
          <div class="bp-actions" style="margin-bottom:0">
            <button type="button" class="pixel-btn" data-testid="tablet-route-btn">Rota (${state.routePlan.stops.length}/3)</button>
            ${
              canEvaluateEnding
                ? `<button type="button" class="pixel-btn accent" data-testid="tablet-final-eval-btn">Avaliação Final do Probatório</button>`
                : ''
            }
            ${
              inUbs
                ? `<button type="button" class="pixel-btn accent" data-testid="tablet-sync-btn">Sincronizar (${pendingCount})</button>`
                : ''
            }
          </div>
        </footer>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelector('[data-testid="tablet-route-btn"]')?.addEventListener('click', () => {
      this.openRoutePlanner();
    });
    this.contentEl.querySelector('[data-testid="tablet-final-eval-btn"]')?.addEventListener('click', () => {
      const report = this.sim.evaluateFinalProbationEnding();
      this.cb.onPlaySfx('success');
      this.openEndingReport(report);
    });
    this.contentEl.querySelector('[data-testid="tablet-sync-btn"]')?.addEventListener('click', () => {
      const res = this.sim.syncTabletAtUbs();
      this.cb.onPlaySfx('stamp');
      this.cb.onToast(res.messagePtBr);
      this.renderTablet();
    });
  }

  // --- 3. SINTONIA DO PAPO v1 ---
  public openSocialEncounter(npcId: string): void {
    const started = this.sim.beginSocialEncounter(npcId);
    if (!started) return;
    this.activeModal = 'social';
    this.timingValue = 50;
    this.timingDir = 1;
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderSocialEncounter();
  }

  private renderSocialEncounter(lastResultText?: string): void {
    if (this.timingTimer !== null) {
      window.clearInterval(this.timingTimer);
      this.timingTimer = null;
    }

    const active = this.sim.getActiveSocialEncounter();
    if (!active) {
      // Finalizado!
      this.contentEl.innerHTML = `
        <div class="modal-card" data-testid="social-modal">
          <header class="modal-header">
            <h3>Visita Concluída</h3>
          </header>
          <p class="social-speech" data-testid="social-result">${lastResultText ?? 'Visita registrada no Tablet e-SUS!'}</p>
          <div class="modal-actions">
            <button type="button" class="pixel-btn accent" data-testid="social-finish-btn">Continuar</button>
          </div>
        </div>
      `;
      this.contentEl.querySelector('[data-testid="social-finish-btn"]')?.addEventListener('click', () => {
        this.close();
      });
      return;
    }

    const { encounter, state } = active;
    const beat = getCurrentBeat(encounter, state);
    const npc = this.registry.npcsById[encounter.npcId];
    if (!beat || !npc) return;

    const timingBarHtml = beat.requiresTimingWindow
      ? `
        <div class="timing-wrap" data-testid="social-timing-bar">
          <div class="timing-label">Pausa de Saída — clique em <strong>Redirecionar</strong> quando o marcador passar na faixa verde!</div>
          <div class="timing-track">
            <div class="timing-zone"></div>
            <div class="timing-marker" data-testid="social-timing-marker" style="left: ${this.timingValue}%"></div>
          </div>
        </div>
      `
      : '';

    const emotionSuffix =
      beat.cue === 'resistance' || beat.cue === 'fake_news'
        ? '-grumpy'
        : beat.cue === 'vent' || beat.cue === 'clinical_hint'
          ? '-worried'
          : beat.cue === 'closing'
            ? '-happy'
            : '';

    this.contentEl.innerHTML = `
      <div class="modal-card wide" data-testid="social-modal">
        <header class="modal-header">
          <div>
            <h3>${encounter.titlePtBr}</h3>
            <span class="badge cue-${beat.cue}" data-testid="social-cue">${beat.cueLabelPtBr} (${state.beatIndex + 1}/${encounter.beats.length})</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="modal-close">Sair [Esc]</button>
        </header>

        <div class="social-meters">
          <div>Sintonia: <strong data-testid="social-harmony">${state.harmony}%</strong></div>
          <div>Paciência: <strong data-testid="social-patience">${state.patience}%</strong></div>
        </div>

        <div class="social-stage">
          <img class="dialogue-portrait" data-testid="social-portrait" src="/assets/portraits/${npc.appearance.portraitKey}${emotionSuffix}.png" alt="${npc.name}" />
          <div>
            <p class="social-speech" data-testid="social-text">“${beat.textPtBr}”</p>
            ${state.lastFeedbackPtBr ? `<p class="social-feedback">${state.lastFeedbackPtBr}</p>` : ''}
          </div>
        </div>

        ${timingBarHtml}

        <div class="social-moves">
          <button type="button" class="pixel-btn" data-move="validate" data-testid="move-validate">1. Validar & Ouvir</button>
          <button type="button" class="pixel-btn" data-move="redirect" data-testid="move-redirect">2. Redirecionar na Pausa</button>
          <button type="button" class="pixel-btn" data-move="present_fact" data-testid="move-present_fact">3. Mostrar Fato / Folheto</button>
          <button type="button" class="pixel-btn accent" data-move="close_warmly" data-testid="move-close_warmly">4. Despedir com Jeito</button>
        </div>
      </div>
    `;

    if (beat.requiresTimingWindow) {
      const marker = this.contentEl.querySelector<HTMLElement>('[data-testid="social-timing-marker"]');
      this.timingTimer = window.setInterval(() => {
        this.timingValue += this.timingDir * 4;
        if (this.timingValue >= 95) {
          this.timingValue = 95;
          this.timingDir = -1;
        } else if (this.timingValue <= 5) {
          this.timingValue = 5;
          this.timingDir = 1;
        }
        if (marker) marker.style.left = `${this.timingValue}%`;
      }, 45);
    }

    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-move]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const move = btn.dataset.move as SocialMove;
        const res = this.sim.playSocialMove(move, this.timingValue);
        if (!res) return;
        if (res.state.finished) {
          this.cb.onToast(
            res.state.succeeded
              ? `Visita registrada! Ritmo x${this.sim.getState().player.rhythmMultiplier.toFixed(1)}`
              : 'Visita encerrada — ficha anotada no Tablet.',
          );
          this.renderSocialEncounter(res.state.lastFeedbackPtBr);
        } else {
          this.renderSocialEncounter();
        }
      });
    });
  }

  // --- 4. CAÇA AO FOCO (VISTORIA DE QUINTAL) ---
  public openYardAction(household: HouseholdData, slot: YardBreedingSlot): void {
    this.activeModal = 'yard';
    this.activeYardTarget = { household, slot };
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderYardAction();
  }

  private renderYardAction(): void {
    if (!this.activeYardTarget) return;
    const { household, slot } = this.activeYardTarget;
    const progress = this.sim.getYardProgress(household.id);
    const larv = this.sim.getState().backpack.items.find((i) => i.itemId === 'kit-larvicida');
    const larvCharges = larv?.charges ?? 0;

    this.contentEl.innerHTML = `
      <div class="modal-card" data-testid="yard-action-modal">
        <header class="modal-header">
          <div>
            <h3>Caça ao Foco — ${household.address}</h3>
            <span class="badge">Resolvidos: ${progress.resolvedIds.length}/${household.yardBreedingSlots.length} • Larvicida: ${larvCharges}</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="modal-close">Voltar [Esc]</button>
        </header>

        <div class="yard-target">
          <strong data-testid="yard-slot-label">${slot.labelPtBr}</strong>
          <p class="modal-hint">${slot.hintPtBr}</p>
        </div>

        <div class="social-moves">
          <button type="button" class="pixel-btn" data-yard-action="flip" data-testid="yard-act-flip">Virar / Esvaziar</button>
          <button type="button" class="pixel-btn" data-yard-action="larvicide" data-testid="yard-act-larvicide">Aplicar Larvicida (${larvCharges})</button>
          <button type="button" class="pixel-btn" data-yard-action="flag_mutirao" data-testid="yard-act-flag_mutirao">Sinalizar p/ Mutirão</button>
          <button type="button" class="pixel-btn accent" data-yard-action="safe_ignore" data-testid="yard-act-safe_ignore">Deixar Seguro (Não é foco)</button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-yard-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.yardAction as BreedingAction;
        const outcome = this.sim.resolveYardSpot(household.id, slot.slotId, action);
        this.cb.onToast(
          outcome.yardCompleted
            ? outcome.perfectClear
              ? '★ Quintal Zerado! Perfeição registrada no Tablet e-SUS!'
              : 'Quintal vistoriado! Sincronize a ficha na UBS.'
            : outcome.feedbackPtBr,
        );
        if (outcome.correct) {
          this.close();
        } else {
          this.renderYardAction();
        }
      });
    });
  }

    // --- 5. DETETIVE DO e-SUS (CONFERÊNCIA DE PRONTUÁRIO) ---
  public openChartAudit(householdId: string): void {
    const chart = this.sim.findChartForHousehold(householdId);
    if (!chart) {
      this.cb.onToast('Nenhum prontuário disponível para esta casa.');
      return;
    }
    this.activeModal = 'chart';
    this.activeChartHouseholdId = householdId;
    this.chartFlaggedIds = new Set();
    this.chartReferralChecked = false;
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderChartAudit();
  }

  private renderChartAudit(): void {
    if (!this.activeChartHouseholdId) return;
    const chart = this.sim.findChartForHousehold(this.activeChartHouseholdId);
    if (!chart) return;

    const rowsHtml = chart.fields
      .map((field) => {
        const flagged = this.chartFlaggedIds.has(field.fieldId);
        return `
          <div class="chart-row ${flagged ? 'flagged' : ''}" data-testid="chart-row-${field.fieldId}">
            <div class="chart-col">
              <div class="chart-label">${field.labelPtBr}</div>
              <div class="chart-recorded">Ficha: ${field.recordedValuePtBr}</div>
            </div>
            <div class="chart-col">
              <div class="chart-clue">Evidência na casa: ${field.observedCluePtBr}</div>
            </div>
            <button
              type="button"
              class="pixel-btn small ${flagged ? 'danger' : ''}"
              data-toggle-field="${field.fieldId}"
              data-testid="chart-flag-${field.fieldId}"
            >
              ${flagged ? '✓ Divergente' : 'Marcar Erro'}
            </button>
          </div>
        `;
      })
      .join('');

    this.contentEl.innerHTML = `
      <div class="modal-card wide" data-testid="chart-modal">
        <header class="modal-header">
          <div>
            <h3>Detetive do e-SUS — ${chart.titlePtBr}</h3>
            <span class="badge">${chart.contextPtBr}</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="modal-close">Fechar [Esc]</button>
        </header>

        <div class="chart-list">${rowsHtml}</div>

        <label class="chart-referral">
          <input type="checkbox" data-testid="chart-referral-check" ${this.chartReferralChecked ? 'checked' : ''} />
          <span>${chart.referralLabelPtBr}</span>
        </label>

        <div class="modal-actions">
          <button type="button" class="pixel-btn accent" data-testid="chart-submit-btn">
            Carimbar Prontuário no Tablet
          </button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-toggle-field]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fid = btn.dataset.toggleField ?? '';
        if (this.chartFlaggedIds.has(fid)) this.chartFlaggedIds.delete(fid);
        else this.chartFlaggedIds.add(fid);
        this.cb.onPlaySfx('click');
        this.renderChartAudit();
      });
    });

    const refBox = this.contentEl.querySelector<HTMLInputElement>('[data-testid="chart-referral-check"]');
    refBox?.addEventListener('change', () => {
      this.chartReferralChecked = Boolean(refBox.checked);
      this.cb.onPlaySfx('click');
    });

    this.contentEl.querySelector('[data-testid="chart-submit-btn"]')?.addEventListener('click', () => {
      if (!this.activeChartHouseholdId) return;
      const res = this.sim.submitChartAudit(this.activeChartHouseholdId, {
        flaggedFieldIds: [...this.chartFlaggedIds],
        referralChecked: this.chartReferralChecked,
      });
      if (res) {
        this.cb.onPlaySfx(res.perfect ? 'stamp' : 'click');
        this.cb.onToast(`${res.feedbackPtBr} (+${res.pointsEarned} pts)`);
      }
      this.close();
    });
  }

  // --- 6. PLANEJAMENTO MATINAL DE ROTA (MURAL DA UBS) ---
  public openRoutePlanner(): void {
    this.activeModal = 'route';
    this.routeDraftStops = [...this.sim.getState().routePlan.stops];
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderRoutePlanner();
  }

  private renderRoutePlanner(): void {
    const cardsHtml = this.registry.households
      .map((h) => {
        const orderIdx = this.routeDraftStops.indexOf(h.id);
        const npc = this.registry.npcsById[h.primaryNpcId];
        return `
          <button
            type="button"
            class="route-card ${orderIdx >= 0 ? 'selected' : ''}"
            data-route-stop="${h.id}"
            data-testid="route-stop-${h.id}"
          >
            <strong>${orderIdx >= 0 ? `#${orderIdx + 1} ` : ''}${h.address}</strong>
            <span>${npc?.name ?? ''} • ${h.priorityLabelPtBr}</span>
          </button>
        `;
      })
      .join('');

    this.contentEl.innerHTML = `
      <div class="modal-card wide" data-testid="route-modal">
        <header class="modal-header">
          <div>
            <h3>Mural da Microárea 04 — Planejamento de Rota</h3>
            <span class="badge">Escolha 2 a 3 paradas na ordem desejada para ganhar bônus ★ Rota Otimizada (+60 pts)!</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="modal-close">Fechar [Esc]</button>
        </header>

        <div class="route-grid">${cardsHtml}</div>

        <footer class="tablet-footer">
          <span>Paradas marcadas: <strong>${this.routeDraftStops.length}/3</strong></span>
          <div class="bp-actions" style="margin-bottom:0">
            <button type="button" class="pixel-btn" data-testid="route-clear-btn">Limpar</button>
            <button type="button" class="pixel-btn accent" data-testid="route-save-btn">Fixar Alfinetes da Rota</button>
          </div>
        </footer>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-route-stop]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.routeStop ?? '';
        const idx = this.routeDraftStops.indexOf(sid);
        if (idx >= 0) {
          this.routeDraftStops.splice(idx, 1);
        } else if (this.routeDraftStops.length < 3) {
          this.routeDraftStops.push(sid);
        }
        this.cb.onPlaySfx('click');
        this.renderRoutePlanner();
      });
    });

    this.contentEl.querySelector('[data-testid="route-clear-btn"]')?.addEventListener('click', () => {
      this.routeDraftStops = [];
      this.renderRoutePlanner();
    });

    this.contentEl.querySelector('[data-testid="route-save-btn"]')?.addEventListener('click', () => {
      this.sim.setRoutePlan(this.routeDraftStops);
      this.cb.onPlaySfx('stamp');
      this.cb.onToast(
        this.routeDraftStops.length >= 2
          ? `Rota com ${this.routeDraftStops.length} paradas fixada no Tablet!`
          : 'Rota limpa.',
      );
      this.close();
    });
  }

  // --- 7. RESUMO DO DIA (AO DORMIR NA KITNET) ---
  public openDaySummary(summary: DayEndSummary): void {
    this.activeModal = 'day-summary';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    const weatherLabel = getWeatherModifiers(summary.nextWeather).labelPtBr;

    this.contentEl.innerHTML = `
      <div class="modal-card" data-testid="day-summary-modal">
        <header class="modal-header">
          <h3>Fim do Dia ${summary.dayCompleted} — Serra Clara</h3>
        </header>
        <div class="summary-grid">
          <div>Visitas concluídas: <strong>${summary.visitsCompleted}</strong></div>
          <div>Quintais vistoriados: <strong>${summary.yardsCleared}</strong></div>
          <div>Prontuários auditados: <strong>${summary.chartsAudited}</strong></div>
          <div>Fichas sincronizadas na UBS: <strong>${summary.recordsSynced}</strong></div>
          <div>Rota Otimizada: <strong>${summary.routeBonusAchieved ? '★ Concluída (+60)' : 'Não concluída'}</strong></div>
          <div>Pontuação do Probatório: <strong>${summary.probationScore} pts</strong></div>
          <div>Descanso: <strong>${summary.sleptLate ? 'Dormiu tarde (-15 Fôlego)' : 'Sono em dia (100 Fôlego)'}</strong></div>
          <div>Previsão de amanhã: <strong>${weatherLabel}</strong></div>
        </div>
        ${summary.paydayReport ? `<p class="social-feedback" data-testid="payday-report">${summary.paydayReport.messagePtBr}</p>` : ''}
        <div class="modal-actions">
          <button type="button" class="pixel-btn accent" data-testid="day-summary-continue">
            Acordar no Dia ${summary.dayCompleted + 1}
          </button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="day-summary-continue"]')?.addEventListener('click', () => {
      this.close();
      this.cb.onAfterDayAdvance();
    });
  }

  // --- 8. EPÍLOGO RAMIFICADO & PÓS-JOGO LIVRE (SV-026) ---
  public openEndingReport(report: CampaignEndingReport): void {
    this.activeModal = 'ending';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);

    this.contentEl.innerHTML = `
      <div class="modal-card wide scrollable-modal" data-testid="ending-modal">
        <header class="modal-header">
          <div>
            <h3 data-testid="ending-title">${report.titlePtBr}</h3>
            <span class="badge">${report.subtitlePtBr}</span>
          </div>
        </header>

        <p class="social-speech" data-testid="ending-epilogue">${report.epiloguePtBr}</p>

        <div class="summary-grid">
          <div>Vínculo Médio do Bairro: <strong>${report.pillars.communityTrustAvg} / 5</strong></div>
          <div>Adesão Comunitária: <strong>${report.pillars.communityAdherenceAvg}%</strong></div>
          <div>Horta Comunitária: <strong>Estágio ${report.pillars.hortaStage}/3</strong></div>
          <div>Risco Dengue Final: <strong>${report.pillars.dengueRiskLevel}%</strong></div>
          <div>Pontuação Probatório: <strong>${report.pillars.probationScore} pts</strong></div>
          <div>Faculdade Noturna: <strong>${report.pillars.collegeStanding}%</strong></div>
        </div>

        <p class="social-feedback">★ Modo Livre Pós-Campanha desbloqueado! Continue explorando Serra Clara ou supere recordes no Plantão Turbo.</p>

        <div class="modal-actions">
          <button type="button" class="pixel-btn accent" data-testid="ending-continue-btn">
            Continuar no Pós-Jogo Livre
          </button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="ending-continue-btn"]')?.addEventListener('click', () => {
      this.close();
    });
  }
}
