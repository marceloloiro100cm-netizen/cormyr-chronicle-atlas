/**
 * Teia de Relações — regras puras, sem Firebase e sem alterações na campanha.
 *
 * V1 is narrator-only. Role checks here are domain invariants for testing;
 * authorization MUST be repeated against live Firebase access on the server.
 */
export type RelationsEntityKind =
  'house' | 'merchant' | 'npc' | 'faction' | 'crown_institution';

export type RelationsEntityRef = {
  kind: RelationsEntityKind;
  id: string;
};

export type Disposition = -3 | -2 | -1 | 0 | 1 | 2 | 3;

export const DISPOSITION_LABELS: Record<Disposition, string> = {
  [-3]: 'Inimigo',
  [-2]: 'Hostil',
  [-1]: 'Desconfiado',
  [0]: 'Neutro',
  [1]: 'Favorável',
  [2]: 'Aliado',
  [3]: 'Devotado',
};
