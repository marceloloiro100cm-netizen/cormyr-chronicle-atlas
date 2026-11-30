import {describe,it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {draftSusfridun,provisionSusfridun} from './manual-onboard-susfridun';
const SNAP='a'.repeat(64),hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const root='campaignCloudRuntime/'+SNAP,stage='migrationDomainStage/'+SNAP;
function fixture(){
 const docs=new Map<string,any>([
  [stage,{status:'complete',private:true}],
  ['migrationAuthStage/'+SNAP,{status:'complete',private:true}],
  ['migrationNobleHouseStage/'+SNAP,{status:'complete',private:true}],
  ['migrationTimeEngineStage/'+SNAP,{status:'complete',private:true}],
  [root,{status:'active',private:true,applicationEnabled:true,sourceSnapshotId:SNAP,
    sourceSnapshotReconciled:true}],
  [stage+'/access/gm',{userId:'gm',profile:'narrador',admin:true,active:true,
    requirePasswordChange:false}],
  ['migrationTimeEngineStage/'+SNAP+'/calendar/current',{year:1522,month:9,version:3}],
 ]);
 const users=new Map<string,any>([['gm',{uid:'gm',disabled:false,email:'gm@example.test'}]]);
 let creates=0,deletes=0,beforeTransaction=()=>{};
 const ref=(path:string):any=>({
  path,collection:(name:string)=>ref(path+'/'+name),
  doc:(id:string)=>ref(path+'/'+id),
  limit:()=>ref(path),
  get:async()=>{
   if(docs.has(path))return {exists:true,data:()=>docs.get(path)};
   const entries=[...docs].filter(([p])=>
     p.startsWith(path+'/')&&p.slice(path.length+1).split('/').length===1);
   return {exists:false,data:()=>undefined,
     docs:entries.map(([p,v])=>({id:p.split('/').at(-1),data:()=>v,exists:true}))};
  },
 });
 const db={
  collection:(name:string)=>ref(name),
  runTransaction:async(fn:(tx:any)=>Promise<unknown>)=>{
   beforeTransaction();
   const staged=new Map<string,unknown>();
   const result=await fn({
    get:(r:any)=>r.get(),
    create:(r:any,data:unknown)=>{
     if(docs.has(r.path)||staged.has(r.path))throw Error('exists');
     staged.set(r.path,data);
    },
   });
   for(const [key,value] of staged)docs.set(key,value);
   return result;
  },
 };
 const auth={
  getUserByEmail:async(email:string)=>{
   const x=[...users.values()].find(u=>u.email===email);
   if(!x)throw Object.assign(Error('not-found'),{code:'auth/user-not-found'});
   return {...x};
  },
  createUser:async(req:any)=>{
   creates++;
   const user={uid:'susfridun-uid',...req};
   users.set(user.uid,user);
   return user;
  },
  updateUser:async(uid:string,req:any)=>{
   const existing=users.get(uid);
   if(!existing)throw Error('missing');
   users.set(uid,{...existing,...req});
  },
  deleteUser:async(uid:string)=>{deletes++;users.delete(uid);},
 };
 const request={email:'new-owner@example.test',name:'Owner for Susfridun',
   initialPassword:'Correct-Horse-Staple-99',actorUid:'gm'};
 return {db,auth,docs,users,request,creates:()=>creates,
   deletes:()=>deletes,beforeTransaction:(cb:()=>void)=>{beforeTransaction=cb;}};
}
describe('Admin onboarding Susfridun',()=>{
 it('cria apenas rascunho, dono e permissões da Casa, sem atributos nem compras',async()=>{
  const f=fixture();
  const r=await provisionSusfridun({db:f.db as any,auth:f.auth as any,request:f.request});
  expect(r).toMatchObject({houseId:'susfridun',phase:'draft',
    attributesInitialized:false,purchasesCreated:0,passwordRotationRequired:true});
  const h=f.docs.get(stage+'/houses/'+hash('house:susfridun'));
  expect(h).toMatchObject({name:'Susfridun',region:'Dragon Coast',season:2,active:true});
  const sheet=f.docs.get('migrationNobleHouseStage/'+SNAP+'/sheets/'+hash('noble-sheet:susfridun'));
  expect(sheet.version).toBe(0);
  expect(sheet.state).toMatchObject({
    phase:'draft',creationStep:0,houseId:'susfridun',month:1522*12+9,
    budget:null,domains:[],holdings:[],units:[],projects:[],court:[],treasury:0});
  expect(sheet.state.identity.motto).toBe('Our Fist Is Your Instrument');
  const account=f.docs.get(root+'/accountAccess/susfridun-uid');
  expect(account).toMatchObject({
    admin:false,profile:'jogador',memberHouseIds:['susfridun'],
    editHouseIds:['susfridun'],attrHouseIds:[],
    requirePasswordChange:true,active:true});
  expect(f.users.get('susfridun-uid').disabled).toBe(false);
  expect(f.docs.size).toBe(12);
 });
 it('não transfere conta existente e não escreve dados da Casa',async()=>{
  const f=fixture();
  await f.auth.createUser({email:f.request.email,password:'some-password',
    displayName:'Different',disabled:false});
  await expect(provisionSusfridun({db:f.db as any,auth:f.auth as any,
    request:f.request})).rejects.toThrow('email_already_registered');
  expect(f.docs.has(stage+'/houses/'+hash('house:susfridun'))).toBe(false);
 });
 it('revalida o Narrador dentro da transação e revoga Auth após falha',async()=>{
  const f=fixture();
  f.beforeTransaction(()=>{f.docs.get(stage+'/access/gm').active=false;});
  await expect(provisionSusfridun({db:f.db as any,auth:f.auth as any,
    request:f.request})).rejects.toThrow('authorization_changed');
  expect(f.deletes()).toBe(1);
  expect(f.users.has('susfridun-uid')).toBe(false);
  expect(f.docs.has(stage+'/houses/'+hash('house:susfridun'))).toBe(false);
 });
 it('recusa estado migrado sem runtime aprovado',async()=>{
  const f=fixture();
  f.docs.get(root).sourceSnapshotReconciled=false;
  await expect(provisionSusfridun({db:f.db as any,auth:f.auth as any,
    request:f.request})).rejects.toThrow('cloud_runtime_not_ready');
  expect(f.creates()).toBe(0);
 });
 it('usa ficha sem recursos atribuídos até a conclusão manual',()=>{
  const draft=draftSusfridun(1522*12+9);
  expect(Object.values(draft.base).every(n=>n===0)).toBe(true);
  expect(draft.method).toBe('budget');
  expect(draft.budget).toBeNull();
  expect(draft.holdings).toEqual([]);
  expect(draft.phase).toBe('draft');
 });
});
