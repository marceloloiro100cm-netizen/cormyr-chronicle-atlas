import {LOCALE_TAGS, type SupportedLocale} from './locale';

/**
 * Language of the campaign's own content (names, letters, records).
 * Use it for searching and sorting Portuguese text, not for interface
 * formatting: dates and numbers shown to a reader follow the reader's locale.
 */
export const CAMPAIGN_LOCALE_TAG = 'pt-BR';

type DateInput = Date | string | number;

const dateFormatters = new Map<string, Intl.DateTimeFormat>();
const numberFormatters = new Map<string, Intl.NumberFormat>();

function dateFormatter(tag: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = tag + JSON.stringify(options);
  let formatter = dateFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(tag, options);
    dateFormatters.set(key, formatter);
  }
  return formatter;
}

function numberFormatter(tag: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = tag + JSON.stringify(options);
  let formatter = numberFormatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(tag, options);
    numberFormatters.set(key, formatter);
  }
  return formatter;
}

function toDate(value: DateInput): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Calendar date in the reader's language; '' for an invalid value. */
export function formatDate(
  value: DateInput,
  locale: SupportedLocale,
  options: Intl.DateTimeFormatOptions = {dateStyle: 'short'},
): string {
  const date = toDate(value);
  return date ? dateFormatter(LOCALE_TAGS[locale], options).format(date) : '';
}

/** Date and time in the reader's language; '' for an invalid value. */
export function formatDateTime(
  value: DateInput,
  locale: SupportedLocale,
  options: Intl.DateTimeFormatOptions = {dateStyle: 'short', timeStyle: 'short'},
): string {
  return formatDate(value, locale, options);
}

/** Number with the reader's separators (1.234,5 in pt/es/de, 1,234.5 in en). */
export function formatNumber(value: number, locale: SupportedLocale, options: Intl.NumberFormatOptions = {}): string {
  return Number.isFinite(value) ? numberFormatter(LOCALE_TAGS[locale], options).format(value) : '';
}
