import { fieldIcon, streetPrint } from './field-icons';
import {
  formatClockTime,
  getDayInSeason,
  getSeasonLabelPt,
  getWeekdayLabelPt,
} from '@core/time/clock';
import { getWeatherModifiers } from '@core/time/weather';
import type { ProjectedSpeechBubble } from '@game/scenes/MapScene';
import type { NpcDialogueTopic } from '@schemas/ambient-life';
import type { DialogueExpression } from '@schemas/dialogue';
import type { WorldEventData } from '@schemas/event';
import type { GameState } from '@schemas/save';

export interface HudActions {
  onMenuPause: (paused: boolean) => void;
  onStartStory: (fromTitle: boolean) => void;
  onNewGame: () => void;
  onInteract: () => void;
  onQuickSlot: (slotIndex: number) => void;
  onCloseDialogue: () => void;
  onSelectDialogueTopic?: (
    npcId: string,
    topicId: string,
  ) => {
    replyPtBr: string;
    expression: DialogueExpression;
    trust: number;
    moodBonus: number;
    trustBonus: number;
  } | null;
  onToggleAudio: () => boolean;
  onOpenArcade: () => void;
  onOpenStudyShop: () => void;
  onOpenNotebook: () => void;
  onOpenSettings: (fromTitle: boolean) => void;
}

export class HudController {
  private readonly root: HTMLElement;
  private readonly actions: HudActions;
  private readonly eventsById: Record<string, WorldEventData>;

  private clockEl!: HTMLElement;
  private dateEl!: HTMLElement;
  private seasonEl!: HTMLElement;
  private weatherEl!: HTMLElement;
  private weatherIconEl!: HTMLImageElement;
  private staminaBar!: HTMLElement;
  private staminaVal!: HTMLElement;
  private hydrationBar!: HTMLElement;
  private hydrationVal!: HTMLElement;
  private moodBar!: HTMLElement;
  private moodVal!: HTMLElement;
  private moneyEl!: HTMLElement;
  private rhythmEl!: HTMLElement;
  private sunscreenEl!: HTMLElement;
  private routeEl!: HTMLElement;
  private eventBannerEl!: HTMLElement;
  private audioBtn!: HTMLElement;
  private audioIconEl!: HTMLImageElement;
  private zoneEl!: HTMLElement;
  private yardBannerEl!: HTMLElement;
  private promptEl!: HTMLElement;
  private promptLabelEl!: HTMLElement;
  private clapCalloutEl!: HTMLElement;
  private clapCalloutTimer: number | null = null;
  private bubblesLayerEl!: HTMLElement;
  private bubbleElsByNpcId = new Map<string, HTMLElement>();
  private toastEl!: HTMLElement;

  private dialogueBox!: HTMLElement;
  private dialoguePortrait!: HTMLImageElement;
  private dialogueName!: HTMLElement;
  private dialogueTitle!: HTMLElement;
  private dialogueText!: HTMLElement;
  private dialogueTopicsEl!: HTMLElement;
  private dialogueTrust!: HTMLElement;
  private activeDialogueNpcId: string | null = null;
  private activeDialoguePortraitKey = '';

  private menuState: 'title' | 'pause' | null = null;
  private menuHasSave = false;
  private eventTimer = 0;
  private lastEvent = '';
  private toastTimer: number | null = null;

  constructor(
    root: HTMLElement,
    actions: HudActions,
    worldEvents: readonly WorldEventData[] = [],
  ) {
    this.root = root;
    this.actions = actions;
    this.eventsById = Object.fromEntries(worldEvents.map((e) => [e.id, e]));
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = `
        <div class="hud-top-strip">
          <div class="hud-weather-badge" title="Clima atual">
            <img class="px-icon weather-icon" data-testid="hud-weather-icon" src="/assets/ui/weather-sunny.png" alt="Clima" />
          </div>
          <div class="hud-time-block">
            <div class="hud-header">
              <span class="hud-clock" data-testid="hud-clock">08:15</span>
              <span class="hud-date" data-testid="hud-date">Seg • Dia 1</span>
            </div>
            <div class="hud-subrow">
              <span data-testid="hud-season">Verão das Chuvas</span>
              <span class="hud-sep">·</span>
              <span data-testid="hud-weather">Ensolarado</span>
            </div>
          </div>
        </div>

      <aside class="hud-panel" data-testid="hud-panel">
        <div class="agent-id"><img src="/assets/portraits/portrait-alex.png" alt="" /><span>ACS</span></div>
        <div class="agent-stats"><strong class="agent-name">Alex</strong>
        <div class="hud-bars">
          <div class="bar-row" title="Fôlego">
            <img class="px-icon stat-icon" src="/assets/ui/stat-stamina.png" alt="Fôlego" />
            <div class="bar-track"><div class="bar-fill bar-stamina" data-testid="bar-stamina"></div></div>
            <span class="bar-val" data-testid="val-stamina">95</span>
          </div>
          <div class="bar-row" title="Hidratação">
            <img class="px-icon stat-icon" src="/assets/ui/stat-hydration.png" alt="Hidratação" />
            <div class="bar-track"><div class="bar-fill bar-hydration" data-testid="bar-hydration"></div></div>
            <span class="bar-val" data-testid="val-hydration">92</span>
          </div>
          <div class="bar-row" title="Ânimo">
            <img class="px-icon stat-icon" src="/assets/ui/stat-mood.png" alt="Ânimo" />
            <div class="bar-track"><div class="bar-fill bar-mood" data-testid="bar-mood"></div></div>
            <span class="bar-val" data-testid="val-mood">84</span>
          </div>
        </div>

        </div>
        <div class="hud-chips">
          <div class="hud-sunscreen" data-testid="hud-sunscreen" style="display:none">
            Protetor UV ativo
          </div>
          <div class="hud-route" data-testid="hud-route" style="display:none">
            Rota: 0/3
          </div>
        </div>
      </aside>

      <div class="top-right-stack">
        <div class="zone-plaque">
          <img class="px-icon pin-icon" src="/assets/ui/ui-pin.png" alt="" />
          <div class="zone-banner" data-testid="zone-banner">Kitnet do Alex</div>
        </div>
        <button type="button" class="field-menu-trigger" data-testid="hud-menu" aria-label="Abrir menu de pausa [Esc]">${fieldIcon('menu')} Menu</button>
      </div>
      <div class="modal-backdrop game-menu" role="dialog" aria-labelledby="menu-title" data-testid="game-menu">
        <section class="menu-cover">
          <header class="menu-art">${streetPrint}<small>MICROÁREA 04 · SERRA CLARA</small><h1 id="menu-title">SUSventure</h1></header>
          <div class="menu-pages">
          <button class="mode-link" data-testid="menu-story"><span>${fieldIcon('house')} <em data-story-heading>História</em></span><small data-story-label>Começar expediente</small></button>
          <button class="mode-link secondary" data-testid="menu-new-game"><span>${fieldIcon('arrow')} Novo Jogo</span><small data-new-game-label>Iniciar do Dia 1 com introdução</small></button>
          <div class="new-game-confirm" data-testid="new-game-confirm-box" hidden>
            <p>Apagar o save atual e começar uma nova história do Dia 1?</p>
            <div class="new-game-confirm-actions">
              <button type="button" class="pixel-btn accent" data-testid="menu-new-game-confirm">Sim, Novo Jogo</button>
              <button type="button" class="pixel-btn" data-testid="menu-new-game-cancel">Cancelar</button>
            </div>
          </div>
          <div class="top-right-controls">
          <div class="hud-footer">
          <span class="hud-money-wrap" title="Saldo disponível">
            <img class="px-icon mini-icon" src="/assets/ui/stat-money.png" alt="" />
            <span class="hud-money" data-testid="hud-money">R$ 320</span>
          </span>
          <span class="hud-rhythm-wrap" title="Ritmo da Microárea">
            <img class="px-icon mini-icon" src="/assets/ui/stat-rhythm.png" alt="" />
            <span class="hud-rhythm" data-testid="hud-rhythm">Ritmo x1.0</span>
          </span>
        </div>
          <button type="button" class="top-pill-btn accent" data-testid="hud-arcade-btn" title="Plantão Turbo (Modo Arcade)">
            <img class="px-icon btn-icon" src="/assets/ui/ui-arcade.png" alt="" />
            <span>Arcade<small>Plantão Turbo</small></span>
          </button>
          <button type="button" class="top-pill-btn" data-testid="hud-life-btn" title="Faculdade, Loja & Rádio Peão">
            <img class="px-icon btn-icon" src="/assets/ui/ui-study.png" alt="" />
            <span>Faculdade</span>
          </button>
          <button type="button" class="top-pill-btn" data-testid="hud-notebook-btn" title="Caderno de Campo & Conquistas">
            <img class="px-icon btn-icon" src="/assets/ui/ui-notebook.png" alt="" />
            <span>Caderno</span>
          </button>
          <button type="button" class="top-pill-btn icon-only" data-testid="hud-settings-btn" title="Opções & Acessibilidade" aria-label="Opções">
            <img class="px-icon btn-icon" src="/assets/ui/ui-settings.png" alt="" /><span>Configurações</span>
          </button>
          <button type="button" class="top-pill-btn icon-only" data-testid="hud-audio-toggle" title="Alternar Som" aria-label="Alternar som">
            <img class="px-icon btn-icon" data-testid="hud-audio-icon" src="/assets/ui/ui-sound-on.png" alt="" />
            <span data-testid="hud-audio-label">Som ligado</span>
          </button>
          </div>
          </div>
        </section>
      </div>

      <div class="hud-event-banner" data-testid="hud-event-banner"></div>
      <div class="yard-banner" data-testid="yard-banner"></div>

      <button type="button" class="interact-prompt" data-testid="interact-prompt">
        <span class="interact-key">E</span>
        <span data-testid="interact-prompt-label"></span>
      </button>

      <div class="clap-callout" data-testid="clap-callout" aria-hidden="true">👏 Ô de casa!</div>

      <div class="npc-speech-bubbles" data-testid="npc-speech-bubbles" aria-live="off"></div>
      <div role="status" class="hud-toast" data-testid="hud-toast"></div>

      <section class="dialogue-box" data-testid="dialogue-box" role="dialog" aria-label="Diálogo">
        <div class="dialogue-portrait-frame">
          <img class="dialogue-portrait" data-testid="dialogue-portrait" alt="Retrato do personagem" />
        </div>
        <div class="dialogue-body">
          <div class="dialogue-header">
            <span class="dialogue-name" data-testid="dialogue-name"></span>
            <span class="dialogue-title" data-testid="dialogue-title"></span>
          </div>
          <p class="dialogue-text" data-testid="dialogue-text"></p>
          <div class="dialogue-topics" data-testid="dialogue-topics"></div>
          <div class="dialogue-footer">
            <span class="dialogue-trust" data-testid="dialogue-trust"></span>
            <button type="button" class="dialogue-close" data-testid="dialogue-close">Continuar [Esc]</button>
          </div>
        </div>
      </section>

      <nav class="quickbar" data-testid="quickbar" aria-label="Barra rápida da mochila">
        <button type="button" class="quick-slot active" data-slot="0" data-testid="quick-tablet" title="Abrir Tablet e-SUS [Tab]">
          <span class="quick-key">Tab</span>
          <img class="px-icon quick-icon" src="/assets/ui/item-tablet-esus.png" alt="" />
          <span class="quick-lbl">Tablet</span>
        </button>
        <button type="button" class="quick-slot" data-slot="1" data-testid="quick-water" title="Beber Água [2]">
          <span class="quick-key">2</span>
          <img class="px-icon quick-icon" src="/assets/ui/item-garrafa-agua.png" alt="" />
          <span class="quick-lbl">Água</span>
        </button>
        <button type="button" class="quick-slot" data-slot="2" data-testid="quick-sunscreen" title="Passar Protetor Solar [3]">
          <span class="quick-key">3</span>
          <img class="px-icon quick-icon" src="/assets/ui/item-protetor-solar.png" alt="" />
          <span class="quick-lbl">Protetor</span>
        </button>
        <button type="button" class="quick-slot" data-slot="3" data-testid="quick-backpack" title="Abrir Mochila Tática [M]">
          <span class="quick-key">M</span>
          <img class="px-icon quick-icon" src="/assets/ui/ui-backpack.png" alt="" />
          <span class="quick-lbl">Mochila</span>
        </button>
        <button type="button" class="quick-slot" data-slot="4" data-testid="quick-brutus" title="Petisco para o Brutus [5]">
          <span class="quick-key">5</span>
          <img class="px-icon quick-icon" src="/assets/ui/item-petisco-cao.png" alt="" />
          <span class="quick-lbl">Petisco</span>
        </button>
        <button type="button" class="quick-slot" data-slot="5" data-testid="quick-save" title="Salvar Progresso [F5]">
          <span class="quick-key">F5</span>
          <img class="px-icon quick-icon" src="/assets/ui/ui-save.png" alt="" />
          <span class="quick-lbl">Salvar</span>
        </button>
      </nav>
    `;

    this.clockEl = this.q('[data-testid="hud-clock"]');
    this.dateEl = this.q('[data-testid="hud-date"]');
    this.seasonEl = this.q('[data-testid="hud-season"]');
    this.weatherEl = this.q('[data-testid="hud-weather"]');
    this.weatherIconEl = this.q('[data-testid="hud-weather-icon"]') as HTMLImageElement;
    this.staminaBar = this.q('[data-testid="bar-stamina"]');
    this.staminaVal = this.q('[data-testid="val-stamina"]');
    this.hydrationBar = this.q('[data-testid="bar-hydration"]');
    this.hydrationVal = this.q('[data-testid="val-hydration"]');
    this.moodBar = this.q('[data-testid="bar-mood"]');
    this.moodVal = this.q('[data-testid="val-mood"]');
    this.moneyEl = this.q('[data-testid="hud-money"]');
    this.rhythmEl = this.q('[data-testid="hud-rhythm"]');
    this.sunscreenEl = this.q('[data-testid="hud-sunscreen"]');
    this.routeEl = this.q('[data-testid="hud-route"]');
    this.eventBannerEl = this.q('[data-testid="hud-event-banner"]');
    this.audioBtn = this.q('[data-testid="hud-audio-toggle"]');
    this.audioIconEl = this.q('[data-testid="hud-audio-icon"]') as HTMLImageElement;
    this.zoneEl = this.q('[data-testid="zone-banner"]');
    this.yardBannerEl = this.q('[data-testid="yard-banner"]');
    this.promptEl = this.q('[data-testid="interact-prompt"]');
    this.promptLabelEl = this.q('[data-testid="interact-prompt-label"]');
    this.promptEl.addEventListener('click', this.actions.onInteract);
    this.clapCalloutEl = this.q('[data-testid="clap-callout"]');
    this.bubblesLayerEl = this.q('[data-testid="npc-speech-bubbles"]');
    this.toastEl = this.q('[data-testid="hud-toast"]');

    this.dialogueBox = this.q('[data-testid="dialogue-box"]');
    this.dialoguePortrait = this.q('[data-testid="dialogue-portrait"]') as HTMLImageElement;
    this.dialogueName = this.q('[data-testid="dialogue-name"]');
    this.dialogueTitle = this.q('[data-testid="dialogue-title"]');
    this.dialogueText = this.q('[data-testid="dialogue-text"]');
    this.dialogueTopicsEl = this.q('[data-testid="dialogue-topics"]');
    this.dialogueTrust = this.q('[data-testid="dialogue-trust"]');

    this.q('[data-testid="dialogue-close"]').addEventListener('click', () => {
      this.closeDialogue();
    });

    this.q('[data-testid="hud-menu"]').onclick = () => this.openMenu('pause', true);
    this.q('[data-testid="menu-story"]').onclick = () => {
      const fromTitle = this.menuState === 'title';
      this.closeMenu();
      this.actions.onStartStory(fromTitle);
    };
    const confirmBox = this.q('[data-testid="new-game-confirm-box"]');
    this.q('[data-testid="menu-new-game"]').onclick = () => {
      if (this.menuState === 'title' && !this.menuHasSave) {
        this.closeMenu();
        this.actions.onNewGame();
        return;
      }
      confirmBox.hidden = !confirmBox.hidden;
      if (!confirmBox.hidden) {
        this.q('[data-testid="menu-new-game-confirm"]').focus();
      }
    };
    this.q('[data-testid="menu-new-game-confirm"]').onclick = () => {
      confirmBox.hidden = true;
      this.closeMenu();
      this.actions.onNewGame();
    };
    this.q('[data-testid="menu-new-game-cancel"]').onclick = () => {
      confirmBox.hidden = true;
      this.q('[data-testid="menu-new-game"]').focus();
    };
    this.audioBtn.addEventListener('click', () => {
      const muted = this.actions.onToggleAudio();
      this.audioIconEl.src = muted ? '/assets/ui/ui-sound-off.png' : '/assets/ui/ui-sound-on.png';
      const audioLabel = this.audioBtn.querySelector('[data-testid="hud-audio-label"]');
      if (audioLabel) audioLabel.textContent = muted ? 'Som desligado' : 'Som ligado';
      this.audioBtn.title = muted ? 'Som desligado' : 'Som ligado';
      this.audioBtn.classList.toggle('muted', muted);
    });

    this.q('[data-testid="hud-arcade-btn"]').addEventListener('click', () => {
      this.closeMenu();
      this.actions.onOpenArcade();
    });

    this.q('[data-testid="hud-life-btn"]').addEventListener('click', () => {
      this.closeMenu();
      this.actions.onOpenStudyShop();
    });

    this.q('[data-testid="hud-notebook-btn"]').addEventListener('click', () => {
      this.closeMenu();
      this.actions.onOpenNotebook();
    });

    this.q('[data-testid="hud-settings-btn"]').addEventListener('click', () => {
      const fromTitle = this.menuState === 'title';
      this.closeMenu();
      this.actions.onOpenSettings(fromTitle);
    });

    this.root.querySelectorAll<HTMLButtonElement>('.quick-slot').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.slot ?? 0);
        this.root.querySelectorAll('.quick-slot').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.actions.onQuickSlot(idx);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (!this.menuState && !this.isDialogueOpen() && !this.root.querySelector('.modal-backdrop.open') && !e.repeat) {
        const shortcuts: Record<string, string> = { '2': 'quick-water', '3': 'quick-sunscreen', '5': 'quick-brutus', t: 'quick-tablet', i: 'quick-backpack', b: 'quick-backpack' };
        const shortcut = shortcuts[e.key.toLowerCase()];
        if (shortcut) this.q(`[data-testid="${shortcut}"]`).click();
        if (['c', 'n'].includes(e.key.toLowerCase())) this.actions.onOpenNotebook();
      }
      if (e.key !== 'Escape' || e.repeat) return;
      if (this.menuState) {
        if (this.menuState === 'pause') this.closeMenu();
      } else if (this.isDialogueOpen()) {
        this.closeDialogue();
      } else if (!this.root.querySelector('.modal-backdrop.open')) {
        this.openMenu('pause');
      }
    });
  }

  public openMenu(mode: 'title' | 'pause', hasSave = false): void {
    this.menuState = mode;
    this.menuHasSave = hasSave;
    const menu = this.q('[data-testid="game-menu"]');
    menu.dataset.mode = mode;
    menu.classList.add('open');
    this.q('[data-testid="new-game-confirm-box"]').hidden = true;
    this.q('#menu-title').textContent = mode === 'title' ? 'SUSventure' : 'Pausa';
    this.q('[data-story-heading]').textContent =
      mode === 'pause' ? 'Continuar' : hasSave ? 'Continuar História' : 'História';
    this.q('[data-story-label]').textContent =
      mode === 'pause' ? 'Voltar ao mapa' : hasSave ? 'Retomar expediente salvo' : 'Começar expediente';
    this.q('[data-new-game-label]').textContent =
      hasSave || mode === 'pause' ? 'Reiniciar do Dia 1 (apaga save)' : 'Começar do Dia 1 com introdução';
    this.actions.onMenuPause(true);
    this.q('[data-testid="menu-story"]').focus();
  }

  private closeMenu(): void {
    this.menuState = null;
    this.q('[data-testid="game-menu"]').classList.remove('open');
    this.actions.onMenuPause(false);
  }

  public updateState(state: GameState): void {
    this.clockEl.textContent = formatClockTime(state.clock.minuteOfDay);
    const actRomans = ['I', 'II', 'III', 'IV'] as const;
    const actRoman = actRomans[state.campaign.currentAct - 1] ?? String(state.campaign.currentAct);
    this.dateEl.textContent = `Ato ${actRoman} · ${getWeekdayLabelPt(state.clock.day)} · Dia ${getDayInSeason(state.clock.day)}`;
    this.seasonEl.textContent = getSeasonLabelPt(state.clock.season);
    this.weatherEl.textContent = getWeatherModifiers(state.weather.current).labelPtBr;
    this.weatherIconEl.src = `/assets/ui/weather-${state.weather.current}.png`;

    const st = Math.round(state.player.stamina);
    const hy = Math.round(state.player.hydration);
    const mo = Math.round(state.player.mood);

    this.staminaBar.style.width = `${st}%`;
    this.staminaVal.textContent = `${st}`;
    this.hydrationBar.style.width = `${hy}%`;
    this.hydrationVal.textContent = `${hy}`;
    this.moodBar.style.width = `${mo}%`;
    this.moodVal.textContent = `${mo}`;

    this.moneyEl.textContent = `R$ ${state.player.money}`;
    this.rhythmEl.textContent = `x${state.player.rhythmMultiplier.toFixed(1)}`;

    if (state.player.sunscreenMinutesLeft > 0) {
      this.sunscreenEl.style.display = 'inline-flex';
      const hrs = Math.ceil(state.player.sunscreenMinutesLeft / 60);
      this.sunscreenEl.textContent = `UV ${hrs}h`;
    } else {
      this.sunscreenEl.style.display = 'none';
    }

    if (state.routePlan.stops.length > 0) {
      this.routeEl.style.display = 'inline-flex';
      this.routeEl.textContent = state.routePlan.bonusAwarded
        ? '★ Rota Otimizada!'
        : `Rota ${state.routePlan.completedIndex}/${state.routePlan.stops.length}`;
    } else {
      this.routeEl.style.display = 'none';
    }

    const firstEventId = state.campaign.activeEventIds[0];
    const activeEvent = firstEventId ? this.eventsById[firstEventId] : undefined;
    if ((activeEvent?.id ?? '') !== this.lastEvent) {
      this.lastEvent = activeEvent?.id ?? '';
      window.clearTimeout(this.eventTimer);
      this.eventBannerEl.classList.toggle('visible', Boolean(activeEvent));
      this.eventBannerEl.textContent = activeEvent?.bannerPtBr ?? '';
      this.eventTimer = window.setTimeout(() => this.eventBannerEl.classList.remove('visible'), 4500);
    }
  }

  public setZoneName(namePtBr: string): void {
    this.zoneEl.textContent = namePtBr;
  }

  public setYardBanner(textPtBr: string | null): void {
    if (!textPtBr) {
      this.yardBannerEl.classList.remove('visible');
      return;
    }
    this.yardBannerEl.textContent = textPtBr;
    this.yardBannerEl.classList.add('visible');
  }

  public setInteractPrompt(labelPtBr: string | null, x: number, y: number): void {
    if (!labelPtBr || this.isDialogueOpen()) {
      this.promptEl.classList.remove('visible');
      return;
    }
    this.promptEl.style.setProperty('--anchor-x', `${x}px`);
    this.promptEl.style.setProperty('--anchor-y', `${y}px`);
    this.promptLabelEl.textContent = labelPtBr;
    this.promptEl.classList.add('visible');
  }

  public showClapCallout(x: number, y: number): void {
    this.clapCalloutEl.style.setProperty('--clap-x', `${x}px`);
    this.clapCalloutEl.style.setProperty('--clap-y', `${y}px`);
    this.clapCalloutEl.classList.add('visible');
    if (this.clapCalloutTimer !== null) {
      window.clearTimeout(this.clapCalloutTimer);
    }
    this.clapCalloutTimer = window.setTimeout(() => {
      this.clapCalloutEl.classList.remove('visible');
    }, 950);
  }

  public clearToast(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl.classList.remove('visible');
  }

  public showToast(messagePtBr: string): void {
    this.toastEl.textContent = messagePtBr;
    this.toastEl.classList.add('visible');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
    }, 2800);
  }

  public setSpeechBubbles(bubbles: readonly ProjectedSpeechBubble[]): void {
    const activeIds = new Set<string>();
    for (const b of bubbles) {
      activeIds.add(b.npcId);
      let el = this.bubbleElsByNpcId.get(b.npcId);
      if (!el) {
        el = document.createElement('div');
        el.dataset.testid = `npc-bubble-${b.npcId}`;
        const nameEl = document.createElement('span');
        nameEl.className = 'npc-bubble-speaker';
        const textEl = document.createElement('span');
        textEl.className = 'npc-bubble-text';
        el.append(nameEl, textEl);
        this.bubblesLayerEl.appendChild(el);
        this.bubbleElsByNpcId.set(b.npcId, el);
      }
      el.className = `npc-bubble npc-bubble-${b.kind}`;
      el.style.left = `${b.screenX}px`;
      el.style.top = `${b.screenY}px`;
      const speakerNode = el.firstElementChild;
      const textNode = el.lastElementChild;
      if (speakerNode && speakerNode.textContent !== b.speakerName) {
        speakerNode.textContent = b.speakerName;
      }
      if (textNode && textNode.textContent !== b.textPtBr) {
        textNode.textContent = b.textPtBr;
      }
    }
    for (const [npcId, el] of this.bubbleElsByNpcId.entries()) {
      if (!activeIds.has(npcId)) {
        el.remove();
        this.bubbleElsByNpcId.delete(npcId);
      }
    }
  }

  private renderDialogueTrust(trust: number): void {
    const full = Math.max(0, Math.min(5, trust));
    const empty = Math.max(0, 5 - full);
    const heartsHtml = [
      ...Array.from({ length: full }, () => '<img class="px-icon heart-icon" src="/assets/ui/ui-heart-full.png" alt="♥" />'),
      ...Array.from({ length: empty }, () => '<img class="px-icon heart-icon" src="/assets/ui/ui-heart-empty.png" alt="♡" />'),
    ].join('');
    this.dialogueTrust.innerHTML = `<span class="trust-label">Vínculo</span><span class="trust-hearts">${heartsHtml}</span>`;
  }

  public openDialogue(
    name: string,
    title: string,
    portraitKey: string,
    text: string,
    trust: number,
    expression: DialogueExpression = 'neutral',
    npcId?: string,
    topics: readonly NpcDialogueTopic[] = [],
  ): void {
    this.activeDialogueNpcId = npcId ?? null;
    this.activeDialoguePortraitKey = portraitKey;
    const suffix = expression === 'neutral' ? '' : `-${expression}`;
    this.dialoguePortrait.src = `/assets/portraits/${portraitKey}${suffix}.png`;
    this.dialogueName.textContent = name;
    this.dialogueTitle.textContent = title;
    this.dialogueText.textContent = text;
    this.renderDialogueTrust(trust);

    this.dialogueTopicsEl.replaceChildren();
    if (npcId && topics.length > 0 && this.actions.onSelectDialogueTopic) {
      this.dialogueTopicsEl.hidden = false;
      for (const topic of topics) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dialogue-topic-btn';
        btn.dataset.testid = `dialogue-topic-${topic.id}`;
        btn.textContent = `💬 ${topic.labelPtBr}`;
        btn.addEventListener('click', () => {
          if (!this.activeDialogueNpcId || !this.actions.onSelectDialogueTopic) return;
          const res = this.actions.onSelectDialogueTopic(this.activeDialogueNpcId, topic.id);
          if (!res) return;
          const nextSuffix = res.expression === 'neutral' ? '' : `-${res.expression}`;
          this.dialoguePortrait.src = `/assets/portraits/${this.activeDialoguePortraitKey}${nextSuffix}.png`;
          this.dialogueText.textContent = res.replyPtBr;
          this.renderDialogueTrust(res.trust);
          btn.classList.add('asked');
          const bonuses: string[] = [];
          if (res.moodBonus > 0) bonuses.push(`+${res.moodBonus} Ânimo`);
          if (res.trustBonus > 0) bonuses.push(`+${res.trustBonus} Vínculo`);
          if (bonuses.length > 0) {
            this.showToast(`Boa conversa! ${bonuses.join(' • ')}`);
          }
        });
        this.dialogueTopicsEl.appendChild(btn);
      }
    } else {
      this.dialogueTopicsEl.hidden = true;
    }

    this.dialogueBox.classList.add('open');
    this.promptEl.classList.remove('visible');
    this.setSpeechBubbles([]);
  }

  public closeDialogue(): void {
    if (!this.isDialogueOpen()) return;
    this.activeDialogueNpcId = null;
    this.dialogueBox.classList.remove('open');
    this.actions.onCloseDialogue();
  }

  public isDialogueOpen(): boolean {
    return this.dialogueBox.classList.contains('open');
  }

  private q(selector: string): HTMLElement {
    const el = this.root.querySelector<HTMLElement>(selector);
    if (!el) throw new Error(`Elemento HUD não encontrado: ${selector}`);
    return el;
  }
}
