import {afterEach, describe, expect, it} from 'vitest';
import {
  SUPPORTED_LOCALES,
  alternateLinks,
  localeCookieValue,
  localeFromAcceptLanguage,
  localeFromCookie,
  localizedHref,
  normalizeLocale,
  resolveLocale,
} from '@/lib/i18n/locale';
import {PUBLIC_PAGES, SITE_META, contentLocale, localizedHead, siteMetaTags} from '@/lib/i18n/seo';
import {formatDate, formatDateTime, formatNumber} from '@/lib/i18n/format';
import {ERROR_MESSAGE_KEYS, activeLocale, errorMessage} from '@/lib/i18n/errors';

describe('locale resolution', () => {
  it('normalizes regional and mixed-case tags and rejects unsupported ones', () => {
    expect(normalizeLocale('en-US')).toBe('en');
    expect(normalizeLocale('PT_br')).toBe('pt');
    expect(normalizeLocale(' de ')).toBe('de');
    expect(normalizeLocale('fr')).toBeNull();
    expect(normalizeLocale(undefined)).toBeNull();
  });

  it('picks the highest-quality supported language from Accept-Language', () => {
    expect(localeFromAcceptLanguage('fr-FR,fr;q=0.9,de;q=0.8,en;q=0.7')).toBe('de');
    expect(localeFromAcceptLanguage('en;q=0.2, es;q=0.9')).toBe('es');
    expect(localeFromAcceptLanguage('ja,zh;q=0.5')).toBeNull();
    expect(localeFromAcceptLanguage('en;q=0')).toBeNull();
  });

  it('reads only the cormyr-locale cookie and survives malformed values', () => {
    expect(localeFromCookie('theme=dark; cormyr-locale=es; other=1')).toBe('es');
    expect(localeFromCookie('cormyr-locale=%E0%A4%A')).toBeNull();
    expect(localeFromCookie('x-cormyr-locale=de')).toBeNull();
  });

  it('applies the order ?lang= > cookie > Accept-Language > Portuguese', () => {
    expect(resolveLocale({query: 'de', cookie: 'cormyr-locale=en', acceptLanguage: 'es'})).toBe('de');
    expect(resolveLocale({query: 'xx', cookie: 'cormyr-locale=en', acceptLanguage: 'es'})).toBe('en');
    expect(resolveLocale({cookie: '', acceptLanguage: 'es-MX'})).toBe('es');
    expect(resolveLocale({})).toBe('pt');
  });

  it('writes a site-wide, year-long, lax cookie', () => {
    expect(localeCookieValue('en')).toBe('cormyr-locale=en; Path=/; Max-Age=31536000; SameSite=Lax');
  });
});

describe('localized URLs and SEO', () => {
  it('keeps Portuguese on the clean URL and other languages on ?lang=', () => {
    expect(localizedHref('/cormyr/index.html?lang=de#nobreza', 'pt')).toBe('https://atlas.cormyr.com.br/cormyr/index.html#nobreza');
    expect(localizedHref('/jornal?embed=1', 'en')).toBe('https://atlas.cormyr.com.br/jornal?embed=1&lang=en');
  });

  it('lists one hreflang per language plus x-default', () => {
    const links = alternateLinks('/cormyr/index.html');
    expect(links.map(l => l.hrefLang)).toEqual(['pt-BR', 'en', 'es', 'de', 'x-default']);
    expect(links.at(-1)?.href).toBe('https://atlas.cormyr.com.br/cormyr/index.html');
  });

  it('localizes description and og:locale, with the other languages as alternates', () => {
    const meta = siteMetaTags('de');
    expect(meta).toContainEqual({property: 'og:locale', content: 'de_DE'});
    expect(meta).toContainEqual({name: 'description', content: SITE_META.de.description});
    expect(meta.filter(m => m.property === 'og:locale:alternate').map(m => m.content)).toEqual(['pt_BR', 'en_US', 'es_ES']);
  });

  it('declares Portuguese content on untranslated pages whatever the interface language', () => {
    expect(contentLocale('de', '/jornal')).toBe('pt');
    expect(contentLocale('en', '/firebase-access')).toBe('pt');
    expect(localizedHead('de', '/jornal').meta).toContainEqual({property: 'og:locale', content: 'pt_BR'});
  });

  it('gives private pages no canonical or alternates, and untranslated public pages a canonical only', () => {
    expect(localizedHead('en', '/firebase-access').links).toEqual([]);
    expect(PUBLIC_PAGES['/jornal']?.translated).toBe(false);
    expect(localizedHead('en', '/jornal').links).toEqual([{rel: 'canonical', href: 'https://atlas.cormyr.com.br/jornal'}]);
  });

  it('has site wording for every supported language', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(SITE_META[locale].title.length).toBeGreaterThan(0);
      expect(SITE_META[locale].description.length).toBeGreaterThan(0);
    }
  });
});

describe('Intl formatting by reader language', () => {
  const moment = new Date(Date.UTC(2026, 11, 5, 15, 30));

  it('formats dates and numbers with each language’s conventions', () => {
    expect(formatDate(moment, 'pt', {dateStyle: 'short', timeZone: 'UTC'})).toBe('05/12/2026');
    expect(formatDate(moment, 'en', {dateStyle: 'short', timeZone: 'UTC'})).toBe('12/5/26');
    expect(formatDate(moment, 'de', {dateStyle: 'short', timeZone: 'UTC'})).toBe('05.12.26');
    expect(formatNumber(1234.5, 'pt')).toBe('1.234,5');
    expect(formatNumber(1234.5, 'en')).toBe('1,234.5');
  });

  it('returns an empty string instead of "Invalid Date" or NaN', () => {
    expect(formatDate('not a date', 'pt')).toBe('');
    expect(formatDateTime(Number.NaN, 'en')).toBe('');
    expect(formatNumber(Number.POSITIVE_INFINITY, 'de')).toBe('');
  });
});

describe('error messages', () => {
  afterEach(() => {
    delete document.documentElement.dataset['uiLocale'];
  });

  it('has every message in every language', () => {
    for (const key of ERROR_MESSAGE_KEYS) {
      for (const locale of SUPPORTED_LOCALES) expect(errorMessage(key, locale).trim(), `${key}/${locale}`).not.toBe('');
    }
  });

  it('follows the language currently shown on the page, defaulting to Portuguese', () => {
    expect(activeLocale()).toBe('pt');
    expect(errorMessage('session_expired')).toBe('Sessão expirada.');
    document.documentElement.dataset['uiLocale'] = 'en';
    expect(errorMessage('session_expired')).toBe('Your session has expired.');
  });
});
