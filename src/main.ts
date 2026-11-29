import './ui/styles.css';
import Phaser from 'phaser';
import { GameSimulation } from '@core/simulation';
import { SaveManager, type StorageAdapter } from '@core/state/save-manager';
import { AudioManager } from '@game/audio/AudioManager';
import { getContentRegistry } from '@game/content-registry';
import { BootScene, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '@game/scenes/BootScene';
import { MapScene } from '@game/scenes/MapScene';
import type { HouseholdData } from '@schemas/household';
import { HudController } from '@ui/hud';
import { OverlayManager } from '@ui/overlays';
import { Phase4ModalManager } from '@ui/phase4-modals';
import { Phase7ModalManager } from '@ui/phase7-modals';

class BrowserLocalStorageAdapter implements StorageAdapter {
  public getItem(key: string): string | null {
    return window.localStorage.getItem(key);
  }
  public setItem(key: string, value: string): void {
    window.localStorage.setItem(key, value);
  }
  public removeItem(key: string): void {
    window.localStorage.removeItem(key);
  }
}

function bootstrap(): void {
  const gameRoot = document.getElementById('game-root');
  const uiRoot = document.getElementById('ui-root');
  if (!gameRoot || !uiRoot) {
    throw new Error('Contêineres #game-root e #ui-root não encontrados no DOM.');
  }

  const registry = getContentRegistry();
  const audio = new AudioManager();
  const saveManager = new SaveManager(new BrowserLocalStorageAdapter());
  let existingState = undefined;
  try {
    existingState = saveManager.load()?.state;
  } catch {
    saveManager.clear();
  }

  const sim = new GameSimulation(existingState, {
    npcs: registry.npcs,
    households: registry.households,
    items: registry.itemsById,
    encounters: registry.encounters,
    charts: registry.charts,
    economy: registry.economy,
    events: registry.events,
    quests: registry.quests,
    notebook: registry.notebook,
  });

  const applySettingsToDomAndAudio = (): void => {
    const a11y = sim.getState().settings.accessibility;
    document.body.classList.toggle('a11y-clean-font', a11y.cleanFont);
    document.body.classList.toggle('a11y-high-contrast', a11y.highContrastClues);
    document.body.classList.toggle('a11y-reduced-motion', a11y.reducedMotion);
    audio.setMusicVolume(a11y.musicVolume);
    audio.setSfxVolume(a11y.sfxVolume);
  };
  applySettingsToDomAndAudio();

  const unlockAudioOnce = (): void => {
    audio.unlockAndStartMusic();
    window.removeEventListener('pointerdown', unlockAudioOnce);
    window.removeEventListener('keydown', unlockAudioOnce);
  };
  window.addEventListener('pointerdown', unlockAudioOnce);
  window.addEventListener('keydown', unlockAudioOnce);

  let activeYardHousehold: HouseholdData | null = null;
  let openBackpackRef: () => void = () => undefined;
  let openTabletRef: () => void = () => undefined;
  let openArcadeRef: () => void = () => undefined;
  let openStudyShopRef: () => void = () => undefined;
  let openNotebookRef: () => void = () => undefined;
  let openSettingsRef: () => void = () => undefined;

  const hud = new HudController(
    uiRoot,
    {
      onQuickSlot: (slotIndex) => {
      audio.playSfx('click');
      if (slotIndex === 0) {
        openTabletRef();
      } else if (slotIndex === 1) {
        const res = sim.useWaterBottleFromBackpack();
        if (res.ok) audio.playSfx('water');
        hud.showToast(res.messagePtBr);
      } else if (slotIndex === 2) {
        const res = sim.useSunscreenFromBackpack();
        if (res.ok) audio.playSfx('success');
        hud.showToast(res.messagePtBr);
      } else if (slotIndex === 3) {
        openBackpackRef();
      } else if (slotIndex === 4) {
        if (sim.getState().player.zoneId === 'rua-das-acacias') {
          const res = sim.befriendBrutus();
          audio.playSfx(res.ok ? 'success' : 'bark');
          hud.showToast(res.messagePtBr);
        } else {
          hud.showToast('Use o petisco perto do Brutus na Rua das Acácias!');
        }
      } else if (slotIndex === 5) {
        saveManager.save(sim.getState());
        audio.playSfx('stamp');
        hud.showToast('Progresso salvo com sucesso!');
      }
    },
    onCloseDialogue: () => {
      sim.setPaused(false);
    },
    onToggleAudio: () => audio.toggleMute(),
    onOpenArcade: () => {
      audio.playSfx('click');
      openArcadeRef();
    },
    onOpenStudyShop: () => {
      audio.playSfx('click');
      openStudyShopRef();
    },
    onOpenNotebook: () => {
      audio.playSfx('click');
      openNotebookRef();
    },
    onOpenSettings: () => {
      audio.playSfx('click');
      openSettingsRef();
    },
  },
  registry.events,
  );

  const refreshYardBanner = (): void => {
    if (!activeYardHousehold) {
      hud.setYardBanner(null);
      return;
    }
    const prog = sim.getYardProgress(activeYardHousehold.id);
    const total = activeYardHousehold.yardBreedingSlots.length;
    hud.setYardBanner(
      prog.completed
        ? `★ Caça ao Foco concluída (${total}/${total}) — Volte à UBS para sincronizar!`
        : `Caça ao Foco: ${prog.resolvedIds.length}/${total} pontos verificados • Aproxime-se e aperte [E]`,
    );
  };

  const mapScene = new MapScene();

  const overlays = new OverlayManager(uiRoot, sim, registry, {
    onPauseChange: (paused) => sim.setPaused(paused),
    onToast: (msg) => hud.showToast(msg),
    onStateUpdated: () => {
      const next = sim.getState();
      audio.setRhythmMultiplier(next.player.rhythmMultiplier);
      hud.updateState(next);
      refreshYardBanner();
    },
    onAfterDayAdvance: () => {
      saveManager.save(sim.getState());
      mapScene.loadZone('kitnet-alex', 7, 7, 'down');
      hud.showToast('Bom dia! Novo expediente começando — progresso salvo automaticamente.');
    },
    onPlaySfx: (kind) => audio.playSfx(kind),
  });

  const phase4Modals = new Phase4ModalManager(uiRoot, sim, registry, {
    onPauseChange: (paused) => sim.setPaused(paused),
    onToast: (msg) => hud.showToast(msg),
    onStateUpdated: () => {
      const next = sim.getState();
      audio.setRhythmMultiplier(next.player.rhythmMultiplier);
      hud.updateState(next);
      refreshYardBanner();
    },
    onPlaySfx: (kind) => audio.playSfx(kind),
  });

  const phase7Modals = new Phase7ModalManager(uiRoot, sim, registry, {
    onPauseChange: (paused) => sim.setPaused(paused),
    onToast: (msg) => hud.showToast(msg),
    onSettingsChanged: () => {
      applySettingsToDomAndAudio();
      hud.updateState(sim.getState());
    },
    onPlaySfx: (kind) => audio.playSfx(kind),
  });

  openBackpackRef = () => overlays.openBackpack();
  openTabletRef = () => overlays.openTablet();
  openArcadeRef = () => phase4Modals.openArcadeHub();
  openStudyShopRef = () => phase4Modals.openStudyShop();
  openNotebookRef = () => phase7Modals.openNotebook();
  openSettingsRef = () => phase7Modals.openSettings();

  hud.updateState(sim.getState());
  sim.events.on('state:changed', (nextState) => {
    audio.setRhythmMultiplier(nextState.player.rhythmMultiplier);
    applySettingsToDomAndAudio();
    hud.updateState(nextState);
    refreshYardBanner();
  });
  sim.events.on('quest:completed', ({ quest }) => {
    audio.playSfx('success');
    hud.showToast(`★ Missão concluída: ${quest.titlePtBr}! (+${quest.rewardProbationScore} pts)`);
  });
  sim.events.on('achievement:unlocked', ({ achievement }) => {
    audio.playSfx('success');
    hud.showToast(`${achievement.icon} Conquista desbloqueada: ${achievement.titlePtBr}!`);
  });

  mapScene.initServices(sim, {
    onToast: (msg) => hud.showToast(msg),
    onOpenDialogue: (_npcId, name, title, portraitKey, text, trust) => {
      audio.playSfx('click');
      sim.setPaused(true);
      hud.openDialogue(name, title, portraitKey, text, trust);
    },
    onOpenSocialEncounter: (npcId) => {
      audio.playSfx('click');
      overlays.openSocialEncounter(npcId);
    },
    onOpenYardAction: (household, slot) => {
      overlays.openYardAction(household, slot);
    },
    onOpenChartAudit: (householdId) => {
      overlays.openChartAudit(householdId);
    },
    onOpenRoutePlanner: () => {
      overlays.openRoutePlanner();
    },
    onOpenStudyShop: () => {
      phase4Modals.openStudyShop();
    },
    onStartPlazaRhythm: () => {
      phase4Modals.openPlazaRhythm();
    },
    onOpenBackpack: () => {
      if (!hud.isDialogueOpen()) overlays.openBackpack();
    },
    onOpenTablet: () => {
      if (!hud.isDialogueOpen()) overlays.openTablet();
    },
    onSleepRequested: () => {
      const summary = sim.sleepToNextDay();
      overlays.openDaySummary(summary);
    },
    onSaveRequested: () => {
      saveManager.save(sim.getState());
      audio.playSfx('stamp');
      hud.showToast('Progresso salvo (F5)!');
    },
    onPlaySfx: (kind) => audio.playSfx(kind),
    onZoneLoaded: (_zoneId, displayName, yardHousehold) => {
      activeYardHousehold = yardHousehold;
      hud.setZoneName(displayName);
      refreshYardBanner();
    },
    onPromptChanged: (labelPtBr) => {
      hud.setInteractPrompt(labelPtBr);
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot,
    width: VIRTUAL_WIDTH,
    height: VIRTUAL_HEIGHT,
    backgroundColor: '#1b1624',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: VIRTUAL_WIDTH,
      height: VIRTUAL_HEIGHT,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false,
      },
    },
    scene: [BootScene, mapScene],
  });

  window.setInterval(() => {
    hud.updateState(sim.getState());
  }, 250);

  if (import.meta.env.DEV || import.meta.env.MODE === 'test') {
    void import('@dev/debug-bridge').then(({ installDebugBridge }) => {
      installDebugBridge(
        sim,
        saveManager,
        () => (game.scene.isActive('MapScene') ? mapScene : null),
        hud,
        overlays,
        phase4Modals,
        phase7Modals,
      );
    });
  }
}

bootstrap();
