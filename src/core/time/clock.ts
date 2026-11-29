import type { ClockState, SeasonId } from '@schemas/save';

export const DAY_START_MINUTE = 7 * 60; // 07:00
export const DAY_END_MINUTE = 23 * 60 + 30; // 23:30
export const LATE_SLEEP_MINUTE = 23 * 60; // após 23:00 gera sono no dia seguinte
export const DAYS_PER_SEASON = 16;

const SEASONS_ORDER: readonly SeasonId[] = ['verao', 'outono', 'inverno', 'primavera'];

const SEASON_LABELS_PT: Record<SeasonId, string> = {
  verao: 'Verão das Chuvas',
  outono: 'Outono Seco',
  inverno: 'Inverno de Alerta',
  primavera: 'Primavera dos Mutirões',
};

const WEEKDAY_LABELS_PT = [
  'Seg',
  'Ter',
  'Qua',
  'Qui',
  'Sex',
  'Sáb',
  'Dom',
] as const;

export function getSeasonForDay(day: number): SeasonId {
  const index = Math.floor((Math.max(1, day) - 1) / DAYS_PER_SEASON) % SEASONS_ORDER.length;
  return SEASONS_ORDER[index] ?? 'verao';
}

export function getDayInSeason(day: number): number {
  return ((Math.max(1, day) - 1) % DAYS_PER_SEASON) + 1;
}

export function getSeasonLabelPt(season: SeasonId): string {
  return SEASON_LABELS_PT[season];
}

export function getWeekdayLabelPt(day: number): string {
  const index = (Math.max(1, day) - 1) % WEEKDAY_LABELS_PT.length;
  return WEEKDAY_LABELS_PT[index] ?? 'Seg';
}

export function isWeekendDay(day: number): boolean {
  const mod = (Math.max(1, day) - 1) % 7;
  return mod === 5 || mod === 6;
}

export function formatClockTime(minuteOfDay: number): string {
  const total = Math.max(0, Math.floor(minuteOfDay));
  const hours = Math.floor(total / 60) % 24;
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export interface ClockTickResult {
  minutesAdvanced: number;
  dayEnded: boolean;
}

/**
 * Relógio determinístico da simulação.
 * Padrão: 1 segundo real = 0,75 minuto de jogo (~22 min reais por dia 07h00-23h30).
 */
export class ClockSystem {
  private state: ClockState;
  private paused = false;
  private readonly gameMinutesPerRealSecond: number;

  constructor(initialState: ClockState, gameMinutesPerRealSecond = 0.75) {
    this.state = { ...initialState };
    this.gameMinutesPerRealSecond = gameMinutesPerRealSecond;
  }

  public getState(): ClockState {
    return { ...this.state };
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setTime(day: number, minuteOfDay: number): void {
    const safeDay = Math.max(1, Math.floor(day));
    const safeMin = Math.max(0, Math.min(1439, minuteOfDay));
    this.state = {
      day: safeDay,
      minuteOfDay: safeMin,
      season: getSeasonForDay(safeDay),
    };
  }

  public tick(deltaSeconds: number): ClockTickResult {
    if (this.paused || deltaSeconds <= 0) {
      return { minutesAdvanced: 0, dayEnded: false };
    }
    const deltaMinutes = deltaSeconds * this.gameMinutesPerRealSecond;
    const nextMinute = this.state.minuteOfDay + deltaMinutes;
    if (nextMinute >= DAY_END_MINUTE) {
      const advanced = Math.max(0, DAY_END_MINUTE - this.state.minuteOfDay);
      this.state.minuteOfDay = DAY_END_MINUTE;
      return { minutesAdvanced: advanced, dayEnded: true };
    }
    this.state.minuteOfDay = nextMinute;
    return { minutesAdvanced: deltaMinutes, dayEnded: false };
  }

  public advanceToNextDay(): { newDay: number; sleptLate: boolean } {
    const sleptLate = this.state.minuteOfDay >= LATE_SLEEP_MINUTE;
    const newDay = this.state.day + 1;
    this.state = {
      day: newDay,
      minuteOfDay: DAY_START_MINUTE,
      season: getSeasonForDay(newDay),
    };
    return { newDay, sleptLate };
  }
}
