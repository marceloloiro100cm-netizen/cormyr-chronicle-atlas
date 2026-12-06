/**
 * Single source of truth for interface languages.
 *
 * The React player area and the static public Atlas (public/cormyr/language.js)
 * both follow this contract; src/test/i18n-locale-contract.test.ts fails if
 * the static copy drifts from it.
 *
 * Resolution order: explicit `?lang=` in the URL, then the `cormyr-locale`
 * cookie, then the browser's Accept-Language, then Portuguese (the campaign's
 * original language).
 */
export const SUPPORTED_LOCALES = ['pt', 'en', 'es', 'de'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = 'pt';

/** BCP 47 tag for `<html lang>`, hreflang and Intl formatters. */
export const LOCALE_TAGS: Record<SupportedLocale, string> = {
  pt: 'pt-BR',
  en: 'en',
  es: 'es',
  de: 'de',
};

/** Open Graph `og:locale` values (language_TERRITORY). */
export const OG_LOCALES: Record<SupportedLocale, string> = {
  pt: 'pt_BR',
  en: 'en_US',
  es: 'es_ES',
  de: 'de_DE',
};

export const LOCALE_QUERY_PARAM = 'lang';
export const LOCALE_STORAGE_KEY = 'cormyr-locale';
export const LOCALE_COOKIE = 'cormyr-locale';
const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export const SITE_ORIGIN = 'https://atlas.cormyr.com.br';

/** Accepts `en`, `EN`, `en-US`, `pt_BR`…; returns null for anything else. */
export function normalizeLocale(value: unknown): SupportedLocale | null {
  if (typeof value !== 'string') return null;
  const base = value.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  return (SUPPORTED_LOCALES as readonly string[]).includes(base) ? (base as SupportedLocale) : null;
}

/** Picks the best supported language from an Accept-Language header. */
export function localeFromAcceptLanguage(header: string | null | undefined): SupportedLocale | null {
  if (!header) return null;
  const ranked = header
    .split(',')
    .map((part, index) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map(p => p.trim()).find(p => p.startsWith('q='));
      const quality = q ? Number(q.slice(2)) : 1;
      return { tag, quality: Number.isFinite(quality) ? quality : 0, index };
    })
    .filter(entry => entry.quality > 0)
    .sort((a, b) => b.quality - a.quality || a.index - b.index);
  for (const entry of ranked) {
    const locale = normalizeLocale(entry.tag);
    if (locale) return locale;
  }
  return null;
}

/** Reads the locale cookie from a raw `Cookie` header or `document.cookie`. */
export function localeFromCookie(cookieHeader: string | null | undefined): SupportedLocale | null {
  if (!cookieHeader) return null;
  for (const pair of cookieHeader.split(';')) {
    const [name, ...rest] = pair.trim().split('=');
    if (name !== LOCALE_COOKIE) continue;
    try {
      return normalizeLocale(decodeURIComponent(rest.join('=')));
    } catch {
      return null;
    }
  }
  return null;
}

export type LocaleSources = {
  query?: string | null;
  cookie?: string | null;
  acceptLanguage?: string | null;
};

export function resolveLocale(sources: LocaleSources): SupportedLocale {
  return (
    normalizeLocale(sources.query) ??
    localeFromCookie(sources.cookie) ??
    localeFromAcceptLanguage(sources.acceptLanguage) ??
    DEFAULT_LOCALE
  );
}

/** Value for `document.cookie`; the server reads it on the next request. */
export function localeCookieValue(locale: SupportedLocale): string {
  return `${LOCALE_COOKIE}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
}

/** Same URL with `?lang=` set; Portuguese keeps the clean canonical URL. */
export function localizedHref(href: string, locale: SupportedLocale, origin = SITE_ORIGIN): string {
  const url = new URL(href, origin);
  if (locale === DEFAULT_LOCALE) url.searchParams.delete(LOCALE_QUERY_PARAM);
  else url.searchParams.set(LOCALE_QUERY_PARAM, locale);
  return url.toString();
}

export type AlternateLink = { rel: 'alternate'; hrefLang: string; href: string };

/** hreflang alternates (one per language, plus x-default) for a public path. */
export function alternateLinks(path: string, origin = SITE_ORIGIN): AlternateLink[] {
  const links: AlternateLink[] = SUPPORTED_LOCALES.map(locale => ({
    rel: 'alternate',
    hrefLang: LOCALE_TAGS[locale],
    href: localizedHref(path, locale, origin),
  }));
  links.push({ rel: 'alternate', hrefLang: 'x-default', href: localizedHref(path, DEFAULT_LOCALE, origin) });
  return links;
}
