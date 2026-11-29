import type { EconomyConfig, EquipmentItem } from '@schemas/economy';
import type { EconomyRuntimeState, PlayerState } from '@schemas/save';

export interface PaydayReport {
  day: number;
  salaryEarned: number;
  bonusEarned: number;
  billsTotal: number;
  netDelta: number;
  usedInstallment: boolean;
  messagePtBr: string;
}

export function createInitialEconomyState(): EconomyRuntimeState {
  return {
    ownedEquipment: [],
    collegeStanding: 65,
    studiedToday: false,
    installmentDebt: 0,
    lastPaydayProcessed: 0,
  };
}

export function isPayday(day: number, config: EconomyConfig): boolean {
  if (day < config.firstPaydayDay) return false;
  return (day - config.firstPaydayDay) % config.paydayIntervalDays === 0;
}

export function processPaydayCycle(
  day: number,
  playerMoney: number,
  probationScore: number,
  economy: EconomyRuntimeState,
  config: EconomyConfig,
): { nextMoney: number; nextEconomy: EconomyRuntimeState; report: PaydayReport | null } {
  if (!isPayday(day, config) || economy.lastPaydayProcessed === day) {
    return { nextMoney: playerMoney, nextEconomy: economy, report: null };
  }

  const bonusEarned = probationScore >= 250 ? config.campaignBonus : 0;
  const totalIncome = config.baseSalary + bonusEarned;
  const billsTotal = config.rentCost + config.tuitionCost + config.livingCost + economy.installmentDebt;

  let nextMoney = playerMoney + totalIncome - billsTotal;
  let installmentDebt = 0;
  let usedInstallment = false;

  // Fail-forward: se o saldo ficar negativo, parcela a diferença sem travar o jogador
  if (nextMoney < 50) {
    installmentDebt = Math.max(0, 50 - nextMoney);
    nextMoney = 50;
    usedInstallment = true;
  }

  const nextEconomy: EconomyRuntimeState = {
    ...economy,
    installmentDebt,
    lastPaydayProcessed: day,
  };

  const netDelta = nextMoney - playerMoney;
  const report: PaydayReport = {
    day,
    salaryEarned: config.baseSalary,
    bonusEarned,
    billsTotal,
    netDelta,
    usedInstallment,
    messagePtBr: usedInstallment
      ? `5º dia útil! Salário R$ ${totalIncome} creditado, contas pagas com parcelamento amigável (R$ ${installmentDebt} para o próximo ciclo).`
      : `5º dia útil! Salário R$ ${totalIncome} recebido e contas (aluguel + faculdade + mercado) quitadas! Saldo: R$ ${nextMoney}.`,
  };

  return { nextMoney, nextEconomy, report };
}

export function hasEquipmentEffect(
  economy: EconomyRuntimeState,
  config: EconomyConfig,
  effect: EquipmentItem['effect'],
): boolean {
  return economy.ownedEquipment.some((id) => {
    const item = config.equipment.find((e) => e.id === id);
    return item?.effect === effect;
  });
}

export function applyStudySession(
  player: PlayerState,
  economy: EconomyRuntimeState,
  config: EconomyConfig,
  pillar: keyof PlayerState['attributes'],
): { ok: boolean; messagePtBr: string; nextPlayer: PlayerState; nextEconomy: EconomyRuntimeState } {
  if (economy.studiedToday) {
    return {
      ok: false,
      messagePtBr: 'Você já estudou para a faculdade hoje! Descanse para consolidar.',
      nextPlayer: player,
      nextEconomy: economy,
    };
  }
  if (player.stamina < 12) {
    return {
      ok: false,
      messagePtBr: 'Sem Fôlego suficiente para estudar (precisa de 12). Tome um café ou durma!',
      nextPlayer: player,
      nextEconomy: economy,
    };
  }

  const hasDeskBoost = hasEquipmentEffect(economy, config, 'study_xp_boost');
  const gainStanding = hasDeskBoost ? 14 : 9;
  const nextAttrVal = Math.min(10, player.attributes[pillar] + 1);

  const pillarLabels: Record<keyof PlayerState['attributes'], string> = {
    clinicalEye: 'Olho Clínico',
    socialFlow: 'Jogo de Cintura',
    streetStamina: 'Fôlego de Rua',
    organization: 'Organização',
  };

  const nextPlayer: PlayerState = {
    ...player,
    stamina: Math.max(0, player.stamina - 12),
    mood: Math.min(100, player.mood + 4),
    attributes: {
      ...player.attributes,
      [pillar]: nextAttrVal,
    },
  };

  const nextEconomy: EconomyRuntimeState = {
    ...economy,
    studiedToday: true,
    collegeStanding: Math.min(100, economy.collegeStanding + gainStanding),
  };

  return {
    ok: true,
    messagePtBr: `Sessão de estudo concluída! ${pillarLabels[pillar]} Nv.${nextAttrVal} • Faculdade ${nextEconomy.collegeStanding}%.`,
    nextPlayer,
    nextEconomy,
  };
}
