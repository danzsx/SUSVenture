import type { ClinicalChartCase } from '@schemas/chart';

export interface ChartAuditSubmission {
  flaggedFieldIds: readonly string[];
  referralChecked: boolean;
}

export interface ChartAuditResult {
  chartId: string;
  correctFields: number;
  totalFields: number;
  referralCorrect: boolean;
  perfect: boolean;
  pointsEarned: number;
  rhythmDelta: number;
  feedbackPtBr: string;
}

/**
 * Avalia uma conferência de prontuário no minigame Detetive do e-SUS.
 * Fail-forward: mesmo com erros parciais, a ficha é atualizada com feedback claro.
 */
export function evaluateChartAudit(
  chart: ClinicalChartCase,
  submission: ChartAuditSubmission,
): ChartAuditResult {
  const flagged = new Set(submission.flaggedFieldIds);
  let correctFields = 0;
  for (const field of chart.fields) {
    const playerFlagged = flagged.has(field.fieldId);
    if (playerFlagged === field.hasDiscrepancy) {
      correctFields += 1;
    }
  }

  const referralCorrect = submission.referralChecked === chart.referralNeeded;
  const perfect = correctFields === chart.fields.length && referralCorrect;

  if (perfect) {
    return {
      chartId: chart.id,
      correctFields,
      totalFields: chart.fields.length,
      referralCorrect,
      perfect: true,
      pointsEarned: 75,
      rhythmDelta: 0.3,
      feedbackPtBr: '★ Prontuário Impecável! Contradições corrigidas e encaminhamento certo para Lúcia.',
    };
  }

  const accuracyRatio = correctFields / Math.max(1, chart.fields.length);
  const pointsEarned = Math.round(45 * accuracyRatio) + (referralCorrect ? 15 : 0);
  return {
    chartId: chart.id,
    correctFields,
    totalFields: chart.fields.length,
    referralCorrect,
    perfect: false,
    pointsEarned,
    rhythmDelta: accuracyRatio >= 0.65 ? 0.1 : -0.1,
    feedbackPtBr: `Ficha conferida (${correctFields}/${chart.fields.length} campos corretos${referralCorrect ? '' : '; alerta de encaminhamento divergente'}).`,
  };
}
