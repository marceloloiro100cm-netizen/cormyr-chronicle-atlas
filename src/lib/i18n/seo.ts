import {
  DEFAULT_LOCALE,
  OG_LOCALES,
  SITE_ORIGIN,
  SUPPORTED_LOCALES,
  alternateLinks,
  localizedHref,
  type AlternateLink,
  type SupportedLocale,
} from './locale';

/** Site name and tagline per language, used in <title>, description and Open Graph. */
export const SITE_META: Record<SupportedLocale, {title: string; description: string}> = {
  pt: {
    title: 'Atlas de Cormyr',
    description: 'Atlas de Cormyr: casas nobres, regiões, crônicas e o jornal do reino.',
  },
  en: {
    title: 'Atlas of Cormyr',
    description: 'Atlas of Cormyr: noble houses, regions, chronicles and the kingdom’s newspaper.',
  },
  es: {
    title: 'Atlas de Cormyr',
    description: 'Atlas de Cormyr: casas nobles, regiones, crónicas y el periódico del reino.',
  },
  de: {
    title: 'Atlas von Cormyr',
    description: 'Atlas von Cormyr: Adelshäuser, Regionen, Chroniken und die Zeitung des Reiches.',
  },
};

/**
 * Public, indexable React pages. `translated` turns on hreflang alternates: set it
 * only once the page's interface really changes with the language (today /jornal
 * is Portuguese-only, so it gets a canonical URL and no alternates). Private areas
 * (login, player workspace) are not listed and get neither.
 */
export const PUBLIC_PAGES: Readonly<Record<string, {translated: boolean}>> = {
  '/jornal': {translated: false},
};

type MetaTag = {name?: string; property?: string; content: string};
type LinkTag = AlternateLink | {rel: 'canonical'; href: string};

/**
 * Language the page's content is actually written in, for <html lang>, <title>
 * and Open Graph. Only pages marked `translated` follow the reader's choice;
 * everything else is still Portuguese, whatever interface language was picked.
 */
export function contentLocale(locale: SupportedLocale, pathname: string): SupportedLocale {
  return PUBLIC_PAGES[pathname]?.translated ? locale : DEFAULT_LOCALE;
}

/** Description and Open Graph tags for a page written in `locale`. */
export function siteMetaTags(locale: SupportedLocale): MetaTag[] {
  const site = SITE_META[locale];
  return [
    {name: 'description', content: site.description},
    {property: 'og:site_name', content: site.title},
    {property: 'og:title', content: site.title},
    {property: 'og:description', content: site.description},
    {property: 'og:locale', content: OG_LOCALES[locale]},
    ...SUPPORTED_LOCALES.filter(other => other !== locale).map(other => ({
      property: 'og:locale:alternate',
      content: OG_LOCALES[other],
    })),
  ];
}

/**
 * Language-dependent head tags for the root route. `locale` is the reader's
 * interface choice; meta tags describe the page's content language instead.
 */
export function localizedHead(locale: SupportedLocale, pathname: string): {meta: MetaTag[]; links: LinkTag[]} {
  const meta = siteMetaTags(contentLocale(locale, pathname));
  const page = PUBLIC_PAGES[pathname];
  if (!page) return {meta, links: []};
  if (!page.translated) return {meta, links: [{rel: 'canonical', href: new URL(pathname, SITE_ORIGIN).toString()}]};
  return {
    meta,
    links: [{rel: 'canonical', href: localizedHref(pathname, locale, SITE_ORIGIN)}, ...alternateLinks(pathname)],
  };
}
