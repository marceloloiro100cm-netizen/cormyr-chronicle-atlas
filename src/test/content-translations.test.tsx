import {afterEach, describe, expect, it, vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {fireEvent, render, screen} from '@testing-library/react';
import {QueryClient, QueryClientProvider} from '@tanstack/react-query';
import {
  CONTENT_TRANSLATION_TABLE,
  PUBLIC_TRANSLATION_EDITS_FLAG,
  contentTranslationError,
  regionSlug,
} from '@/lib/i18n/content-translations';
import {planOverlayMutation} from '@/lib/firebase-workspace/operational-table-overlay';
import {readRuntimeApprovals} from '@/lib/firebase-workspace/runtime-approvals';
import {readApprovedContentTranslationEdits} from '@/lib/public/content-translation-edits.server';
import {CORMYR_REGIONS} from '../server/firebase/cloud-relations-catalog.mjs';

const ui = vi.hoisted(() => ({
  rows: [] as Record<string, unknown>[],
  upsert: vi.fn(async (_row: unknown, _options?: unknown) => ({error: null})),
  request: vi.fn(),
}));
vi.mock('@/lib/firebase-workspace/db', () => ({
  workspaceDb: {
    from: () => ({
      select: async () => ({data: ui.rows, error: null}),
      upsert: ui.upsert,
      delete: () => ({eq: async () => ({error: null})}),
    }),
  },
}));
vi.mock('@/lib/firebase-workspace/client', () => ({workspaceRequest: ui.request}));
vi.mock('@/lib/public-archive', async importOriginal => ({
  ...(await importOriginal<typeof import('@/lib/public-archive')>()),
  loadArchiveScript: async () =>
    'window.CORMYR_DATA = {"regions":[{"name":"Dragon Coast","description":"Portos ao sul do Dragonmere."}]};',
}));

const SNAPSHOT = 'a'.repeat(64);
const NOW = '2026-12-06T12:00:00.000Z';
const row = (over: Record<string, unknown> = {}) => ({
  id: 'region:dragon-coast:description:en',
  entity_type: 'region',
  entity_id: 'dragon-coast',
  field_name: 'description',
  locale: 'en',
  translated_text: 'Ports south of the Dragonmere.',
  review_state: 'approved',
  ...over,
});
const LIVE = {
  status: 'active', private: true, sourceSnapshotId: SNAPSHOT,
  sourceSnapshotReconciled: true, applicationEnabled: true,
};

/** Minimal Firestore double: the runtime document and the overlay rows. */
function fakeDb(runtime: Record<string, unknown> | null, rows: unknown[] = []) {
  const docs = rows.map((value, i) => ({
    data: () => ({table: CONTENT_TRANSLATION_TABLE, key: String(i), row: value, deleted: false}),
  }));
  const runtimeDoc = {
    get: async () => ({exists: runtime !== null, data: () => runtime}),
    collection: () => ({where: () => ({limit: () => ({get: async () => ({docs})})})}),
  };
  return {collection: () => ({doc: () => runtimeDoc})};
}

afterEach(() => {
  vi.unstubAllEnvs();
  ui.upsert.mockClear();
  ui.request.mockReset();
  ui.rows = [];
});

describe('content translation rows', () => {
  it('accept a complete region row and derive stable ids from names', () => {
    expect(contentTranslationError(row())).toBeNull();
    expect(CORMYR_REGIONS.map(regionSlug)).toContain('dragon-coast');
    expect(regionSlug('Ândria do Sul')).toBe('andria-do-sul');
  });

  it('refuse partial, foreign or unsafe rows', () => {
    const {review_state: _dropped, ...partial} = row();
    expect(contentTranslationError(partial)).toBe('translation_state_invalid');
    expect(contentTranslationError(row({id: 'region:crownlands:description:en'}))).toBe('translation_id_mismatch');
    expect(contentTranslationError(row({entity_type: 'record'}))).toBe('translation_entity_not_allowed');
    expect(contentTranslationError(row({field_name: 'politics'}))).toBe('translation_field_not_allowed');
    expect(contentTranslationError(row({translated_text: 'a\u0007b'}))).toBe('translation_text_invalid');
    expect(contentTranslationError(row({translated_text: '   '}))).toBe('translation_text_invalid');
  });
});

describe('narrator translation overlay', () => {
  const upsert = (value: unknown) => [{op: 'upsert', args: [value]}];

  it('lets only the Narrator write whole rows', () => {
    const plan = planOverlayMutation(CONTENT_TRANSLATION_TABLE, 'narrador', [], upsert(row({review_state: 'draft'})), NOW);
    expect(plan.writes).toEqual([{key: row().id, row: expect.objectContaining({review_state: 'draft', created_at: NOW})}]);
    for (const profile of ['jogador', 'editor'] as const)
      expect(() => planOverlayMutation(CONTENT_TRANSLATION_TABLE, profile, [], upsert(row()), NOW)).toThrow('access_denied');
  });

  it('never approves a text the Narrator did not send with the approval', () => {
    expect(() => planOverlayMutation(CONTENT_TRANSLATION_TABLE, 'narrador', [row({review_state: 'draft'})],
      upsert({id: row().id, review_state: 'approved'}), NOW)).toThrow('translation_entity_not_allowed');
    expect(() => planOverlayMutation(CONTENT_TRANSLATION_TABLE, 'narrador', [row()],
      [{op: 'update', args: [{review_state: 'approved'}]}, {op: 'eq', args: ['id', row().id]}], NOW))
      .toThrow('operation_not_supported');
  });
});

describe('publication switch', () => {
  it('stays off under the "all campaign functions" shortcut until the Narrator turns it on', async () => {
    vi.stubEnv('CORMYR_FIREBASE_ALL_CAMPAIGN_FUNCTIONS_ENABLED', 'true');
    const flag = async (runtime: Record<string, unknown>) =>
      (await readRuntimeApprovals(fakeDb(runtime), SNAPSHOT)).items.find(i => i.key === PUBLIC_TRANSLATION_EDITS_FLAG)?.approved;
    expect(await flag(LIVE)).toBe(false);
    expect(await flag({...LIVE, [PUBLIC_TRANSLATION_EDITS_FLAG]: true})).toBe(true);
  });
});

describe('public reader of narrator translations', () => {
  const read = (runtime: Record<string, unknown> | null, rows: unknown[], locale = 'en') =>
    readApprovedContentTranslationEdits({db: fakeDb(runtime, rows), snapshotId: SNAPSHOT, locale, env: {}});
  const published = {...LIVE, [PUBLIC_TRANSLATION_EDITS_FLAG]: true};

  it('serves only approved rows of known regions in the requested language', async () => {
    const result = await read(published, [
      row(),
      row({id: 'region:crownlands:description:en', entity_id: 'crownlands', review_state: 'draft'}),
      row({id: 'region:dragon-coast:description:es', locale: 'es', translated_text: 'Puertos'}),
      row({id: 'region:atlantis:description:en', entity_id: 'atlantis'}),
      {...row(), translated_text: 7},
      null,
    ]);
    expect(result).toEqual({'region:dragon-coast:description': 'Ports south of the Dragonmere.'});
  });

  it('publishes nothing without the explicit switch, an active runtime or outside production', async () => {
    await expect(read(LIVE, [row()])).rejects.toThrow('content_translation_edits_unavailable');
    await expect(read({...published, applicationEnabled: false}, [row()])).rejects.toThrow('content_translation_edits_unavailable');
    await expect(read(null, [row()])).rejects.toThrow('content_translation_edits_unavailable');
    await expect(read(published, [row()], 'pt')).rejects.toThrow('content_translation_edits_unavailable');
    await expect(readApprovedContentTranslationEdits({db: fakeDb(published, [row()]), snapshotId: SNAPSHOT,
      locale: 'en', env: {FIRESTORE_EMULATOR_HOST: 'localhost:8080'}})).rejects.toThrow('content_translation_edits_unavailable');
  });
});

describe('static Atlas region keys', () => {
  it('use the same slug as the Narrator screen', () => {
    const source = readFileSync('public/cormyr/language.js', 'utf8');
    const fn = source.match(/function regionSlug\(name\) \{[\s\S]*?\n {2}\}/)?.[0];
    expect(fn).toBeTruthy();
    const atlasSlug = new Function(`${fn}; return regionSlug;`)() as (name: string) => string;
    for (const name of CORMYR_REGIONS) expect(atlasSlug(name)).toBe(regionSlug(name));
  });
});

describe('narrator translation screen', () => {
  async function renderScreen() {
    const {I18nProvider} = await import('@/lib/i18n/context');
    const {NarratorTranslations} = await import('@/components/players/narrator/NarratorTranslations');
    const client = new QueryClient({defaultOptions: {queries: {retry: false}}});
    return render(
      <QueryClientProvider client={client}>
        <I18nProvider initialLocale="pt"><NarratorTranslations /></I18nProvider>
      </QueryClientProvider>,
    );
  }

  it('approves exactly the text written beside the Portuguese original', async () => {
    ui.request.mockResolvedValue({runtimeActive: true, items: [{key: PUBLIC_TRANSLATION_EDITS_FLAG, approved: false}]});
    await renderScreen();
    expect(await screen.findByText('Portos ao sul do Dragonmere.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Tradução: Dragon Coast'), {target: {value: 'Southern ports.'}});
    expect(screen.getByText('Alterações não salvas')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', {name: 'Aprovar'}));
    expect(await screen.findByText('Tradução de Dragon Coast aprovada.')).toBeInTheDocument();
    expect(ui.upsert).toHaveBeenCalledWith({
      id: 'region:dragon-coast:description:en', entity_type: 'region', entity_id: 'dragon-coast',
      field_name: 'description', locale: 'en', translated_text: 'Southern ports.', review_state: 'approved',
    }, {onConflict: 'id'});
  });

  it('turns publication on through the audited runtime switch', async () => {
    ui.request.mockResolvedValue({runtimeActive: true, items: [{key: PUBLIC_TRANSLATION_EDITS_FLAG, approved: false}]});
    await renderScreen();
    expect(await screen.findByText('Desligada: nenhuma tradução daqui aparece no site público.')).toBeInTheDocument();
    ui.request.mockResolvedValue({runtimeActive: true, items: [{key: PUBLIC_TRANSLATION_EDITS_FLAG, approved: true}]});
    fireEvent.click(screen.getByRole('button', {name: 'Ligar publicação'}));
    expect(await screen.findByText('Ligada: as traduções aprovadas aparecem para os leitores.')).toBeInTheDocument();
    expect(ui.request).toHaveBeenCalledWith({kind: 'rpc', name: 'runtime_approvals_set',
      args: {p_changes: {[PUBLIC_TRANSLATION_EDITS_FLAG]: true}}});
  });
});
