import type { GameSimulation } from '@core/simulation';
import type { ContentRegistry } from '@game/content-registry';
import type { HouseholdData } from '@schemas/household';
import { fieldIcon, streetPrint } from './field-icons';

export type TabletPage = 'visits' | 'route' | 'missions';

export function tabletFrame(sim: GameSimulation, page: TabletPage, body: string): string {
  const { player, clock } = sim.getState();
  const round = sim.getMicroareaRoundProgress();
  const battery = Math.round(player.tabletBattery);
  const tabs = ([['visits', 'Visitas'], ['route', 'Rota'], ['missions', 'Missões']] as const)
    .map(([id, label]) => `<button type="button" data-page="${id}" aria-pressed="${id === page}" data-testid="tablet-${id}-btn">${fieldIcon(id)}${label}</button>`).join('');
  return `<section class="field-tablet" data-testid="tablet-modal" role="dialog" aria-label="Tablet e-SUS">
    <header class="device-head"><div class="device-brand"><span class="device-mark">${fieldIcon('visits')}</span><div><small>TABLET DE CAMPO</small><h2>e-SUS</h2></div></div>
    <div class="device-status"><span aria-label="Bateria ${battery}%"><i class="battery"><i style="width:${battery}%"></i></i> ${battery}%</span>
    <button class="device-exit" data-testid="modal-close" aria-label="Fechar Tablet [Esc]" title="Fechar [Esc]">×</button></div></header>
    <nav class="device-tabs" aria-label="Seções do Tablet">${tabs}</nav>
    <div class="device-screen">${body}</div>
    <footer class="device-foot"><span>MICROÁREA <b>04</b> · Giro <b data-testid="tablet-round-progress">${round.completedCount}/${round.totalCount}</b></span><span>Dia ${clock.day} · ${round.roundsCompleted} ${round.roundsCompleted === 1 ? 'volta concluída' : 'voltas concluídas'}</span></footer></section>`;
}

export function visitScreen(sim: GameSimulation, registry: ContentRegistry, selected: HouseholdData, nearbyAction: string | null): string {
  const state = sim.getState();
  const round = sim.getMicroareaRoundProgress();
  const list = registry.households.map(h => {
    const npc = registry.npcsById[h.primaryNpcId];
    if (!npc) return '';
    const rt = state.households[h.id];
    const elig = sim.getHouseholdVisitEligibility(h.id);
    const onCooldown = !elig.allowed;
    const urgent = !rt?.visitedToday && !onCooldown && h.urgent;
    const done = onCooldown || (rt?.visitedToday && rt.yardInspectedToday && rt.chartAuditedToday);
    let status = h.priorityLabelPtBr;
    if (!elig.allowed) {
      status = elig.reason === 'microarea_round_incomplete'
        ? `Visitada · complete a volta (${round.completedCount}/${round.totalCount})`
        : `Em dia · retorno Dia ${elig.nextAvailableDay}`;
    } else if (done) {
      status = rt?.pendingSync ? 'A sincronizar na UBS' : 'Acompanhamento concluído';
    } else if (rt?.visitedToday) {
      status = 'Acompanhamento em aberto';
    }
    return `<button class="resident-row" aria-pressed="${selected.id === h.id}" data-resident="${h.id}" data-testid="tablet-house-${h.id}">
      <strong>${npc.name}</strong><span>${h.address}</span>
      <small class="${urgent ? 'urgent' : done ? 'complete' : ''}">${urgent ? fieldIcon('alert') : done ? fieldIcon('check') : ''}${status}</small></button>`;
  }).join('');
  const rt = state.households[selected.id];
  const elig = sim.getHouseholdVisitEligibility(selected.id);
  const npc = registry.npcsById[selected.primaryNpcId];
  if (!npc) return '<p>Morador indisponível.</p>';
  const visitDone = Boolean(rt?.visitedToday || !elig.allowed);
  const visitHint = !elig.allowed
    ? elig.messagePtBr
    : rt?.invitedToday
      ? 'Convite aceito — entre e converse com o morador.'
      : 'Bata palmas no portão e conquiste a confiança para entrar.';
  const tasks = [
    ['house', 'Visita mensal', visitDone, visitHint],
    ['yard', 'Quintal', Boolean(rt?.yardInspectedToday || !elig.allowed), rt?.yardClearedPerfectly ? 'Vistoria completa · 100%' : 'Verifique os pontos do quintal.'],
    ['chart', 'Prontuário', Boolean(rt?.chartAuditedToday || !elig.allowed), 'Confira as pistas na ficha da casa.'],
  ] as const;
  const next = tasks.findIndex(task => !task[2]);
  const pendingCount = Object.values(state.households).filter(h => h.pendingSync).length;
  const inClinic = state.player.zoneId === 'ubs-jardim-esperanca';
  const cooldownNote = !elig.allowed
    ? `<p class="sync-note" data-testid="tablet-visit-cooldown">${elig.messagePtBr}</p>`
    : '';
  return `<div class="visit-layout"><aside class="visit-index"><h3>Giro da microárea <span>${round.completedCount}/${round.totalCount}</span></h3>${list}</aside>
    <article class="resident-sheet"><header class="resident-hero">${streetPrint}
      <img src="/assets/portraits/${npc.appearance.portraitKey}.png" alt="" />
      <div><small>FICHA DOMICILIAR</small><h3>${npc.name}</h3><p>${selected.address}</p></div></header>
      <div class="resident-body"><p class="visit-reason">${selected.priorityLabelPtBr}</p>
      ${cooldownNote}
      <ul class="visit-checklist">${tasks.map(([icon,label,done,hint],i) => `<li class="${done ? 'complete' : i===next ? 'next' : ''}">
        ${fieldIcon(icon)}<div><strong>${label}</strong><small>${done ? (icon === 'yard' && rt?.yardClearedPerfectly ? hint : !elig.allowed && icon === 'house' ? `Visitada no Dia ${elig.lastVisitDay} · retorno Dia ${elig.nextAvailableDay}` : 'Concluído') : hint}</small></div>
        ${done ? fieldIcon('check') : i === next ? '<b>A seguir</b>' : ''}</li>`).join('')}</ul>
      <div class="visit-tools">${nearbyAction && elig.allowed ? `<button class="field-action" data-household-interact>${fieldIcon('arrow')} ${nearbyAction}</button>` : ''}
      <button class="${nearbyAction && elig.allowed ? 'sync-action' : 'field-action'}" data-plan-resident>${fieldIcon('route')} Planejar rota</button>
      <button class="sync-action" data-testid="tablet-sync-btn" ${inClinic ? '' : 'disabled'}>${fieldIcon('sync')} Sincronizar (${pendingCount})</button></div>
      <small class="sync-note">${inClinic ? 'Conexão da UBS disponível' : 'Sincronização disponível na UBS'} · ${rt?.pendingSync ? 'Envio pendente' : rt?.syncedToday ? 'Ficha sincronizada' : 'Sem envio pendente'}</small>
      </div></article></div>`;
}
