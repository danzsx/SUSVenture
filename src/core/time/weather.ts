import type { WeatherType } from '@schemas/npc';
import type { SeasonId, WeatherState } from '@schemas/save';
import type { SeededRNG } from '../utils/rng';

interface WeatherModifiers {
  labelPtBr: string;
  hydrationDrainMultiplier: number;
  moveSpeedMultiplier: number;
  isRaining: boolean;
}

const WEATHER_TABLE: Record<WeatherType, WeatherModifiers> = {
  sunny: {
    labelPtBr: 'Ensolarado',
    hydrationDrainMultiplier: 1.0,
    moveSpeedMultiplier: 1.0,
    isRaining: false,
  },
  cloudy: {
    labelPtBr: 'Nublado',
    hydrationDrainMultiplier: 0.45,
    moveSpeedMultiplier: 1.0,
    isRaining: false,
  },
  light_rain: {
    labelPtBr: 'Chuva Leve',
    hydrationDrainMultiplier: 0.15,
    moveSpeedMultiplier: 0.92,
    isRaining: true,
  },
  heavy_rain: {
    labelPtBr: 'Tempestade',
    hydrationDrainMultiplier: 0.1,
    moveSpeedMultiplier: 0.82,
    isRaining: true,
  },
  heatwave: {
    labelPtBr: 'Calor Extremo',
    hydrationDrainMultiplier: 1.9,
    moveSpeedMultiplier: 0.96,
    isRaining: false,
  },
};

const SEASON_WEIGHTS: Record<SeasonId, readonly { weather: WeatherType; weight: number }[]> = {
  verao: [
    { weather: 'sunny', weight: 35 },
    { weather: 'heatwave', weight: 25 },
    { weather: 'light_rain', weight: 20 },
    { weather: 'heavy_rain', weight: 15 },
    { weather: 'cloudy', weight: 5 },
  ],
  outono: [
    { weather: 'sunny', weight: 40 },
    { weather: 'cloudy', weight: 35 },
    { weather: 'light_rain', weight: 15 },
    { weather: 'heatwave', weight: 5 },
    { weather: 'heavy_rain', weight: 5 },
  ],
  inverno: [
    { weather: 'cloudy', weight: 45 },
    { weather: 'sunny', weight: 30 },
    { weather: 'light_rain', weight: 18 },
    { weather: 'heavy_rain', weight: 7 },
  ],
  primavera: [
    { weather: 'sunny', weight: 42 },
    { weather: 'cloudy', weight: 20 },
    { weather: 'light_rain', weight: 20 },
    { weather: 'heatwave', weight: 13 },
    { weather: 'heavy_rain', weight: 5 },
  ],
};

export function getWeatherModifiers(weather: WeatherType): WeatherModifiers {
  return WEATHER_TABLE[weather];
}

export function rollWeatherForSeason(season: SeasonId, rng: SeededRNG): WeatherType {
  const entries = SEASON_WEIGHTS[season];
  const totalWeight = entries.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = rng.next() * totalWeight;
  for (const entry of entries) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry.weather;
    }
  }
  return entries[0]?.weather ?? 'sunny';
}

export class WeatherSystem {
  private state: WeatherState;

  constructor(initialState: WeatherState) {
    this.state = { ...initialState };
  }

  public getState(): WeatherState {
    return { ...this.state };
  }

  public setCurrentWeather(weather: WeatherType): void {
    this.state.current = weather;
  }

  public advanceDay(nextSeason: SeasonId, rng: SeededRNG): WeatherState {
    this.state = {
      current: this.state.tomorrowForecast,
      tomorrowForecast: rollWeatherForSeason(nextSeason, rng),
    };
    return this.getState();
  }
}
