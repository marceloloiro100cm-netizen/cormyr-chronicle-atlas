import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createFirebaseAccountService} from './cloud-account-service.mjs';
import {currentAccountAccess} from './operational-account-access.mjs';

const SNAP='a'.repeat(64);
const hash=s=>createHash('sha256').update(s).digest('hex');
const root='campaignCloudRuntime/'+SNAP;
function fixture(){
 const documents=new Map([
  ['migrationDomainStage/'+SNAP,{status:'complete',private:true}],
  ['migrationAuthStage/'+SNAP,{status:'complete',private:true}],
  [root,{status:'active',private:true,applicationEnabled:true,
    sourceSnapshotId:SNAP,sourceSnapshotReconciled:true}],
  ['migrationDomainStage/'+SNAP+'/access/gm',{
   userId:'gm',profile:'narrador',admin:true,active:true,
   requirePasswordChange:false,playerId:null,memberHouseIds:[],editHouseIds:[],
  }],
  ['migrationDomainStage/'+SNAP+'/access/outsider',{
   userId:'outsider',profile:'jogador',admin:false,active:true,
   requirePasswordChange:false,playerId:'player-x',
   memberHouseIds:['house-a'],editHouseIds:[],
  }],
  ['migrationDomainStage/'+SNAP+'/houses/'+hash('house:house-a'),{
   sourceId:'house-a',active:true,season:2,
  }],
 ]);
 const ref=path=>({
  path,
  collection:name=>ref(path+'/'+name),
  doc:id=>ref(path+'/'+id),
  limit(){return this;},
  async get(){
   if(documents.has(path)){
    const v=documents.get(path);
    return {exists:true,id:path.split('/').at(-1),data:()=>v};
   }
   const entries=[...documents].filter(([p])=>
     p.startsWith(path+'/')&&p.slice(path.length+1).split('/').length===1);
   if(entries.length){
    const docs=entries.map(([p,v])=>({
      id:p.split('/').at(-1),exists:true,data:()=>v,
    }));
    return {docs,size:docs.length};
   }
   return {exists:false,size:0,docs:[],data:()=>undefined};
  },
 });
 let beforeTransaction=()=>{};
 const db={
  collection:name=>ref(name),
  async runTransaction(fn){
   await beforeTransaction();
   const tx={
    get:r=>r.get(),
    set:(r,v)=>documents.set(r.path,v),
    create:(r,v)=>{
      if(documents.has(r.path))throw Error('exists');
      documents.set(r.path,v);
    },
   };
   return fn(tx);
  },
 };
 const users=new Map([
  ['gm',{uid:'gm',email:'gm@example.test',disabled:false}],
  ['outsider',{uid:'outsider',email:'outsider@example.test',disabled:false}],
 ]);
 let created=0;
 const auth={
  verifyIdToken:async token=>({uid:token.includes('outsider')?'outsider':
     token.includes('new-account')?'new-account':'gm'}),
  getUser:async uid=>{
    const user=users.get(uid);
    if(!user)throw Error('missing');
    return {...user};
  },
  getUserByEmail:async email=>{
    const user=[...users.values()].find(x=>x.email===email);
    if(!user)throw Object.assign(Error('not found'),{code:'auth/user-not-found'});
    return {...user};
  },
  createUser:async input=>{
    created++;
    const uid='new-account';
    const user={uid,email:input.email,disabled:input.disabled,
      displayName:input.displayName};
    users.set(uid,user);
    return {...user};
  },
  updateUser:async(uid,patch)=>{
    const existing=users.get(uid);
    if(!existing)throw Error('unknown user');
    const next={...existing,...patch};users.set(uid,next);
    return {...next};
  },
  listUsers:async()=>({users:[...users.values()]}),
  revokeRefreshTokens:async()=>undefined,
 };
 const service=createFirebaseAccountService({
  db,auth,snapshotId:SNAP,projectId:'cormyr',enabled:true,env:{},
 });
 return {db,auth,service,documents,users,created:()=>created,
   beforeTransaction:fn=>{beforeTransaction=fn;}};
}
const input={
 requestKey:'request-example-01',expectedVersion:0,
 name:'Jogador Exemplo',email:'jogador@example.test',
 password:'SenhaSeguraExemplo123',profile:'jogador',
 active:true,requireChange:true,memberHouseIds:['house-a'],
 editHouseIds:['house-a'],attrHouseIds:[],
};
test('somente Narrador cria contas, com escopo canônico e sem alterar histórico',async()=>{
 const f=fixture();
 await assert.rejects(()=>f.service.submit('token-outsider',{...input,
   requestKey:'request-outsider-1'}),x=>x.code==='narrator_required');
 assert.equal(f.created(),0);
 const saved=await f.service.submit('token-narrator',{...input});
 assert.equal(saved.profile,'jogador');
 assert.equal(saved.requirePasswordChange,true);
 assert.equal(saved.active,true);
 assert.equal(f.users.get('new-account').disabled,false);
 assert.equal(f.documents.has('migrationDomainStage/'+SNAP+'/access/new-account'),false);
 const effective=await currentAccountAccess(f.db,SNAP,'new-account');
 assert.deepEqual(effective.memberHouseIds,['house-a']);
 assert.deepEqual(effective.editHouseIds,['house-a']);
 assert.equal(effective.admin,false);
 const repeated=await f.service.submit('token-narrator',{...input});
 assert.equal(repeated.duplicate,true);
 assert.equal(repeated.uid,saved.uid);
 assert.equal(f.created(),1);
 await assert.rejects(()=>f.service.submit('token-narrator',{
   ...input,name:'Outro jogador',
 }),x=>x.code==='request_key_conflict');
});
test('seleção de Casa sem fonte canônica recusa antes de criar Auth',async()=>{
 const f=fixture();
 await assert.rejects(()=>f.service.submit('token-narrator',{
  ...input,memberHouseIds:['house-b'],editHouseIds:['house-b'],
 }),x=>x.code==='invalid_house_scope');
 assert.equal(f.created(),0);
});
test('troca obrigatória remove bloqueio só depois do Firebase Auth aceitar a senha',async()=>{
 const f=fixture();
 await f.service.submit('token-narrator',input);
 const pending=await f.service.status('token-new-account');
 assert.equal(pending.requirePasswordChange,true);
 const result=await f.service.completePassword('token-new-account',{
  password:'NovaSenhaSegura12345',requestKey:'password-change-0001',
  expectedVersion:pending.version,
 });
 assert.equal(result.loginRequired,true);
 assert.equal(result.duplicate,false);
 const repeated=await f.service.completePassword('token-new-account',{
  password:'NovaSenhaSegura12345',requestKey:'password-change-0001',
  expectedVersion:pending.version,
 });
 assert.equal(repeated.duplicate,true);
 const changed=await f.service.status('token-new-account');
 assert.equal(changed.requirePasswordChange,false);
 assert.equal(f.documents.has('migrationDomainStage/'+SNAP+'/access/new-account'),false);
});


test('desativação e reativação exigem versão atual e preservam acesso à mesma Casa',async()=>{
 const f=fixture();
 const created=await f.service.submit('token-narrator',input);
 assert.equal(f.users.get(created.uid).disabled,false);
 const inactive=await f.service.submit('token-narrator',{
   ...input,targetUid:created.uid,expectedVersion:created.version,
   requestKey:'disable-account-001',active:false,password:undefined,
 });
 assert.equal(inactive.active,false);
 assert.equal(f.users.get(created.uid).disabled,true);
 const scope=await currentAccountAccess(f.db,SNAP,created.uid);
 assert.equal(scope.active,false);
 assert.deepEqual(scope.memberHouseIds,['house-a']);
 await assert.rejects(()=>f.service.submit('token-narrator',{
   ...input,targetUid:created.uid,expectedVersion:created.version,
   requestKey:'stale-version-001',active:true,password:undefined,
 }),e=>e.code==='version_conflict');
 assert.equal(f.users.get(created.uid).disabled,true);
 const enabled=await f.service.submit('token-narrator',{
   ...input,targetUid:created.uid,expectedVersion:inactive.version,
   requestKey:'enable-account-001',active:true,password:undefined,
 });
 assert.equal(enabled.active,true);
 assert.equal(f.users.get(created.uid).disabled,false);
 assert.deepEqual((await currentAccountAccess(f.db,SNAP,created.uid)).memberHouseIds,
   ['house-a']);
});

test('mesma chave com outro comando é recusada sem alterar a conta',async()=>{
 const f=fixture();
 const created=await f.service.submit('token-narrator',input);
 await assert.rejects(()=>f.service.submit('token-narrator',{
   ...input,active:false,
 }),e=>e.code==='request_key_conflict');
 const current=await currentAccountAccess(f.db,SNAP,created.uid);
 assert.equal(current.active,true);
 assert.equal(current.version,created.version);
});

test('Editor-Chefe não recebe Casa nem permissão de Narrador',async()=>{
 const f=fixture();
 const editor=await f.service.submit('token-narrator',{
   ...input,requestKey:'editor-create-001',profile:'editor',
   memberHouseIds:[],editHouseIds:[],attrHouseIds:[],
 });
 assert.equal(editor.profile,'editor');
 assert.equal(editor.playerId,null);
 assert.deepEqual(editor.memberHouseIds,[]);
 const access=await currentAccountAccess(f.db,SNAP,editor.uid);
 assert.equal(access.admin,false);
 await assert.rejects(()=>f.service.submit('token-narrator',{
   ...input,requestKey:'editor-invalid-001',profile:'editor',
 }),e=>e.code==='editor_without_house_required');
});

test('revogação de Narrador entre autenticação e transação bloqueia nova conta',async()=>{
 const f=fixture();
 f.beforeTransaction(()=>{
  f.documents.get('migrationDomainStage/'+SNAP+'/access/gm').active=false;
 });
 await assert.rejects(()=>f.service.submit('token-narrator',{
  ...input,requestKey:'revoked-narrator-01',
 }),e=>e.code==='account_operation_incomplete');
 const created=f.users.get('new-account');
 assert.ok(created);
 assert.equal(created.disabled,true);
 assert.equal(f.documents.has(root+'/accountAccess/new-account'),false);
 assert.equal(f.documents.has(root+'/accountRequests/'+hash('accounts:gm:revoked-narrator-01')),false);
});
test('Casa desativada após prévia e antes do commit não concede edição',async()=>{
 const f=fixture();
 f.beforeTransaction(()=>{
  f.documents.get('migrationDomainStage/'+SNAP+'/houses/'+hash('house:house-a')).active=false;
 });
 await assert.rejects(()=>f.service.submit('token-narrator',{
  ...input,requestKey:'revoked-house-01',
 }),e=>e.code==='account_operation_incomplete');
 assert.equal(f.users.get('new-account').disabled,true);
 assert.equal(f.documents.has(root+'/accountAccess/new-account'),false);
});
test('sobreposição indevida da identidade do Narrador impede gravação mesmo com token antigo',async()=>{
 const f=fixture();
 f.beforeTransaction(()=>{
  f.documents.set(root+'/accountAccess/gm',{
   userId:'gm',profile:'jogador',admin:false,active:true,
  });
 });
 await assert.rejects(()=>f.service.submit('token-narrator',{
  ...input,requestKey:'revoked-overlay-01',
 }),e=>e.code==='account_operation_incomplete');
 assert.equal(f.users.get('new-account').disabled,true);
 assert.equal(f.documents.has(root+'/accountAccess/new-account'),false);
});

const convite={email:'Amiga@Example.test ',name:'Amiga',active:true,requestKey:'invite-request-01',expectedVersion:0};
test('convite do jogo: só o Narrador grava, sem criar conta nem ficha, e pode bloquear depois',async()=>{
 const f=fixture();
 await assert.rejects(()=>f.service.setGameInvite('token-outsider',convite),x=>x.code==='narrator_required');
 await assert.rejects(()=>f.service.listGameInvites('token-outsider'),x=>x.code==='narrator_required');
 const saved=await f.service.setGameInvite('token-narrator',convite);
 assert.deepEqual(saved,{email:'amiga@example.test',name:'Amiga',active:true,version:1,duplicate:false});
 assert.equal(f.documents.get('gameInvites/amiga@example.test').active,true);
 assert.equal(f.created(),0);
 assert.equal([...f.documents.keys()].some(k=>k.includes('/accountAccess/')),false);
 const trail=[...f.documents].filter(([k])=>k.includes('/accountAudits/'));
 assert.equal(trail.length,1);assert.doesNotMatch(JSON.stringify(trail),/example\.test/);
 assert.equal((await f.service.setGameInvite('token-narrator',convite)).duplicate,true);
 await assert.rejects(()=>f.service.setGameInvite('token-narrator',{...convite,active:false}),x=>x.code==='request_key_conflict');
 await assert.rejects(()=>f.service.setGameInvite('token-narrator',{...convite,requestKey:'invite-request-02'}),x=>x.code==='version_conflict');
 const off=await f.service.setGameInvite('token-narrator',{...convite,active:false,requestKey:'invite-request-03',expectedVersion:1});
 assert.equal(off.active,false);
 assert.deepEqual((await f.service.listGameInvites('token-narrator')).items,[{email:'amiga@example.test',name:'Amiga',active:false,version:2}]);
});
test('convite do jogo: recusa e-mail inválido e quem já tem ficha no site; aceita convite antigo sem versão',async()=>{
 const f=fixture(),bad=(p,code)=>assert.rejects(()=>f.service.setGameInvite('token-narrator',{...convite,...p}),x=>x.code===code);
 await bad({email:'a/b@example.test'},'invalid_account_email');await bad({email:'sem-arroba'},'invalid_account_email');
 await bad({name:'x@y.zz'},'invalid_account_request');await bad({active:'sim'},'invalid_account_request');
 await bad({email:'outsider@example.test'},'email_already_registered');
 f.documents.set('gameInvites/velha@example.test',{active:true});
 assert.deepEqual((await f.service.listGameInvites('token-narrator')).items,[{email:'velha@example.test',name:null,active:true,version:0}]);
 assert.equal((await f.service.setGameInvite('token-narrator',{...convite,email:'velha@example.test',active:false})).version,1);
});
