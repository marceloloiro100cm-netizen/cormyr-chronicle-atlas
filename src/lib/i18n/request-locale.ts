import {createIsomorphicFn} from '@tanstack/react-start';
import {getRequestHeader} from '@tanstack/react-start/server';
import {LOCALE_TAGS, normalizeLocale, resolveLocale, type SupportedLocale} from './locale';

type HeaderSources = {cookie: string | null; acceptLanguage: string | null};

/**
 * Where the language hints come from on each side.
 *
 * Server: the request's Cookie and Accept-Language headers.
 * Client: document.cookie, then the `<html data-ui-locale>` the server already
 * rendered (so hydration agrees with the server), then the browser languages.
 */
const readHeaderSources = createIsomorphicFn()
  .server((): HeaderSources => ({
    cookie: getRequestHeader('cookie') ?? null,
    acceptLanguage: getRequestHeader('accept-language') ?? null,
  }))
  .client((): HeaderSources => {
    const rendered = normalizeLocale(document.documentElement.dataset['uiLocale']);
    const browser = typeof navigator === 'undefined' ? [] : [...(navigator.languages ?? [navigator.language])];
    const preferences = rendered ? [LOCALE_TAGS[rendered], ...browser] : browser;
    return {cookie: document.cookie, acceptLanguage: preferences.join(',') || null};
  });

/** Locale for the current request; an explicit `?lang=` always wins. */
export function requestLocale(queryLang: unknown): SupportedLocale {
  const query = typeof queryLang === 'string' ? queryLang : null;
  return resolveLocale({query, ...readHeaderSources()});
}
