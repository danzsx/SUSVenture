import type { CampaignEndingId, GameState } from '@schemas/save';
import { computeNeighborhoodReputation } from '../social/gossip-network';

export interface CosmeticItem {
  id: string;
  namePtBr: string;
  unlockHintPtBr: string;
}

export const COSMETIC_CATALOG: readonly CosmeticItem[] = [
  {
    id: 'colete-retro',
    namePtBr: 'Colete ACS Retrô 1998',
    unlockHintPtBr: 'Alcance Rank B+ no Modo Arcade',
  },
  {
    id: 'bone-praca',
    namePtBr: 'Boné da Praça das Mangueiras',
    unlockHintPtBr: 'Alcance Rank A+ no Modo Arcade',
  },
  {
    id: 'mochila-estampada',
    namePtBr: 'Mochila Floral da Horta',
    unlockHintPtBr: 'Evolua a Horta Comunitária até o Estágio 2 ou complete 2 runs Arcade',
  },
  {
    id: 'cracha-dourado',
    namePtBr: 'Crachá Dourado da Microárea 04',
    unlockHintPtBr: 'Alcance Rank S/S+ no Modo Arcade ou Final Ouro Comunitário',
  },
];

export interface CampaignEndingReport {
  endingId: Exclude<CampaignEndingId, 'none'>;
  titlePtBr: string;
  subtitlePtBr: string;
  epiloguePtBr: string;
  pillars: {
    communityTrustAvg: number;
    communityAdherenceAvg: number;
    dengueRiskLevel: number;
    hortaStage: number;
    probationScore: number;
    collegeStanding: number;
  };
}

export function evaluateCampaignEnding(state: GameState): CampaignEndingReport {
  const rep = computeNeighborhoodReputation(state.npcs);
  const pillars = {
    communityTrustAvg: rep.avgTrust,
    communityAdherenceAvg: rep.avgAdherence,
    dengueRiskLevel: state.campaign.dengueRiskLevel,
    hortaStage: state.campaign.hortaStage,
    probationScore: state.daily.probationScore,
    collegeStanding: state.economy.collegeStanding,
  };

  let score = 0;
  if (rep.avgTrust >= 2.2) score += 1;
  if (state.campaign.hortaStage >= 2 && state.campaign.dengueRiskLevel <= 55) score += 1;
  if (state.daily.probationScore >= 750) score += 1;
  if (state.economy.collegeStanding >= 65) score += 1;

  if (score >= 4 && state.campaign.hortaStage >= 3) {
    return {
      endingId: 'ouro_comunitario',
      titlePtBr: 'Final I — Raízes da Microárea 04 (Ouro Comunitário)',
      subtitlePtBr: 'Aprovado com louvor no Estágio Probatório • Feira da Primavera',
      epiloguePtBr:
        'Aquele concurso confundido na madrugada virou casa de verdade. Na Feira de Saúde da Primavera, Dona Nair trouxe bolo de fubá, Seu Valdir consertou a irrigação da Horta Comunitária florida, Jéssica puxou a transmissão certa pro bairro e Lúcia assinou a efetivação de Alex com um raro sorriso orgulhoso. A faculdade segue firme — agora com propósito.',
      pillars,
    };
  }

  if (score >= 2) {
    return {
      endingId: 'equilibrio_serra_clara',
      titlePtBr: 'Final II — Agente de Serra Clara (Efetivação Sólida)',
      subtitlePtBr: 'Aprovado no Estágio Probatório • Vínculos Construídos',
      epiloguePtBr:
        'Nem todo problema do SUS se resolve em um ano — ainda faltam exames e a fila aperta em dia de chuva. Mesmo assim, Alex atravessou o surto, segurou as contas, avançou na faculdade com Marina e virou rosto conhecido do Jardim Esperança ao Parque das Flores. A efetivação está garantida.',
      pillars,
    };
  }

  return {
    endingId: 'sobrevivencia_probatorio',
    titlePtBr: 'Final III — Sobrevivente do Probatório',
    subtitlePtBr: 'Aprovação no Limite • Novo Ano pela Frente',
    epiloguePtBr:
      'Foi no sufoco entre metas, sol forte e boletos, mas Alex cruzou o primeiro ano na Microárea 04. Sílvio deixou ressalvas na planilha e Lúcia lembrou que ainda há muito quintal e conversa pendente — mas o modo livre está aberto para continuar transformando Serra Clara no seu ritmo.',
    pillars,
  };
}
