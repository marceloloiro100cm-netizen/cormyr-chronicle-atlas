export const SUPPORTED_LOCALES = ['pt', 'en', 'es', 'de'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export type TranslatableEntityType =
  | 'house'
  | 'region'
  | 'event'
  | 'adventure'
  | 'catalog_item'
  | 'record'
  | 'festival'
  | 'constitution';
