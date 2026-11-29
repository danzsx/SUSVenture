import type { BreedingAction, HouseholdData, YardBreedingSlot } from '@schemas/household';

export interface YardActionOutcome {
  slotId: string;
  correct: boolean;
  requiresLarvicideMissing: boolean;
  consumedLarvicide: boolean;
  feedbackPtBr: string;
  yardCompleted: boolean;
  perfectClear: boolean;
}

export interface YardInspectionSummary {
  householdId: string;
  totalSlots: number;
  resolvedCount: number;
  hazardCount: number;
  mistakes: number;
  patience: number;
  completed: boolean;
  perfectClear: boolean;
}

export function evaluateYardSlotAction(
  household: HouseholdData,
  slotId: string,
  action: BreedingAction,
  hasLarvicideCharge: boolean,
  alreadyResolved: readonly string[],
  currentMistakes: number,
  currentPatience: number,
): { outcome: YardActionOutcome; nextMistakes: number; nextPatience: number; nextResolved: string[] } {
  const slot: YardBreedingSlot | undefined = household.yardBreedingSlots.find(
    (s) => s.slotId === slotId,
  );
  if (!slot) {
    return {
      outcome: {
        slotId,
        correct: false,
        requiresLarvicideMissing: false,
        consumedLarvicide: false,
        feedbackPtBr: 'Ponto de vistoria não encontrado.',
        yardCompleted: false,
        perfectClear: false,
      },
      nextMistakes: currentMistakes,
      nextPatience: currentPatience,
      nextResolved: [...alreadyResolved],
    };
  }

  if (alreadyResolved.includes(slotId)) {
    return {
      outcome: {
        slotId,
        correct: true,
        requiresLarvicideMissing: false,
        consumedLarvicide: false,
        feedbackPtBr: `${slot.labelPtBr} já foi verificado!`,
        yardCompleted: alreadyResolved.length >= household.yardBreedingSlots.length,
        perfectClear: currentMistakes === 0 && alreadyResolved.length >= household.yardBreedingSlots.length,
      },
      nextMistakes: currentMistakes,
      nextPatience: currentPatience,
      nextResolved: [...alreadyResolved],
    };
  }

  if (action === 'larvicide' && !hasLarvicideCharge) {
    return {
      outcome: {
        slotId,
        correct: false,
        requiresLarvicideMissing: true,
        consumedLarvicide: false,
        feedbackPtBr: 'Sem Kit Larvicida na mochila! Reabasteça na UBS ou use outra abordagem.',
        yardCompleted: false,
        perfectClear: false,
      },
      nextMistakes: currentMistakes,
      nextPatience: currentPatience,
      nextResolved: [...alreadyResolved],
    };
  }

  const isCorrect = action === slot.correctAction;
  const nextResolved = isCorrect ? [...alreadyResolved, slotId] : [...alreadyResolved];
  const nextMistakes = isCorrect ? currentMistakes : currentMistakes + 1;
  const nextPatience = isCorrect ? currentPatience : Math.max(0, currentPatience - 25);

  const yardCompleted = nextResolved.length >= household.yardBreedingSlots.length;
  const perfectClear = yardCompleted && nextMistakes === 0;

  let feedbackPtBr: string;
  if (isCorrect) {
    if (action === 'flip') {
      feedbackPtBr = `${slot.labelPtBr} virado e esvaziado! Água parada eliminada.`;
    } else if (action === 'larvicide') {
      feedbackPtBr = `Larvicida aplicado com segurança em ${slot.labelPtBr}!`;
    } else if (action === 'flag_mutirao') {
      feedbackPtBr = `${slot.labelPtBr} registrado no Tablet para o Mutirão!`;
    } else {
      feedbackPtBr = `Boa leitura! ${slot.labelPtBr} está limpo e seguro — sem mexer à toa.`;
    }
  } else if (!slot.isHazard) {
    feedbackPtBr = `Opa! ${slot.labelPtBr} não era foco — o morador estranhou mexer nisso.`;
  } else {
    feedbackPtBr = `Ação inadequada para ${slot.labelPtBr}. Dica: ${slot.hintPtBr}`;
  }

  return {
    outcome: {
      slotId,
      correct: isCorrect,
      requiresLarvicideMissing: false,
      consumedLarvicide: isCorrect && action === 'larvicide',
      feedbackPtBr,
      yardCompleted,
      perfectClear,
    },
    nextMistakes,
    nextPatience,
    nextResolved,
  };
}
