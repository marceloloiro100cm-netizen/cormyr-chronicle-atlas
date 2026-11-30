/**
 * One-time MANUAL, audited onboarding of a new campaign House and its owner.
 * Does not bypass Firebase authentication or authorization. Uses an approved
 * administrator ADC identity and checks the effective Narrator actor.
 *
 * Intentionally no email, password, UIDs or credentials in source control.
 * Do not run from a browser, a public endpoint or automated CI on push.
 */
import {createHash,randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {newHouseState} from '../../src/lib/house/types.ts';

const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const SNAP=/^[a-f0-9]{64}$/;
const EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const HOUSE_ID='susfridun';
export const FOLDER_URL='https://drive.google.com/drive/folders/1glQEIhE2R9rtiyOUmwGFeBQXKBTOdNSQ?usp=sharing';
export const HOUSE_NAME='Susfridun';
const fail=(code:string):never=>{throw Error(code);};
type Reference={get:()=>Promise<{exists:boolean;data:()=>any;id?:string}>;collection:(key:string)=>Reference;doc:(key:string)=>Reference;limit:(count:number)=>Reference;};
type Firestore={
 collection:(name:string)=>Reference;
 runTransaction:(fn:(tx:{
   get:(ref:Reference)=>Promise<{exists:boolean;data:()=>any}>;
   create:(ref:Reference,values:unknown)=>void;
 })=>Promise<unknown>)=>Promise<unknown>;
};
type AuthUser={uid:string;disabled:boolean;email?:string};
type Auth={
 getUserByEmail:(email:string)=>Promise<AuthUser>;
 createUser:(properties:{email:string;password:string;displayName:string;disabled:boolean})=>Promise<AuthUser>;
 updateUser:(uid:string,properties:{disabled:boolean})=>Promise<unknown>;
 deleteUser:(uid:string)=>Promise<unknown>;
};
type Request={email:string;name:string;initialPassword:string;actorUid:string};
const source=(r:Request)=>{
 if(!EMAIL.test(r.email)||r.email.length>200||r.name.length<2||r.name.length>160||
   r.initialPassword.length<12||r.initialPassword.length>128||
   !/^[A-Za-z0-9_-]{1,128}$/.test(r.actorUid))fail('invalid_provision_input');
 return {email:r.email.toLowerCase(),name:r.name.trim()};
};
export function draftSusfridun(month:number){
 if(!Number.isSafeInteger(month)||month<=0)fail('invalid_campaign_calendar');
 const state=newHouseState(HOUSE_ID,'Dragon Coast',month);
 state.identity.motto='Our Fist Is Your Instrument';
 state.identity.crestPath='assets/dragoncoast-susfridun.png';
 state.identity.notes='Casa em rascunho: atributos, recursos, tesouro e compras serão preenchidos manualmente.';
 return state;
}
/** Execute only with an operator-controlled, audited service account.
 * A preexisting email aborts before any writes; never hijack another user.
 */
export async function provisionSusfridun({
 db,auth,request,now=()=>new Date().toISOString(),
}:{
 db:Firestore;auth:Auth;request:Request;now?:()=>string;
}){
 const {email,name}=source(request);
 const roots=await db.collection('migrationDomainStage').limit(2).get() as any;
 if(!Array.isArray(roots.docs)||roots.docs.length!==1||!SNAP.test(roots.docs[0].id))
   fail('source_snapshot_not_unique');
 const snapshot=roots.docs[0].id;
 const domain=db.collection('migrationDomainStage').doc(snapshot);
 const authStage=db.collection('migrationAuthStage').doc(snapshot);
 const noble=db.collection('migrationNobleHouseStage').doc(snapshot);
 const time=db.collection('migrationTimeEngineStage').doc(snapshot);
 const runtime=db.collection('campaignCloudRuntime').doc(snapshot);
 const house=domain.collection('houses').doc(hash('house:'+HOUSE_ID));
 const sheet=noble.collection('sheets').doc(hash('noble-sheet:'+HOUSE_ID));
 const actor=domain.collection('access').doc(request.actorUid);
 const calendar=time.collection('calendar').doc('current');
 const rootDocs=await Promise.all([
  domain.get(),authStage.get(),noble.get(),time.get(),runtime.get(),
  house.get(),sheet.get(),actor.get(),calendar.get(),
 ]);
 const [dom,authRoot,nobleRoot,timeRoot,live,h,s,gm,c]=rootDocs;
 if([dom,authRoot,nobleRoot,timeRoot].some(x=>!x.exists||
   x.data()?.status!=='complete'||x.data()?.private!==true))
   fail('migration_stages_not_verified');
 const rt=live.data();
 if(!live.exists||rt?.status!=='active'||rt.private!==true||
   rt.applicationEnabled!==true||rt.sourceSnapshotReconciled!==true||
   rt.sourceSnapshotId!==snapshot)fail('cloud_runtime_not_ready');
 if(h.exists||s.exists)fail('house_or_draft_already_exists');
 if(!gm.exists||gm.data()?.userId!==request.actorUid||gm.data()?.profile!=='narrador'||
   gm.data()?.admin!==true||gm.data()?.active!==true||
   gm.data()?.requirePasswordChange!==false)fail('narrator_not_authorized');
 const date=c.data();
 if(!c.exists||!Number.isInteger(date?.year)||date.year<1||date.year>9999||
   !Number.isInteger(date?.month)||date.month<0||date.month>11)
   fail('calendar_not_verified');
 const month=date.year*12+date.month;
 const draft=draftSusfridun(month);
 // Firebase Auth is the sole identity source, not a fabricated access record.
 try{
  await auth.getUserByEmail(email);
  fail('email_already_registered');
 }catch(error:any){
  if(error?.message==='email_already_registered')throw error;
  if(error?.code!=='auth/user-not-found')throw error;
 }
 const user=await auth.createUser({email,password:request.initialPassword,
   displayName:name,disabled:true});
 const uid=user.uid,account=runtime.collection('accountAccess').doc(uid);
 const requestRef=runtime.collection('accountRequests').doc(hash('manual-house:'+HOUSE_ID));
 const audit=runtime.collection('accountAudits').doc(hash('manual-house:'+HOUSE_ID));
 const at=now();
 const data={
  userId:uid,name,email,profile:'jogador',admin:false,active:true,
  playerId:randomUUID(),memberHouseIds:[HOUSE_ID],editHouseIds:[HOUSE_ID],
  attrHouseIds:[],rosterHouseId:HOUSE_ID,requirePasswordChange:true,
  version:1,updatedBy:request.actorUid,updatedAt:at,source:'authorized-manual-provision',
 };
 try{
  await db.runTransaction(async tx=>{
   const reads=await Promise.all([
    tx.get(domain),tx.get(runtime),tx.get(actor),tx.get(house),
    tx.get(sheet),tx.get(account),tx.get(requestRef),tx.get(audit),tx.get(calendar),
   ]);
   const [currentStage,currentLive,currentActor,currentHouse,currentSheet,
    existingAccount,previousReq,previousAudit,currentCalendar]=reads;
   if(currentStage.data()?.status!=='complete'||
     currentLive.data()?.sourceSnapshotReconciled!==true||
     currentLive.data()?.applicationEnabled!==true||
     currentActor.data()?.userId!==request.actorUid||
     currentActor.data()?.profile!=='narrador'||
     currentActor.data()?.admin!==true||
     currentActor.data()?.active!==true||
     currentActor.data()?.requirePasswordChange!==false)
     fail('authorization_changed');
   if(currentHouse.exists||currentSheet.exists||existingAccount.exists||
     previousReq.exists||previousAudit.exists)fail('registration_conflict');
   if(currentCalendar.data()?.version!==date.version||
     currentCalendar.data()?.year!==date.year||
     currentCalendar.data()?.month!==date.month)fail('calendar_changed');
   tx.create(house,{sourceId:HOUSE_ID,name:HOUSE_NAME,region:'Dragon Coast',
     season:2,active:true,source:'manual-narrator-onboarding',
     driveFolderUrl:FOLDER_URL,createdBy:request.actorUid,createdAt:at});
   tx.create(sheet,{houseId:HOUSE_ID,state:draft,version:0,
     updatedBy:request.actorUid,updatedAt:at,syncState:'pending'});
   tx.create(account,data);
   tx.create(requestRef,{actorUid:request.actorUid,targetUid:uid,
     action:'manual_house_onboard',houseId:HOUSE_ID,at});
   tx.create(audit,{actorUid:request.actorUid,targetUid:uid,
     action:'create',houseId:HOUSE_ID,version:1,at});
  });
 }catch(error){
  // Failed Firestore authorization must not leave a usable Auth identity.
  try{await auth.deleteUser(uid);}catch{await auth.updateUser(uid,{disabled:true});}
  throw error;
 }
 // A failure here leaves a disabled Auth user; it cannot log in until
 // a verified operator reconciles the account. Never silently retry creation.
 await auth.updateUser(uid,{disabled:false});
 return {houseId:HOUSE_ID,uid,profile:'jogador',phase:'draft',
  attributesInitialized:false,purchasesCreated:0,
  passwordRotationRequired:true};
}
async function main(){
 if(process.argv.slice(2).join(' ')!=='--execute-manual')fail('manual_execute_flag_required');
 if(process.env.GOOGLE_CLOUD_PROJECT!=='cormyr'||
    process.env.CORMYR_MANUAL_APPROVAL!=='SUSFRIDUN_2026_11_30')
   fail('operator_approval_required');
 const req={
  email:process.env.CORMYR_ONBOARD_EMAIL??'',
  name:process.env.CORMYR_ONBOARD_NAME??'',
  initialPassword:process.env.CORMYR_ONBOARD_INITIAL_PASSWORD??'',
  actorUid:process.env.CORMYR_NARRATOR_UID??'',
 };
 source(req);
 const [{initializeApp,applicationDefault,deleteApp},{getAuth},{getFirestore}]=
  await Promise.all([import('firebase-admin/app'),import('firebase-admin/auth'),
   import('firebase-admin/firestore')]);
 const app=initializeApp({projectId:'cormyr',credential:applicationDefault()},
   'cormyr-susfridun-manual-onboard');
 try{
  const result=await provisionSusfridun({db:getFirestore(app) as unknown as Firestore,
   auth:getAuth(app) as unknown as Auth,request:req});
  // Never print a password or email into operator logs.
  process.stdout.write(JSON.stringify({status:'created',houseId:result.houseId,
   phase:result.phase,passwordRotationRequired:result.passwordRotationRequired})+'\n');
 }finally{await deleteApp(app);}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 main().catch(()=>{
  process.stderr.write('MANUAL_ONBOARDING_NOT_COMPLETED: verify Auth/Firestore before retry.\n');
  process.exitCode=1;
 });
}
