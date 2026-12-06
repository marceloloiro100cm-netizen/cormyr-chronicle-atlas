import {afterEach, describe, expect, it, vi} from 'vitest';
import {render, screen, fireEvent} from '@testing-library/react';
import {readFileSync} from 'node:fs';
import {execSync} from 'node:child_process';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {I18nProvider, useTranslation} from '@/lib/i18n/context';
import {SUPPORTED_LOCALES, type SupportedLocale} from '@/lib/i18n/locale';
import {dictionaryKeys, translate} from '@/lib/i18n/translate';
import {PublicNewspaperLetters} from '@/components/newspaper/PublicNewspaperLetters';
import {NewspaperTeam} from '@/components/newspaper/NewspaperTeam';

function renderIn(locale: SupportedLocale, ui: React.ReactElement) {
  const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
  return render(
    <QueryClientProvider client={client}>
      <I18nProvider initialLocale={locale}>{ui}</I18nProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('interface dictionaries', () => {
  it('carry the same keys in every language, none of them empty', () => {
    const reference = dictionaryKeys('pt').sort();
    for (const locale of SUPPORTED_LOCALES) {
      expect(dictionaryKeys(locale).sort(), locale).toEqual(reference);
      for (const key of reference) expect(translate(locale, key).trim(), `${locale}:${key}`).not.toBe('');
    }
  });

  it('fill parameters, fall back to Portuguese and then to the key', () => {
    expect(translate('de', 'publicSite.newspaper.editionNumber', {number: 7})).toBe('Ausgabe Nr. 7');
    expect(translate('en', 'publicSite.letters.counter', {count: 3, max: 10, min: 2})).toBe('3 / 10 characters (minimum 2)');
    expect(translate('es', 'no.such.key')).toBe('no.such.key');
  });

  it('keeps the interface in Portuguese outside a provider instead of failing', () => {
    function Probe() {
      const {t, locale} = useTranslation();
      return <span>{locale}:{t('publicSite.team.title')}</span>;
    }
    render(<Probe />);
    expect(screen.getByText('pt:Conheça Nossa Equipe')).toBeInTheDocument();
  });
});

describe('public newspaper in the reader language', () => {
  it('shows the newsroom team heading in German', () => {
    renderIn('de', <NewspaperTeam staff={[]} loading />);
    expect(screen.getByRole('heading', {name: 'Lerne Unser Team Kennen'})).toBeInTheDocument();
  });

  it('writes letters in English and explains server refusals in English', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method === 'POST') return new Response(JSON.stringify({error: 'daily_limit'}), {status: 429});
      return new Response(JSON.stringify({items: []}), {status: 200});
    }));
    renderIn('en', <PublicNewspaperLetters visitor={() => 'a'.repeat(32)} />);
    expect(screen.getByRole('heading', {name: 'Letters to the Newsroom'})).toBeInTheDocument();
    expect(await screen.findByText('No letters published yet. Be the first to write to the Newsroom.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Character name'), {target: {value: 'Mistress Ilvara'}});
    fireEvent.change(screen.getByLabelText('Region'), {target: {value: screen.getAllByRole('option')[1]?.getAttribute('value')}});
    fireEvent.change(screen.getByLabelText('Letter text'), {target: {value: 'Dear Newsroom, '.repeat(10)}});
    fireEvent.click(screen.getByRole('button', {name: 'Send letter'}));
    expect(await screen.findByText('The Newsroom received many letters today. Try tomorrow.')).toBeInTheDocument();
  });
});

describe('campaign language literals', () => {
  // Original screens pinned by scripts/firebase/legacy-view-parity-lock.test.mjs keep their text.
  const PINNED = new Set([
    'src/components/players/players-workspace.tsx',
    'src/components/players/narrator-missives-hub.tsx',
    'src/components/players/missivas-tab.tsx',
    'src/components/newspaper/NewspaperEditorialDesk.tsx',
    'src/components/newspaper/NewspaperHub.tsx',
    'src/components/newspaper/NewspaperCanvas.tsx',
    'src/components/players/admin-panel.tsx',
    'src/components/players/ficha-tab.tsx',
    'src/components/calendar/narrator-calendar.tsx',
  ]);

  it("use CAMPAIGN_LOCALE_TAG or the reader's locale instead of a hard-coded 'pt-BR'", () => {
    const offenders = execSync('git ls-files src', {encoding: 'utf8'})
      .split('\n')
      .filter(f => /\.(ts|tsx)$/.test(f) && !/\.test\./.test(f) && !f.startsWith('src/lib/i18n/') && !PINNED.has(f))
      .filter(f => /(['"])pt-BR\1/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
