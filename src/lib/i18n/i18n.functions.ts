import {legacyServerFn} from '@/lib/legacy-server-fn';

type TranslationItem={entity_type:string;entity_id:string;field_name:string;locale:string;translated_text:string};

/**
 * Translation editing requires a NEW Firebase narrator-authorized, versioned
 * workflow with an approved public-review stage. Until then it is refused.
 * Public reads go through /api/public/translations (see context.tsx).
 */
export const upsertTranslationsBatch=legacyServerFn<{data:{items:TranslationItem[]}},{message:string}>('upsertTranslationsBatch');
