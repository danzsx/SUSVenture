import { streetPrint } from './field-icons';
import { tabletFrame, visitScreen, type TabletPage } from './field-tablet';
import type {
  Act1ClimaxChoice,
  Act1ClimaxOutcome,
  Act1EvaluationReport,
  PrologueStance,
} from '@core/campaign/act1-narrative';
import type { CampaignEndingReport } from '@core/campaign/ending-system';
import { getItemDimensions } from '@core/player/backpack';
import type { DayEndSummary, GameSimulation } from '@core/simulation';
import { getWeatherModifiers } from '@core/time/weather';
import type { DialogueExpression } from '@schemas/dialogue';
import type { BreedingAction, HouseholdData, YardBreedingSlot } from '@schemas/household';
import type { ContentRegistry } from '@game/content-registry';

export interface OverlayCallbacks {
  onPauseChange: (paused: boolean) => void;
  onToast: (messagePtBr: string) => void;
  onStateUpdated: () => void;
  onAfterDayAdvance: () => void;
  onPlaySfx: (kind: 'click' | 'stamp' | 'success' | 'error' | 'door' | 'bark' | 'water' | 'clap') => void;
  nearbyHouseholdAction: (house: HouseholdData) => string | null;
  onHouseholdInteract: () => void;
  onDialogueFocusChange?: (npcId: string | null) => void;
  onGateVisitorChange?: (visitor: { npcId: string; worldX: number; worldY: number } | null) => void;
  onEnterInvitedHouse?: (targetMap: string, targetSpawn: string) => void;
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
    | 'day-summary'
    | 'prologue'
    | 'act1-climax'
    | 'act1-closing'
    | 'ending' = 'none';
  private prologueStep = 0;
  private prologuePickedStance: PrologueStance = 'humored';
  private climaxOutcome: Act1ClimaxOutcome | null = null;
  private selectedInstanceId: string | null = null;
  private activeYardTarget: { household: HouseholdData; slot: YardBreedingSlot } | null = null;
  private activeChartHouseholdId: string | null = null;
  private chartFlaggedIds = new Set<string>();
  private chartReferralChecked = false;
  private tabletPage: TabletPage = 'visits';
  private selectedHouseholdId = '';
  private routeDraftStops: string[] = [];
  private timingValue = 50;
  private timingDir = 1;
  private timingTimer: number | null = null;
  private activeSocialNpcId: string | null = null;
  private pendingGatePortal: { targetMap: string; targetSpawn: string; householdId: string } | null = null;
  private lastSocialExpression: DialogueExpression = 'neutral';
  private focusedChoiceIndex = 0;
  private socialInputUnlockAt = 0;
  private lastPointerX = -1;
  private lastPointerY = -1;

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
      if (
        e.key === 'Escape' &&
        this.activeModal !== 'day-summary' &&
        this.activeModal !== 'act1-climax' &&
        this.activeModal !== 'act1-closing'
      ) {
        e.preventDefault();
        if (this.activeModal === 'prologue') {
          this.sim.completePrologue(this.prologuePickedStance);
        }
        this.close();
        return;
      }
      if ((e.key === 'r' || e.key === 'R') && this.activeModal === 'backpack') {
        this.rotateSelectedBackpackItem();
        return;
      }
      if (this.activeModal === 'social') {
        this.handleSocialKeydown(e);
      }
    });
  }

  public isOpen(): boolean {
    return this.activeModal !== 'none';
  }

  public dismissNarrativeIfOpen(): void {
    if (
      this.activeModal === 'prologue' ||
      this.activeModal === 'act1-climax' ||
      this.activeModal === 'act1-closing'
    ) {
      this.close();
    }
  }

  public close(): void {
    if (this.timingTimer !== null) {
      window.clearInterval(this.timingTimer);
      this.timingTimer = null;
    }
    const wasSocial = this.activeModal === 'social';
    if (wasSocial) {
      this.sim.cancelSocialEncounter();
    }
    this.activeModal = 'none';
    this.activeSocialNpcId = null;
    this.pendingGatePortal = null;
    this.activeYardTarget = null;
    this.backdropEl.classList.remove('open', 'dialogue-mode');
    this.contentEl.classList.remove('dialogue-shell');
    this.contentEl.innerHTML = '';
    if (wasSocial) {
      document.body.classList.remove('social-dialogue-active');
      this.cb.onDialogueFocusChange?.(null);
      this.cb.onGateVisitorChange?.(null);
    }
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
    this.tabletPage = 'visits';
    this.routeDraftStops = [...this.sim.getState().routePlan.stops];
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderTablet();
    this.contentEl.querySelector<HTMLElement>('[data-page="visits"]')?.focus();
  }

  private renderTablet(): void {
    const selected = this.registry.households.find(h => h.id === this.selectedHouseholdId) ?? this.registry.households[0];
    const body = this.tabletPage === 'route' ? this.routeScreen()
      : this.tabletPage === 'missions' ? this.missionScreen()
      : selected ? visitScreen(this.sim, this.registry, selected, this.cb.nearbyHouseholdAction(selected)) : '<p>Nenhum domicílio cadastrado.</p>';
    this.contentEl.innerHTML = tabletFrame(this.sim, this.tabletPage, body);
    this.contentEl.querySelector('[data-testid="modal-close"]')?.addEventListener('click', () => this.close());
    const changePage = (page: TabletPage) => {
      this.tabletPage = page;
      this.renderTablet();
      this.contentEl.querySelector<HTMLElement>(`[data-page="${page}"]`)?.focus();
    };
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-page]').forEach(btn => {
      btn.onclick = () => changePage(btn.dataset.page as TabletPage);
    });
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-resident]').forEach(btn => {
      btn.onclick = () => {
        this.selectedHouseholdId = btn.dataset.resident!;
        this.renderTablet();
        this.contentEl.querySelector<HTMLElement>('[data-resident][aria-pressed="true"]')?.focus();
      };
    });
    this.contentEl.querySelector('[data-household-interact]')?.addEventListener('click', () => {
      if (!selected || !this.cb.nearbyHouseholdAction(selected)) return;
      this.close();
      this.cb.onHouseholdInteract();
    });
    this.contentEl.querySelector('[data-plan-resident]')?.addEventListener('click', () => changePage('route'));
    if (this.tabletPage === 'route') this.bindRouteControls();
    this.contentEl.querySelector('[data-testid="tablet-act1-climax-btn"]')?.addEventListener('click', () => {
      this.cb.onPlaySfx('click');
      this.openAct1Climax();
    });
    this.contentEl.querySelector('[data-testid="tablet-act1-eval-btn"]')?.addEventListener('click', () => {
      this.cb.onPlaySfx('success');
      const report = this.sim.evaluateAct1Closing(false);
      this.openAct1Closing(report, true);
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
      this.contentEl.querySelector<HTMLElement>('[data-testid="tablet-sync-btn"]')?.focus();
    });
  }

  private missionScreen(): string {
    const state = this.sim.getState();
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

    const act1Milestones = this.sim.getAct1Milestones();
    const showAct1Tracker = state.campaign.currentAct === 1 || !state.flags.act1_completed;
    const milestonesHtml = showAct1Tracker
      ? `<div class="act-milestones" data-testid="act1-milestones">
          <h4>ARCO DO ATO I — VERÃO DAS CHUVAS (DIAS 1–16)</h4>
          ${act1Milestones
            .map(
              (m) => `<div class="act-milestone-row ${m.done ? 'done' : m.active ? 'active' : ''}" data-testid="milestone-${m.id}">
                <span>${m.done ? '✓' : m.active ? '▶' : '○'}</span>
                <div>${m.titlePtBr}<small>${m.detailPtBr}</small></div>
              </div>`,
            )
            .join('')}
        </div>`
      : '';

    const canTriggerClimax = this.sim.shouldTriggerAct1Climax();
    const canEvaluateAct1 = this.sim.canConcludeAct1();
    const canEvaluateEnding = state.campaign.currentAct >= 4 || state.clock.day >= 49;

    return `<section class="mission-screen" data-testid="tablet-campaign-section">
      <h3>Missões do ato ${state.campaign.currentAct}</h3>
      <p>Probatório · ${state.daily.probationScore} pts &nbsp; / &nbsp; Horta · ${state.campaign.hortaStage}/3 &nbsp; / &nbsp; Risco de dengue · ${state.campaign.dengueRiskLevel}%</p>
      ${eventsHtml}
      ${milestonesHtml}
      ${canTriggerClimax ? '<button class="field-action" data-testid="tablet-act1-climax-btn">⚠ Atender Alerta da UBS — Caso Dona Nair (UPA)</button>' : ''}
      ${canEvaluateAct1 ? '<button class="field-action" data-testid="tablet-act1-eval-btn">★ Concluir Ato I — 1ª Avaliação do Probatório</button>' : ''}
      <div class="tablet-quest-list">${questsHtml}</div>
      <p>Visitas: ${state.daily.visitsCompleted}/${this.registry.households.length} · Quintais: ${state.daily.yardsCleared}/${this.registry.households.length} · Prontuários: ${state.daily.chartsAudited}/${this.registry.households.length}</p>
      ${canEvaluateEnding ? '<button class="field-action" data-testid="tablet-final-eval-btn">Avaliação final do probatório</button>' : ''}
    </section>`;
  }

  // --- 3. INTERFACE DE DIÁLOGO (CAIXA INFERIOR COM OPÇÕES EMPILHADAS) ---
  public openSocialEncounter(npcId: string): void {
    const started = this.sim.beginSocialEncounter(npcId);
    if (!started) return;
    this.pendingGatePortal = null;
    this.activeModal = 'social';
    this.activeSocialNpcId = npcId;
    this.lastSocialExpression = started.view?.expression ?? 'neutral';
    this.focusedChoiceIndex = 0;
    this.socialInputUnlockAt = performance.now() + 140;
    this.timingValue = 50;
    this.timingDir = 1;
    this.backdropEl.classList.add('open', 'dialogue-mode');
    this.contentEl.classList.add('dialogue-shell');
    document.body.classList.add('social-dialogue-active');
    this.cb.onDialogueFocusChange?.(npcId);
    this.cb.onPauseChange(true);
    this.renderSocialEncounter();
  }

  public openGateEncounter(
    householdId: string,
    portal: { targetMap: string; targetSpawn: string; worldX: number; worldY: number },
  ): void {
    const knock = this.sim.knockAtHouseholdGate(householdId);
    if (knock.status === 'already_invited') {
      this.cb.onEnterInvitedHouse?.(portal.targetMap, portal.targetSpawn);
      return;
    }
    if (knock.status !== 'answered') {
      this.cb.onToast(knock.messagePtBr);
      return;
    }

    this.pendingGatePortal = {
      targetMap: portal.targetMap,
      targetSpawn: portal.targetSpawn,
      householdId,
    };
    this.activeModal = 'social';
    this.activeSocialNpcId = knock.npcId;
    this.lastSocialExpression = knock.view?.expression ?? 'neutral';
    this.focusedChoiceIndex = 0;
    this.socialInputUnlockAt = performance.now() + 140;
    this.timingValue = 50;
    this.timingDir = 1;
    this.backdropEl.classList.add('open', 'dialogue-mode');
    this.contentEl.classList.add('dialogue-shell');
    document.body.classList.add('social-dialogue-active');
    this.cb.onGateVisitorChange?.({
      npcId: knock.npcId,
      worldX: portal.worldX,
      worldY: portal.worldY,
    });
    this.cb.onDialogueFocusChange?.(knock.npcId);
    this.cb.onPauseChange(true);
    this.renderSocialEncounter();
  }

  private expressionToSuffix(expression: DialogueExpression): string {
    return expression === 'neutral' ? '' : `-${expression}`;
  }

  private handleSocialKeydown(e: KeyboardEvent): void {
    const buttons = Array.from(
      this.contentEl.querySelectorAll<HTMLButtonElement>('.dialogue-choice-btn'),
    );
    if (buttons.length === 0) return;

    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      buttons[(this.focusedChoiceIndex + 1) % buttons.length]?.focus();
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      buttons[(this.focusedChoiceIndex - 1 + buttons.length) % buttons.length]?.focus();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (performance.now() < this.socialInputUnlockAt) return;
      const target = buttons[this.focusedChoiceIndex] ?? buttons[0];
      target?.click();
      return;
    }
    if (/^[1-9]$/.test(e.key)) {
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < buttons.length) {
        e.preventDefault();
        this.setFocusedChoiceIndex(idx);
        buttons[idx]?.click();
      }
    }
  }

  private setFocusedChoiceIndex(index: number): void {
    const buttons = Array.from(
      this.contentEl.querySelectorAll<HTMLButtonElement>('.dialogue-choice-btn'),
    );
    if (buttons.length === 0) return;
    this.focusedChoiceIndex = Math.max(0, Math.min(buttons.length - 1, index));
    buttons.forEach((btn, idx) => {
      const focused = idx === this.focusedChoiceIndex;
      btn.classList.toggle('is-focused', focused);

    });
  }

  private renderSocialEncounter(lastResultText?: string): void {
    if (this.timingTimer !== null) {
      window.clearInterval(this.timingTimer);
      this.timingTimer = null;
    }

    const active = this.sim.getActiveSocialEncounter();
    const view = this.sim.getActiveDialogueView();

    if (!active || !view) {
      // Encerramento de encontros no modo clássico por beats (mantém mesma caixa inferior)
      const npc = this.activeSocialNpcId ? this.registry.npcsById[this.activeSocialNpcId] : null;
      const speakerName = npc?.name ?? 'Morador';
      const portraitSrc = npc
        ? `/assets/portraits/${npc.appearance.portraitKey}${this.expressionToSuffix(this.lastSocialExpression)}.png`
        : '/assets/portraits/portrait-npc-dona-nair.png';

      this.focusedChoiceIndex = 0;
      this.contentEl.innerHTML = `
        <section class="dialogue-stage-box" data-testid="social-modal" data-dialogue-state="finished" role="dialog" aria-label="Conversa com ${speakerName}">
          <div class="dialogue-stage-portrait-wrap">
            <img
              class="dialogue-stage-portrait"
              data-testid="social-portrait"
              data-expression="${this.lastSocialExpression}"
              src="${portraitSrc}"
              alt="${speakerName}"
            />
          </div>
          <div class="dialogue-stage-content">
            <div class="dialogue-spoken" tabindex="0" aria-label="Fala de ${speakerName}">
            <div class="dialogue-stage-header">
              <span class="dialogue-speaker-tag" data-testid="social-speaker">${speakerName}</span>
            </div>
            <p class="dialogue-stage-speech" data-testid="social-result">${lastResultText ?? 'Visita registrada no Tablet e-SUS!'}</p>
            </div>
            <div class="dialogue-choices-stack" data-testid="social-choices" role="group" aria-label="Respostas de Alex">
              <button
                type="button"
                class="dialogue-choice-btn is-focused"
                data-choice-index="0"
                data-testid="social-finish-btn"
              >
                <span class="dialogue-choice-cursor" aria-hidden="true">▶</span>
                <span class="dialogue-choice-text">“Até logo, ${speakerName}.”</span>
              </button>
            </div>
          </div>
        </section>
      `;
      this.contentEl.querySelector('[data-testid="social-finish-btn"]')?.addEventListener('click', () => {
        this.cb.onPlaySfx('click');
        this.close();
      });
      return;
    }

    const { encounter, state } = active;
    const npc = this.registry.npcsById[encounter.npcId];
    if (!npc) return;

    this.lastSocialExpression = view.expression;
    this.focusedChoiceIndex = 0;
    const speakerName = view.speakerNamePtBr ?? npc.name;
    const portraitSrc = `/assets/portraits/${npc.appearance.portraitKey}${this.expressionToSuffix(view.expression)}.png`;

    const pauseCueText =
      view.pauseCuePtBr ??
      (view.mode === 'beats' && state.lastFeedbackPtBr ? state.lastFeedbackPtBr : '');

    const timingBarHtml = view.requiresTimingWindow
      ? `
        <div class="dialogue-timing-strip" data-testid="social-timing-bar">
          <div class="timing-track">
            <div class="timing-zone"></div>
            <div class="timing-marker" data-testid="social-timing-marker" style="left: ${this.timingValue}%"></div>
          </div>
        </div>
      `
      : '';

    const choicesHtml = view.options
      .map((opt, idx) => {
        const isFocused = idx === this.focusedChoiceIndex;
        const testId =
          opt.id === '__finish_stay__'
            ? 'social-finish-stay-btn'
            : opt.isEndingAcknowledge
              ? 'social-finish-btn'
              : view.mode === 'beats' && opt.moveHint
                ? `move-${opt.moveHint}`
                : `dialogue-choice-${opt.id}`;
        const moveAttr = opt.moveHint ? `data-move="${opt.moveHint}"` : '';
        return `
          <button
            type="button"
            class="dialogue-choice-btn ${isFocused ? 'is-focused' : ''}"
            data-choice-index="${idx}"
            data-choice-id="${opt.id}"
            ${moveAttr}
            data-testid="${testId}"
          >
            <span class="dialogue-choice-cursor" aria-hidden="true">▶</span>
            <span class="dialogue-choice-text">${opt.textPtBr}</span>
          </button>
        `;
      })
      .join('');

    const speechAnimStyle =
      view.pauseMs > 0 ? `style="--dialogue-pause-ms: ${view.pauseMs}ms"` : '';
    const speechTestId = view.isEnding ? 'social-result' : 'social-text';

    this.contentEl.innerHTML = `
      <section
        class="dialogue-stage-box"
        data-testid="social-modal"
        data-encounter-id="${view.encounterId}"
        data-encounter-kind="${view.encounterKind}"
        data-node-id="${view.nodeId}"
        data-dialogue-mode="${view.mode}"
        role="dialog"
        aria-label="Conversa com ${speakerName}"
      >
        <div class="dialogue-stage-portrait-wrap">
          <img
            class="dialogue-stage-portrait"
            data-testid="social-portrait"
            data-expression="${view.expression}"
            src="${portraitSrc}"
            alt="${speakerName}"
          />
        </div>
        <div class="dialogue-stage-content">
            <div class="dialogue-spoken" tabindex="0" aria-label="Fala de ${speakerName}">
          <div class="dialogue-stage-header">
            <span class="dialogue-speaker-tag" data-testid="social-speaker">${speakerName}</span>
            ${
              pauseCueText
                ? `<span class="dialogue-pause-cue" data-testid="social-pause-cue">${pauseCueText}</span>`
                : ''
            }
          </div>
          <p
            class="dialogue-stage-speech ${view.pauseMs > 0 ? 'has-pause-beat' : ''}"
            data-testid="${speechTestId}"
            ${speechAnimStyle}
          >${view.textPtBr}</p>
          ${timingBarHtml}
          </div>
            <div class="dialogue-choices-stack" data-testid="social-choices" role="group" aria-label="Respostas de Alex">
            ${choicesHtml}
          </div>
        </div>
      </section>
    `;

    if (view.requiresTimingWindow) {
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

    this.contentEl.querySelectorAll<HTMLButtonElement>('.dialogue-choice-btn').forEach((btn, idx) => {
      btn.addEventListener('pointermove', (ev) => {
        if (ev.clientX === this.lastPointerX && ev.clientY === this.lastPointerY) return;
        this.lastPointerX = ev.clientX;
        this.lastPointerY = ev.clientY;
        btn.focus({ preventScroll: true });
      });
      btn.addEventListener('focus', () => {
        this.setFocusedChoiceIndex(idx);
      });
      btn.addEventListener('click', (ev) => {
        this.lastPointerX = ev.clientX;
        this.lastPointerY = ev.clientY;
        const choiceId = btn.dataset.choiceId ?? '';
        this.cb.onPlaySfx('click');
        const res = this.sim.playDialogueChoice(choiceId, this.timingValue);
        if (!res) return;

        if (res.state.finished) {
          if (res.state.mode === 'branching') {
            const gatePortal = this.pendingGatePortal;
            const shouldEnterHouse = Boolean(
              res.state.grantsHouseEntry && gatePortal && choiceId === '__finish_enter__',
            );
            if (res.state.closingSummaryPtBr) {
              this.cb.onToast(res.state.closingSummaryPtBr);
            }
            this.close();
            if (shouldEnterHouse && gatePortal) {
              this.cb.onEnterInvitedHouse?.(gatePortal.targetMap, gatePortal.targetSpawn);
            }
          } else {
            this.lastSocialExpression = res.state.succeeded ? 'happy' : 'worried';
            this.cb.onToast(
              res.state.succeeded
                ? `Visita registrada! Ritmo x${this.sim.getState().player.rhythmMultiplier.toFixed(1)}`
                : 'Visita encerrada — ficha anotada no Tablet.',
            );
            this.renderSocialEncounter(res.state.lastFeedbackPtBr);
          }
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
    const elig = this.sim.getHouseholdVisitEligibility(householdId);
    if (!elig.allowed) {
      this.cb.onToast(elig.messagePtBr);
      return;
    }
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
    this.activeModal = 'tablet';
    this.tabletPage = 'route';
    this.routeDraftStops = [...this.sim.getState().routePlan.stops];
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderTablet();
  }

  private routeScreen(): string {
    const round = this.sim.getMicroareaRoundProgress();
    const cardsHtml = this.registry.households
      .map((h) => {
        const orderIdx = this.routeDraftStops.indexOf(h.id);
        const npc = this.registry.npcsById[h.primaryNpcId];
        const elig = this.sim.getHouseholdVisitEligibility(h.id);
        const locked = !elig.allowed && orderIdx < 0;
        const subtitle = !elig.allowed
          ? elig.reason === 'microarea_round_incomplete'
            ? `${npc?.name ?? ''} • Visitada nesta volta`
            : `${npc?.name ?? ''} • Em dia (retorno Dia ${elig.nextAvailableDay})`
          : `${npc?.name ?? ''} • ${h.priorityLabelPtBr}`;
        return `
          <button
            type="button"
            class="route-card ${orderIdx >= 0 ? 'selected' : ''}"
            aria-pressed="${orderIdx >= 0}"
            ${locked || (orderIdx < 0 && this.routeDraftStops.length >= 3) ? 'disabled' : ''}
            data-route-stop="${h.id}"
            data-testid="route-stop-${h.id}"
          >
            <strong>${orderIdx >= 0 ? `#${orderIdx + 1} ` : ''}${h.address}</strong>
            <span>${subtitle}</span>
          </button>
        `;
      })
      .join('');

    return `<section class="route-screen" data-testid="route-modal">
        <h3>Planejamento de rota</h3>
        <p>Marque duas ou três casas pendentes na ordem da visita para ganhar o bônus de 60 pontos. Giro da microárea: <strong>${round.completedCount}/${round.totalCount}</strong>.</p>
        <div class="route-grid">${cardsHtml}</div>

        <footer class="tablet-footer">
          <span>Paradas marcadas: <strong>${this.routeDraftStops.length}/3</strong></span>
          <div class="bp-actions" style="margin-bottom:0">
            <button type="button" class="pixel-btn" data-testid="route-clear-btn">Limpar</button>
            <button type="button" class="pixel-btn accent" data-testid="route-save-btn">Fixar Alfinetes da Rota</button>
          </div>
        </footer>
      </section>`;
  }

  private bindRouteControls(): void {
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
        this.renderTablet();
        this.contentEl.querySelector<HTMLElement>(`[data-route-stop="${sid}"]`)?.focus();
      });
    });

    this.contentEl.querySelector('[data-testid="route-clear-btn"]')?.addEventListener('click', () => {
      this.routeDraftStops = [];
      this.renderTablet();
      this.contentEl.querySelector<HTMLElement>('[data-testid="route-clear-btn"]')?.focus();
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
    const triggersAct1Closing =
      summary.dayCompleted === 16 && !this.sim.getState().flags.act1_completed;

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
            ${triggersAct1Closing ? 'Ir para 1ª Avaliação do Probatório (Fechar Ato I)' : `Acordar no Dia ${summary.dayCompleted + 1}`}
          </button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="day-summary-continue"]')?.addEventListener('click', () => {
      if (triggersAct1Closing) {
        this.cb.onPlaySfx('success');
        const report = this.sim.evaluateAct1Closing(false);
        this.openAct1Closing(report, false);
        return;
      }
      this.close();
      this.cb.onAfterDayAdvance();
    });
  }

  // --- 7B. PRÓLOGO — "O CONCURSO ERRADO" (AMBIENTAÇÃO INICIAL DO ALEX) ---
  public openPrologue(): void {
    this.activeModal = 'prologue';
    this.prologueStep = 0;
    this.prologuePickedStance = 'humored';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderPrologue();
  }

  private renderPrologue(): void {
    const step = this.prologueStep;
    const scenes = [
      {
        tag: 'PRÓLOGO · 02H47 DA MADRUGADA · SERRA CLARA',
        title: 'O Concurso Errado',
        portrait: '/assets/portraits/portrait-alex-worried.png',
        text: 'Dois boletos atrasados da faculdade noturna, o aluguel da kitnet vencendo na sexta e uma xícara de café requentado. Com sono na madrugada, Alex digita o código 044 em vez de 042 no edital da Prefeitura — achando que era vaga de Auxiliar Administrativo no ar-condicionado.',
        sub: 'Quando o Diário Oficial sai, o nome de Alex está lá em primeiro lugar: Agente Comunitário de Saúde (ACS) — Microárea 04, Jardim Esperança.',
      },
      {
        tag: 'DIA 1 · 07H00 · KITNET DO ALEX',
        title: '“É Só Andar no Bairro e Entregar Panfleto...”',
        portrait: '/assets/portraits/portrait-alex.png',
        text: 'Sem grana para desistir da nomeação, Alex pendura o colete azul do SUS na cadeira, olha o sol de verão entrando pela janela da kitnet e se convence: “Qual a dificuldade? Ando umas quadras, bato um papo, pago a faculdade e passo no estágio probatório.”',
        sub: 'O despertador já tocou três vezes e o ônibus das sete passou reto. A Enfermeira Lúcia espera na UBS Jardim Esperança, a poucos passos da Rua das Acácias.',
      },
      {
        tag: 'DIA 1 · PRIMEIRO EXPEDIENTE · ESCOLHA DE POSTURA',
        title: 'Como Alex Encara o Primeiro Dia?',
        portrait: '/assets/portraits/portrait-alex-happy.png',
        text: 'Mochila 4×3 nas costas, garrafa d’água, protetor solar e Tablet e-SUS carregado. Antes de abrir a porta da kitnet e encarar a Rua das Acácias, qual é o espírito do Alex hoje?',
        sub: 'Sua atitude inicial dá um pequeno bônus no começo da jornada — e molda a primeira impressão no bairro.',
      },
      {
        tag: 'CHEGADA À MICROÁREA 04 · ENFERMEIRA LÚCIA',
        title: 'Bem-Vindo ao Jardim Esperança',
        portrait: '/assets/portraits/portrait-npc-lucia-happy.png',
        text: '“Quase derrubou café no meu prontuário no primeiro minuto, hein Alex! Respira fundo: sua Microárea 04 tem 12 famílias entre a Rua das Acácias, a Travessa do Ipê (ao sul) e a Rua São Bento (depois da Praça). Bate palma no portão antes de entrar, olha os quintais e sincroniza as fichas aqui na UBS.”',
        sub: 'Objetivo do Ato I (Dias 1–16): conquistar a confiança das famílias do Jardim Esperança, enfrentar o verão e passar na 1ª Avaliação do Estágio Probatório no Dia 16!',
      },
    ] as const;

    const current = scenes[Math.min(step, scenes.length - 1)]!;
    const isStanceStep = step === 2;
    const isLastStep = step === scenes.length - 1;

    const choicesHtml = isStanceStep
      ? `<div class="narrative-choices">
          <button type="button" class="narrative-choice-btn" data-prologue-stance="humored" data-testid="prologue-stance-humored">
            ☕ “Se o edital me mandou pra rua, bora encarar no café coado e no bom humor!” (+6 Ânimo, +0.1 Ritmo)
          </button>
          <button type="button" class="narrative-choice-btn" data-prologue-stance="pragmatic" data-testid="prologue-stance-pragmatic">
            📋 “Foco total: pagar o aluguel, a faculdade e fechar o probatório sem tropeço.” (+5 Fôlego, +0.15 Ritmo)
          </button>
          <button type="button" class="narrative-choice-btn" data-prologue-stance="anxious" data-testid="prologue-stance-anxious">
            📱 “Vou revisar o Tablet e a mochila três vezes pra não pagar mico na frente da Lúcia!” (+0.2 Ritmo)
          </button>
        </div>`
      : '';

    this.contentEl.innerHTML = `
      <div class="modal-card narrative-card" data-testid="prologue-modal" data-step="${step}">
        <header class="narrative-hero">
          ${streetPrint}
          <img class="narrative-hero-portrait" src="${current.portrait}" alt="" />
          <div>
            <small>${current.tag}</small>
            <h3>${current.title}</h3>
            <span class="narrative-scene-tag">Cena ${step + 1} / ${scenes.length}</span>
          </div>
        </header>
        <div class="narrative-body">
          <p class="narrative-text">${current.text}</p>
          <p class="narrative-sub">${current.sub}</p>
          ${choicesHtml}
        </div>
        <div class="modal-actions">
          <button type="button" class="pixel-btn" data-testid="prologue-skip-btn">Pular introdução [Esc]</button>
          ${
            !isStanceStep
              ? `<button type="button" class="pixel-btn accent" data-testid="${isLastStep ? 'prologue-finish-btn' : 'prologue-next-btn'}">
                  ${isLastStep ? 'Começar Expediente na Kitnet →' : 'Continuar →'}
                </button>`
              : ''
          }
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="prologue-skip-btn"]')?.addEventListener('click', () => {
      const outcome = this.sim.completePrologue(this.prologuePickedStance);
      this.cb.onPlaySfx('click');
      this.close();
      this.cb.onToast(outcome.toastPtBr);
    });

    this.contentEl.querySelector('[data-testid="prologue-next-btn"]')?.addEventListener('click', () => {
      this.cb.onPlaySfx('click');
      this.prologueStep += 1;
      this.renderPrologue();
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-prologue-stance]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stance = (btn.dataset.prologueStance as PrologueStance) || 'humored';
        this.prologuePickedStance = stance;
        this.cb.onPlaySfx('stamp');
        this.prologueStep += 1;
        this.renderPrologue();
      });
    });

    this.contentEl.querySelector('[data-testid="prologue-finish-btn"]')?.addEventListener('click', () => {
      const outcome = this.sim.completePrologue(this.prologuePickedStance);
      this.cb.onPlaySfx('success');
      this.close();
      this.cb.onToast(outcome.toastPtBr);
    });

    const primaryFocus =
      this.contentEl.querySelector<HTMLElement>('[data-testid="prologue-next-btn"]') ??
      this.contentEl.querySelector<HTMLElement>('[data-testid="prologue-finish-btn"]') ??
      this.contentEl.querySelector<HTMLElement>('[data-testid="prologue-stance-humored"]');
    primaryFocus?.focus();
  }

  // --- 7C. CLÍMAX DRAMÁTICO DO ATO I (DONA NAIR NA UPA + BRONCA DA LÚCIA) ---
  public openAct1Climax(): void {
    this.activeModal = 'act1-climax';
    this.climaxOutcome = null;
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderAct1Climax();
  }

  private renderAct1Climax(): void {
    if (!this.climaxOutcome) {
      this.contentEl.innerHTML = `
        <div class="modal-card narrative-card" data-testid="act1-climax-modal" data-phase="confrontation">
          <header class="narrative-hero">
            ${streetPrint}
            <img class="narrative-hero-portrait" src="/assets/portraits/portrait-npc-lucia-grumpy.png" alt="Enfermeira Lúcia" />
            <div>
              <small>CLÍMAX DO ATO I · ALERTA DA MADRUGADA NA UBS</small>
              <h3>Dona Nair Foi Parar na UPA</h3>
              <span class="narrative-scene-tag">Enfermeira Lúcia · Microárea 04</span>
            </div>
          </header>
          <div class="narrative-body">
            <p class="narrative-text">“Alex, para o que você tá fazendo e olha aqui. A Dona Nair da Rua das Acácias, 14 deu entrada na UPA às duas da manhã com a pressão em 21 por 12. Ela tinha parado a Losartana pra tentar controlar com chá e escondeu tudo pra não preocupar a filha.”</p>
            <p class="narrative-sub">“Eu sei que você tá correndo pra bater meta e pagar a faculdade, mas planilha preenchida rápido não segura pressão de ninguém! Cada ficha nesse tablet tem uma pessoa inteira atrás da porta.”</p>
            <div class="narrative-choices">
              <button type="button" class="narrative-choice-btn" data-climax-choice="take_responsibility" data-testid="climax-choice-take_responsibility">
                “Você tem razão, Lúcia — eu olhei o número na ficha e deixei passar o medo dela. Quero ir lá hoje sem pressa.”
              </button>
              <button type="button" class="narrative-choice-btn" data-climax-choice="ask_autonomy_help" data-testid="climax-choice-ask_autonomy_help">
                “Como eu ajudo a Dona Nair a aceitar cuidado sem ela achar que vai perder a autonomia da própria casa?”
              </button>
              <button type="button" class="narrative-choice-btn" data-climax-choice="defensive" data-testid="climax-choice-defensive">
                “Mas ela jurou que tava ótima, Lúcia — e o Sílvio vive cobrando o giro rápido da microárea...”
              </button>
            </div>
          </div>
        </div>
      `;

      this.contentEl.querySelectorAll<HTMLButtonElement>('[data-climax-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.climaxChoice as Act1ClimaxChoice;
          this.climaxOutcome = this.sim.resolveAct1Climax(choice);
          this.cb.onPlaySfx(choice === 'defensive' ? 'error' : 'stamp');
          this.renderAct1Climax();
        });
      });
      this.contentEl.querySelector<HTMLElement>('[data-testid="climax-choice-take_responsibility"]')?.focus();
      return;
    }

    const res = this.climaxOutcome;
    this.contentEl.innerHTML = `
      <div class="modal-card narrative-card" data-testid="act1-climax-modal" data-phase="resolution">
        <header class="narrative-hero">
          ${streetPrint}
          <img class="narrative-hero-portrait" src="/assets/portraits/portrait-npc-lucia-worried.png" alt="Enfermeira Lúcia" />
          <div>
            <small>CLÍMAX DO ATO I · RETORNO PRIORITÁRIO LIBERADO</small>
            <h3>“Cada Ficha Tem Uma Pessoa Dentro”</h3>
            <span class="narrative-scene-tag">Rua das Acácias, 14 · Prioridade Hoje</span>
          </div>
        </header>
        <div class="narrative-body">
          <div class="narrative-speaker-row">
            <img src="/assets/portraits/portrait-npc-lucia-worried.png" alt="" />
            <p><strong>Enfermeira Lúcia:</strong> “${res.luciaReplyPtBr}”</p>
          </div>
          <div class="narrative-speaker-row">
            <img src="/assets/portraits/portrait-npc-tereza-happy.png" alt="" />
            <p>${res.terezaNotePtBr}</p>
          </div>
          <div class="narrative-unlock-box">
            ★ Visita clínica prioritária liberada na Casa 14 (Dona Nair) — você já pode bater palmas no portão dela hoje mesmo fora do ciclo mensal!
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="pixel-btn accent" data-testid="act1-climax-finish-btn">
            Entendido — Ir Ver a Dona Nair →
          </button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="act1-climax-finish-btn"]')?.addEventListener('click', () => {
      const toast = res.toastPtBr;
      this.climaxOutcome = null;
      this.close();
      this.cb.onToast(toast);
    });
    this.contentEl.querySelector<HTMLElement>('[data-testid="act1-climax-finish-btn"]')?.focus();
  }

  // --- 7D. FECHAMENTO DO ATO I (DIA 16 — 1ª AVALIAÇÃO DO ESTÁGIO PROBATÓRIO) ---
  public openAct1Closing(report: Act1EvaluationReport, advanceDayOnContinue: boolean): void {
    this.activeModal = 'act1-closing';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);

    this.contentEl.innerHTML = `
      <div class="modal-card wide narrative-card scrollable-modal" data-testid="act1-closing-modal" data-tier="${report.tier}">
        <header class="narrative-hero">
          ${streetPrint}
          <img class="narrative-hero-portrait" src="/assets/portraits/portrait-npc-lucia-happy.png" alt="Enfermeira Lúcia" />
          <div>
            <small>FECHAMENTO DO ATO I · VERÃO DAS CHUVAS (DIA 16)</small>
            <h3 data-testid="act1-closing-title">${report.titlePtBr}</h3>
            <span class="narrative-scene-tag">${report.subtitlePtBr}</span>
          </div>
        </header>

        <div class="narrative-body">
          <div class="summary-grid">
            <div>Casas cobertas no Jardim Esperança: <strong>${report.metrics.householdsCovered}/${report.metrics.totalHouseholds}</strong></div>
            <div>Voltas completas na microárea: <strong>${report.metrics.roundsCompleted}</strong></div>
            <div>Quintais vistoriados: <strong>${report.metrics.yardsCleared}</strong></div>
            <div>Vínculo Médio da Microárea: <strong>${report.metrics.avgTrust} / 5</strong></div>
            <div>Acompanhamento Dona Nair (UPA): <strong>${report.metrics.nairFollowupDone ? '✓ Reconciliado' : 'Pendente no Ato II'}</strong></div>
            <div>Bônus do 1º Ciclo: <strong>+${report.bonusScore} pts · +R$ ${report.bonusMoney}</strong></div>
          </div>

          <div class="narrative-verdict-box">
            <div class="narrative-speaker-row">
              <img src="/assets/portraits/portrait-npc-silvio.png" alt="Sílvio" />
              <p>${report.silvioVerdictPtBr}</p>
            </div>
            <div class="narrative-speaker-row">
              <img src="/assets/portraits/portrait-npc-lucia-happy.png" alt="Enfermeira Lúcia" />
              <p>${report.luciaVerdictPtBr}</p>
            </div>
          </div>

          <div class="narrative-storm-box">⛈️ ${report.stormHookPtBr}</div>
          <div class="narrative-unlock-box" data-testid="act2-unlock-banner">🍂 ${report.act2PreviewPtBr}</div>
        </div>

        <div class="modal-actions">
          <button type="button" class="pixel-btn accent" data-testid="act1-closing-continue">
            Iniciar Ato II — Outono Seco (Dia 17) →
          </button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="act1-closing-continue"]')?.addEventListener('click', () => {
      if (advanceDayOnContinue && this.sim.getState().clock.day <= 16) {
        this.sim.evaluateAct1Closing(true);
      }
      this.cb.onPlaySfx('success');
      this.close();
      this.cb.onAfterDayAdvance();
    });
    this.contentEl.querySelector<HTMLElement>('[data-testid="act1-closing-continue"]')?.focus();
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
