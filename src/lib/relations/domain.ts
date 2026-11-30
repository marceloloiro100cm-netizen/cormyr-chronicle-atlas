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

export type DirectedAttitude = {
  source: RelationsEntityRef;
  target: RelationsEntityRef;
  disposition: Disposition;
  reason: string;
};

// Absence of a record is distinct from a neutral (0) disposition.
export type KnownAttitude = DirectedAttitude | null;

export type TieType =
  'alliance' | 'treaty' | 'vassalage' | 'truce' | 'trade_contract' |
  'embargo' | 'rivalry' | 'patronage' | 'political_marriage' | 'protection';

export type TieStatus =
  'proposed' | 'active' | 'suspended' | 'fulfilled' |
  'broken' | 'expired' | 'rejected';

export type ObligationType = 'minor_favor' | 'major_favor' | 'debt' | 'promise';
export type ObligationStatus = 'open' | 'fulfilled' | 'forgiven' | 'broken' | 'cancelled';

export type EvidenceStatus = 'rumor' | 'alleged' | 'verified' | 'disputed' | 'revoked';
export type EvidenceModule = 'manual' | 'mail' | 'espionage' | 'newspaper' | 'temporal' | 'house';

const ENTITY_KINDS = new Set<RelationsEntityKind>([
  'house', 'merchant', 'npc', 'faction', 'crown_institution',
]);

export function validEntityRef(value: unknown): value is RelationsEntityRef {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const ref = value as Record<string, unknown>;
  return typeof ref['kind'] === 'string' &&
    ENTITY_KINDS.has(ref['kind'] as RelationsEntityKind) &&
    typeof ref['id'] === 'string' && ref['id'].trim().length > 0 &&
    ref['id'] !== '.' && ref['id'] !== '..' &&
    ref['id'].length <= 128 && !/[\/\u0000-\u001f\u007f]/.test(ref['id']);
}

export function entityKey(value: RelationsEntityRef): string {
  if (!validEntityRef(value)) throw new Error('invalid_entity_ref');
  return JSON.stringify([value.kind, value.id]);
}

/** A->B and B->A are intentionally different, even for allied Houses. */
export function directedRelationKey(
  source: RelationsEntityRef,
  target: RelationsEntityRef,
): string {
  if (!validEntityRef(source) || !validEntityRef(target))
    throw new Error('invalid_entity_ref');
  if (entityKey(source) === entityKey(target))
    throw new Error('self_relation_not_allowed');
  // This key is an in-memory identity only; Firestore IDs should use a digest.
  return JSON.stringify([entityKey(source), entityKey(target)]);
}

export function isDisposition(value: unknown): value is Disposition {
  return typeof value === 'number' && Number.isInteger(value) &&
    value >= -3 && value <= 3;
}

export function dispositionLabel(value: Disposition | null): string {
  return value === null ? 'Não estabelecida' : DISPOSITION_LABELS[value];
}

export function validateAttitudeDraft(value: DirectedAttitude): DirectedAttitude {
  directedRelationKey(value.source, value.target);
  if (!isDisposition(value.disposition)) throw new Error('invalid_disposition');
  if (typeof value.reason !== 'string' ||
      value.reason.trim().length < 10 ||
      new TextEncoder().encode(value.reason.trim()).byteLength > 2000)
    throw new Error('invalid_relation_reason');
  return {
    ...value,
    source: {...value.source},
    target: {...value.target},
    reason: value.reason.trim(),
  };
}

/**
 * A consequence cannot create a relation silently: the narrator must
 * explicitly establish a disposition before applying a delta.
 */
export function applyDispositionDelta(
  current: Disposition | null,
  delta: number,
): Disposition {
  if (current === null) throw new Error('unknown_relation_needs_approval');
  if (!isDisposition(current) || !Number.isInteger(delta) ||
      delta === 0 || Math.abs(delta) > 2)
    throw new Error('invalid_disposition_delta');
  return Math.max(-3, Math.min(3, current + delta)) as Disposition;
}

const TIE_TRANSITIONS: Record<TieStatus, readonly TieStatus[]> = {
  proposed: ['active', 'rejected'],
  active: ['suspended', 'fulfilled', 'broken', 'expired'],
  suspended: ['active', 'broken', 'expired'],
  fulfilled: [],
  broken: [],
  expired: [],
  rejected: [],
};

const OBLIGATION_TRANSITIONS: Record<ObligationStatus, readonly ObligationStatus[]> = {
  open: ['fulfilled', 'forgiven', 'broken', 'cancelled'],
  fulfilled: [],
  forgiven: [],
  broken: [],
  cancelled: [],
};

export function canTransitionTie(from: TieStatus, to: TieStatus): boolean {
  return (TIE_TRANSITIONS[from] ?? []).includes(to);
}

export function canTransitionObligation(
  from: ObligationStatus,
  to: ObligationStatus,
): boolean {
  return (OBLIGATION_TRANSITIONS[from] ?? []).includes(to);
}

export type RelationsActor = {
  role: string | null;
  admin: boolean;
  active: boolean;
  requirePasswordChange: boolean;
};

/**
 * Pure invariant only. The server MUST obtain these fields from the current
 * authorized account, never from a request body or stale browser state.
 */
export function narratorRelationsAllowed(actor: RelationsActor): boolean {
  return actor.role === 'narrador' &&
    actor.admin === true &&
    actor.active === true &&
    actor.requirePasswordChange === false;
}
