import {describe, expect, it} from 'vitest';
import {
  applyDispositionDelta,
  canTransitionObligation,
  canTransitionTie,
  directedRelationKey,
  dispositionLabel,
  narratorRelationsAllowed,
  validEntityRef,
  validateAttitudeDraft,
  type RelationsEntityRef,
} from './domain';

const ashkar: RelationsEntityRef = {kind: 'house', id: 'ashkar-id'};
const other: RelationsEntityRef = {kind: 'house', id: 'other-id'};

describe('Teia de Relações — regras puras', () => {
  it('keeps unknown separate from an established neutral attitude', () => {
    expect(dispositionLabel(null)).toBe('Não estabelecida');
    expect(dispositionLabel(0)).toBe('Neutro');
  });

  it('never implies reciprocal disposition', () => {
    expect(directedRelationKey(ashkar, other))
      .not.toBe(directedRelationKey(other, ashkar));
    expect(() => directedRelationKey(ashkar, ashkar))
      .toThrow('self_relation_not_allowed');
  });

  it('rejects invalid entity references', () => {
    expect(validEntityRef(ashkar)).toBe(true);
    expect(validEntityRef({kind: 'house', id: '../house'})).toBe(false);
    expect(validEntityRef({kind: 'unknown', id: 'x'})).toBe(false);
    expect(validEntityRef({kind: 'npc', id: ''})).toBe(false);
    expect(validEntityRef({kind: 'npc', id: '.'})).toBe(false);
    expect(validEntityRef({kind: 'npc', id: '..'})).toBe(false);
    expect(validEntityRef({kind: 'npc', id: 'bad'+String.fromCharCode(127)})).toBe(false);
  });

  it('requires a meaningful explanation and a score between -3 and +3', () => {
    const good = {
      source: ashkar, target: other,
      disposition: 2 as const,
      reason: 'Tratado ratificado pelo Narrador.',
    };
    expect(validateAttitudeDraft(good).reason)
      .toBe('Tratado ratificado pelo Narrador.');
    expect(() => validateAttitudeDraft({...good, reason: 'curto'}))
      .toThrow('invalid_relation_reason');
    expect(() => validateAttitudeDraft({...good, disposition: 9 as 2}))
      .toThrow('invalid_disposition');
  });

  it('does not silently create a relation while applying a consequence', () => {
    expect(() => applyDispositionDelta(null, 1))
      .toThrow('unknown_relation_needs_approval');
    expect(applyDispositionDelta(2, 2)).toBe(3);
    expect(applyDispositionDelta(-2, -2)).toBe(-3);
    expect(applyDispositionDelta(1, -1)).toBe(0);
    expect(() => applyDispositionDelta(1, 0))
      .toThrow('invalid_disposition_delta');
    expect(() => applyDispositionDelta(1, 3))
      .toThrow('invalid_disposition_delta');
  });

  it('prevents transitions out of concluded pacts and favors', () => {
    expect(canTransitionTie('proposed', 'active')).toBe(true);
    expect(canTransitionTie('proposed', 'fulfilled')).toBe(false);
    expect(canTransitionTie('broken', 'active')).toBe(false);
    expect(canTransitionObligation('open', 'fulfilled')).toBe(true);
    expect(canTransitionObligation('fulfilled', 'open')).toBe(false);
  });

  it('grants narrator-only domain access and rejects every other profile', () => {
    const narrator = {
      role: 'narrador', admin: true, active: true,
      requirePasswordChange: false,
    };
    expect(narratorRelationsAllowed(narrator)).toBe(true);
    expect(narratorRelationsAllowed({...narrator, role: 'jogador'})).toBe(false);
    expect(narratorRelationsAllowed({...narrator, role: 'editor'})).toBe(false);
    expect(narratorRelationsAllowed({...narrator, admin: false})).toBe(false);
    expect(narratorRelationsAllowed({...narrator, active: false})).toBe(false);
    expect(narratorRelationsAllowed({...narrator, requirePasswordChange: true}))
      .toBe(false);
    expect(narratorRelationsAllowed({...narrator, role: null})).toBe(false);
  });
});
