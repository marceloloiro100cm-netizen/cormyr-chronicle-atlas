import React, { createContext, useContext, useEffect, useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { SupportedLocale, TranslatableEntityType } from './types';
import { projectFirebaseDynamicTranslations } from './firebase-dynamic-dictionary';
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, localeCookieValue, normalizeLocale } from './locale';
import { formatDate, formatDateTime, formatNumber } from './format';
import { translate } from './translate';

type TranslationKey = string; // Using dot notation, e.g. "common.save"

interface I18nContextValue {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
  td: (entityType: TranslatableEntityType, entityId: string, fieldName: string, fallbackPtText: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

/**
 * Keeps the browser copies (cookie for the server, localStorage for the static Atlas) in step.
 * The interface choice goes on <html data-ui-locale>; <html lang> keeps naming the
 * language the page content is written in, as the server rendered it.
 */
function persistLocale(locale: SupportedLocale) {
  document.documentElement.dataset['uiLocale'] = locale;
  document.cookie = localeCookieValue(locale);
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Private mode or blocked storage: the cookie still carries the choice.
  }
}

type I18nProviderProps = {
  children: React.ReactNode;
  /** Resolved on the server (URL, cookie, Accept-Language) so the first paint is already translated. */
  initialLocale?: SupportedLocale;
};

export function I18nProvider({ children, initialLocale }: I18nProviderProps) {
  const [locale, setLocaleState] = useState<SupportedLocale>(initialLocale ?? DEFAULT_LOCALE);

  useEffect(() => {
    if (initialLocale) {
      setLocaleState(initialLocale);
      persistLocale(initialLocale);
      return;
    }
    // No server decision (tests, embedded screens): fall back to the saved choice.
    let saved: SupportedLocale | null = null;
    try {
      saved = normalizeLocale(localStorage.getItem(LOCALE_STORAGE_KEY));
    } catch {
      saved = null;
    }
    if (saved) setLocaleState(saved);
    document.documentElement.dataset['uiLocale'] = saved ?? DEFAULT_LOCALE;
  }, [initialLocale]);

  const setLocale = (newLocale: SupportedLocale) => {
    setLocaleState(newLocale);
    persistLocale(newLocale);
  };

  const { data: dynamicTranslations = {} } = useQuery({
    queryKey: ['campaign-translations', locale],
    queryFn: async () => {
      if (locale === 'pt') return {};
      // Same approved Firebase projection as the public route; the old
      // server function was always refused by the archive-only middleware.
      const response = await fetch(`/api/public/translations?locale=${locale}`);
      return response.ok ? projectFirebaseDynamicTranslations(await response.json()) : {};
    },
    enabled: locale !== 'pt',
    staleTime: 5 * 60 * 1000,
  });

  const value = useMemo(() => {
    const t = (key: TranslationKey, params?: Record<string, string | number>): string =>
      translate(locale, key, params);

    const td = (entityType: TranslatableEntityType, entityId: string, fieldName: string, fallbackPtText: string): string => {
      if (locale === 'pt') return fallbackPtText;
      const dictKey = `${entityType}:${entityId}:${fieldName}`;
      const translated = dynamicTranslations[dictKey];
      return translated && translated.trim().length > 0 ? translated : fallbackPtText;
    };

    return { locale, setLocale, t, td };
  }, [locale, dynamicTranslations]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/**
 * Outside an I18nProvider (isolated tests, error boundaries above the provider)
 * the interface stays in Portuguese and the language cannot be switched.
 */
const PORTUGUESE_ONLY: I18nContextValue = {
  locale: DEFAULT_LOCALE,
  setLocale: () => undefined,
  t: (key, params) => translate(DEFAULT_LOCALE, key, params),
  td: (_entityType, _entityId, _fieldName, fallbackPtText) => fallbackPtText,
};

export function useTranslation(): I18nContextValue {
  return useContext(I18nContext) ?? PORTUGUESE_ONLY;
}

/** Date and number formatting in the reader's language (see ./format). */
export function useFormatters() {
  const { locale } = useTranslation();
  return useMemo(
    () => ({
      date: (value: Date | string | number, options?: Intl.DateTimeFormatOptions) => formatDate(value, locale, options),
      dateTime: (value: Date | string | number, options?: Intl.DateTimeFormatOptions) => formatDateTime(value, locale, options),
      number: (value: number, options?: Intl.NumberFormatOptions) => formatNumber(value, locale, options),
    }),
    [locale],
  );
}
