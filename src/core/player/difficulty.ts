import type { DifficultyProfile, PlayerSettings } from '@schemas/settings';

export interface DifficultyModifiers {
  clockSpeedMultiplier: number;
  staminaDrainMultiplier: number;
  hydrationDrainMultiplier: number;
  timingMin: number;
  timingMax: number;
  labelPtBr: string;
  descriptionPtBr: string;
}

export function createDefaultSettings(): PlayerSettings {
  return {
    difficulty: 'padrao',
    accessibility: {
      cleanFont: false,
      highContrastClues: false,
      reducedMotion: false,
      musicVolume: 0.7,
      sfxVolume: 0.85,
    },
  };
}

export function getDifficultyModifiers(profile: DifficultyProfile): DifficultyModifiers {
  if (profile === 'tranquilo') {
    return {
      clockSpeedMultiplier: 0.75,
      staminaDrainMultiplier: 0.55,
      hydrationDrainMultiplier: 0.55,
      timingMin: 20,
      timingMax: 80,
      labelPtBr: 'Modo Tranquilo (Foco na História)',
      descriptionPtBr: 'Relógio 25% mais lento, metade do desgaste solar/físico e janelas generosas nos minigames.',
    };
  }
  if (profile === 'plantao_pesado') {
    return {
      clockSpeedMultiplier: 1.15,
      staminaDrainMultiplier: 1.3,
      hydrationDrainMultiplier: 1.3,
      timingMin: 40,
      timingMax: 60,
      labelPtBr: 'Modo Plantão Pesado (Tático)',
      descriptionPtBr: 'Relógio acelerado (+15%), calor e peso mais exigentes e janela de timing mais estreita.',
    };
  }
  return {
    clockSpeedMultiplier: 1.0,
    staminaDrainMultiplier: 1.0,
    hydrationDrainMultiplier: 1.0,
    timingMin: 35,
    timingMax: 65,
    labelPtBr: 'Modo Padrão (Recomendado)',
    descriptionPtBr: 'Equilíbrio original entre gestão tática, ritmo comunitário e história.',
  };
}
