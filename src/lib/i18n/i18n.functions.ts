import {legacyServerFn} from '@/lib/legacy-server-fn';

type TranslationItem={entity_type:string;entity_id:string;field_name:string;locale:string;translated_text:string};

/**
 * Legacy batch editing stays refused. Translations are edited by the Narrator
 * in the Firebase workspace (campaign_public_translations, see
 * src/lib/i18n/content-translations.ts); public reads go through
 * /api/public/translations.
 */
export const upsertTranslationsBatch=legacyServerFn<{data:{items:TranslationItem[]}},{message:string}>('upsertTranslationsBatch');
