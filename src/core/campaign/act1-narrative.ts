import { computeNeighborhoodReputation } from '@core/social/gossip-network';
import type { GameState } from '@schemas/save';

export type PrologueStance = 'humored' | 'pragmatic' | 'anxious';
export type Act1ClimaxChoice = 'take_responsibility' | 'ask_autonomy_help' | 'defensive';
export type Act1EvaluationTier = 'destaque' | 'aprovado' | 'ressalvas';

export interface PrologueOutcome {
  stance: PrologueStance;
  flagKey: string;
  moodDelta: number;
  staminaDelta: number;
  rhythmDelta: number;
  toastPtBr: string;
}

export interface Act1ClimaxOutcome {
  choice: Act1ClimaxChoice;
  moodDelta: number;
  luciaTrustDelta: number;
  probationDelta: number;
  luciaReplyPtBr: string;
  terezaNotePtBr: string;
  toastPtBr: string;
}

export interface Act1Milestone {
  id: string;
  titlePtBr: string;
  detailPtBr: string;
  done: boolean;
  active: boolean;
}

export interface Act1EvaluationReport {
  tier: Act1EvaluationTier;
  titlePtBr: string;
  subtitlePtBr: string;
  silvioVerdictPtBr: string;
  luciaVerdictPtBr: string;
  stormHookPtBr: string;
  act2PreviewPtBr: string;
  bonusScore: number;
  bonusMoney: number;
  metrics: {
    probationScore: number;
    visitsCompleted: number;
    yardsCleared: number;
    householdsCovered: number;
    totalHouseholds: number;
    roundsCompleted: number;
    avgTrust: number;
    avgAdherence: number;
    nairFollowupDone: boolean;
  };
}

export interface ZoneAccessCheck {
  allowed: boolean;
  requiredAct: number;
  reasonPtBr: string;
}

export function resolvePrologueStance(stance: PrologueStance): PrologueOutcome {
  if (stance === 'humored') {
    return {
      stance,
      flagKey: 'prologue_stance_humored',
      moodDelta: 6,
      staminaDelta: 0,
      rhythmDelta: 0.1,
      toastPtBr: 'Café passado e bom humor ativado! Desça até a UBS Jardim Esperança.',
    };
  }
  if (stance === 'pragmatic') {
    return {
      stance,
      flagKey: 'prologue_stance_pragmatic',
      moodDelta: 2,
      staminaDelta: 5,
      rhythmDelta: 0.15,
      toastPtBr: 'Foco nos boletos e no probatório! Siga para a UBS Jardim Esperança.',
    };
  }
  return {
    stance,
    flagKey: 'prologue_stance_anxious',
    moodDelta: -2,
    staminaDelta: 0,
    rhythmDelta: 0.2,
    toastPtBr: 'Tablet conferido duas vezes! Corra para a UBS antes que a Lúcia dê falta.',
  };
}

export function shouldTriggerAct1Climax(state: GameState): boolean {
  return (
    state.clock.day >= 8 &&
    state.clock.day <= 16 &&
    !state.flags.act1_nair_upa_resolved &&
    !state.flags.act1_completed
  );
}

export function resolveAct1ClimaxChoice(choice: Act1ClimaxChoice): Act1ClimaxOutcome {
  if (choice === 'take_responsibility') {
    return {
      choice,
      moodDelta: -4,
      luciaTrustDelta: 1,
      probationDelta: 45,
      luciaReplyPtBr:
        'Eu precisava ouvir você enxergar isso, Alex. Não quero culpa paralisante — quero presença de verdade. Dona Nair já recebeu alta e voltou pra Casa 14. Vai lá sem pressa e sem cobrar protocolo.',
      terezaNotePtBr:
        'Dona Tereza encosta no batente e pisca pra você: “Todo ACS bom aprende esse susto uma vez, garoto. Passa lá na Casa 14 — leva ouvido aberto, não só o tablet.”',
      toastPtBr: 'Clímax do Ato I: retorno prioritário à Casa 14 (Dona Nair) liberado!',
    };
  }
  if (choice === 'ask_autonomy_help') {
    return {
      choice,
      moodDelta: 2,
      luciaTrustDelta: 1,
      probationDelta: 55,
      luciaReplyPtBr:
        'Pergunta de quem está virando agente de verdade! Dona Nair não tem medo do remédio — ela tem medo de a filha tirar a autonomia dela. Volta na Casa 14 e mostra que cuidar da pressão é o que mantém ela dona da própria casa.',
      terezaNotePtBr:
        'Dona Tereza sorri de canto: “É isso aí, Alex. Quando a pessoa sente que o posto não tá ali pra mandar nela, ela abre a porta inteira.”',
      toastPtBr: 'Clímax do Ato I: retorno prioritário à Casa 14 (Dona Nair) liberado!',
    };
  }
  return {
    choice,
    moodDelta: -10,
    luciaTrustDelta: 0,
    probationDelta: 20,
    luciaReplyPtBr:
      'Não me vem com desculpa de meta, Alex! Meta é papel; quem subiu de ambulância de madrugada foi uma senhora de 71 anos da SUA rua. Respira fundo, engole o orgulho e vai visitar a Dona Nair na Casa 14.',
    terezaNotePtBr:
      'Dona Tereza te alcança no corredor: “A Lúcia fala duro porque ela segura esse posto no peito, filho. Passa na Casa 14 hoje — a Dona Nair já voltou pra casa.”',
    toastPtBr: 'Clímax do Ato I: retorno prioritário à Casa 14 (Dona Nair) liberado!',
  };
}

export function canConcludeAct1(state: GameState): boolean {
  return !state.flags.act1_completed && state.clock.day >= 16;
}

export function getAct1Milestones(state: GameState, totalHouseholds: number): Act1Milestone[] {
  const prologueDone = Boolean(state.flags.prologue_seen);
  const ubsVisited = state.campaign.visitedZones.includes('ubs-jardim-esperanca');
  const householdsCovered = Object.values(state.households).filter((h) => h.lastVisitDay > 0).length;
  const climaxResolved = Boolean(state.flags.act1_nair_upa_resolved);
  const nairReconciled = Boolean(state.flags.act1_nair_reconciled);
  const act1Done = Boolean(state.flags.act1_completed);

  const m1Done = prologueDone && ubsVisited;
  const m2Done = householdsCovered >= Math.min(4, totalHouseholds);
  const m3Done = climaxResolved && nairReconciled;
  const m4Done = act1Done;

  return [
    {
      id: 'm-act1-prologue',
      titlePtBr: '1. O Concurso Errado & Chegada à UBS',
      detailPtBr: m1Done
        ? 'Você assumiu o colete da Microárea 04 e se apresentou na UBS Jardim Esperança.'
        : 'Apresente-se na UBS Jardim Esperança para iniciar seu primeiro expediente.',
      done: m1Done,
      active: !m1Done,
    },
    {
      id: 'm-act1-microarea',
      titlePtBr: `2. Conquistar o Jardim Esperança (${householdsCovered}/${totalHouseholds} casas)`,
      detailPtBr:
        householdsCovered >= totalHouseholds
          ? 'Você já visitou todas as 12 famílias entre Rua das Acácias, Travessa do Ipê e Rua São Bento!'
          : 'Explore a Rua das Acácias, a Travessa do Ipê (ao sul) e a Rua São Bento (a leste da Praça) batendo palmas nos portões.',
      done: m2Done,
      active: m1Done && !m2Done,
    },
    {
      id: 'm-act1-climax',
      titlePtBr: '3. Alerta na UPA — O Susto da Dona Nair (Dia 8+)',
      detailPtBr: m3Done
        ? 'Você enfrentou a bronca da Enfermeira Lúcia e retomou o cuidado humano com a Dona Nair.'
        : climaxResolved
          ? 'Dona Nair voltou da UPA! Faça o retorno prioritário na Rua das Acácias, 14.'
          : 'A partir do Dia 8, um imprevisto com a Dona Nair vai testar o que significa ser ACS.',
      done: m3Done,
      active: m1Done && state.clock.day >= 8 && !m3Done,
    },
    {
      id: 'm-act1-closing',
      titlePtBr: '4. Tempestade & 1ª Avaliação do Probatório (Dia 16)',
      detailPtBr: m4Done
        ? 'Ato I concluído! Alto da Vista e Avenida Brasilinha liberados para o Ato II.'
        : state.clock.day >= 16
          ? 'Chegou o Dia 16! Conclua a 1ª Avaliação do Probatório aqui no Tablet, na UBS ou ao encerrar o dia.'
          : `Faltam ${Math.max(0, 16 - state.clock.day)} dia(s) para a 1ª Avaliação do Estágio Probatório no Dia 16.`,
      done: m4Done,
      active: !m4Done && state.clock.day >= 16,
    },
  ];
}

export function evaluateAct1Probation(state: GameState, totalHouseholds: number): Act1EvaluationReport {
  const rep = computeNeighborhoodReputation(state.npcs);
  const householdsCovered = Object.values(state.households).filter((h) => h.lastVisitDay > 0).length;
  const score = state.daily.probationScore;
  const nairFollowupDone = Boolean(state.flags.act1_nair_reconciled);

  let tier: Act1EvaluationTier;
  let titlePtBr: string;
  let subtitlePtBr: string;
  let silvioVerdictPtBr: string;
  let luciaVerdictPtBr: string;
  let bonusScore: number;
  let bonusMoney: number;

  if (score >= 420 && householdsCovered >= 6 && rep.avgTrust >= 2.0) {
    tier = 'destaque';
    titlePtBr = 'Ato I Concluído — Destaque da Microárea 04';
    subtitlePtBr = '1ª Avaliação do Estágio Probatório • Aprovação com Louvor';
    silvioVerdictPtBr =
      'Sílvio fecha a planilha impressionado: “Para quem errou o código do edital, Alex, seus números fecharam acima da meta municipal. A Secretaria aprovou gratificação no seu ciclo!”';
    luciaVerdictPtBr =
      'Enfermeira Lúcia sorri com orgulho contido: “Mais importante que a planilha: as famílias das Acácias, da Travessa do Ipê e da São Bento já te chamam pelo nome. Você virou gente do bairro.”';
    bonusScore = 150;
    bonusMoney = 150;
  } else if (score >= 180 || householdsCovered >= 3) {
    tier = 'aprovado';
    titlePtBr = 'Ato I Concluído — Aprovado no 1º Ciclo Probatório';
    subtitlePtBr = '1ª Avaliação do Estágio Probatório • Evolução Sólida';
    silvioVerdictPtBr =
      'Sílvio ajusta os óculos sobre o relatório: “Você entregou o básico das metas sem estourar o prazo, Alex. No próximo mês quero ver esse giro da microárea ainda mais redondo.”';
    luciaVerdictPtBr =
      'Enfermeira Lúcia apoia a prancheta na mesa: “Você tropeçou no começo, mas aprendeu a escutar antes de sacar o tablet. Segura esse ritmo que o Outono vai exigir jogo de cintura.”';
    bonusScore = 100;
    bonusMoney = 80;
  } else {
    tier = 'ressalvas';
    titlePtBr = 'Ato I Concluído — Aprovado com Ressalvas';
    subtitlePtBr = '1ª Avaliação do Estágio Probatório • Alerta da Coordenação';
    silvioVerdictPtBr =
      'Sílvio franze a testa ao carimbar a folha: “A cobertura da microárea ficou abaixo do esperado este mês, Alex. Vou manter seu estágio ativo por recomendação da Lúcia, mas o Outono não perdoa.”';
    luciaVerdictPtBr =
      'Enfermeira Lúcia segura firme no seu ombro: “Eu segurei a bronca com o Sílvio porque sei que você tem coração pro território. No Ato II, planeja sua rota de manhã e sincroniza as fichas!”';
    bonusScore = 60;
    bonusMoney = 40;
  }

  return {
    tier,
    titlePtBr,
    subtitlePtBr,
    silvioVerdictPtBr,
    luciaVerdictPtBr,
    stormHookPtBr:
      'Lá fora, a tempestade de fim de verão cai pesada sobre Serra Clara — chegam notícias pelo rádio de que a parte baixa da Vila do Córrego começou a alagar.',
    act2PreviewPtBr:
      'ATO II DESBLOQUEADO — Outono Seco (“Entre a Meta e a Gente”): Escadaria do Alto da Vista e Avenida Brasilinha (Comércios & Campus da Faculdade) agora estão abertas!',
    bonusScore,
    bonusMoney,
    metrics: {
      probationScore: score,
      visitsCompleted: state.campaign.totalVisitsCompleted,
      yardsCleared: state.campaign.totalYardsCleared,
      householdsCovered,
      totalHouseholds,
      roundsCompleted: state.campaign.microareaRoundsCompleted,
      avgTrust: rep.avgTrust,
      avgAdherence: rep.avgAdherence,
      nairFollowupDone,
    },
  };
}

export function getZoneUnlockStatus(zoneId: string, state: GameState): ZoneAccessCheck {
  const act = state.campaign.currentAct;
  const act1Done = Boolean(state.flags.act1_completed);

  if (zoneId === 'alto-da-vista' || zoneId === 'av-brasilinha') {
    if (act >= 2 || act1Done) {
      return { allowed: true, requiredAct: 2, reasonPtBr: '' };
    }
    return {
      allowed: false,
      requiredAct: 2,
      reasonPtBr:
        'Acesso liberado no Ato II (Outono Seco)! Conclua a 1ª Avaliação do Probatório no Dia 16 para expandir sua rota.',
    };
  }

  if (zoneId === 'vila-do-corrego') {
    if (act >= 3) {
      return { allowed: true, requiredAct: 3, reasonPtBr: '' };
    }
    return {
      allowed: false,
      requiredAct: 3,
      reasonPtBr:
        'A Vila do Córrego entra na sua rota no Ato III (Inverno de Alerta, Dia 33), após a cheia do córrego.',
    };
  }

  if (zoneId === 'parque-das-flores') {
    if (act >= 4) {
      return { allowed: true, requiredAct: 4, reasonPtBr: '' };
    }
    return {
      allowed: false,
      requiredAct: 4,
      reasonPtBr:
        'O Conjunto Parque das Flores é desbloqueado no Ato IV (Primavera dos Mutirões, Dia 49).',
    };
  }

  return { allowed: true, requiredAct: 1, reasonPtBr: '' };
}
