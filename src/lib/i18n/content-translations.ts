/**
 * Narrator-edited translations of public campaign content (Phase 5).
 *
 * Browser-safe and pure: the narrator screen, the audited Firebase overlay
 * (campaign_public_translations) and the public reader share these rules.
 * The original Portuguese archive is never changed; a translation is either a
 * draft (narrator only) or approved (public, once the Narrator turns on
 * publicTranslationEditsApproved). Every write carries the whole row, so the
 * approved text is exactly the text the Narrator reviewed.
 */
import {PUBLIC_TRANSLATION_ENTITY_TYPES} from './public-translations';

export const CONTENT_TRANSLATION_TABLE = 'campaign_public_translations';
/** Runtime switch; explicit only, never enabled by the "all functions" shortcut. */
export const PUBLIC_TRANSLATION_EDITS_FLAG = 'publicTranslationEditsApproved';
export const CONTENT_TRANSLATION_LOCALES = ['en', 'es', 'de'] as const;
export const CONTENT_TRANSLATION_STATES = ['draft', 'approved'] as const;
export const CONTENT_TRANSLATION_MAX_TEXT = 12_000;

export type ContentEntityType = (typeof PUBLIC_TRANSLATION_ENTITY_TYPES)[number];
export type ContentLocale = (typeof CONTENT_TRANSLATION_LOCALES)[number];
export type ContentReviewState = (typeof CONTENT_TRANSLATION_STATES)[number];
export type ContentTranslationRow = {
  id: string;
  entity_type: ContentEntityType;
  entity_id: string;
  field_name: string;
  locale: ContentLocale;
  translated_text: string;
  review_state: ContentReviewState;
};

/** Editable fields per public entity type. Only text-only fields belong here. */
export const CONTENT_TRANSLATION_FIELDS: Readonly<Partial<Record<ContentEntityType, readonly string[]>>> = {
  region: ['description'],
};

const ENTITY_ID = /^[a-z0-9][a-z0-9-]{0,62}$/;
// eslint-disable-next-line no-control-regex -- rejects control characters in public text on purpose.
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** Stable public id of a region name: "Dragon Coast" → "dragon-coast". */
export function regionSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function contentTranslationId(
  entityType: string, entityId: string, fieldName: string, locale: string,
): string {
  return `${entityType}:${entityId}:${fieldName}:${locale}`;
}

/** Key served by /api/public/translations and read by the static Atlas. */
export function publicTranslationKey(
  row: Pick<ContentTranslationRow, 'entity_type' | 'entity_id' | 'field_name'>,
): string {
  return `${row.entity_type}:${row.entity_id}:${row.field_name}`;
}

const isOneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && list.some(item => item === value);

/** Validates one complete row. Returns an error code, or null when valid. */
export function contentTranslationError(row: Record<string, unknown>): string | null {
  const {id, entity_type: type, entity_id: entity, field_name: field, locale} = row;
  const {translated_text: text, review_state: state} = row;
  if (!isOneOf(PUBLIC_TRANSLATION_ENTITY_TYPES, type)) return 'translation_entity_not_allowed';
  if (typeof field !== 'string' || !(CONTENT_TRANSLATION_FIELDS[type] ?? []).includes(field))
    return 'translation_field_not_allowed';
  if (typeof entity !== 'string' || !ENTITY_ID.test(entity)) return 'translation_entity_invalid';
  if (!isOneOf(CONTENT_TRANSLATION_LOCALES, locale)) return 'translation_locale_invalid';
  if (id !== contentTranslationId(type, entity, field, locale)) return 'translation_id_mismatch';
  if (!isOneOf(CONTENT_TRANSLATION_STATES, state)) return 'translation_state_invalid';
  if (typeof text !== 'string' || !text.trim() || text.length > CONTENT_TRANSLATION_MAX_TEXT || CONTROL.test(text))
    return 'translation_text_invalid';
  return null;
}

export function isContentTranslationRow(row: unknown): row is ContentTranslationRow {
  return Boolean(row) && typeof row === 'object' && !Array.isArray(row) &&
    contentTranslationError(row as Record<string, unknown>) === null;
}
