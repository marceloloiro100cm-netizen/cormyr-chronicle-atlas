/**
 * Economia de ações nas Missivas (4/12/2026).
 *
 * Quando o interruptor do Narrador está ligado (campaignCloudRuntime/{snapshot}
 * com `missiveActionEconomyEnabled: true`), toda missiva ou resposta enviada
 * (não rascunho) precisa de uma marcação: Prioridade Alta, Prioridade Baixa ou
 * Ignorado. Desligado, o comportamento das Missivas é o de sempre.
 */
export const ACTION_PRIORITIES = Object.freeze(['alta', 'baixa', 'ignorado']);

export const ACTION_PRIORITY_LABELS = Object.freeze({
  alta: 'Prioridade Alta',
  baixa: 'Prioridade Baixa',
  ignorado: 'Ignorado',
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
