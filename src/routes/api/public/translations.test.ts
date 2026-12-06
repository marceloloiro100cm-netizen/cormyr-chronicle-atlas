import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';

const sources=vi.hoisted(()=>({stage:vi.fn(),edits:vi.fn()}));
vi.mock('@tanstack/react-router',()=>({createFileRoute:()=>()=>({})}));
vi.mock('@/lib/public/firebase-public-content-admin.server',()=>({publicContentFirestore:async()=>({})}));
vi.mock('@/lib/public/firebase-public-content.server',()=>({readApprovedFirebasePublicTranslations:sources.stage}));
vi.mock('@/lib/public/content-translation-edits.server',()=>({readApprovedContentTranslationEdits:sources.edits}));
import {readPublicTranslations} from './translations';

const ask=(locale='en')=>readPublicTranslations(new Request(`https://atlas.example/api/public/translations?locale=${locale}`));

beforeEach(()=>{
 vi.stubEnv('CORMYR_FIREBASE_PUBLIC_TRANSLATIONS_ENABLED','true');
 vi.stubEnv('CORMYR_FIREBASE_SNAPSHOT_ID','a'.repeat(64));
 vi.stubEnv('FIRESTORE_EMULATOR_HOST','');
 vi.stubEnv('FIREBASE_AUTH_EMULATOR_HOST','');
});
afterEach(()=>{vi.unstubAllEnvs();sources.stage.mockReset();sources.edits.mockReset();});

describe('public translations route',()=>{
 it("lets the Narrator's approved edits override the reviewed stage",async()=>{
  sources.stage.mockResolvedValue({translations:{'region:dragon-coast:description':'Stage','house:a:b':'House'}});
  sources.edits.mockResolvedValue({'region:dragon-coast:description':'Narrator'});
  const response=await ask();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({translations:{'region:dragon-coast:description':'Narrator','house:a:b':'House'}});
 });

 it('keeps serving one source while the other is unavailable',async()=>{
  sources.stage.mockRejectedValue(new Error('stage_unavailable'));
  sources.edits.mockResolvedValue({'region:ferlin:description':'Ferlin'});
  expect(await (await ask('de')).json()).toEqual({translations:{'region:ferlin:description':'Ferlin'}});
 });

 it('answers 503 only when both sources are unavailable, and 400 for unsupported languages',async()=>{
  sources.stage.mockRejectedValue(new Error('x'));
  sources.edits.mockRejectedValue(new Error('y'));
  expect((await ask()).status).toBe(503);
  expect((await ask('pt')).status).toBe(400);
 });

 it('stays closed while the public translation route is not enabled',async()=>{
  vi.stubEnv('CORMYR_FIREBASE_PUBLIC_TRANSLATIONS_ENABLED','false');
  expect((await ask()).status).toBe(503);
  expect(sources.edits).not.toHaveBeenCalled();
 });
});
