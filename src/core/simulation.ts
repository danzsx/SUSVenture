import type {
  AmbientLifeCatalog,
  NpcAmbientPair,
  NpcDialogueTopic,
} from '@schemas/ambient-life';
import type { ArcadeRecord } from '@schemas/arcade';
import type { ClinicalChartCase } from '@schemas/chart';
import type { DialogueExpression, SocialEncounterData, SocialMove } from '@schemas/dialogue';
import type { EconomyConfig } from '@schemas/economy';
import type { WorldEventData } from '@schemas/event';
import type { BreedingAction, HouseholdData } from '@schemas/household';
import type { ItemDefinition } from '@schemas/item';
import type { NpcData, WeatherType } from '@schemas/npc';
import type { AchievementData, NotebookCatalog, NotebookEntry } from '@schemas/notebook';
import type { QuestDefinition } from '@schemas/quest';
import type {
  FacingDirection,
  GameState,
  HouseholdRuntimeState,
  NpcDialogueMemory,
  PlayerState,
} from '@schemas/save';
import type { AccessibilitySettings, DifficultyProfile } from '@schemas/settings';
import {
  evaluateChartAudit,
  type ChartAuditResult,
  type ChartAuditSubmission,
} from './minigames/chart-detective';
import {
  createEmptyRoutePlan,
  recordRouteStopProgress,
  setPlannedRoute,
} from './minigames/route-planner';
import {
  findSameDayFollowUp,
  getCurrentDialogueNode,
  resolveDialogueChoice,
  resolveDialogueView,
  selectEncounterForNpc,
  selectGateEncounterForHousehold,
  startSocialEncounter,
  type ResolvedDialogueView,
  type SocialEncounterState,
  type SocialMoveResolution,
} from './minigames/social-harmony';
import {
  evaluateYardSlotAction,
  type YardActionOutcome,
} from './minigames/yard-inspection';
import {
  addItemAutoFit,
  computeBackpackWeight,
  consumeBackpackCharge,
  hasBackpackItem,
  moveOrRotateItem,
  OVERLOAD_GRAMS,
  refillBackpackConsumables,
  removeItemFromBackpack,
  type BackpackWeightStats,
} from './player/backpack';
import {
  applyStudySession,
  hasEquipmentEffect,
  processPaydayCycle,
  type PaydayReport,
} from './player/economy';
import { computeCrossUnlocks } from './arcade/arcade-engine';
import {
  evaluateCampaignEnding,
  type CampaignEndingReport,
} from './campaign/ending-system';
import {
  canConcludeAct1,
  evaluateAct1Probation,
  getAct1Milestones,
  getZoneUnlockStatus,
  resolveAct1ClimaxChoice,
  resolvePrologueStance,
  shouldTriggerAct1Climax,
  type Act1ClimaxChoice,
  type Act1ClimaxOutcome,
  type Act1EvaluationReport,
  type Act1Milestone,
  type PrologueOutcome,
  type PrologueStance,
  type ZoneAccessCheck,
} from './campaign/act1-narrative';
import { evaluateNotebookAndAchievements } from './notebook/notebook-system';
import { getDifficultyModifiers } from './player/difficulty';
import { evaluateQuests } from './quests/quest-system';
import { computeNeighborhoodReputation, propagateGossip } from './social/gossip-network';
import {
  computeNextDayDengueRisk,
  getActForDay,
  getEventModifiersSummary,
  resolveActiveWorldEvents,
} from './world/outbreak-system';
import { createInitialGameState } from './state/game-state';
import { ClockSystem, DAYS_PER_SEASON } from './time/clock';
import { getWeatherModifiers, WeatherSystem } from './time/weather';
import { TypedEventBus } from './utils/event-bus';
import { SeededRNG } from './utils/rng';
import { getNpcsInZone, resolveNpcScheduleSlot, type ResolvedNpcPlacement } from './world/schedule';
import {
  getAvailableTopicsForNpc,
  pickAmbientPairForZone,
  pickContextualBark,
  type AmbientContext,
} from './world/npc-autonomy';

export const MONTHLY_VISIT_INTERVAL_DAYS = DAYS_PER_SEASON;

export interface MicroareaRoundProgress {
  completedCount: number;
  totalCount: number;
  roundsCompleted: number;
  remainingHouseholdIds: string[];
}

export type HouseholdVisitEligibility =
  | { allowed: true; reason: 'eligible' | 'same_day_in_progress' }
  | {
      allowed: false;
      reason: 'microarea_round_incomplete';
      lastVisitDay: number;
      nextAvailableDay: number;
      daysRemaining: number;
      remainingHouseholdIds: string[];
      messagePtBr: string;
    }
  | {
      allowed: false;
      reason: 'cooldown_active';
      lastVisitDay: number;
      nextAvailableDay: number;
      daysRemaining: number;
      remainingHouseholdIds: string[];
      messagePtBr: string;
    };

export interface CoreEventMap extends Record<string, unknown> {
  'state:changed': GameState;
  'zone:changed': { fromZone: string; toZone: string; tileX: number; tileY: number };
  'weather:changed': { weather: WeatherType };
  'day:advanced': { day: number; sleptLate: boolean; weather: WeatherType };
  'npc:interacted': { npcId: string; trust: number; messagePtBr: string };
  'microarea:round_completed': { roundNumber: number; bonusScore: number; messagePtBr: string };
  'quest:completed': { quest: QuestDefinition };
  'campaign:ended': CampaignEndingReport;
  'achievement:unlocked': { achievement: AchievementData };
  'notebook:unlocked': { entry: NotebookEntry };
}

export interface StepContext {
  deltaSeconds: number;
  isMoving: boolean;
  isOutdoors: boolean;
  inShade: boolean;
  staminaSlopeFactor?: number;
}

export interface TabletSyncResult {
  syncedCount: number;
  pointsEarned: number;
  messagePtBr: string;
}

export interface DayEndSummary {
  dayCompleted: number;
  visitsCompleted: number;
  yardsCleared: number;
  chartsAudited: number;
  recordsSynced: number;
  probationScore: number;
  routeBonusAchieved: boolean;
  sleptLate: boolean;
  nextWeather: WeatherType;
  paydayReport: PaydayReport | null;
}

export interface SimulationCatalogs {
  npcs: readonly NpcData[];
  households: readonly HouseholdData[];
  items: Readonly<Record<string, ItemDefinition>>;
  encounters: readonly SocialEncounterData[];
  charts: readonly ClinicalChartCase[];
  economy?: EconomyConfig;
  events: readonly WorldEventData[];
  quests: readonly QuestDefinition[];
  notebook?: NotebookCatalog;
  ambientLife?: AmbientLifeCatalog;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export type GateKnockResult =
  | { status: 'not_found'; messagePtBr: string }
  | { status: 'already_invited'; household: HouseholdData }
  | {
      status: 'visit_cooldown';
      household: HouseholdData;
      npcId: string;
      eligibility: Extract<HouseholdVisitEligibility, { allowed: false }>;
      messagePtBr: string;
    }
  | { status: 'no_answer'; household: HouseholdData; messagePtBr: string }
  | { status: 'refused_today'; household: HouseholdData; npcId: string; messagePtBr: string }
  | {
      status: 'answered';
      household: HouseholdData;
      npcId: string;
      encounter: SocialEncounterData;
      state: SocialEncounterState;
      view: ResolvedDialogueView | null;
    };

function defaultHouseholdRuntime(): HouseholdRuntimeState {
  return {
    invitedToday: false,
    everInvited: false,
    gateRefusalsToday: 0,
    lastVisitDay: 0,
    visitedInCurrentRound: false,
    visitedToday: false,
    yardInspectedToday: false,
    yardClearedPerfectly: false,
    chartAuditedToday: false,
    syncedToday: false,
    pendingSync: false,
    resolvedSlotIds: [],
  };
}

export class GameSimulation {
  public readonly events = new TypedEventBus<CoreEventMap>();
  private rng: SeededRNG;
  private clock: ClockSystem;
  private weather: WeatherSystem;
  private state: GameState;
  private readonly catalogs: SimulationCatalogs;
  private yardMistakesByHouse = new Map<string, number>();
  private yardPatienceByHouse = new Map<string, number>();
  private topicBonusClaimedToday = new Set<string>();
  private activeEncounter: { data: SocialEncounterData; state: SocialEncounterState } | null = null;
  private itemCounter = 100;

  constructor(initialState?: GameState, catalogs?: Partial<SimulationCatalogs>) {
    this.catalogs = {
      npcs: catalogs?.npcs ?? [],
      households: catalogs?.households ?? [],
      items: catalogs?.items ?? {},
      encounters: catalogs?.encounters ?? [],
      charts: catalogs?.charts ?? [],
      economy: catalogs?.economy,
      events: catalogs?.events ?? [],
      quests: catalogs?.quests ?? [],
      notebook: catalogs?.notebook,
      ambientLife: catalogs?.ambientLife,
    };
    this.state = initialState
      ? structuredClone(initialState)
      : createInitialGameState(undefined, this.catalogs.npcs, this.catalogs.households);

    for (const h of this.catalogs.households) {
      if (!this.state.households[h.id]) {
        this.state.households[h.id] = defaultHouseholdRuntime();
      }
    }

    this.rng = new SeededRNG(this.state.rngState);
    this.clock = new ClockSystem(this.state.clock);
    this.weather = new WeatherSystem(this.state.weather);
    this.refreshActiveEventsAndQuests();
  }

  public getState(): GameState {
    this.syncSubsystemsToState();
    return structuredClone(this.state);
  }

  public loadState(nextState: GameState): void {
    this.state = structuredClone(nextState);
    for (const h of this.catalogs.households) {
      if (!this.state.households[h.id]) {
        this.state.households[h.id] = defaultHouseholdRuntime();
      }
    }
    this.rng = new SeededRNG(this.state.rngState);
    this.clock = new ClockSystem(this.state.clock);
    this.weather = new WeatherSystem(this.state.weather);
    this.activeEncounter = null;
    this.events.emit('state:changed', this.getState());
  }

  public resetToNewGame(seed?: string): GameState {
    const fresh = createInitialGameState(seed, this.catalogs.npcs, this.catalogs.households);
    this.yardMistakesByHouse.clear();
    this.yardPatienceByHouse.clear();
    this.topicBonusClaimedToday.clear();
    this.loadState(fresh);
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return this.getState();
  }

  // --- Prólogo, Clímax & Fechamento do Ato I ---
  public completePrologue(stance: PrologueStance): PrologueOutcome {
    const outcome = resolvePrologueStance(stance);
    this.state.flags.prologue_seen = true;
    this.state.flags[outcome.flagKey] = true;
    this.state.player.mood = clamp(this.state.player.mood + outcome.moodDelta, 0, 100);
    this.state.player.stamina = clamp(this.state.player.stamina + outcome.staminaDelta, 0, 100);
    this.state.player.rhythmMultiplier = clamp(
      Number((this.state.player.rhythmMultiplier + outcome.rhythmDelta).toFixed(2)),
      1,
      3,
    );
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return outcome;
  }

  public markPrologueSeenSilently(): void {
    if (!this.state.flags.prologue_seen) {
      this.state.flags.prologue_seen = true;
      this.events.emit('state:changed', this.getState());
    }
  }

  public shouldTriggerAct1Climax(): boolean {
    return shouldTriggerAct1Climax(this.state);
  }

  public resolveAct1Climax(choice: Act1ClimaxChoice): Act1ClimaxOutcome {
    const outcome = resolveAct1ClimaxChoice(choice);
    this.state.flags.act1_nair_upa_resolved = true;
    this.state.flags.nair_upa_followup_urgent = true;
    this.state.flags[`act1_climax_${choice}`] = true;
    this.state.player.mood = clamp(this.state.player.mood + outcome.moodDelta, 0, 100);
    this.state.daily.probationScore += outcome.probationDelta;

    const lucia = this.state.npcs['npc-lucia'];
    if (lucia && outcome.luciaTrustDelta !== 0) {
      lucia.trust = clamp(lucia.trust + outcome.luciaTrustDelta, 0, 5);
    }

    // Garante que Dona Nair possa ser visitada imediatamente após a alta da UPA
    const nairHouse = this.state.households['house-acacias-14'];
    if (nairHouse) {
      nairHouse.visitedToday = false;
      nairHouse.invitedToday = false;
      nairHouse.gateRefusalsToday = 0;
    }
    const nairNpc = this.state.npcs['npc-dona-nair'];
    if (nairNpc) {
      nairNpc.talkedToday = false;
    }

    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return outcome;
  }

  public canConcludeAct1(): boolean {
    return canConcludeAct1(this.state);
  }

  public getAct1Milestones(): Act1Milestone[] {
    return getAct1Milestones(this.state, this.catalogs.households.length);
  }

  public evaluateAct1Closing(advanceToAct2 = false): Act1EvaluationReport {
    const report = evaluateAct1Probation(this.state, this.catalogs.households.length);
    if (!this.state.flags.act1_completed) {
      this.state.flags.act1_completed = true;
      this.state.flags[`act1_tier_${report.tier}`] = true;
      this.state.daily.probationScore += report.bonusScore;
      this.state.player.money += report.bonusMoney;
      this.state.player.mood = clamp(this.state.player.mood + 12, 0, 100);
    }

    if (advanceToAct2 && this.state.clock.day <= 16) {
      this.clock.setTime(17, 7 * 60);
      this.state.campaign.currentAct = 2;
      const nextWeather = this.weather.advanceDay(this.clock.getState().season, this.rng);
      this.weather.setCurrentWeather(nextWeather.current);
      this.state.player.stamina = 100;
      this.state.player.hydration = 95;
      this.state.player.tabletBattery = 100;
      this.state.player.sunscreenMinutesLeft = 0;
      this.state.player.rhythmMultiplier = 1.0;
      this.state.economy.studiedToday = false;
      for (const rt of Object.values(this.state.npcs)) {
        rt.talkedToday = false;
      }
      for (const h of Object.values(this.state.households)) {
        h.invitedToday = false;
        h.gateRefusalsToday = 0;
        h.visitedToday = false;
        h.yardInspectedToday = false;
        h.yardClearedPerfectly = false;
        h.chartAuditedToday = false;
        h.syncedToday = false;
        h.pendingSync = false;
        h.resolvedSlotIds = [];
      }
      this.syncSubsystemsToState();
    }

    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return report;
  }

  public getZoneUnlockStatus(zoneId: string): ZoneAccessCheck {
    return getZoneUnlockStatus(zoneId, this.state);
  }

  public setSeed(seed: string): void {
    this.state.seed = seed;
    this.rng = new SeededRNG(seed);
    this.state.rngState = this.rng.getState();
    this.events.emit('state:changed', this.getState());
  }

  public setPaused(paused: boolean): void {
    this.clock.setPaused(paused);
  }

  public isPaused(): boolean {
    return this.clock.isPaused();
  }

  public setTime(day: number, minuteOfDay: number): void {
    this.clock.setTime(day, minuteOfDay);
    this.state.campaign.currentAct = getActForDay(day);
    this.syncSubsystemsToState();
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
  }

  public setWeather(weather: WeatherType): void {
    this.weather.setCurrentWeather(weather);
    this.syncSubsystemsToState();
    this.events.emit('weather:changed', { weather });
    this.events.emit('state:changed', this.getState());
  }

  public setPlayerPosition(tileX: number, tileY: number, facing?: FacingDirection): void {
    this.state.player.tileX = tileX;
    this.state.player.tileY = tileY;
    if (facing) {
      this.state.player.facing = facing;
    }
  }

  public setPlayerStats(
    partial: Partial<
      Pick<PlayerState, 'stamina' | 'hydration' | 'mood' | 'rhythmMultiplier' | 'money' | 'tabletBattery'>
    >,
  ): void {
    if (partial.stamina !== undefined) this.state.player.stamina = clamp(partial.stamina, 0, 100);
    if (partial.hydration !== undefined) this.state.player.hydration = clamp(partial.hydration, 0, 100);
    if (partial.mood !== undefined) this.state.player.mood = clamp(partial.mood, 0, 100);
    if (partial.rhythmMultiplier !== undefined) {
      this.state.player.rhythmMultiplier = clamp(partial.rhythmMultiplier, 1, 3);
    }
    if (partial.money !== undefined) this.state.player.money = Math.round(partial.money);
    if (partial.tabletBattery !== undefined) {
      this.state.player.tabletBattery = clamp(partial.tabletBattery, 0, 100);
    }
    this.events.emit('state:changed', this.getState());
  }

  // --- Mochila Tática ---
  public getBackpackWeightStats(): BackpackWeightStats {
    const hasErgonomic =
      this.catalogs.economy !== undefined &&
      hasEquipmentEffect(this.state.economy, this.catalogs.economy, 'backpack_5x3');
    return computeBackpackWeight(
      this.state.backpack,
      this.catalogs.items,
      hasErgonomic ? 3200 : OVERLOAD_GRAMS,
    );
  }

  public getEffectiveMoveSpeedMultiplier(): number {
    const weight = this.getBackpackWeightStats();
    const weatherMods = getWeatherModifiers(this.weather.getState().current);
    const hasRaincoat = hasBackpackItem(this.state.backpack, 'capa-chuva');
    const hasShoes =
      this.catalogs.economy !== undefined &&
      hasEquipmentEffect(this.state.economy, this.catalogs.economy, 'rain_and_stamina');
    const weatherSpeed =
      weatherMods.isRaining && (hasRaincoat || hasShoes) ? 1.0 : weatherMods.moveSpeedMultiplier;
    const exhaustedPenalty = this.state.player.stamina <= 5 ? 0.72 : 1.0;
    return Number((weight.moveSpeedMultiplier * weatherSpeed * exhaustedPenalty).toFixed(2));
  }

  public addBackpackItem(itemId: string): boolean {
    this.itemCounter += 1;
    const placed = addItemAutoFit(
      this.state.backpack,
      this.catalogs.items,
      itemId,
      `item-${this.itemCounter}`,
    );
    if (!placed) return false;
    this.events.emit('state:changed', this.getState());
    return true;
  }

  public moveBackpackItem(instanceId: string, x: number, y: number, rotated: boolean): boolean {
    const ok = moveOrRotateItem(this.state.backpack, this.catalogs.items, instanceId, x, y, rotated);
    if (ok) this.events.emit('state:changed', this.getState());
    return ok;
  }

  public removeBackpackItem(instanceId: string): boolean {
    const ok = removeItemFromBackpack(this.state.backpack, this.catalogs.items, instanceId);
    if (ok) this.events.emit('state:changed', this.getState());
    return ok;
  }

  public refillSuppliesAtUbs(): void {
    refillBackpackConsumables(this.state.backpack, this.catalogs.items);
    this.state.player.tabletBattery = 100;
    this.events.emit('state:changed', this.getState());
  }

  public useWaterBottleFromBackpack(): { ok: boolean; messagePtBr: string } {
    if (!consumeBackpackCharge(this.state.backpack, 'garrafa-agua')) {
      return { ok: false, messagePtBr: 'Garrafa d\'água vazia! Encha no filtro de barro ou na UBS.' };
    }
    this.drinkWater();
    return { ok: true, messagePtBr: 'Gole da garrafa d\'água! +28 Hidratação.' };
  }

  public useSunscreenFromBackpack(): { ok: boolean; messagePtBr: string } {
    if (!consumeBackpackCharge(this.state.backpack, 'protetor-solar')) {
      return { ok: false, messagePtBr: 'Protetor solar acabou! Pegue mais no armário da UBS.' };
    }
    this.applySunscreen();
    return { ok: true, messagePtBr: 'Protetor solar aplicado (4h de proteção UV).' };
  }

  public applySunscreen(): void {
    this.state.player.sunscreenMinutesLeft = 240;
    this.events.emit('state:changed', this.getState());
  }

  public drinkCoffee(): void {
    this.state.player.stamina = clamp(this.state.player.stamina + 18, 0, 100);
    this.state.player.mood = clamp(this.state.player.mood + 6, 0, 100);
    this.state.player.sleepLateDebuff = false;
    this.events.emit('state:changed', this.getState());
  }

  public drinkWater(): void {
    this.state.player.hydration = clamp(this.state.player.hydration + 28, 0, 100);
    this.events.emit('state:changed', this.getState());
  }

  // --- Percurso de Rua (Brutus) ---
  public befriendBrutus(): { ok: boolean; messagePtBr: string } {
    if (this.state.daily.brutusBefriendedToday) {
      return { ok: true, messagePtBr: 'Brutus já está abanando o rabo pra você!' };
    }
    if (!consumeBackpackCharge(this.state.backpack, 'petisco-cao')) {
      return {
        ok: false,
        messagePtBr: 'Sem petisco na mochila! Passe devagar pelo lado oposto ou pegue petisco na UBS.',
      };
    }
    this.state.daily.brutusBefriendedToday = true;
    this.state.player.mood = clamp(this.state.player.mood + 6, 0, 100);
    this.state.player.rhythmMultiplier = clamp(
      Number((this.state.player.rhythmMultiplier + 0.15).toFixed(2)),
      1,
      3,
    );
    this.events.emit('state:changed', this.getState());
    return {
      ok: true,
      messagePtBr: 'Brutus devorou o petisco e virou seu amigo! Caminho livre para a Casa 22.',
    };
  }

  public triggerBrutusScare(): { messagePtBr: string } {
    const diff = getDifficultyModifiers(this.state.settings.difficulty);
    const staminaLoss = Number((8 * diff.staminaDrainMultiplier).toFixed(2));
    this.state.player.stamina = clamp(this.state.player.stamina - staminaLoss, 0, 100);
    this.state.player.mood = clamp(this.state.player.mood - 6, 0, 100);
    this.state.player.rhythmMultiplier = clamp(
      Number((this.state.player.rhythmMultiplier - 0.25).toFixed(2)),
      1,
      3,
    );
    this.events.emit('state:changed', this.getState());
    return {
      messagePtBr:
        'Au! Brutus te alcançou! Alex perdeu energia (-8 Fôlego). Use um petisco [E]/[5] ou desvie do radar!',
    };
  }

  public drainStaminaFromChase(baseAmount: number): void {
    if (baseAmount <= 0) return;
    const diff = getDifficultyModifiers(this.state.settings.difficulty);
    const loss = baseAmount * diff.staminaDrainMultiplier;
    const next = clamp(this.state.player.stamina - loss, 0, 100);
    if (next !== this.state.player.stamina) {
      this.state.player.stamina = next;
      this.events.emit('state:changed', this.getState());
    }
  }

  // --- Vistoria de Quintal (Caça ao Foco v1) & Portão das Residências ---
  public getHouseholdForYard(yardMapId: string): HouseholdData | null {
    return this.catalogs.households.find((h) => h.yardMapId === yardMapId) ?? null;
  }

  public getHouseholdForInterior(interiorMapId: string): HouseholdData | null {
    return this.catalogs.households.find((h) => h.interiorMapId === interiorMapId) ?? null;
  }

  public canEnterHousehold(householdId: string): boolean {
    return Boolean(this.state.households[householdId]?.invitedToday);
  }

  public getMicroareaRoundProgress(): MicroareaRoundProgress {
    const remainingHouseholdIds: string[] = [];
    let completedCount = 0;
    for (const h of this.catalogs.households) {
      if (this.state.households[h.id]?.visitedInCurrentRound) {
        completedCount += 1;
      } else {
        remainingHouseholdIds.push(h.id);
      }
    }
    return {
      completedCount,
      totalCount: this.catalogs.households.length,
      roundsCompleted: this.state.campaign.microareaRoundsCompleted,
      remainingHouseholdIds,
    };
  }

  public getHouseholdVisitEligibility(householdId: string): HouseholdVisitEligibility {
    const household = this.catalogs.households.find((h) => h.id === householdId);
    const runtime = this.state.households[householdId];
    if (!household || !runtime || runtime.lastVisitDay <= 0) {
      return { allowed: true, reason: 'eligible' };
    }

    // Retorno clínico prioritário pós-UPA (Clímax do Ato I) fura o intervalo mensal!
    if (
      householdId === 'house-acacias-14' &&
      this.state.flags.nair_upa_followup_urgent &&
      !this.state.flags.act1_nair_reconciled
    ) {
      return { allowed: true, reason: 'eligible' };
    }

    const currentDay = this.clock.getState().day;
    if (runtime.lastVisitDay === currentDay) {
      return { allowed: true, reason: 'same_day_in_progress' };
    }

    const interval = household.visitIntervalDays ?? MONTHLY_VISIT_INTERVAL_DAYS;
    const nextAvailableDay = runtime.lastVisitDay + interval;
    const daysRemaining = Math.max(0, nextAvailableDay - currentDay);
    const round = this.getMicroareaRoundProgress();

    if (runtime.visitedInCurrentRound && round.remainingHouseholdIds.length > 0) {
      const remainingLabels = round.remainingHouseholdIds
        .map((id) => {
          const h = this.catalogs.households.find((entry) => entry.id === id);
          if (!h) return id;
          const npc = this.catalogs.npcs.find((n) => n.id === h.primaryNpcId);
          return npc ? `${h.address} (${npc.name})` : h.address;
        })
        .join(', ');
      const suffix =
        daysRemaining > 0
          ? ` Próxima visita mensal a partir do Dia ${nextAvailableDay}.`
          : '';
      return {
        allowed: false,
        reason: 'microarea_round_incomplete',
        lastVisitDay: runtime.lastVisitDay,
        nextAvailableDay,
        daysRemaining,
        remainingHouseholdIds: round.remainingHouseholdIds,
        messagePtBr: `${household.address} já foi visitada nesta volta da microárea (Dia ${runtime.lastVisitDay}). Dê a volta nas demais casas antes de repetir: ${remainingLabels}.${suffix}`,
      };
    }

    if (daysRemaining > 0) {
      return {
        allowed: false,
        reason: 'cooldown_active',
        lastVisitDay: runtime.lastVisitDay,
        nextAvailableDay,
        daysRemaining,
        remainingHouseholdIds: round.remainingHouseholdIds,
        messagePtBr: `${household.address} está com a visita mensal em dia (visitada no Dia ${runtime.lastVisitDay}). Próxima visita liberada no Dia ${nextAvailableDay} (faltam ${daysRemaining} ${daysRemaining === 1 ? 'dia' : 'dias'}).`,
      };
    }

    return { allowed: true, reason: 'eligible' };
  }

  private markHouseholdVisitedInCycle(householdId: string): void {
    const house = this.state.households[householdId] ?? defaultHouseholdRuntime();
    const currentDay = this.clock.getState().day;
    if (house.lastVisitDay === currentDay) {
      this.state.households[householdId] = house;
      return;
    }

    house.lastVisitDay = currentDay;
    house.visitedInCurrentRound = true;
    this.state.households[householdId] = house;

    if (this.catalogs.households.length > 0) {
      const allCovered = this.catalogs.households.every(
        (h) => this.state.households[h.id]?.visitedInCurrentRound,
      );
      if (allCovered) {
        this.state.campaign.microareaRoundsCompleted += 1;
        for (const h of this.catalogs.households) {
          const rt = this.state.households[h.id];
          if (rt) rt.visitedInCurrentRound = false;
        }
        const bonusScore = 120;
        this.state.daily.probationScore += bonusScore;
        this.state.campaign.dengueRiskLevel = clamp(this.state.campaign.dengueRiskLevel - 20, 0, 100);
        this.state.player.mood = clamp(this.state.player.mood + 10, 0, 100);
        this.state.player.rhythmMultiplier = clamp(
          Number((this.state.player.rhythmMultiplier + 0.3).toFixed(2)),
          1,
          3,
        );
        const roundNumber = this.state.campaign.microareaRoundsCompleted;
        this.events.emit('microarea:round_completed', {
          roundNumber,
          bonusScore,
          messagePtBr: `★ Volta #${roundNumber} na Microárea 04 concluída! Todas as ${this.catalogs.households.length} residências visitadas (+${bonusScore} pts Probatório).`,
        });
      }
    }
  }

  public isResidentHome(household: HouseholdData): boolean {
    const clock = this.clock.getState();
    const weather = this.weather.getState().current;
    for (const residentId of household.residentIds) {
      const npc = this.catalogs.npcs.find((n) => n.id === residentId);
      if (!npc) continue;
      const slot = resolveNpcScheduleSlot(npc, clock.minuteOfDay, weather);
      if (
        slot &&
        (slot.zoneId === household.interiorMapId ||
          slot.zoneId === household.yardMapId ||
          slot.zoneId === household.zoneId)
      ) {
        return true;
      }
    }
    return false;
  }

  public grantHouseEntry(householdId: string): void {
    const house = this.state.households[householdId] ?? defaultHouseholdRuntime();
    house.invitedToday = true;
    house.everInvited = true;
    this.state.households[householdId] = house;
    this.events.emit('state:changed', this.getState());
  }

  public knockAtHouseholdGate(householdId: string): GateKnockResult {
    const household = this.catalogs.households.find((h) => h.id === householdId);
    if (!household) {
      return { status: 'not_found', messagePtBr: 'Residência não encontrada.' };
    }
    const runtime = this.state.households[householdId] ?? defaultHouseholdRuntime();
    if (runtime.invitedToday) {
      return { status: 'already_invited', household };
    }
    const eligibility = this.getHouseholdVisitEligibility(householdId);
    if (!eligibility.allowed) {
      return {
        status: 'visit_cooldown',
        household,
        npcId: household.primaryNpcId,
        eligibility,
        messagePtBr: eligibility.messagePtBr,
      };
    }
    if (!this.isResidentHome(household)) {
      return {
        status: 'no_answer',
        household,
        messagePtBr: `Você bateu palmas em ${household.address}, mas ninguém atendeu agora.`,
      };
    }

    const npcId = household.primaryNpcId;
    const npcData = this.catalogs.npcs.find((n) => n.id === npcId);
    const npcName = npcData?.name ?? 'O morador';

    if (runtime.gateRefusalsToday >= 2) {
      return {
        status: 'refused_today',
        household,
        npcId,
        messagePtBr: `${npcName} fechou o portão por hoje. Volte amanhã com mais calma.`,
      };
    }

    const encounter = selectGateEncounterForHousehold(this.catalogs.encounters, household.id, npcId);
    if (!encounter) {
      // Fallback caso uma casa futura não tenha diálogo de portão dedicado:
      // se confiança >= 1, convida direto; caso contrário exige confiança prévia.
      const npcTrust = this.state.npcs[npcId]?.trust ?? 0;
      if (npcTrust >= 1) {
        this.grantHouseEntry(household.id);
        return { status: 'already_invited', household };
      }
      return {
        status: 'refused_today',
        household,
        npcId,
        messagePtBr: `${npcName} ainda não te conhece o bastante para abrir o portão.`,
      };
    }

    const npcState = this.state.npcs[npcId];
    const memory = this.state.dialogueMemory[npcId];
    const hasItem = (itemId: string): boolean => hasBackpackItem(this.state.backpack, itemId, 1);
    const contextFlags: string[] = [];
    if (runtime.everInvited) contextFlags.push('house_ever_invited');
    if (runtime.gateRefusalsToday > 0) contextFlags.push('house_gate_refused_today');
    if (this.state.daily.brutusBefriendedToday) contextFlags.push('brutus_befriended_today');
    if (memory?.lastOutcome === 'strained_exit' || memory?.lastOutcome === 'return_cold') {
      contextFlags.push('last_visit_strained');
    }

    const state = startSocialEncounter(
      encounter,
      npcState?.trust ?? 0,
      memory,
      hasItem,
      contextFlags,
    );
    this.activeEncounter = { data: encounter, state };
    const view = resolveDialogueView(encounter, state, memory, hasItem);

    return {
      status: 'answered',
      household,
      npcId,
      encounter,
      state: { ...state },
      view,
    };
  }

  public getYardProgress(householdId: string): {
    resolvedIds: string[];
    mistakes: number;
    patience: number;
    completed: boolean;
  } {
    const runtime = this.state.households[householdId] ?? defaultHouseholdRuntime();
    return {
      resolvedIds: [...runtime.resolvedSlotIds],
      mistakes: this.yardMistakesByHouse.get(householdId) ?? 0,
      patience: this.yardPatienceByHouse.get(householdId) ?? 100,
      completed: runtime.yardInspectedToday,
    };
  }

  public resolveYardSpot(householdId: string, slotId: string, action: BreedingAction): YardActionOutcome {
    const household = this.catalogs.households.find((h) => h.id === householdId);
    if (!household) {
      return {
        slotId,
        correct: false,
        requiresLarvicideMissing: false,
        consumedLarvicide: false,
        feedbackPtBr: 'Residência não encontrada.',
        yardCompleted: false,
        perfectClear: false,
      };
    }

    const eligibility = this.getHouseholdVisitEligibility(householdId);
    if (!eligibility.allowed) {
      return {
        slotId,
        correct: false,
        requiresLarvicideMissing: false,
        consumedLarvicide: false,
        feedbackPtBr: eligibility.messagePtBr,
        yardCompleted: false,
        perfectClear: false,
      };
    }

    const runtime = this.state.households[householdId] ?? defaultHouseholdRuntime();
    const hasLarv = hasBackpackItem(this.state.backpack, 'kit-larvicida', 1);
    const prevMistakes = this.yardMistakesByHouse.get(householdId) ?? 0;
    const prevPatience = this.yardPatienceByHouse.get(householdId) ?? 100;

    const evaluated = evaluateYardSlotAction(
      household,
      slotId,
      action,
      hasLarv,
      runtime.resolvedSlotIds,
      prevMistakes,
      prevPatience,
    );

    if (evaluated.outcome.consumedLarvicide) {
      consumeBackpackCharge(this.state.backpack, 'kit-larvicida');
    }

    this.yardMistakesByHouse.set(householdId, evaluated.nextMistakes);
    this.yardPatienceByHouse.set(householdId, evaluated.nextPatience);
    runtime.resolvedSlotIds = evaluated.nextResolved;

    if (evaluated.outcome.correct) {
      this.state.player.stamina = clamp(this.state.player.stamina - 3, 0, 100);
      this.state.player.tabletBattery = clamp(this.state.player.tabletBattery - 3, 0, 100);
    } else if (!evaluated.outcome.requiresLarvicideMissing) {
      this.state.player.mood = clamp(this.state.player.mood - 4, 0, 100);
    }

    if (evaluated.outcome.yardCompleted && !runtime.yardInspectedToday) {
      const eventMods = getEventModifiersSummary(this.getActiveWorldEvents());
      runtime.yardInspectedToday = true;
      runtime.yardClearedPerfectly = evaluated.outcome.perfectClear;
      runtime.pendingSync = true;
      this.state.daily.yardsCleared += 1;
      this.state.campaign.totalYardsCleared += 1;
      if (eventMods.yardPointsBonus > 0) {
        this.state.daily.probationScore += eventMods.yardPointsBonus;
      }
      this.state.campaign.dengueRiskLevel = clamp(this.state.campaign.dengueRiskLevel - 10, 0, 100);
      this.state.player.rhythmMultiplier = clamp(
        Number(
          (this.state.player.rhythmMultiplier + (evaluated.outcome.perfectClear ? 0.35 : 0.15)).toFixed(2),
        ),
        1,
        3,
      );
      this.state.player.mood = clamp(this.state.player.mood + 6, 0, 100);
      this.state.households[householdId] = runtime;
      this.markHouseholdVisitedInCycle(householdId);
    } else {
      this.state.households[householdId] = runtime;
    }
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return evaluated.outcome;
  }

  // --- Diálogos & Sintonia do Papo ---
  public getNpcDialogueMemory(npcId: string): NpcDialogueMemory {
    const existing = this.state.dialogueMemory[npcId];
    if (existing) {
      return {
        visitCount: existing.visitCount,
        lastVisitDay: existing.lastVisitDay,
        lastOutcome: existing.lastOutcome,
        flags: [...existing.flags],
      };
    }
    return {
      visitCount: 0,
      lastVisitDay: 0,
      lastOutcome: null,
      flags: [],
    };
  }

  public findSocialEncounterForNpc(npcId: string): SocialEncounterData | null {
    return selectEncounterForNpc(
      this.catalogs.encounters,
      npcId,
      this.state.dialogueMemory[npcId],
    );
  }

  public beginSocialEncounter(npcId: string): {
    encounter: SocialEncounterData;
    state: SocialEncounterState;
    view: ResolvedDialogueView | null;
  } | null {
    const encounter = this.findSocialEncounterForNpc(npcId);
    if (!encounter) return null;
    if (encounter.householdId) {
      const eligibility = this.getHouseholdVisitEligibility(encounter.householdId);
      if (!eligibility.allowed) return null;
    }
    const npcState = this.state.npcs[npcId];
    const memory = this.state.dialogueMemory[npcId];
    const eventMods = getEventModifiersSummary(this.getActiveWorldEvents());
    const hasItem = (itemId: string): boolean => hasBackpackItem(this.state.backpack, itemId, 1);
    const state = startSocialEncounter(encounter, npcState?.trust ?? 0, memory, hasItem);
    if (eventMods.socialHarmonyPenalty < 0) {
      state.harmony = clamp(state.harmony + eventMods.socialHarmonyPenalty, 10, 90);
    }
    this.activeEncounter = { data: encounter, state };
    const view = resolveDialogueView(encounter, state, memory, hasItem);
    return { encounter, state: { ...state }, view };
  }

  public getActiveSocialEncounter(): {
    encounter: SocialEncounterData;
    state: SocialEncounterState;
  } | null {
    if (!this.activeEncounter) return null;
    return {
      encounter: this.activeEncounter.data,
      state: { ...this.activeEncounter.state },
    };
  }

  public getActiveDialogueView(): ResolvedDialogueView | null {
    if (!this.activeEncounter) return null;
    const { data, state } = this.activeEncounter;
    const memory = this.state.dialogueMemory[data.npcId];
    const hasItem = (itemId: string): boolean => hasBackpackItem(this.state.backpack, itemId, 1);
    return resolveDialogueView(data, state, memory, hasItem);
  }

  public playDialogueChoice(choiceId: string, timingPosition = 50): SocialMoveResolution | null {
    if (!this.activeEncounter) return null;
    const { data, state } = this.activeEncounter;
    const memory = this.state.dialogueMemory[data.npcId];
    const hasItem = (itemId: string): boolean => hasBackpackItem(this.state.backpack, itemId, 1);
    const diff = getDifficultyModifiers(this.state.settings.difficulty);

    const resolution = resolveDialogueChoice(data, state, choiceId, {
      memory,
      hasItem,
      timingPosition,
      timingMin: diff.timingMin,
      timingMax: diff.timingMax,
    });
    this.activeEncounter.state = resolution.state;

    if (resolution.consumedItemId) {
      consumeBackpackCharge(this.state.backpack, resolution.consumedItemId);
    }

    if (resolution.state.finished) {
      this.commitCompletedSocialEncounter(data, resolution);
    }

    return resolution;
  }

  public playSocialMove(move: SocialMove, timingPosition = 50): SocialMoveResolution | null {
    if (!this.activeEncounter) return null;
    const { data, state } = this.activeEncounter;
    if (state.mode === 'branching') {
      const view = this.getActiveDialogueView();
      if (!view) return null;
      const picked =
        view.options.find((opt) => opt.moveHint === move) ?? view.options[0];
      if (!picked) return null;
      const res = this.playDialogueChoice(picked.id, timingPosition);
      // For headless sims driving via playSocialMove, auto-finish when landing on an ending node
      if (res && !res.state.finished && this.activeEncounter) {
        const nextNode = getCurrentDialogueNode(data, this.activeEncounter.state);
        if (nextNode?.isEnding) {
          return this.playDialogueChoice('__finish__', timingPosition);
        }
      }
      return res;
    }
    return this.playDialogueChoice(move, timingPosition);
  }

  private commitCompletedSocialEncounter(
    data: SocialEncounterData,
    resolution: SocialMoveResolution,
  ): void {
    const isGateEncounter = (data.encounterKind ?? 'visit') === 'gate';
    const npcRuntime = this.state.npcs[data.npcId] ?? {
      trust: 1,
      adherence: 20,
      talkedToday: false,
    };

    if (isGateEncounter) {
      const house = data.householdId
        ? (this.state.households[data.householdId] ?? defaultHouseholdRuntime())
        : null;

      if (resolution.state.grantsHouseEntry) {
        const shouldRewardFirstTrust = Boolean(house && !house.everInvited);
        if (shouldRewardFirstTrust && resolution.trustDelta > 0) {
          npcRuntime.trust = clamp(npcRuntime.trust + resolution.trustDelta, 0, 5);
        }
        if (house && data.householdId) {
          house.invitedToday = true;
          house.everInvited = true;
          this.state.households[data.householdId] = house;
        }
        this.state.player.mood = clamp(this.state.player.mood + 3, 0, 100);
      } else {
        if (resolution.trustDelta < 0) {
          npcRuntime.trust = clamp(npcRuntime.trust + resolution.trustDelta, 0, 5);
        }
        if (house && data.householdId) {
          house.invitedToday = false;
          house.gateRefusalsToday += 1;
          this.state.households[data.householdId] = house;
        }
        this.state.player.mood = clamp(this.state.player.mood - 4, 0, 100);
      }

      this.state.npcs[data.npcId] = npcRuntime;
      this.state.player.rhythmMultiplier = clamp(
        Number((this.state.player.rhythmMultiplier + resolution.rhythmDelta).toFixed(2)),
        1,
        3,
      );
      if (resolution.state.extraMinutesSpent > 0) {
        this.clock.setTime(
          this.state.clock.day,
          Math.min(23 * 60 + 25, this.state.clock.minuteOfDay + resolution.state.extraMinutesSpent),
        );
      }

      this.activeEncounter = null;
      this.syncSubsystemsToState();
      this.refreshActiveEventsAndQuests();
      this.events.emit('state:changed', this.getState());
      return;
    }

    npcRuntime.talkedToday = true;
    npcRuntime.trust = clamp(npcRuntime.trust + resolution.trustDelta, 0, 5);
    npcRuntime.adherence = clamp(npcRuntime.adherence + resolution.adherenceDelta, 0, 100);
    this.state.npcs[data.npcId] = npcRuntime;

    const prevMem = this.getNpcDialogueMemory(data.npcId);
    const flagSet = new Set<string>(prevMem.flags);
    for (const f of resolution.state.persistentFlagsAdded) flagSet.add(f);
    for (const f of resolution.state.persistentFlagsRemoved) flagSet.delete(f);
    this.state.dialogueMemory[data.npcId] = {
      visitCount: prevMem.visitCount + 1,
      lastVisitDay: this.state.clock.day,
      lastOutcome:
        resolution.state.outcomeId ??
        (resolution.state.succeeded ? 'completed' : 'strained'),
      flags: [...flagSet],
    };

    this.state.player.rhythmMultiplier = clamp(
      Number((this.state.player.rhythmMultiplier + resolution.rhythmDelta).toFixed(2)),
      1,
      3,
    );
    this.state.player.tabletBattery = clamp(this.state.player.tabletBattery - 6, 0, 100);
    if (resolution.state.extraMinutesSpent > 0) {
      this.clock.setTime(
        this.state.clock.day,
        Math.min(23 * 60 + 25, this.state.clock.minuteOfDay + resolution.state.extraMinutesSpent),
      );
    }

    const sourceNpc = this.catalogs.npcs.find((n) => n.id === data.npcId);
    const gossipSentiment =
      resolution.state.gossipSentiment ??
      (resolution.state.succeeded ? 'positive' : 'negative');
    if (sourceNpc && gossipSentiment !== 'neutral') {
      const gossip = propagateGossip(
        this.state.clock.day,
        sourceNpc,
        gossipSentiment,
        resolution.state.gossipTopicPtBr ??
          (gossipSentiment === 'positive' ? 'atendimento atencioso' : 'conversa tensa'),
        this.catalogs.npcs,
        this.state.npcs,
      );
      if (gossip.entries.length > 0) {
        this.state.gossipLog = [...gossip.entries, ...this.state.gossipLog].slice(0, 20);
      }
    }

    if (data.npcId === 'npc-jessica' && resolution.state.succeeded) {
      this.state.flags.fake_news_resolved = true;
    }
    if (
      data.npcId === 'npc-dona-nair' &&
      this.state.flags.nair_upa_followup_urgent &&
      !this.state.flags.act1_nair_reconciled
    ) {
      this.state.flags.act1_nair_reconciled = true;
      this.state.flags.nair_upa_followup_urgent = false;
      this.state.daily.probationScore += 50;
      this.state.player.mood = clamp(this.state.player.mood + 10, 0, 100);
    }

    if (data.householdId) {
      const house = this.state.households[data.householdId] ?? defaultHouseholdRuntime();
      if (!house.visitedToday) {
        house.visitedToday = true;
        house.pendingSync = true;
        this.state.daily.visitsCompleted += 1;
        this.state.campaign.totalVisitsCompleted += 1;
        this.checkRouteStopProgress(data.householdId);
      }
      if (resolution.state.succeeded) {
        house.invitedToday = true;
        house.everInvited = true;
      }
      this.state.households[data.householdId] = house;
      this.markHouseholdVisitedInCycle(data.householdId);
    } else if (resolution.state.succeeded) {
      this.state.daily.visitsCompleted += 1;
      this.state.campaign.totalVisitsCompleted += 1;
    }

    this.activeEncounter = null;
    this.syncSubsystemsToState();
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
  }

  public cancelSocialEncounter(): void {
    if (this.activeEncounter && this.activeEncounter.state.mode === 'branching') {
      const node = getCurrentDialogueNode(
        this.activeEncounter.data,
        this.activeEncounter.state,
      );
      if (node?.isEnding) {
        this.playDialogueChoice('__finish__');
        return;
      }
    }
    this.activeEncounter = null;
  }

  // --- Detetive do e-SUS (Conferência de Prontuário) ---
  public findChartForHousehold(householdId: string): ClinicalChartCase | null {
    return this.catalogs.charts.find((c) => c.householdId === householdId) ?? null;
  }

  public submitChartAudit(
    householdId: string,
    submission: ChartAuditSubmission,
  ): ChartAuditResult | null {
    const chart = this.findChartForHousehold(householdId);
    if (!chart) return null;
    const eligibility = this.getHouseholdVisitEligibility(householdId);
    if (!eligibility.allowed) return null;
    const result = evaluateChartAudit(chart, submission);
    const house = this.state.households[householdId] ?? defaultHouseholdRuntime();

    if (!house.chartAuditedToday) {
      house.chartAuditedToday = true;
      house.pendingSync = true;
      this.state.daily.chartsAudited += 1;
      this.state.daily.probationScore += result.pointsEarned;
      this.state.player.rhythmMultiplier = clamp(
        Number((this.state.player.rhythmMultiplier + result.rhythmDelta).toFixed(2)),
        1,
        3,
      );
      this.state.player.tabletBattery = clamp(this.state.player.tabletBattery - 4, 0, 100);
      this.checkRouteStopProgress(householdId);
      this.state.households[householdId] = house;
      this.markHouseholdVisitedInCycle(householdId);
    } else {
      this.state.households[householdId] = house;
    }

    this.events.emit('state:changed', this.getState());
    return result;
  }

  // --- Planejamento Matinal (Rota da Microárea) ---
  public setRoutePlan(stops: readonly string[]): void {
    this.state.routePlan = setPlannedRoute(stops);
    this.events.emit('state:changed', this.getState());
  }

  private checkRouteStopProgress(stopId: string): boolean {
    const res = recordRouteStopProgress(this.state.routePlan, stopId);
    this.state.routePlan = res.nextPlan;
    if (res.completedBonusNow) {
      this.state.daily.probationScore += 60;
      this.state.player.rhythmMultiplier = clamp(
        Number((this.state.player.rhythmMultiplier + 0.3).toFixed(2)),
        1,
        3,
      );
      this.state.player.mood = clamp(this.state.player.mood + 6, 0, 100);
      return true;
    }
    return false;
  }

  // --- Padaria do Seu Zeca ---
  public buyBakerySnack(kind: 'pao_queijo' | 'marmita'): { ok: boolean; messagePtBr: string } {
    const cost = kind === 'pao_queijo' ? 12 : 18;
    if (this.state.player.money < cost) {
      return { ok: false, messagePtBr: `Saldo insuficiente (precisa de R$ ${cost}).` };
    }
    this.state.player.money -= cost;
    if (kind === 'pao_queijo') {
      this.state.player.stamina = clamp(this.state.player.stamina + 30, 0, 100);
      this.state.player.mood = clamp(this.state.player.mood + 10, 0, 100);
      this.state.player.hydration = clamp(this.state.player.hydration + 10, 0, 100);
      this.events.emit('state:changed', this.getState());
      return {
        ok: true,
        messagePtBr: 'Pão de queijo quentinho + café pingado (R$ 12)! +30 Fôlego, +10 Ânimo.',
      };
    }
    this.state.player.stamina = clamp(this.state.player.stamina + 45, 0, 100);
    this.state.player.mood = clamp(this.state.player.mood + 14, 0, 100);
    this.events.emit('state:changed', this.getState());
    return {
      ok: true,
      messagePtBr: 'Marmita caprichada do Seu Zeca (R$ 18)! +45 Fôlego, +14 Ânimo.',
    };
  }

  // --- Economia, Equipamentos & Faculdade (SV-019) ---
  public purchaseEquipment(equipmentId: string): { ok: boolean; messagePtBr: string } {
    const config = this.catalogs.economy;
    if (!config) return { ok: false, messagePtBr: 'Catálogo econômico indisponível.' };
    const item = config.equipment.find((e) => e.id === equipmentId);
    if (!item) return { ok: false, messagePtBr: 'Equipamento não encontrado.' };
    if (this.state.economy.ownedEquipment.includes(item.id)) {
      return { ok: false, messagePtBr: `Você já possui ${item.namePtBr}!` };
    }
    if (this.state.player.money < item.price) {
      return { ok: false, messagePtBr: `Saldo insuficiente para ${item.namePtBr} (R$ ${item.price}).` };
    }

    this.state.player.money -= item.price;
    this.state.economy.ownedEquipment.push(item.id);
    if (item.effect === 'backpack_5x3') {
      this.state.backpack.cols = Math.max(5, this.state.backpack.cols);
    }
    this.events.emit('state:changed', this.getState());
    return { ok: true, messagePtBr: `${item.namePtBr} adquirido por R$ ${item.price}!` };
  }

  public studyForCollege(
    pillar: keyof PlayerState['attributes'],
  ): { ok: boolean; messagePtBr: string } {
    const config = this.catalogs.economy;
    if (!config) return { ok: false, messagePtBr: 'Configuração de faculdade indisponível.' };
    const res = applyStudySession(this.state.player, this.state.economy, config, pillar);
    if (!res.ok) return { ok: false, messagePtBr: res.messagePtBr };

    this.state.player = res.nextPlayer;
    this.state.economy = res.nextEconomy;
    this.clock.setTime(
      this.state.clock.day,
      Math.min(23 * 60 + 20, this.state.clock.minuteOfDay + 45),
    );
    this.syncSubsystemsToState();
    this.events.emit('state:changed', this.getState());
    return { ok: true, messagePtBr: res.messagePtBr };
  }

  public getNeighborhoodReputation(): { avgTrust: number; avgAdherence: number; labelPtBr: string } {
    return computeNeighborhoodReputation(this.state.npcs);
  }

  // --- Ação Coletiva (Ritmo da Praça — SV-021) ---
  public applyPlazaCampaignReward(servedCount: number, score: number): { messagePtBr: string } {
    const eventMods = getEventModifiersSummary(this.getActiveWorldEvents());
    const probationGain = Math.round(score * 0.25 * eventMods.plazaScoreMultiplier);
    const stipend = servedCount >= 4 ? 45 : 20;
    this.state.daily.probationScore += probationGain;
    this.state.player.money += stipend;
    this.state.player.mood = clamp(this.state.player.mood + 10, 0, 100);
    this.state.player.rhythmMultiplier = clamp(
      Number((this.state.player.rhythmMultiplier + 0.3).toFixed(2)),
      1,
      3,
    );
    this.state.gossipLog = [
      {
        day: this.state.clock.day,
        sourceNpcId: 'npc-seu-geraldo',
        targetNpcId: 'npc-seu-zeca',
        sentiment: 'positive' as const,
        textPtBr: `Ação coletiva na Praça foi sucesso! Alex atendeu ${servedCount} moradores.`,
      },
      ...this.state.gossipLog,
    ].slice(0, 20);
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return {
      messagePtBr: `Ação Coletiva registrada! +${probationGain} pts Probatório e auxílio campanha R$ ${stipend}.`,
    };
  }

  // --- Comércios da Av. Brasilinha, Mirante & Faculdade Noturna (SV-023) ---
  public buyCommercialService(
    service: 'mercadinho_snack' | 'farmacia_sunscreen' | 'pastel_bigode' | 'faculdade_aula' | 'mirante_rest',
  ): { ok: boolean; messagePtBr: string } {
    if (service === 'mirante_rest') {
      this.state.player.mood = clamp(this.state.player.mood + 14, 0, 100);
      this.state.player.stamina = clamp(this.state.player.stamina + 12, 0, 100);
      this.events.emit('state:changed', this.getState());
      return { ok: true, messagePtBr: 'Respiro no Mirante do Alto da Vista! +14 Ânimo, +12 Fôlego.' };
    }
    if (service === 'faculdade_aula') {
      this.state.flags.attended_campus_class = true;
      const res = this.studyForCollege('organization');
      this.refreshActiveEventsAndQuests();
      return res;
    }
    const prices = { mercadinho_snack: 10, farmacia_sunscreen: 14, pastel_bigode: 14 };
    const cost = prices[service];
    if (this.state.player.money < cost) {
      return { ok: false, messagePtBr: `Saldo insuficiente (precisa de R$ ${cost}).` };
    }
    this.state.player.money -= cost;
    if (service === 'mercadinho_snack') {
      this.state.player.stamina = clamp(this.state.player.stamina + 25, 0, 100);
      this.state.player.hydration = clamp(this.state.player.hydration + 25, 0, 100);
      this.events.emit('state:changed', this.getState());
      return { ok: true, messagePtBr: 'Mercadinho São Jorge: água + lanche rápido (R$ 10)! +25 Fôlego/Água.' };
    }
    if (service === 'farmacia_sunscreen') {
      this.applySunscreen();
      this.refillSuppliesAtUbs();
      return { ok: true, messagePtBr: 'Farmácia Popular: protetor FPS 50 e suprimentos renovados (R$ 14)!' };
    }
    this.state.player.mood = clamp(this.state.player.mood + 22, 0, 100);
    this.state.player.stamina = clamp(this.state.player.stamina + 20, 0, 100);
    this.events.emit('state:changed', this.getState());
    return { ok: true, messagePtBr: 'Pastelaria do Bigode: pastel + caldo de cana (R$ 14)! +22 Ânimo, +20 Fôlego.' };
  }

  // --- Grandes Eventos & Missões (SV-024) ---
  public getActiveWorldEvents(): WorldEventData[] {
    return resolveActiveWorldEvents(this.state.clock.day, this.state.flags, this.catalogs.events);
  }

  public refreshActiveEventsAndQuests(): void {
    this.state.campaign.currentAct = getActForDay(this.state.clock.day);
    const active = this.getActiveWorldEvents();
    this.state.campaign.activeEventIds = active.map((e) => e.id);
    const mods = getEventModifiersSummary(active);
    if (mods.forcedWeather) {
      this.weather.setCurrentWeather(mods.forcedWeather);
    }

    const { newlyCompleted } = evaluateQuests(this.catalogs.quests, this.state);
    for (const q of newlyCompleted) {
      this.state.campaign.completedQuestIds.push(q.id);
      this.state.daily.probationScore += q.rewardProbationScore;
      this.state.player.money += q.rewardMoney;
      this.events.emit('quest:completed', { quest: q });
    }

    const { newlyUnlockedEntries, newlyUnlockedAchievements } = evaluateNotebookAndAchievements(
      this.state,
      this.catalogs.notebook,
    );
    for (const entry of newlyUnlockedEntries) {
      this.state.notebook.unlockedEntryIds.push(entry.id);
      this.events.emit('notebook:unlocked', { entry });
    }
    for (const achievement of newlyUnlockedAchievements) {
      this.state.notebook.unlockedAchievementIds.push(achievement.id);
      this.events.emit('achievement:unlocked', { achievement });
    }
  }

  // --- Dificuldade & Acessibilidade (SV-028) ---
  public setDifficulty(profile: DifficultyProfile): void {
    this.state.settings.difficulty = profile;
    this.events.emit('state:changed', this.getState());
  }

  public updateAccessibility(partial: Partial<AccessibilitySettings>): void {
    this.state.settings.accessibility = {
      ...this.state.settings.accessibility,
      ...partial,
    };
    this.events.emit('state:changed', this.getState());
  }

  // --- Vila do Córrego (Horta Comunitária 3 Estágios), Parque das Flores & Finais (SV-025..027) ---
  public advanceHortaMutirao(): { ok: boolean; stage: number; messagePtBr: string } {
    const stage = this.state.campaign.hortaStage;
    if (stage >= 3) {
      this.state.player.stamina = clamp(this.state.player.stamina + 25, 0, 100);
      this.state.player.mood = clamp(this.state.player.mood + 20, 0, 100);
      this.events.emit('state:changed', this.getState());
      return {
        ok: true,
        stage: 3,
        messagePtBr: 'Colheita fresca da Horta Comunitária! +25 Fôlego e +20 Ânimo.',
      };
    }

    if (this.state.player.stamina < 15) {
      return {
        ok: false,
        stage,
        messagePtBr: 'Fôlego muito baixo para o mutirão da horta (mín. 15). Descanse ou faça um lanche!',
      };
    }

    const nextStage = stage + 1;
    this.state.campaign.hortaStage = nextStage;
    this.state.player.stamina = clamp(this.state.player.stamina - 15, 0, 100);
    this.state.player.mood = clamp(this.state.player.mood + 12, 0, 100);
    this.state.daily.probationScore += 80;
    this.state.campaign.dengueRiskLevel = clamp(this.state.campaign.dengueRiskLevel - 15, 0, 100);
    if (nextStage === 3) {
      this.state.flags.horta_completed = true;
    }

    const labels = [
      '',
      'Estágio 1/3: Entulho retirado e canteiros de madeira montados com Seu Raimundo! (+80 pts)',
      'Estágio 2/3: Mudas de alface, couve e temperos plantadas no mutirão! (+80 pts)',
      'Estágio 3/3: Horta Comunitária inaugurada e florida! Verduras liberadas para o bairro! (+80 pts)',
    ];

    this.refreshCrossUnlocks();
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return { ok: true, stage: nextStage, messagePtBr: labels[nextStage]! };
  }

  public useIntercomAtParque(block: 'bloco_a' | 'bloco_b'): { ok: boolean; messagePtBr: string } {
    const flagKey = `parque_intercom_${block}_day_${this.state.clock.day}`;
    if (this.state.flags[flagKey]) {
      return {
        ok: false,
        messagePtBr: 'Você já registrou as famílias deste bloco pelo interfone hoje.',
      };
    }
    this.state.flags[flagKey] = true;
    this.state.daily.visitsCompleted += 1;
    this.state.campaign.totalVisitsCompleted += 1;
    this.state.daily.probationScore += 45;
    this.state.player.tabletBattery = clamp(this.state.player.tabletBattery - 5, 0, 100);
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
    return {
      ok: true,
      messagePtBr:
        block === 'bloco_a'
          ? 'Interfone Bloco A: agendou vacina noturna com 3 famílias que trabalham fora! (+45 pts)'
          : 'Interfone Bloco B: conferiu cadernetas de pré-natal e deixou recado nas caixas de correio! (+45 pts)',
    };
  }

  public evaluateFinalProbationEnding(): CampaignEndingReport {
    this.state.flags.probation_final_evaluated = true;
    const report = evaluateCampaignEnding(this.state);
    this.state.campaign.endingAchieved = report.endingId;
    this.state.campaign.postGameUnlocked = true;
    this.refreshCrossUnlocks();
    this.refreshActiveEventsAndQuests();
    this.events.emit('campaign:ended', report);
    this.events.emit('state:changed', this.getState());
    return report;
  }

  public equipCosmetic(cosmeticId: string | null): { ok: boolean; messagePtBr: string } {
    if (cosmeticId === null) {
      this.state.arcadeRecords.equippedCosmetic = null;
      this.events.emit('state:changed', this.getState());
      return { ok: true, messagePtBr: 'Visual padrão de ACS equipado.' };
    }
    if (!this.state.arcadeRecords.unlockedCosmetics.includes(cosmeticId)) {
      return { ok: false, messagePtBr: 'Cosmético ainda bloqueado — conquiste ranks no Arcade ou na Campanha!' };
    }
    this.state.arcadeRecords.equippedCosmetic = cosmeticId;
    this.events.emit('state:changed', this.getState());
    return { ok: true, messagePtBr: `Cosmético equipado: ${cosmeticId}!` };
  }

  private refreshCrossUnlocks(): void {
    const unlocks = computeCrossUnlocks(
      this.state.arcadeRecords.bestRank,
      this.state.arcadeRecords.runsCompleted,
      this.state.campaign.visitedZones,
      this.state.campaign.hortaStage,
      this.state.campaign.endingAchieved,
    );
    this.state.arcadeRecords.unlockedArenas = unlocks.unlockedArenas;
    this.state.arcadeRecords.unlockedCosmetics = unlocks.unlockedCosmetics;
  }

  // --- Recordes Modo Arcade (SV-022 & SV-027) ---
  public recordArcadeRun(record: ArcadeRecord): void {
    const rankOrder: Record<string, number> = { none: 0, C: 1, B: 2, A: 3, S: 4, 'S+': 5 };
    this.state.arcadeRecords.runsCompleted += 1;
    if (record.score > this.state.arcadeRecords.bestScore) {
      this.state.arcadeRecords.bestScore = record.score;
    }
    if ((rankOrder[record.rank] ?? 0) > (rankOrder[this.state.arcadeRecords.bestRank] ?? 0)) {
      this.state.arcadeRecords.bestRank = record.rank;
    }
    this.state.arcadeRecords.history = [record, ...this.state.arcadeRecords.history].slice(0, 15);
    this.refreshCrossUnlocks();
    this.refreshActiveEventsAndQuests();
    this.events.emit('state:changed', this.getState());
  }

  // --- Sincronização do Tablet na UBS ---
  public syncTabletAtUbs(): TabletSyncResult {
    let syncedCount = 0;
    let basePoints = 0;

    for (const house of Object.values(this.state.households)) {
      if (house.pendingSync) {
        house.pendingSync = false;
        house.syncedToday = true;
        syncedCount += 1;
        basePoints += (house.visitedToday ? 50 : 0) + (house.yardInspectedToday ? 60 : 0);
        if (house.yardClearedPerfectly) basePoints += 30;
      }
    }

    this.state.player.tabletBattery = 100;

    if (syncedCount === 0) {
      this.events.emit('state:changed', this.getState());
      return {
        syncedCount: 0,
        pointsEarned: 0,
        messagePtBr: 'Tablet carregado (100%). Nenhuma ficha nova pendente para sincronizar.',
      };
    }

    const pointsEarned = Math.round(basePoints * this.state.player.rhythmMultiplier);
    this.state.daily.recordsSynced += syncedCount;
    this.state.daily.probationScore += pointsEarned;
    this.state.player.mood = clamp(this.state.player.mood + 8, 0, 100);
    this.events.emit('state:changed', this.getState());

    return {
      syncedCount,
      pointsEarned,
      messagePtBr: `${syncedCount} ficha(s) sincronizada(s) no e-SUS! +${pointsEarned} pts de estágio probatório.`,
    };
  }

  public travelToZone(zoneId: string, tileX: number, tileY: number, facing?: FacingDirection): void {
    const fromZone = this.state.player.zoneId;
    this.state.player.zoneId = zoneId;
    this.state.player.tileX = tileX;
    this.state.player.tileY = tileY;
    if (facing) {
      this.state.player.facing = facing;
    }
    if (!this.state.campaign.visitedZones.includes(zoneId)) {
      this.state.campaign.visitedZones.push(zoneId);
    }
    this.refreshCrossUnlocks();
    this.refreshActiveEventsAndQuests();
    this.events.emit('zone:changed', { fromZone, toZone: zoneId, tileX, tileY });
    this.events.emit('state:changed', this.getState());
  }

  public interactWithNpc(npcId: string): {
    npcId: string;
    trust: number;
    messagePtBr: string;
    expression: DialogueExpression;
    topics: NpcDialogueTopic[];
  } | null {
    const npc = this.catalogs.npcs.find((n) => n.id === npcId);
    if (!npc) return null;

    const current = this.state.npcs[npcId] ?? {
      trust: npc.initialTrust,
      adherence: npc.initialAdherence,
      talkedToday: false,
    };

    const npcHouse = npc.householdId
      ? this.catalogs.households.find((h) => h.id === npc.householdId)
      : undefined;
    const houseEligibility = npcHouse ? this.getHouseholdVisitEligibility(npcHouse.id) : null;
    if (houseEligibility && !houseEligibility.allowed) {
      const casualLine =
        houseEligibility.reason === 'microarea_round_incomplete'
          ? `Oi, Alex! Por aqui tá tudo encaminhado desde a visita do Dia ${houseEligibility.lastVisitDay}. Vai dar a volta nos vizinhos da microárea que eles ainda tão te esperando!`
          : `Oi, Alex! Que bom te ver na rua — por aqui a visita mensal tá em dia! A gente se vê de novo no Dia ${houseEligibility.nextAvailableDay}.`;
      const payload = {
        npcId,
        trust: current.trust,
        messagePtBr: casualLine,
        expression: 'happy' as DialogueExpression,
        topics: this.getNpcDialogueTopics(npcId),
      };
      this.events.emit('npc:interacted', payload);
      return payload;
    }

    if (!current.talkedToday) {
      current.talkedToday = true;
      current.trust = Math.min(5, current.trust + 1);
      this.state.player.mood = clamp(this.state.player.mood + 3, 0, 100);
      this.state.player.rhythmMultiplier = clamp(
        Number((this.state.player.rhythmMultiplier + 0.15).toFixed(2)),
        1,
        3,
      );
    }

    this.state.npcs[npcId] = current;
    const followUp = findSameDayFollowUp(
      this.catalogs.encounters,
      npcId,
      this.state.dialogueMemory[npcId],
    );
    const contextualLine = this.resolveContextualStaffLine(npcId);
    const payload = {
      npcId,
      trust: current.trust,
      messagePtBr: followUp?.textPtBr ?? contextualLine?.textPtBr ?? npc.greetingPtBr,
      expression: followUp?.expression ?? contextualLine?.expression ?? ('neutral' as DialogueExpression),
      topics: this.getNpcDialogueTopics(npcId),
    };
    this.events.emit('npc:interacted', payload);
    this.events.emit('state:changed', this.getState());
    return payload;
  }

  public getAmbientLifeCatalog(): AmbientLifeCatalog | null {
    return this.catalogs.ambientLife ?? null;
  }

  private buildAmbientContext(npcId?: string): AmbientContext {
    const npcState = npcId ? this.state.npcs[npcId] : undefined;
    return {
      weather: this.weather.getState().current,
      minuteOfDay: this.clock.getState().minuteOfDay,
      zoneId: this.state.player.zoneId,
      trust: npcState?.trust ?? 1,
      activeEventIds: this.state.campaign.activeEventIds,
    };
  }

  public pickNpcBark(npcId: string, rollSeed?: number): string | null {
    if (!this.catalogs.ambientLife) return null;
    const seed =
      rollSeed !== undefined
        ? rollSeed
        : this.rng.int(0, 99999);
    return pickContextualBark(npcId, this.catalogs.ambientLife, this.buildAmbientContext(npcId), seed);
  }

  public getNpcDialogueTopics(npcId: string): NpcDialogueTopic[] {
    if (!this.catalogs.ambientLife) return [];
    return getAvailableTopicsForNpc(npcId, this.catalogs.ambientLife, this.buildAmbientContext(npcId));
  }

  public selectNpcDialogueTopic(
    npcId: string,
    topicId: string,
  ): {
    npcId: string;
    topicId: string;
    replyPtBr: string;
    expression: DialogueExpression;
    trust: number;
    moodBonus: number;
    trustBonus: number;
  } | null {
    if (!this.catalogs.ambientLife) return null;
    const topic = this.getNpcDialogueTopics(npcId).find((t) => t.id === topicId);
    const npc = this.catalogs.npcs.find((n) => n.id === npcId);
    if (!topic || !npc) return null;

    const current = this.state.npcs[npcId] ?? {
      trust: npc.initialTrust,
      adherence: npc.initialAdherence,
      talkedToday: false,
    };

    let moodBonus = 0;
    let trustBonus = 0;
    if (!this.topicBonusClaimedToday.has(npcId)) {
      if (topic.moodDelta && topic.moodDelta !== 0) {
        this.state.player.mood = clamp(this.state.player.mood + topic.moodDelta, 0, 100);
        moodBonus = topic.moodDelta;
      }
      if (topic.trustDelta && topic.trustDelta > 0 && current.trust < 5) {
        const nextTrust = Math.min(5, current.trust + topic.trustDelta);
        trustBonus = nextTrust - current.trust;
        current.trust = nextTrust;
        this.state.npcs[npcId] = current;
      }
      if (moodBonus !== 0 || trustBonus !== 0) {
        this.topicBonusClaimedToday.add(npcId);
      }
    }

    this.events.emit('state:changed', this.getState());
    return {
      npcId,
      topicId,
      replyPtBr: topic.replyPtBr,
      expression: topic.expression,
      trust: current.trust,
      moodBonus,
      trustBonus,
    };
  }

  public pickZoneAmbientPair(
    zoneId: string,
    presentNpcIds: readonly string[],
    rollSeed?: number,
  ): NpcAmbientPair | null {
    if (!this.catalogs.ambientLife) return null;
    const seed = rollSeed !== undefined ? rollSeed : this.rng.int(0, 99999);
    return pickAmbientPairForZone(
      zoneId,
      presentNpcIds,
      this.catalogs.ambientLife,
      this.weather.getState().current,
      seed,
    );
  }

  public getCurrentZoneNpcPlacements(): ResolvedNpcPlacement[] {
    const clock = this.clock.getState();
    const weather = this.weather.getState().current;
    return getNpcsInZone(this.catalogs.npcs, this.state.player.zoneId, clock.minuteOfDay, weather);
  }

  public step(ctx: StepContext): void {
    const diff = getDifficultyModifiers(this.state.settings.difficulty);
    const tickRes = this.clock.tick(ctx.deltaSeconds * diff.clockSpeedMultiplier);
    if (tickRes.minutesAdvanced > 0) {
      const weatherMods = getWeatherModifiers(this.weather.getState().current);
      const weightStats = this.getBackpackWeightStats();
      const isPeakSun =
        this.clock.getState().minuteOfDay >= 10 * 60 && this.clock.getState().minuteOfDay <= 16 * 60;

      if (this.state.player.sunscreenMinutesLeft > 0) {
        this.state.player.sunscreenMinutesLeft = Math.max(
          0,
          this.state.player.sunscreenMinutesLeft - tickRes.minutesAdvanced,
        );
      }

      if (ctx.isMoving) {
        const hasShoes =
          this.catalogs.economy !== undefined &&
          hasEquipmentEffect(this.state.economy, this.catalogs.economy, 'rain_and_stamina');
        const attrFactor = Math.max(0.7, 1 - (this.state.player.attributes.streetStamina - 1) * 0.04);
        const slopeFactor = ctx.staminaSlopeFactor ?? 1.0;
        const staminaDrain =
          0.08 *
          tickRes.minutesAdvanced *
          weightStats.staminaDrainMultiplier *
          (hasShoes ? 0.8 : 1.0) *
          attrFactor *
          slopeFactor *
          diff.staminaDrainMultiplier;
        this.state.player.stamina = clamp(this.state.player.stamina - staminaDrain, 0, 100);
      }

      if (ctx.isOutdoors && !ctx.inShade && isPeakSun) {
        const sunscreenFactor = this.state.player.sunscreenMinutesLeft > 0 ? 0.4 : 1.0;
        const hasUvCap =
          this.catalogs.economy !== undefined &&
          hasEquipmentEffect(this.state.economy, this.catalogs.economy, 'uv_shield');
        const hydrationDrain =
          0.14 *
          tickRes.minutesAdvanced *
          weatherMods.hydrationDrainMultiplier *
          sunscreenFactor *
          (hasUvCap ? 0.65 : 1.0) *
          diff.hydrationDrainMultiplier;
        this.state.player.hydration = clamp(this.state.player.hydration - hydrationDrain, 0, 100);
      }
    }

    this.syncSubsystemsToState();
  }

  public sleepToNextDay(): DayEndSummary {
    const completedDay = this.state.clock.day;
    const summarySnapshot = { ...this.state.daily };

    const yesterdayWeather = this.weather.getState().current;
    const { newDay, sleptLate } = this.clock.advanceToNextDay();
    const nextSeason = this.clock.getState().season;
    const nextWeather = this.weather.advanceDay(nextSeason, this.rng);

    this.state.campaign.dengueRiskLevel = computeNextDayDengueRisk(
      this.state.campaign.dengueRiskLevel,
      yesterdayWeather,
      summarySnapshot.yardsCleared,
    );
    this.state.campaign.currentAct = getActForDay(newDay);

    const hasMorningCoffee =
      this.catalogs.economy !== undefined &&
      hasEquipmentEffect(this.state.economy, this.catalogs.economy, 'morning_coffee_buff');
    this.state.player.sleepLateDebuff = sleptLate;
    this.state.player.stamina = sleptLate ? (hasMorningCoffee ? 95 : 85) : 100;
    this.state.player.hydration = 95;
    if (hasMorningCoffee) {
      this.state.player.mood = clamp(this.state.player.mood + 8, 0, 100);
    }
    this.state.player.rhythmMultiplier = 1.0;
    this.state.player.sunscreenMinutesLeft = 0;
    this.state.player.tabletBattery = 100;
    this.state.economy.studiedToday = false;

    let paydayReport: PaydayReport | null = null;
    if (this.catalogs.economy) {
      const payday = processPaydayCycle(
        newDay,
        this.state.player.money,
        summarySnapshot.probationScore,
        this.state.economy,
        this.catalogs.economy,
      );
      this.state.player.money = payday.nextMoney;
      this.state.economy = payday.nextEconomy;
      paydayReport = payday.report;
    }

    for (const runtime of Object.values(this.state.npcs)) {
      runtime.talkedToday = false;
    }
    this.topicBonusClaimedToday.clear();
    for (const h of Object.values(this.state.households)) {
      h.invitedToday = false;
      h.gateRefusalsToday = 0;
      h.visitedToday = false;
      h.yardInspectedToday = false;
      h.yardClearedPerfectly = false;
      h.chartAuditedToday = false;
      h.syncedToday = false;
      h.pendingSync = false;
      h.resolvedSlotIds = [];
    }
    this.yardMistakesByHouse.clear();
    this.yardPatienceByHouse.clear();

    const routeBonusAchieved = this.state.routePlan.bonusAwarded;
    this.state.routePlan = createEmptyRoutePlan();

    this.state.daily = {
      visitsCompleted: 0,
      yardsCleared: 0,
      chartsAudited: 0,
      recordsSynced: 0,
      probationScore: summarySnapshot.probationScore,
      brutusBefriendedToday: false,
    };

    this.syncSubsystemsToState();
    this.refreshActiveEventsAndQuests();
    this.events.emit('day:advanced', { day: newDay, sleptLate, weather: this.weather.getState().current });
    this.events.emit('state:changed', this.getState());

    return {
      dayCompleted: completedDay,
      visitsCompleted: summarySnapshot.visitsCompleted,
      yardsCleared: summarySnapshot.yardsCleared,
      chartsAudited: summarySnapshot.chartsAudited,
      recordsSynced: summarySnapshot.recordsSynced,
      probationScore: summarySnapshot.probationScore,
      routeBonusAchieved,
      sleptLate,
      nextWeather: nextWeather.current,
      paydayReport,
    };
  }

  private resolveContextualStaffLine(
    npcId: string,
  ): { textPtBr: string; expression: DialogueExpression } | null {
    const day = this.state.clock.day;
    const activeEvents = this.state.campaign.activeEventIds;

    if (npcId === 'npc-lucia') {
      if (day >= 16 && !this.state.flags.act1_completed) {
        return {
          textPtBr:
            'Chegou o Dia 16, Alex! Essa tempestade tá pesada lá fora e o Sílvio já separou sua pasta da 1ª Avaliação do Estágio Probatório. Abre o Tablet na aba Missões ou encerra o expediente hoje pra fecharmos o Ato I!',
          expression: 'worried',
        };
      }
      if (this.state.flags.nair_upa_followup_urgent && !this.state.flags.act1_nair_reconciled) {
        return {
          textPtBr:
            'A Dona Nair já voltou da UPA pra Casa 14, Alex. Vai lá hoje mesmo sem pressa — o portão dela tá liberado pra retorno prioritário fora do ciclo mensal.',
          expression: 'worried',
        };
      }
      if (activeEvents.includes('evt-onda-calor')) {
        return {
          textPtBr:
            'Onda de calor batendo 39°C hoje, Alex! Passa protetor solar, usa a sombra dos ipês na Rua das Acácias e na Travessa do Ipê, e não esquece da água.',
          expression: 'worried',
        };
      }
      if (activeEvents.includes('evt-surto-dengue')) {
        return {
          textPtBr:
            'Os casos de dengue subiram no Jardim Esperança, Alex! Capricha nas vistorias de quintal na Rua das Acácias, na Travessa do Ipê e na Rua São Bento — cada foco limpo conta muito.',
          expression: 'worried',
        };
      }
      if (this.state.flags.act1_completed && day >= 17 && day <= 20) {
        return {
          textPtBr:
            'Parabéns por fechar o primeiro mês, Alex! Agora o Alto da Vista e a Avenida Brasilinha estão liberados na sua rota — prepara o fôlego pra escadaria!',
          expression: 'happy',
        };
      }
    }

    if (npcId === 'npc-silvio') {
      if (day >= 16 && !this.state.flags.act1_completed) {
        return {
          textPtBr:
            'Alex, hoje fecha o primeiro mês do seu Estágio Probatório! Já puxei os números da Microárea 04 — assim que puder, abra a 1ª Avaliação no Tablet ou finalize o expediente.',
          expression: 'neutral',
        };
      }
      if (this.state.flags.act1_completed && day >= 17) {
        return {
          textPtBr:
            'Primeiro ciclo registrado na Secretaria, Alex! Agora quero ver esse ritmo se mantendo no Outono com o Alto da Vista e a Av. Brasilinha.',
          expression: 'happy',
        };
      }
    }

    if (npcId === 'npc-tereza') {
      if (this.state.flags.nair_upa_followup_urgent && !this.state.flags.act1_nair_reconciled) {
        return {
          textPtBr:
            'Passa lá na Dona Nair hoje, menino. Ela levou um susto grande na UPA — vai com calma, sem cara de fiscal, que ela se abre contigo.',
          expression: 'worried',
        };
      }
      if (day >= 2 && day <= 7) {
        return {
          textPtBr:
            'Dica de veterana, Alex: a Microárea 04 não acaba na Rua das Acácias! Desce a passagem sul pra Travessa do Ipê e passa pela Praça até a Rua São Bento — tem 12 famílias te esperando.',
          expression: 'happy',
        };
      }
    }

    return null;
  }

  private syncSubsystemsToState(): void {
    this.state.clock = this.clock.getState();
    this.state.weather = this.weather.getState();
    this.state.rngState = this.rng.getState();
  }
}
