import { describe, expect, it } from 'vitest';
import { validateAllContent } from '../../scripts/content/validate-content';

describe('Integridade de Conteúdo (Zod + Tiled + Referências Cruzadas)', () => {
  it('valida 100% da paleta, itens, residências, diálogos, prontuários, eventos, missões, 17 mapas .tmj, 32 portais e 18 NPCs', () => {
    const report = validateAllContent();
    expect(report.errors).toEqual([]);
    expect(report.paletteColors).toBeGreaterThanOrEqual(50);
    expect(report.itemsValidated).toBeGreaterThanOrEqual(8);
    expect(report.householdsValidated).toBeGreaterThanOrEqual(4);
    expect(report.encountersValidated).toBeGreaterThanOrEqual(6);
    expect(report.chartsValidated).toBeGreaterThanOrEqual(4);
    expect(report.eventsValidated).toBeGreaterThanOrEqual(10);
    expect(report.questsValidated).toBeGreaterThanOrEqual(13);
    expect(report.notebookEntriesValidated).toBeGreaterThanOrEqual(10);
    expect(report.achievementsValidated).toBeGreaterThanOrEqual(10);
    expect(report.mapsValidated).toBeGreaterThanOrEqual(17);
    expect(report.portalsChecked).toBeGreaterThanOrEqual(32);
    expect(report.npcsValidated).toBeGreaterThanOrEqual(18);
  });
});
