import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {PUBLIC_TRANSLATION_ENTITY_TYPES,isPublicTranslationEntityType}
 from '@/lib/i18n/public-translations';

const read=(path:string)=>readFileSync(path,'utf8');

describe('Homologação · catálogo e traduções públicos com privilégio mínimo',()=>{
 it('permite apenas tipos de tradução destinados ao público',()=>{
  expect(PUBLIC_TRANSLATION_ENTITY_TYPES).toEqual(['region','house','constitution']);
  for(const type of ['record','event','adventure','catalog_item','festival']){
   expect(isPublicTranslationEntityType(type)).toBe(false);
  }
  expect(isPublicTranslationEntityType('house')).toBe(true);
 });
 it('não inclui arquivo integral no JSON do catálogo público',()=>{
  const route=read('src/routes/api/public/catalog.ts');
  expect(route).toContain('readApprovedFirebasePublicCatalog');
  expect(route).toContain('CORMYR_FIREBASE_PUBLIC_CATALOG_ENABLED');
  expect(route).not.toContain('resolvePublicSupabase');
  expect(route).not.toContain('archive_data');
  const service=read('src/lib/public/firebase-public-content.server.ts');
  expect(service).toContain('publicReviewed');
  expect(service).toContain('playerHouses');
  expect(service).not.toContain('createClient');
 });
 it('limita tanto a rota pública como a função server-side das traduções',()=>{
  const route=read('src/routes/api/public/translations.ts');
  const fn=read('src/lib/i18n/context.tsx');
  const editor=read('src/lib/i18n/i18n.functions.ts');
  expect(route).toContain('readApprovedFirebasePublicTranslations');
  expect(route).toContain('CORMYR_FIREBASE_PUBLIC_TRANSLATIONS_ENABLED');
  expect(route).not.toContain('resolvePublicSupabase');
  const service=read('src/lib/public/firebase-public-content.server.ts');
  expect(service).toContain('PUBLIC_TRANSLATION_ENTITY_TYPES');
  expect(service).toContain('publicReviewed');
  // The browser reads only the approved public route and re-projects it
  // locally; it never falls back to the old database.
  expect(fn).toContain('/api/public/translations?locale=');
  expect(fn).toContain('projectFirebaseDynamicTranslations');
  expect(fn).not.toContain("supabase");
  expect(fn).not.toContain("campaign_translations");
  // Translation editing stays refused (no writes, no legacy auth).
  expect(editor).toContain("legacyServerFn");
  expect(editor).not.toContain(".upsert(");
  expect(editor).not.toContain("requireSupabaseAuth");
 });
 it('mantém a leitura da ficha autenticada do vassalo, mas tira archive_data do papel anon',()=>{
  const vassal=read('src/components/house/vassal-sheet-preview.tsx');
  expect(vassal).toContain("select('id,name,region,public_reviewed,archive_data')");
 });
});
