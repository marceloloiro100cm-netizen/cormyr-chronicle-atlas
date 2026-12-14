/**
 * Economia de ações nas Missivas (4/12/2026).
 *
 * Quando o interruptor do Narrador está ligado (campaignCloudRuntime/{snapshot}
 * com `missiveActionEconomyEnabled: true`), toda missiva ou resposta enviada
 * (não rascunho) precisa de uma marcação: Prioridade, Prioridade ou
 * Ignorado. Desligado, o comportamento das Missivas é o de sempre.
 */
export const ACTION_PRIORITIES = Object.freeze(['alta', 'baixa', 'ignorado']);

export const ACTION_PRIORITY_LABELS = Object.freeze({
  alta: 'Prioridade Alta',
  baixa: 'Prioridade Baixa',
  ignorado: 'Negligenciado',
});

/** Chave booleana do runtime; ausente ou diferente de true significa desligada. */
export const ACTION_ECONOMY_FLAG = 'missiveActionEconomyEnabled';

export function isActionPriority(value) {
  return typeof value === 'string' && ACTION_PRIORITIES.includes(value);
}

/**
 * Só o interruptor explícito liga a regra. Não usa o atalho de funções ligadas
 * (CORMYR_FIREBASE_ALL_CAMPAIGN_FUNCTIONS_ENABLED), que liberaria a regra em
 * produção sem o Narrador ter ligado nada.
 */
export function actionEconomyEnabled(live) {
  return Boolean(live) && typeof live === 'object' && !Array.isArray(live) &&
    live[ACTION_ECONOMY_FLAG] === true;
}

/** Legacy keys remain readable. Only these two choices appear in new forms. */
export const ACTION_PRIORITY_CHOICES=Object.freeze(['alta','ignorado']);
export const PRIORITY_LIMITS_KEY='missivePriorityLimits';
export const isPriorityLimit=v=>v===null||(Number.isSafeInteger(v)&&v>=0&&v<=100);
export function priorityLimits(live){
 const v=live?.[PRIORITY_LIMITS_KEY];
 return {'1':isPriorityLimit(v?.['1'])?v['1']:null,'2':isPriorityLimit(v?.['2'])?v['2']:null};
}
export const needsActionPriority=(enabled,role,recipientKind,draft=false)=>
 enabled===true&&role==='jogador'&&recipientKind==='narrator'&&!draft;
export const countsAsPriority=v=>v==='alta'||v==='baixa';
