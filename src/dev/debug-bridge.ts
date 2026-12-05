import type { DayEndSummary, GameSimulation } from '@core/simulation';
import type { SaveManager } from '@core/state/save-manager';
import type { GuardDogState } from '@core/world/guard-dog';
import type { ActiveInteractable, MapScene } from '@game/scenes/MapScene';
import type { WeatherType } from '@schemas/npc';
import type { FacingDirection, GameState, PlayerState } from '@schemas/save';
import type { HudController } from '@ui/hud';
import type { OverlayManager } from '@ui/overlays';
import type { Phase4ModalManager } from '@ui/phase4-modals';
import type { Phase7ModalManager } from '@ui/phase7-modals';

export interface SusventureDebugBridge {
  isReady(): boolean;
  getStateSnapshot(): GameState;
  setSeed(seed: string): void;
  setTime(day: number, minuteOfDay: number): void;
  setWeather(weather: WeatherType): void;
  setPaused(paused: boolean): void;
  setPlayerStats(
    partial: Partial<
      Pick<PlayerState, 'stamina' | 'hydration' | 'mood' | 'rhythmMultiplier' | 'money' | 'tabletBattery'>
    >,
  ): void;
  teleport(zoneId: string, tileX: number, tileY: number, facing?: FacingDirection): void;
  grantHouseEntry(householdId: string): void;
  listInteractables(): ActiveInteractable[];
  getDogStatus(): GuardDogState | null;
  triggerNearestInteraction(): boolean;
  openBackpack(): void;
  openTablet(): void;
  openChartAudit(householdId: string): void;
  openRoutePlanner(): void;
  openStudyShop(): void;
  openPlazaRhythm(): void;
  openArcadeHub(): void;
  openPrologue(): void;
  openAct1Climax(): void;
  openAct1Closing(): void;
  openEndingEvaluation(): void;
  openNotebook(): void;
  openSettings(): void;
  closeModals(): void;
  closeDialogue(): void;
  saveGame(): void;
  loadGame(): boolean;
  sleepToNextDay(): DayEndSummary;
  toggleInspector(force?: boolean): boolean;
}

declare global {
  interface Window {
    __SUSVENTURE_DEBUG__?: SusventureDebugBridge;
  }
}

export function installDebugBridge(
  sim: GameSimulation,
  saveManager: SaveManager,
  getMapScene: () => MapScene | null,
  hud: HudController,
  overlays: OverlayManager,
  phase4Modals: Phase4ModalManager,
  phase7Modals: Phase7ModalManager,
): void {
  window.__SUSVENTURE_DEBUG__ = {
    isReady: () => Boolean(getMapScene()?.isReady()),
    getStateSnapshot: () => sim.getState(),
    setSeed: (seed) => sim.setSeed(seed),
    setTime: (day, minuteOfDay) => {
      overlays.dismissNarrativeIfOpen();
      sim.markPrologueSeenSilently();
      sim.setTime(day, minuteOfDay);
      getMapScene()?.refreshNpcsInZone();
      hud.updateState(sim.getState());
    },
    setWeather: (weather) => {
      sim.setWeather(weather);
      getMapScene()?.refreshNpcsInZone();
      hud.updateState(sim.getState());
    },
    setPaused: (paused) => sim.setPaused(paused),
    setPlayerStats: (partial) => {
      sim.setPlayerStats(partial);
      hud.updateState(sim.getState());
    },
    teleport: (zoneId, tileX, tileY, facing = 'down') => {
      overlays.dismissNarrativeIfOpen();
      sim.markPrologueSeenSilently();
      sim.travelToZone(zoneId, tileX, tileY, facing);
      getMapScene()?.loadZone(zoneId, tileX, tileY, facing);
      hud.updateState(sim.getState());
    },
    grantHouseEntry: (householdId) => {
      sim.grantHouseEntry(householdId);
      hud.updateState(sim.getState());
    },
    listInteractables: () => getMapScene()?.getInteractables() ?? [],
    getDogStatus: () => getMapScene()?.getDogStatus() ?? null,
    triggerNearestInteraction: () => getMapScene()?.triggerNearestInteraction() ?? false,
    openBackpack: () => overlays.openBackpack(),
    openTablet: () => overlays.openTablet(),
    openChartAudit: (householdId) => overlays.openChartAudit(householdId),
    openRoutePlanner: () => overlays.openRoutePlanner(),
    openStudyShop: () => phase4Modals.openStudyShop(),
    openPlazaRhythm: () => phase4Modals.openPlazaRhythm(),
    openArcadeHub: () => phase4Modals.openArcadeHub(),
    openPrologue: () => overlays.openPrologue(),
    openAct1Climax: () => overlays.openAct1Climax(),
    openAct1Closing: () => {
      const report = sim.evaluateAct1Closing(false);
      overlays.openAct1Closing(report, true);
    },
    openEndingEvaluation: () => {
      const report = sim.evaluateFinalProbationEnding();
      overlays.openEndingReport(report);
    },
    openNotebook: () => phase7Modals.openNotebook(),
    openSettings: () => phase7Modals.openSettings(),
    closeModals: () => {
      overlays.close();
      phase4Modals.close();
      phase7Modals.close();
    },
    closeDialogue: () => hud.closeDialogue(),
    saveGame: () => {
      saveManager.save(sim.getState());
    },
    loadGame: () => {
      const loaded = saveManager.load();
      if (!loaded) return false;
      sim.loadState(loaded.state);
      getMapScene()?.restorePlayerZone();
      hud.updateState(sim.getState());
      return true;
    },
    sleepToNextDay: () => {
      const summary = sim.sleepToNextDay();
      getMapScene()?.refreshNpcsInZone();
      hud.updateState(sim.getState());
      return summary;
    },
    toggleInspector: (force) => getMapScene()?.toggleInspector(force) ?? false,
  };
}
