/* eslint-disable @typescript-eslint/no-explicit-any -- limite do Firebase Admin. */
/**
 * Approved Narrator translations for the public site.
 *
 * Rows live in the audited overlay campaign_public_translations (narrator-only
 * in the workspace). Only approved rows of a known public entity are served,
 * and only while the runtime is active, reconciled and the Narrator has turned
 * on the explicit publicTranslationEditsApproved switch. Drafts never leave the
 * workspace.
 */
import {HEX64 as SHA} from '../../server/firebase/validators.mjs';
import {CORMYR_REGIONS} from '../../server/firebase/cloud-relations-catalog.mjs';
import {readOverlayRows} from '@/lib/firebase-workspace/operational-table-overlay';
import {
  CONTENT_TRANSLATION_LOCALES,
  CONTENT_TRANSLATION_TABLE,
  PUBLIC_TRANSLATION_EDITS_FLAG,
  isContentTranslationRow,
  publicTranslationKey,
  regionSlug,
} from '@/lib/i18n/content-translations';

export class ContentTranslationEditsUnavailable extends Error {
  constructor() {
    super('content_translation_edits_unavailable');
    this.name = 'ContentTranslationEditsUnavailable';
  }
}
const unavailable = (): never => {
  throw new ContentTranslationEditsUnavailable();
};

const PUBLIC_REGION_IDS: ReadonlySet<string> = new Set(CORMYR_REGIONS.map(regionSlug));

type Options = {
  db: any;
  snapshotId: string;
  locale: string;
  env?: NodeJS.ProcessEnv;
};

/** Region rows must name a region of the official catalog; other types are not editable yet. */
function publicEntity(entityType: string, entityId: string): boolean {
  return entityType === 'region' && PUBLIC_REGION_IDS.has(entityId);
}

async function assertPublishingEnabled({db, snapshotId, env = process.env}: Options) {
  if (!SHA.test(snapshotId) || env['FIRESTORE_EMULATOR_HOST'] || env['FIREBASE_AUTH_EMULATOR_HOST'] ||
      !db || typeof db.collection !== 'function') return unavailable();
  const runtime = await db.collection('campaignCloudRuntime').doc(snapshotId).get();
  const control = runtime.exists ? runtime.data() : null;
  if (!control || control['status'] !== 'active' || control['private'] !== true ||
      control['sourceSnapshotId'] !== snapshotId || control['sourceSnapshotReconciled'] !== true ||
      control['applicationEnabled'] !== true || control[PUBLIC_TRANSLATION_EDITS_FLAG] !== true)
    return unavailable();
}

export async function readApprovedContentTranslationEdits(
  options: Options,
): Promise<Record<string, string>> {
  if (!CONTENT_TRANSLATION_LOCALES.some(locale => locale === options.locale)) return unavailable();
  await assertPublishingEnabled(options);
  const overlay = await readOverlayRows(options.db, options.snapshotId, CONTENT_TRANSLATION_TABLE, {useCache: true});
  const translations: Record<string, string> = {};
  for (const {row} of overlay) {
    // Rows are validated on write; re-checking here keeps a damaged or
    // foreign row from ever reaching the public response.
    if (!isContentTranslationRow(row) || row.locale !== options.locale || row.review_state !== 'approved' ||
        !publicEntity(row.entity_type, row.entity_id)) continue;
    translations[publicTranslationKey(row)] = row.translated_text;
  }
  return translations;
}
