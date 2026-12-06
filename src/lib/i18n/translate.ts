import {pt} from './locales/pt';
import {en} from './locales/en';
import {es} from './locales/es';
import {de} from './locales/de';
import {DEFAULT_LOCALE, type SupportedLocale} from './locale';

type DictionaryShape<T> = {readonly [K in keyof T]: T[K] extends string ? string : DictionaryShape<T[K]>};

/** Every language must carry exactly the Portuguese keys: a missing one fails type checking. */
export type Dictionary = DictionaryShape<typeof pt>;

const DICTIONARIES: Readonly<Record<SupportedLocale, Dictionary>> = {pt, en, es, de};

export type TranslationParams = Readonly<Record<string, string | number>>;

function lookup(dictionary: Dictionary, key: string): string | undefined {
  let current: unknown = dictionary;
  for (const part of key.split('.')) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === 'string' ? current : undefined;
}

function interpolate(text: string, params?: TranslationParams): string {
  if (!params) return text;
  return text.replace(/{{\s*(\w+)\s*}}/g, (whole, name: string) =>
    Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : whole,
  );
}

/**
 * Interface text for a dot-separated key (`publicSite.newspaper.retry`), in the
 * reader's language, falling back to Portuguese and then to the key itself.
 * Pure: usable outside React (route heads, error boundaries, tests).
 */
export function translate(locale: SupportedLocale, key: string, params?: TranslationParams): string {
  const text = lookup(DICTIONARIES[locale], key) ?? lookup(DICTIONARIES[DEFAULT_LOCALE], key);
  return text === undefined ? key : interpolate(text, params);
}

/** All dot-separated keys of a dictionary, for completeness checks. */
export function dictionaryKeys(locale: SupportedLocale): string[] {
  const keys: string[] = [];
  const walk = (node: unknown, prefix: string) => {
    for (const [name, value] of Object.entries(node as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${name}` : name;
      if (typeof value === 'string') keys.push(key);
      else walk(value, key);
    }
  };
  walk(DICTIONARIES[locale], '');
  return keys;
}
