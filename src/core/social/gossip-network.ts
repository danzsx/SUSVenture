import type { NpcData } from '@schemas/npc';
import type { GossipEntry, NpcRuntimeState } from '@schemas/save';

export interface GossipPropagationResult {
  affectedNpcIds: string[];
  entries: GossipEntry[];
}

/**
 * Rede Rádio Peão (SV-020):
 * Propaga repercussões positivas ou negativas de um morador para seus vizinhos/amigos ligados em socialLinks.
 */
export function propagateGossip(
  day: number,
  sourceNpc: NpcData,
  sentiment: 'positive' | 'negative',
  reasonPtBr: string,
  npcCatalog: readonly NpcData[],
  npcStates: Record<string, NpcRuntimeState>,
): GossipPropagationResult {
  const affectedNpcIds: string[] = [];
  const entries: GossipEntry[] = [];

  for (const link of sourceNpc.socialLinks) {
    const targetNpc = npcCatalog.find((n) => n.id === link.targetNpcId);
    if (!targetNpc) continue;

    const current = npcStates[targetNpc.id] ?? {
      trust: targetNpc.initialTrust,
      adherence: targetNpc.initialAdherence,
      talkedToday: false,
    };

    const sign = sentiment === 'positive' ? 1 : -1;
    const adherenceDelta = Math.round(sign * link.weight * 30);
    current.adherence = Math.max(0, Math.min(100, current.adherence + adherenceDelta));
    if (sentiment === 'positive' && link.weight >= 0.25 && current.trust < 5) {
      current.trust = Math.min(5, current.trust + 1);
    } else if (sentiment === 'negative' && link.weight >= 0.25 && current.trust > 0) {
      current.trust = Math.max(0, current.trust - 1);
    }
    npcStates[targetNpc.id] = current;
    affectedNpcIds.push(targetNpc.id);

    const verb = sentiment === 'positive' ? 'elogiou Alex para' : 'reclamou da visita para';
    entries.push({
      day,
      sourceNpcId: sourceNpc.id,
      targetNpcId: targetNpc.id,
      sentiment,
      textPtBr: `${sourceNpc.name} ${verb} ${targetNpc.name} (${reasonPtBr}).`,
    });
  }

  return { affectedNpcIds, entries };
}

export function computeNeighborhoodReputation(
  npcStates: Readonly<Record<string, NpcRuntimeState>>,
): { avgTrust: number; avgAdherence: number; labelPtBr: string } {
  const values = Object.values(npcStates);
  if (values.length === 0) {
    return { avgTrust: 1, avgAdherence: 50, labelPtBr: 'Novato na Microárea' };
  }
  const avgTrust = values.reduce((s, v) => s + v.trust, 0) / values.length;
  const avgAdherence = values.reduce((s, v) => s + v.adherence, 0) / values.length;

  let labelPtBr = 'Agente Conhecido';
  if (avgTrust >= 3.5 && avgAdherence >= 70) labelPtBr = 'Referência da Comunidade';
  else if (avgTrust >= 2.2) labelPtBr = 'Parceiro do Bairro';
  else if (avgTrust < 1.2) labelPtBr = 'Sob Desconfiança';

  return {
    avgTrust: Number(avgTrust.toFixed(1)),
    avgAdherence: Math.round(avgAdherence),
    labelPtBr,
  };
}
