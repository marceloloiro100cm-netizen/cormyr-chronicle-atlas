import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {firebaseOfficialModules} from '@/components/firebase/FirebaseOfficialFrame';

const source=(path:string)=>readFileSync(resolve(process.cwd(),path),'utf8');

describe('Teia de Relações — contrato de acesso e publicação',()=>{
  it('reserva a interface legada ao Narrador e libera uma entrada Firebase separada por perfil',()=>{
    expect(firebaseOfficialModules('narrador')).toContain('teia');
    expect(firebaseOfficialModules('jogador')).not.toContain('teia');
    expect(firebaseOfficialModules('editor')).not.toContain('teia');
    expect(firebaseOfficialModules(null)).not.toContain('teia');
  });
  it('não adiciona a Teia ao menu público ou ao Conselho legado protegido',()=>{
    const frame=source('src/components/firebase/FirebaseOfficialFrame.tsx');
    expect(frame).toContain("role==='narrador'");
    const legacy=source('src/components/players/narrator-missives-hub.tsx');
    expect(legacy).not.toContain("['teia','Teia de Relações']");
    const workspace=source('src/components/players/players-workspace.tsx');
    // Editor-Chefe: a Teia do Narrador entra no menu da Redação somente em modo de consulta.
    expect(workspace).toContain('<m.FirebaseNarratorRelations readOnly/>');
    expect(workspace).not.toContain('<FirebaseNarratorRelations/>');
    expect(workspace).toContain('teia:<Suspense');
    const shell=source('src/components/players/narrator/NarratorWorkspace.tsx');
    expect(shell).toContain("teiaAllowed=firebaseWorkspaceClient()!==null");
    expect(shell).toContain("teiaAllowed&&section==='teia'");
    expect(shell).toContain("<FirebaseNarratorRelations/>");
    expect(shell).toContain("entry[0]==='dossies'");
    expect(source('src/components/players/narrator/narrator-ui.tsx')).toContain("teia:");
    expect(source('public/cormyr/app.js')).not.toContain('Teia de Relações');
    const bridge=source('src/components/firebase/FirebaseCampaignWorkspace.tsx');
    // Sem botão flutuante: o Editor-Chefe abre a Teia pelo menu lateral da Redação.
    expect(bridge).not.toContain('<FirebaseRelationsAudienceLauncher');
    expect(bridge).not.toContain("(profile==='jogador'||profile==='editor')");
    expect(workspace).not.toContain('FirebaseRelationsAudiencePanel');
    expect(bridge).toContain('Áreas do Conselho do Jogador');
    expect(bridge).toContain('<FirebaseRelationsAudiencePanel/>');
    expect(bridge).toContain('relationsOpen');
    expect(bridge).toContain('<PlayersArea onSignOut={onSignOut}/>');
    const shared=source('src/components/relations/FirebaseRelationsAudience.tsx');
    // Só a visão do Jogador: o Editor-Chefe usa a Teia do Narrador em só leitura (menu da Redação).
    expect(shared).toContain("if(next.audience!=='jogador')throw");
    expect(shared).not.toContain("role==='editor'");
    expect(shared).not.toContain('FirebaseRelationsAudienceLauncher');
    expect(shared).toContain('export function FirebaseRelationsAudiencePanel()');
    expect(shared).toContain('<SharedContent/>');
    expect(shared).toContain("action:'audienceOverview'");
    expect(shared).not.toContain("action:'focusSpyArchive'");
    expect(shared).not.toContain("action:'focusSignals'");
    const service=source('src/server/firebase/cloud-relations-service.mjs');
    expect(service).toContain("return audienceRead(uid");
    expect(service).toContain("action==='publishBulletin'");
    expect(service).toContain("action==='submitPlayerProposal'");
    expect(service).toContain("action==='reviewPlayerProposal'");
  });
  it('bloqueia a rota no servidor por padrão e sem sessão',()=>{
    const route=source('src/routes/api/firebase-cloud-relations.ts');
    expect(route).toContain("CORMYR_FIREBASE_CLOUD_RELATIONS_ENABLED");
    expect(route).toContain("!=='true'");
    expect(route).toContain("CORMYR_FIREBASE_CLOUD_READ_ENABLED");
    expect(route).toContain("'private, no-store, max-age=0'");
    expect(route).toContain("request.headers.has('cookie')");
    expect(route).toContain('crossOriginRejected(request)');
    expect(route).toContain('authentication_required');
    expect(route).toContain('handlers:{POST:');
    expect(route).not.toContain('handlers:{GET:');
    const boundary=source('src/lib/archive-only.ts');
    expect(boundary).toContain("pathname === '/api/firebase-cloud-relations'");
    expect(boundary).toContain("handlerType !== 'serverFn'");
    expect(boundary).toContain("return handlerType === 'serverFn'");
  });
  it('autoriza pelo token e perfil efetivo do servidor, não por um campo do cliente',()=>{
    const service=source('src/server/firebase/cloud-relations-service.mjs');
    expect(service).toContain('auth.verifyIdToken(token,true)');
    expect(service).toContain('auth.getUser(decoded.uid)');
    expect(service).toContain('chooseCurrentAccountAccess(');
    expect(service).toContain('narratorAllowed(uid,effectiveScope)');
    expect(service).not.toContain('supabase');
    expect(service).not.toMatch(/tx\.(?:create|set|update|delete)\((?:domain|temporal|calendar|houses|access)\b/);
  });
  it('mantém a regra de negação de leitura e escrita direta no Firestore',()=>{
    const rules=source('firebase/firestore.rules');
    expect(rules).toMatch(/allow read, write: if false/);
    expect(source('apphosting.yaml')).toMatch(
      /variable: CORMYR_FIREBASE_CLOUD_RELATIONS_ENABLED\s+value: "true"\s+availability:\s+- RUNTIME/);
  });
});
