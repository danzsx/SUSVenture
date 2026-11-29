import { COSMETIC_CATALOG } from '@core/campaign/ending-system';
import {
  createArcadeRun,
  drinkArcadeShadeBreak,
  executeArcadeTask,
  finishArcadeDayOrRun,
  generateDailySeed,
  pickArcadeDraftPerk,
  toArcadeRecord,
  type ArcadeRunState,
} from '@core/arcade/arcade-engine';
import {
  createPlazaRhythmSession,
  servePlazaVisitor,
  tickPlazaRhythm,
  type PlazaNeedType,
  type PlazaRhythmState,
} from '@core/minigames/plaza-rhythm';
import type { GameSimulation } from '@core/simulation';
import { SeededRNG } from '@core/utils/rng';
import type { ContentRegistry } from '@game/content-registry';
import type { ArcadeSubmode } from '@schemas/arcade';
import type { PlayerState } from '@schemas/save';

export interface Phase4ModalCallbacks {
  onPauseChange: (paused: boolean) => void;
  onToast: (msg: string) => void;
  onStateUpdated: () => void;
  onPlaySfx: (kind: 'click' | 'stamp' | 'success' | 'error' | 'door' | 'bark' | 'water') => void;
}

export class Phase4ModalManager {
  private readonly backdropEl: HTMLElement;
  private readonly contentEl: HTMLElement;
  private readonly sim: GameSimulation;
  private readonly registry: ContentRegistry;
  private readonly cb: Phase4ModalCallbacks;

  private activeMode: 'none' | 'study_shop' | 'plaza' | 'arcade' = 'none';
  private plazaState: PlazaRhythmState | null = null;
  private plazaRng: SeededRNG | null = null;
  private plazaIdCounter = { value: 10 };
  private plazaTimer: number | null = null;
  private selectedPlazaVisitorId: string | null = null;
  private arcadeRun: ArcadeRunState | null = null;

  constructor(
    root: HTMLElement,
    sim: GameSimulation,
    registry: ContentRegistry,
    cb: Phase4ModalCallbacks,
  ) {
    this.sim = sim;
    this.registry = registry;
    this.cb = cb;

    this.backdropEl = document.createElement('div');
    this.backdropEl.className = 'modal-backdrop';
    this.backdropEl.dataset.testid = 'phase4-backdrop';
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
    if (this.plazaTimer !== null) {
      window.clearInterval(this.plazaTimer);
      this.plazaTimer = null;
    }
    this.activeMode = 'none';
    this.plazaState = null;
    this.arcadeRun = null;
    this.backdropEl.classList.remove('open');
    this.contentEl.innerHTML = '';
    this.cb.onPauseChange(false);
    this.cb.onStateUpdated();
  }

  // --- 1. FACULDADE, EQUIPAMENTOS & RÁDIO PEÃO ---
  public openStudyShop(): void {
    this.activeMode = 'study_shop';
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderStudyShop();
  }

  private renderStudyShop(): void {
    const state = this.sim.getState();
    const rep = this.sim.getNeighborhoodReputation();
    const attrs = state.player.attributes;
    const pillars: { key: keyof PlayerState['attributes']; label: string; val: number }[] = [
      { key: 'clinicalEye', label: 'Olho Clínico', val: attrs.clinicalEye },
      { key: 'socialFlow', label: 'Jogo de Cintura', val: attrs.socialFlow },
      { key: 'streetStamina', label: 'Fôlego de Rua', val: attrs.streetStamina },
      { key: 'organization', label: 'Organização', val: attrs.organization },
    ];

    const equipHtml = this.registry.economy.equipment
      .map((eq) => {
        const owned = state.economy.ownedEquipment.includes(eq.id);
        return `
          <div class="equip-row" data-testid="equip-${eq.id}">
            <div>
              <strong>${eq.namePtBr}</strong>
              <div class="tablet-sub">${eq.descriptionPtBr}</div>
            </div>
            ${
              owned
                ? `<span class="pill done">Adquirido ✓</span>`
                : `<button type="button" class="pixel-btn accent small" data-buy-eq="${eq.id}" data-testid="buy-${eq.id}">Comprar R$ ${eq.price}</button>`
            }
          </div>
        `;
      })
      .join('');

    const gossipHtml =
      state.gossipLog.length > 0
        ? state.gossipLog
            .slice(0, 4)
            .map(
              (g) =>
                `<div class="gossip-line ${g.sentiment}">Dia ${g.day}: ${g.textPtBr}</div>`,
            )
            .join('')
        : '<p class="modal-hint">Ainda sem novidades na Rádio Peão hoje — faça visitas para movimentar o bairro!</p>';

    this.contentEl.innerHTML = `
      <div class="modal-card wide" data-testid="study-shop-modal">
        <header class="modal-header">
          <div>
            <h3>Vida Pessoal, Faculdade & Rádio Peão</h3>
            <span class="badge">Saldo: R$ ${state.player.money} • Faculdade: ${state.economy.collegeStanding}% • Bairro: ${rep.labelPtBr} (Vínculo ${rep.avgTrust} / Adesão ${rep.avgAdherence}%)</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="phase4-close">Fechar [Esc]</button>
        </header>

        <div class="p4-section">
          <h4>Estudo Noturno (45 min, -12 Fôlego, 1×/dia)</h4>
          <div class="study-grid">
            ${pillars
              .map(
                (p) => `
                  <button
                    type="button"
                    class="pixel-btn ${state.economy.studiedToday ? '' : 'accent'}"
                    data-study-pillar="${p.key}"
                    data-testid="study-${p.key}"
                  >
                    ${p.label} (Nv.${p.val})
                  </button>
                `,
              )
              .join('')}
          </div>
        </div>

        <div class="p4-section">
          <h4>Equipamentos & Qualidade de Vida (Salário cai no Dia 5 e a cada 16 dias)</h4>
          <div class="equip-list">${equipHtml}</div>
        </div>

        <div class="p4-section">
          <h4>Rádio Peão — Boca a Boca do Jardim Esperança</h4>
          <div class="gossip-box" data-testid="gossip-feed">${gossipHtml}</div>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="phase4-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-study-pillar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const pillar = btn.dataset.studyPillar as keyof PlayerState['attributes'];
        const res = this.sim.studyForCollege(pillar);
        this.cb.onPlaySfx(res.ok ? 'success' : 'error');
        this.cb.onToast(res.messagePtBr);
        this.renderStudyShop();
      });
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-buy-eq]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const eqId = btn.dataset.buyEq ?? '';
        const res = this.sim.purchaseEquipment(eqId);
        this.cb.onPlaySfx(res.ok ? 'stamp' : 'error');
        this.cb.onToast(res.messagePtBr);
        this.renderStudyShop();
      });
    });
  }

  // --- 2. RITMO DA PRAÇA (AÇÃO COLETIVA — SV-021) ---
  public openPlazaRhythm(): void {
    this.activeMode = 'plaza';
    const seed = `${this.sim.getState().seed}:plaza:${this.sim.getState().clock.day}`;
    this.plazaRng = new SeededRNG(seed);
    this.plazaIdCounter = { value: 10 };
    this.plazaState = createPlazaRhythmSession(this.plazaRng, 40);
    this.selectedPlazaVisitorId = this.plazaState.visitors[0]?.id ?? null;

    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderPlazaRhythm();

    this.plazaTimer = window.setInterval(() => {
      if (!this.plazaState || !this.plazaRng || this.plazaState.finished) return;
      this.plazaState = tickPlazaRhythm(this.plazaState, 0.5, this.plazaRng, this.plazaIdCounter);
      if (this.plazaState.finished) {
        this.finishPlazaAndReward();
      }
      this.renderPlazaRhythm();
    }, 500);
  }

  private finishPlazaAndReward(): void {
    if (this.plazaTimer !== null) {
      window.clearInterval(this.plazaTimer);
      this.plazaTimer = null;
    }
    if (!this.plazaState) return;
    const reward = this.sim.applyPlazaCampaignReward(
      this.plazaState.servedCount,
      this.plazaState.score,
    );
    this.cb.onPlaySfx('success');
    this.cb.onToast(reward.messagePtBr);
  }

  private renderPlazaRhythm(): void {
    const st = this.plazaState;
    if (!st) return;

    if (!st.visitors.some((v) => v.id === this.selectedPlazaVisitorId)) {
      this.selectedPlazaVisitorId = st.visitors[0]?.id ?? null;
    }

    if (st.finished) {
      this.contentEl.innerHTML = `
        <div class="modal-card" data-testid="plaza-modal">
          <header class="modal-header">
            <h3>Ritmo da Praça — Campanha Encerrada!</h3>
          </header>
          <div class="summary-grid">
            <div>Moradores atendidos: <strong>${st.servedCount}</strong></div>
            <div>Pontuação: <strong>${st.score} pts</strong></div>
            <div>Erros: <strong>${st.mistakes}</strong></div>
            <div>Tumulto final: <strong>${Math.round(st.tumult)}%</strong></div>
          </div>
          <p class="social-feedback">${st.lastFeedbackPtBr}</p>
          <div class="modal-actions">
            <button type="button" class="pixel-btn accent" data-testid="plaza-finish-btn">Voltar à Praça</button>
          </div>
        </div>
      `;
      this.contentEl.querySelector('[data-testid="plaza-finish-btn"]')?.addEventListener('click', () => this.close());
      return;
    }

    const visitorsHtml = st.visitors
      .map((v) => {
        const isSel = v.id === this.selectedPlazaVisitorId;
        return `
          <button
            type="button"
            class="route-card ${isSel ? 'selected' : ''}"
            data-plaza-visitor="${v.id}"
            data-testid="plaza-visitor-${v.id}"
          >
            <strong>${v.namePtBr} (${Math.round(v.patience)}%)</strong>
            <span>${v.needLabelPtBr}</span>
          </button>
        `;
      })
      .join('');

    this.contentEl.innerHTML = `
      <div class="modal-card wide" data-testid="plaza-modal">
        <header class="modal-header">
          <div>
            <h3>Ritmo da Praça — Ação Coletiva</h3>
            <span class="badge">Tempo: ${Math.ceil(st.timeRemainingSec)}s • Tumulto: ${Math.round(st.tumult)}% • Combo: x${st.combo.toFixed(2)} • Score: ${st.score}</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="plaza-end-early">Encerrar</button>
        </header>

        <p class="social-feedback" data-testid="plaza-feedback">${st.lastFeedbackPtBr}</p>

        <div class="route-grid">${visitorsHtml}</div>

        <div class="social-moves">
          <button type="button" class="pixel-btn accent" data-plaza-act="elder_priority" data-testid="plaza-act-elder_priority">1. Cadeira & Prioridade</button>
          <button type="button" class="pixel-btn accent" data-plaza-act="scared_kid" data-testid="plaza-act-scared_kid">2. Acalmar & Adesivo</button>
          <button type="button" class="pixel-btn accent" data-plaza-act="rumor_doubt" data-testid="plaza-act-rumor_doubt">3. Esclarecer Boato</button>
          <button type="button" class="pixel-btn accent" data-plaza-act="thirsty_wait" data-testid="plaza-act-thirsty_wait">4. Distribuir Água</button>
        </div>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="plaza-end-early"]')?.addEventListener('click', () => {
      if (this.plazaState) {
        this.plazaState.finished = true;
        this.finishPlazaAndReward();
        this.renderPlazaRhythm();
      }
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-plaza-visitor]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedPlazaVisitorId = btn.dataset.plazaVisitor ?? null;
        this.renderPlazaRhythm();
      });
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-plaza-act]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.plazaState || !this.plazaRng || !this.selectedPlazaVisitorId) return;
        const action = btn.dataset.plazaAct as PlazaNeedType;
        const res = servePlazaVisitor(
          this.plazaState,
          this.selectedPlazaVisitorId,
          action,
          this.plazaRng,
          this.plazaIdCounter,
        );
        this.plazaState = res.nextState;
        this.cb.onPlaySfx(res.correct ? 'success' : 'error');
        if (this.plazaState.finished) {
          this.finishPlazaAndReward();
        }
        this.renderPlazaRhythm();
      });
    });
  }

  // --- 3. MODO ARCADE — PLANTÃO TURBO (SV-022) ---
  public openArcadeHub(): void {
    this.activeMode = 'arcade';
    this.arcadeRun = null;
    this.backdropEl.classList.add('open');
    this.cb.onPauseChange(true);
    this.renderArcade();
  }

  private renderArcade(): void {
    const records = this.sim.getState().arcadeRecords;
    const dailySeed = generateDailySeed(2026, 11, 29);

    if (!this.arcadeRun) {
      const cosmeticsHtml = COSMETIC_CATALOG.map((c) => {
        const unlocked = records.unlockedCosmetics.includes(c.id);
        const equipped = records.equippedCosmetic === c.id;
        return `
          <div class="equip-row" data-testid="cosmetic-${c.id}">
            <div>
              <strong>${c.namePtBr}</strong>
              <div class="tablet-sub">${c.unlockHintPtBr}</div>
            </div>
            ${
              unlocked
                ? `<button type="button" class="pixel-btn small ${equipped ? 'accent' : ''}" data-equip-cosmetic="${equipped ? '' : c.id}" data-testid="equip-cosmetic-${c.id}">${equipped ? 'Equipado ✓' : 'Equipar'}</button>`
                : `<span class="pill">Bloqueado</span>`
            }
          </div>
        `;
      }).join('');

      this.contentEl.innerHTML = `
        <div class="modal-card wide scrollable-modal" data-testid="arcade-modal">
          <header class="modal-header">
            <div>
              <h3>Modo Arcade — Plantão Turbo (4 Submodos)</h3>
              <span class="badge">Melhor Score: ${records.bestScore} • Melhor Rank: ${records.bestRank} • Runs: ${records.runsCompleted} • Arenas: ${records.unlockedArenas.length}/4</span>
            </div>
            <button type="button" class="pixel-btn" data-testid="phase4-close">Voltar à Campanha [Esc]</button>
          </header>

          <p class="modal-hint">Sessões táticas de alta intensidade com modificadores, combos x3.0, draft roguelite, ondas de mutirão e cosméticos cruzados!</p>

          <div class="route-grid">
            <button type="button" class="route-card selected" data-start-arcade="lightning" data-testid="arcade-start-lightning">
              <strong>⚡ Expediente Relâmpago</strong>
              <span>1 turno veloz com demandas dinâmicas, gestão de tempo/hidratação e medalhas.</span>
            </button>
            <button type="button" class="route-card" data-start-arcade="daily_seed" data-testid="arcade-start-daily">
              <strong>🎲 Seed Diária (${dailySeed})</strong>
              <span>2 modificadores determinísticos do dia (+multiplicador de pontos).</span>
            </button>
            <button type="button" class="route-card" data-start-arcade="crisis_week" data-testid="arcade-start-crisis">
              <strong>🔥 Semana de Crise (5 Dias Roguelite)</strong>
              <span>5 dias crescentes com draft de 1 entre 3 Melhorias de Turno após cada dia!</span>
            </button>
            <button type="button" class="route-card" data-start-arcade="mutirao_marathon" data-testid="arcade-start-mutirao">
              <strong>🌊 Maratona de Mutirão (Ondas Infinitas)</strong>
              <span>Ondas sucessivas na Praça das Mangueiras com bônus de tempo e score crescente!</span>
            </button>
          </div>

          <div class="p4-section">
            <h4>Desbloqueios Cruzados — Cosméticos do Alex</h4>
            <div class="equip-list">${cosmeticsHtml}</div>
          </div>
        </div>
      `;

      this.contentEl.querySelector('[data-testid="phase4-close"]')?.addEventListener('click', () => this.close());
      this.contentEl.querySelectorAll<HTMLButtonElement>('[data-equip-cosmetic]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cid = btn.dataset.equipCosmetic || null;
          const res = this.sim.equipCosmetic(cid);
          this.cb.onPlaySfx(res.ok ? 'stamp' : 'error');
          this.cb.onToast(res.messagePtBr);
          this.renderArcade();
        });
      });
      this.contentEl.querySelectorAll<HTMLButtonElement>('[data-start-arcade]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const mode = btn.dataset.startArcade as ArcadeSubmode;
          const seed = mode === 'daily_seed' ? dailySeed : `${this.sim.getState().seed}:${mode}:${records.runsCompleted + 1}`;
          this.arcadeRun = createArcadeRun(mode, seed, this.registry.arcade);
          this.cb.onPlaySfx('stamp');
          this.renderArcade();
        });
      });
      return;
    }

    const run = this.arcadeRun;

    if (run.finished) {
      this.contentEl.innerHTML = `
        <div class="modal-card wide" data-testid="arcade-modal">
          <header class="modal-header">
            <div>
              <h3>Plantão Turbo — Resultado Final</h3>
              <span class="badge">Seed: ${run.seed} • Modo: ${run.submode}</span>
            </div>
            <span class="arcade-rank-badge" data-testid="arcade-final-rank">Rank ${run.finalRank}</span>
          </header>
          <div class="summary-grid">
            <div>Score Final: <strong data-testid="arcade-final-score">${run.score} pts</strong></div>
            <div>Ritmo Máximo: <strong>x${run.rhythm.toFixed(2)}</strong></div>
            <div>Hidratação Final: <strong>${run.hydration}%</strong></div>
            <div>Dias concluídos: <strong>${run.dayInRun}/${run.totalDays}</strong></div>
          </div>
          <div class="p4-section">
            <h4>Medalhas Conquistadas</h4>
            <div class="bp-actions">
              ${run.medals.length > 0 ? run.medals.map((m) => `<span class="pill done">${m}</span>`).join('') : '<span class="modal-hint">Nenhuma medalha nesta run.</span>'}
            </div>
          </div>
          <div class="modal-actions" style="gap:8px">
            <button type="button" class="pixel-btn" data-testid="arcade-back-hub">Menu Arcade</button>
            <button type="button" class="pixel-btn accent" data-testid="phase4-close">Voltar ao Bairro</button>
          </div>
        </div>
      `;
      this.contentEl.querySelector('[data-testid="arcade-back-hub"]')?.addEventListener('click', () => {
        this.arcadeRun = null;
        this.renderArcade();
      });
      this.contentEl.querySelector('[data-testid="phase4-close"]')?.addEventListener('click', () => this.close());
      return;
    }

    if (run.pendingDraftOptions.length > 0) {
      this.contentEl.innerHTML = `
        <div class="modal-card wide" data-testid="arcade-modal">
          <header class="modal-header">
            <div>
              <h3>Semana de Crise — Escolha sua Melhoria de Turno</h3>
              <span class="badge">Dia ${run.dayInRun}/${run.totalDays} concluído • Score atual: ${run.score} pts</span>
            </div>
          </header>
          <div class="route-grid">
            ${run.pendingDraftOptions
              .map(
                (p) => `
                  <button type="button" class="route-card selected" data-pick-perk="${p.id}" data-testid="arcade-perk-${p.id}">
                    <strong>★ ${p.namePtBr}</strong>
                    <span>${p.descriptionPtBr}</span>
                  </button>
                `,
              )
              .join('')}
          </div>
        </div>
      `;
      this.contentEl.querySelectorAll<HTMLButtonElement>('[data-pick-perk]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pid = btn.dataset.pickPerk ?? '';
          this.arcadeRun = pickArcadeDraftPerk(run, pid);
          this.cb.onPlaySfx('success');
          this.renderArcade();
        });
      });
      return;
    }

    const tasksHtml = run.tasks
      .map((t) => {
        if (t.completed) {
          return `<div class="tablet-row"><span>✓ ${t.labelPtBr}</span><span class="pill done">${t.perfect ? '★ Precisão' : 'Expressa'}</span></div>`;
        }
        return `
          <div class="tablet-row" data-testid="arcade-task-${t.id}">
            <div>
              <strong>${t.labelPtBr}</strong>
              <div class="tablet-sub">${t.timeCostSec}s • Base ${t.basePoints} pts</div>
            </div>
            <div class="bp-actions" style="margin-bottom:0">
              <button type="button" class="pixel-btn accent small" data-arc-task="${t.id}" data-arc-approach="focused" data-testid="arc-focus-${t.id}">Precisão</button>
              <button type="button" class="pixel-btn small" data-arc-task="${t.id}" data-arc-approach="rushed" data-testid="arc-rush-${t.id}">Expressa</button>
            </div>
          </div>
        `;
      })
      .join('');

    const runHeader =
      run.submode === 'mutirao_marathon'
        ? `Maratona de Mutirão — Onda ${run.dayInRun}`
        : `Plantão Turbo — Dia ${run.dayInRun}/${run.totalDays}`;

    this.contentEl.innerHTML = `
      <div class="modal-card wide scrollable-modal" data-testid="arcade-modal">
        <header class="modal-header">
          <div>
            <h3>${runHeader}</h3>
            <span class="badge">Relógio: ${run.timeRemainingSec}s • Hidratação: ${run.hydration}% • Ritmo: x${run.rhythm.toFixed(2)} • Score: ${run.score}</span>
          </div>
          <button type="button" class="pixel-btn" data-testid="phase4-close">Sair [Esc]</button>
        </header>

        ${
          run.activeModifiers.length > 0
            ? `<div class="bp-actions" style="margin-bottom:0">${run.activeModifiers.map((m) => `<span class="pill warn">${m.namePtBr} (×${m.scoreMultiplier})</span>`).join('')}</div>`
            : ''
        }

        <p class="social-feedback">${run.lastEventPtBr}</p>
        <div class="tablet-list">${tasksHtml}</div>

        <footer class="tablet-footer">
          <button type="button" class="pixel-btn" data-testid="arcade-shade-btn">Pausa na Sombra (-6s / +35 Água)</button>
          <button type="button" class="pixel-btn accent" data-testid="arcade-sync-finish">Sincronizar & Encerrar Turno</button>
        </footer>
      </div>
    `;

    this.contentEl.querySelector('[data-testid="phase4-close"]')?.addEventListener('click', () => this.close());
    this.contentEl.querySelector('[data-testid="arcade-shade-btn"]')?.addEventListener('click', () => {
      this.arcadeRun = drinkArcadeShadeBreak(run);
      this.cb.onPlaySfx('water');
      this.renderArcade();
    });
    this.contentEl.querySelector('[data-testid="arcade-sync-finish"]')?.addEventListener('click', () => {
      const done = finishArcadeDayOrRun(run, this.registry.arcade);
      this.arcadeRun = done;
      if (done.finished) {
        this.sim.recordArcadeRun(toArcadeRecord(done));
        this.cb.onPlaySfx('success');
      }
      this.renderArcade();
    });

    this.contentEl.querySelectorAll<HTMLButtonElement>('[data-arc-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tid = btn.dataset.arcTask ?? '';
        const approach = (btn.dataset.arcApproach as 'focused' | 'rushed') ?? 'focused';
        const next = executeArcadeTask(run, tid, approach, this.registry.arcade);
        this.arcadeRun = next;
        this.cb.onPlaySfx(next.finished ? 'success' : 'stamp');
        if (next.finished) {
          this.sim.recordArcadeRun(toArcadeRecord(next));
        }
        this.renderArcade();
      });
    });
  }
}
