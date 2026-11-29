import { z } from 'zod';

export const ChartFieldSchema = z.object({
  fieldId: z.string().min(1),
  labelPtBr: z.string().min(1),
  recordedValuePtBr: z.string().min(1),
  observedCluePtBr: z.string().min(1),
  hasDiscrepancy: z.boolean(),
  correctedValuePtBr: z.string().min(1),
});

export const ClinicalChartCaseSchema = z.object({
  id: z.string().regex(/^chart-[a-z0-9-]+$/),
  householdId: z.string().min(1),
  npcId: z.string().min(1),
  titlePtBr: z.string().min(1),
  contextPtBr: z.string().min(1),
  fields: z.array(ChartFieldSchema).min(3),
  referralNeeded: z.boolean(),
  referralLabelPtBr: z.string().min(1),
});

export const ChartCatalogSchema = z.object({
  version: z.number().int().positive(),
  charts: z.array(ClinicalChartCaseSchema).min(1),
});

export type ChartField = z.infer<typeof ChartFieldSchema>;
export type ClinicalChartCase = z.infer<typeof ClinicalChartCaseSchema>;
export type ChartCatalog = z.infer<typeof ChartCatalogSchema>;
