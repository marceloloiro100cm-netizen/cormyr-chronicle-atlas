import {HEX64 as SHA} from './validators.mjs';
/** Contas do Firebase, com alterações somente no runtime operacional.
 * Não reescreve migrationDomainStage, migração de senhas, fichas ou histórico.
 * Falha fechado quando o runtime ou as permissões não estão reconciliados.
 */
import {createHash,randomUUID} from 'node:crypto';
import {currentAccountAccess,listCurrentAccountAccess,
  operationalAccessCollection} from './operational-account-access.mjs';
import {readHouseDoc,txReadHouseDoc} from './operational-houses.mjs';

const ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const EMAIL=/^[^\s@]{1,100}@[^\s@]{1,150}\.[^\s@]{2,24}$/;
const KEY=/^[a-zA-Z0-9_-]{8,128}$/;
/** O Hall lê no máximo 100 convites (game-access-gate.mjs). */
const INVITE_LIMIT=100;
const hash=text=>createHash('sha256').update(text).digest('hex');
const error=(code,status=400)=>Object.assign(Error(code),{code,status});
const deny=(code,status)=>{throw error(code,status);};
const asObject=v=>v&&typeof v==='object'&&!Array.isArray(v);
const listIds=v=>Array.isArray(v)&&v.length<=10&&
 v.every(x=>typeof x==='string'&&ID.test(x))&&new Set(v).size===v.length;
const asPassword=v=>typeof v==='string'&&v.length>=10&&v.length<=128;
const truth=v=>v===true||v===false;
const runtimeReady=(root,snapshot)=>root?.status==='active'&&root.private===true&&
 root.applicationEnabled===true&&root.sourceSnapshotId===snapshot&&
 root.sourceSnapshotReconciled===true;
const publicResult=a=>({
 uid:a.userId,playerId:a.playerId??null,name:a.name??null,
 profile:a.profile,active:a.active,memberHouseIds:a.memberHouseIds,
 editHouseIds:a.editHouseIds,attrHouseIds:a.attrHouseIds??[],
 rosterHouseId:a.rosterHouseId??null,
 requirePasswordChange:a.requirePasswordChange,version:a.version??0,
});

export function createFirebaseAccountService({
 db,auth,snapshotId,enabled=false,projectId,env=process.env,
 now=()=>new Date().toISOString(),
}={}){
 if(!enabled||projectId!=='cormyr'||!SHA.test(snapshotId??'')||
   env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST||
   typeof db?.runTransaction!=='function'||
   typeof auth?.verifyIdToken!=='function'||typeof auth?.getUser!=='function')
   deny('account_service_disabled',503);
 const domain=db.collection('migrationDomainStage').doc(snapshotId);
 const authStage=db.collection('migrationAuthStage').doc(snapshotId);
 const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
 const accounts=operationalAccessCollection(db,snapshotId);
 const requests=runtime.collection('accountRequests');
 const audit=runtime.collection('accountAudits');
 async function actor(token){
  if(typeof token!=='string'||token.length<10||token.length>10000)
   deny('authentication_required',401);
  let decoded,u;
  try{
   decoded=await auth.verifyIdToken(token,true);
   if(!ID.test(decoded?.uid))deny('authentication_required',401);
   u=await auth.getUser(decoded.uid);
  }catch{deny('authentication_required',401);}
  if(!u||u.uid!==decoded.uid||u.disabled)deny('authentication_required',401);
  return decoded.uid;
 }
 async function gate(){
  const docs=await Promise.all([domain.get(),authStage.get(),runtime.get()]);
  if(docs.slice(0,2).some(d=>!d.exists||d.data()?.status!=='complete'||d.data()?.private!==true)||
    !docs[2].exists||!runtimeReady(docs[2].data(),snapshotId))
   deny('account_runtime_not_ready',503);
 }
 async function narrator(token){
  const uid=await actor(token);
  const access=await currentAccountAccess(db,snapshotId,uid);
  if(access?.userId!==uid||access.profile!=='narrador'||access.admin!==true||
     access.active!==true||access.requirePasswordChange!==false||
     !listIds(access.memberHouseIds)||access.memberHouseIds.length||
     !listIds(access.editHouseIds)||access.editHouseIds.length)
   deny('narrator_required',403);
  await gate();
  return uid;
 }
 async function allowedHouses(member,edit,attr){
  if(!listIds(member)||!listIds(edit)||!listIds(attr)||
     edit.some(id=>!member.includes(id))||
     attr.some(id=>!edit.includes(id)))deny('invalid_house_scope');
  const docs=await Promise.all(member.map(id=>readHouseDoc(db,snapshotId,id)));
  if(docs.some((d,i)=>!d.exists||d.data()?.sourceId!==member[i]||
     d.data()?.active!==true||d.data()?.season!==2))
   deny('invalid_house_scope',403);
 }
 function normalizeAccount(input,old){
  if(!asObject(input)||!['jogador','editor'].includes(input.profile)||
     typeof input.name!=='string'||input.name.trim().length<2||
     input.name.length>160||!truth(input.active)||
     !truth(input.requireChange)||!listIds(input.memberHouseIds)||
     !listIds(input.editHouseIds)||!listIds(input.attrHouseIds))
   deny('invalid_account_request');
  if(input.profile==='editor'&&(input.memberHouseIds.length||
     input.editHouseIds.length||input.attrHouseIds.length))
   deny('editor_without_house_required');
  if(input.profile==='jogador'&&!input.memberHouseIds.length)
   deny('player_house_required');
  if(old&&(old.profile==='narrador'||old.admin===true))
   deny('narrator_cannot_be_reassigned',403);
  if(old&&old.profile!==input.profile&&old.profile!==null&&
     old.profile!==undefined)deny('role_transfer_requires_review',409);
  if(typeof input.email!=='string'||!EMAIL.test(input.email.trim().toLowerCase()))
   deny('invalid_account_email');
  const initial=!old;
  if(initial&&!asPassword(input.password))deny('initial_password_required');
  if(input.password!==undefined&&!asPassword(input.password))
   deny('invalid_initial_password');
  const members=[...input.memberHouseIds],edits=[...input.editHouseIds];
  const attrs=[...input.attrHouseIds];
  return {userId:old?.userId??null,name:input.name.trim(),email:input.email.trim().toLowerCase(),
   profile:input.profile,admin:false,
   active:input.active,
   playerId:input.profile==='editor'?null:old?.playerId??randomUUID(),
   memberHouseIds:members,editHouseIds:edits,attrHouseIds:attrs,
   rosterHouseId:input.profile==='editor'?null:members[0],
   // Admin cannot silently waive an outstanding required password rotation.
   requirePasswordChange:initial||Boolean(input.password)||
     old?.requirePasswordChange===true||input.requireChange===true,
  };
 }
 function digestInput(a){
  // Nunca persistir senha, nem hash reutilizável de senha.
  return hash(JSON.stringify([
   a.name,a.email,a.profile,a.active,a.playerId,
   a.memberHouseIds,a.editHouseIds,a.attrHouseIds,a.requirePasswordChange,
  ]));
 }
 async function submit(token,input){
  const actorUid=await narrator(token);
  if(!asObject(input)||typeof input.requestKey!=='string'||
     !KEY.test(input.requestKey)||
     (input.targetUid!==undefined&&
       (typeof input.targetUid!=='string'||!ID.test(input.targetUid)))||
     !Number.isSafeInteger(input.expectedVersion)||input.expectedVersion<0)
   deny('invalid_account_request');
  // A mesma chave nunca pode representar outro comando. A senha em texto
  // claro e qualquer derivação dela não são persistidas nem registradas.
  const commandFingerprint=hash(JSON.stringify([
    input.targetUid??null,input.expectedVersion,input.name,input.email,
    input.profile,input.active,input.requireChange,
    input.memberHouseIds,input.editHouseIds,input.attrHouseIds,
    typeof input.password==='string',
  ]));
  const requestRef=requests.doc(hash('accounts:'+actorUid+':'+input.requestKey));
  const already=await requestRef.get();
  if(already.exists){
   if(already.data()?.actorUid!==actorUid||
      already.data()?.targetUid!==(input.targetUid??null)||
      already.data()?.commandFingerprint!==commandFingerprint)
    deny('request_key_conflict',409);
   const prior=already.data().result;
   // Recuperar apenas se a versão atual ainda for a mesma da operação:
   // uma repetição antiga jamais pode reativar conta desativada depois.
   if(!prior||typeof prior.uid!=='string'||!ID.test(prior.uid))
     deny('request_key_conflict',409);
   const current=await currentAccountAccess(db,snapshotId,prior.uid);
   if(!current||current.version!==prior.version||
      current.active!==prior.active)
     deny('request_superseded',409);
   let user;
   try{user=await auth.getUser(prior.uid);}catch{deny('account_recovery_pending',503);}
   if(user.disabled===prior.active){
     try{await auth.updateUser(prior.uid,{disabled:!prior.active});}
     catch{deny('account_recovery_pending',503);}
   }
   return {...prior,duplicate:true};
  }
  const target=input.targetUid??null;
  const old=target?await currentAccountAccess(db,snapshotId,target):null;
  if(target&&(!old||old.profile==='narrador'))
   deny('account_not_found',404);
  if((old?.version??0)!==input.expectedVersion)deny('version_conflict',409);
  const next=normalizeAccount(input,old);
  await allowedHouses(next.memberHouseIds,next.editHouseIds,next.attrHouseIds);
  let person=null,created=false;
  if(target){
   try{person=await auth.getUser(target);}catch{deny('account_not_found',404);}
   if(person.email?.toLowerCase()!==next.email)
    deny('email_change_requires_separate_review',409);
  }else{
   try{person=await auth.getUserByEmail(next.email);}catch(e){
    if(e?.code!=='auth/user-not-found')deny('account_lookup_unavailable',503);
   }
   if(person)deny('email_already_registered',409);
   try{
    person=await auth.createUser({
      email:next.email,password:input.password,displayName:next.name,disabled:true,
    });
    created=true;
   }catch{deny('account_creation_failed',503);}
  }
  const uid=person.uid;
  const nowAt=now();
  const account={...next,userId:uid,version:(old?.version??0)+1,
    updatedBy:actorUid,updatedAt:nowAt,source:'firebase-account-operations'};
  const f=digestInput(account);
  const key=hash('account-event:'+uid+':'+input.requestKey);
  try{
   // Bloquear a identidade durante a troca de escopo e/ou credencial.
   // Se o Firestore falhar, nenhum leitor antigo recebe uma sessão válida.
   if(!created&&person.disabled!==true)
     await auth.updateUser(uid,{disabled:true});
   if(!created&&input.password)
     await auth.updateUser(uid,{password:input.password,displayName:next.name});
   await db.runTransaction(async tx=>{
     // Revalidate the Narrator, target access and all selected Houses inside
     // the same transaction. An access revocation after token verification
     // must never authorize a stale account change.
     const [live,source,previous,request,actorArchived,actorOverlay,...houseDocs]=
       await Promise.all([
         tx.get(runtime),tx.get(domain.collection('access').doc(uid)),
         tx.get(accounts.doc(uid)),tx.get(requestRef),
         tx.get(domain.collection('access').doc(actorUid)),
         tx.get(accounts.doc(actorUid)),
         ...next.memberHouseIds.map(houseId=>txReadHouseDoc(tx,db,snapshotId,houseId)),
       ]);
     if(!runtimeReady(live.data(),snapshotId))
       deny('account_runtime_not_ready',503);
     const actorNow=actorArchived.data();
     if(actorOverlay.exists||actorNow?.userId!==actorUid||
        actorNow.profile!=='narrador'||actorNow.admin!==true||
        actorNow.active!==true||actorNow.requirePasswordChange!==false||
        !Array.isArray(actorNow.memberHouseIds)||actorNow.memberHouseIds.length||
        !Array.isArray(actorNow.editHouseIds)||actorNow.editHouseIds.length)
       deny('narrator_required',403);
     if(houseDocs.some((doc,i)=>!doc.exists||
        doc.data()?.sourceId!==next.memberHouseIds[i]||
        doc.data()?.active!==true||doc.data()?.season!==2))
       deny('invalid_house_scope',403);
     if(request.exists)deny('request_key_conflict',409);
     if(source.data()?.profile==='narrador')deny('narrator_cannot_be_reassigned',403);
     if(previous.exists&&(
        previous.data()?.userId!==uid||
        previous.data()?.profile!==next.profile||
        previous.data()?.admin!==false))
       deny('account_scope_changed',409);
     const version=previous.exists?previous.data()?.version??0:source.data()?.version??0;
     if(version!==input.expectedVersion)deny('version_conflict',409);
     if(created&&source.exists)deny('source_account_conflict',409);
     const result=publicResult(account);
     tx.set(accounts.doc(uid),account);
     tx.create(requestRef,{actorUid,targetUid:target,result,
       operationFingerprint:f,commandFingerprint,at:nowAt});
     tx.create(audit.doc(key),{actorUid,targetUid:uid,
       action:created?'create':'update',version:account.version,
       requestKeyDigest:hash(input.requestKey),at:nowAt});
   });
   // Sem habilitar uma conta antes de sua autorização estar persistida.
   await auth.updateUser(uid,{displayName:next.name,disabled:!next.active});
   if(!created&&typeof auth.revokeRefreshTokens==='function')
     await auth.revokeRefreshTokens(uid);
   return {...publicResult(account),duplicate:false};
  }catch{
   // Uma conta criada que não concluiu a autorização segue desabilitada.
   if(created)try{await auth.updateUser(uid,{disabled:true});}catch{/* revisão */ }
   deny('account_operation_incomplete',503);
  }
 }
 async function list(token){
  await narrator(token);
  const [all,users]=await Promise.all([
    listCurrentAccountAccess(db,snapshotId),auth.listUsers(1000),
  ]);
  if(!Array.isArray(users?.users)||users.pageToken)
    deny('account_inventory_unavailable',503);
  const byUid=new Map(users.users.map(u=>[u.uid,u]));
  return {items:all.filter(a=>
    a.profile!=='narrador'&&a.admin===false&&byUid.has(a.userId))
   .map(a=>{
     const user=byUid.get(a.userId);
     return {...publicResult(a),email:user.email??null,
       name:a.name??user.displayName??null};
   }),readOnly:true};
 }
 async function status(token){
  const uid=await actor(token);
  const v=await currentAccountAccess(db,snapshotId,uid);
  if(!v||v.userId!==uid)deny('access_denied',403);
  return {profile:v.profile,active:v.active===true,
   requirePasswordChange:v.requirePasswordChange===true,
   version:Number.isSafeInteger(v.version)?v.version:0};
 }
 async function completePassword(token,input){
  const uid=await actor(token);
  if(!asObject(input)||!asPassword(input.password)||
     typeof input.requestKey!=='string'||!KEY.test(input.requestKey)||
     !Number.isSafeInteger(input.expectedVersion)||input.expectedVersion<0)
    deny('invalid_password_request');
  await gate();
  const account=await currentAccountAccess(db,snapshotId,uid);
  if(!account||account.userId!==uid||account.active!==true||
     !['jogador','editor'].includes(account.profile))
    deny('password_change_not_allowed',403);
  const nowAt=now(),ref=accounts.doc(uid);
  const op=requests.doc(hash('password-request:'+uid+':'+input.requestKey));
  const auditRef=audit.doc(hash('password:'+uid+':'+input.requestKey));
  const already=await op.get();
  if(already.exists){
    if(already.data()?.actorUid!==uid||
       already.data()?.expectedVersion!==input.expectedVersion)
      deny('request_key_conflict',409);
    return {changed:true,loginRequired:true,duplicate:true};
  }
  if((account.version??0)!==input.expectedVersion)
    deny('version_conflict',409);
  // A nova senha fica só no provedor Auth; nenhuma derivação dela vai ao
  // Firestore, a logs ou à auditoria.
  try{await auth.updateUser(uid,{password:input.password});}
  catch{deny('password_update_failed',503);}
  try{
    await db.runTransaction(async tx=>{
      const [live,prev,request]=await Promise.all([
        tx.get(runtime),tx.get(ref),tx.get(op),
      ]);
      if(!runtimeReady(live.data(),snapshotId))
        deny('account_runtime_not_ready',503);
      if(request.exists)deny('request_key_conflict',409);
      const current=prev.exists?prev.data():account;
      if(current.userId!==uid||current.active!==true||
         current.profile==='narrador')deny('access_denied',403);
      if((current.version??0)!==input.expectedVersion)
        deny('version_conflict',409);
      const updated={...current,requirePasswordChange:false,
        version:input.expectedVersion+1,updatedBy:uid,updatedAt:nowAt};
      tx.set(ref,updated);
      tx.create(op,{actorUid:uid,targetUid:uid,
        expectedVersion:input.expectedVersion,version:updated.version,at:nowAt});
      tx.create(auditRef,{actorUid:uid,targetUid:uid,
        action:'password_completed',version:updated.version,
        requestKeyDigest:hash(input.requestKey),at:nowAt});
    });
    if(typeof auth.revokeRefreshTokens==='function')
      await auth.revokeRefreshTokens(uid);
    return {changed:true,loginRequired:true,duplicate:false};
  }catch{deny('password_updated_access_pending',503);}
 }

 async function googleStatus(token){
  const uid=await actor(token);
  const v=await currentAccountAccess(db,snapshotId,uid);
  if(!v||v.userId!==uid||v.active!==true||v.requirePasswordChange!==false)
    deny('access_denied',403);
  let user;
  try{user=await auth.getUser(uid);}catch{deny('account_lookup_unavailable',503);}
  const providers=Array.isArray(user?.providerData)?user.providerData:[];
  const google=providers.find(p=>p?.providerId==='google.com')??null;
  const hasPassword=providers.some(p=>p?.providerId==='password');
  return {
    linked:Boolean(google),
    googleEmail:typeof google?.email==='string'?google.email:null,
    hasPassword,
  };
 }
 async function prepareGoogleLink(token){
  const uid=await actor(token);
  await gate();
  const v=await currentAccountAccess(db,snapshotId,uid);
  if(!v||v.userId!==uid||v.active!==true||v.requirePasswordChange!==false)
    deny('access_denied',403);
  if(typeof auth.createCustomToken!=='function')
    deny('google_link_unavailable',503);
  try{
    const customToken=await auth.createCustomToken(uid);
    return {customToken};
  }catch{deny('google_link_unavailable',503);}
 }
 async function unlinkGoogle(token){
  const uid=await actor(token);
  await gate();
  const v=await currentAccountAccess(db,snapshotId,uid);
  if(!v||v.userId!==uid||v.active!==true||v.requirePasswordChange!==false)
    deny('access_denied',403);
  let user;
  try{user=await auth.getUser(uid);}catch{deny('account_lookup_unavailable',503);}
  const providers=Array.isArray(user?.providerData)?user.providerData:[];
  const hasPassword=providers.some(p=>p?.providerId==='password');
  if(!hasPassword)deny('password_required_to_unlink',409);
  if(!providers.some(p=>p?.providerId==='google.com'))
    return {linked:false,googleEmail:null,hasPassword:true};
  try{
    await auth.updateUser(uid,{providersToUnlink:['google.com']});
    return {linked:false,googleEmail:null,hasPassword:true};
  }catch{deny('google_unlink_failed',503);}
 }

 /** Convites só para as Guerras Cormyrianas: gameInvites/<e-mail>, lido pelo portão do jogo
  * (game-access-gate.mjs). Não criam conta nem ficha: a pessoa entra com o Google desse
  * e-mail, joga e não recebe permissão nenhuma no Conselho. */
 const invites=db.collection('gameInvites');
 const publicInvite=(email,v)=>({email,name:typeof v?.name==='string'?v.name:null,
  active:v?.active===true,version:Number.isSafeInteger(v?.version)?v.version:0});
 async function listGameInvites(token){
  await narrator(token);
  const found=await invites.limit(INVITE_LIMIT+1).get();
  return {items:found.docs.filter(d=>EMAIL.test(d.id)&&d.id===d.id.toLowerCase())
   .map(d=>publicInvite(d.id,d.data()))};
 }
 async function setGameInvite(token,input){
  const actorUid=await narrator(token);
  const email=typeof input?.email==='string'?input.email.trim().toLowerCase():'';
  const name=typeof input?.name==='string'?input.name.trim():'';
  if(!EMAIL.test(email)||email.includes('/')||email.length>254)deny('invalid_account_email');
  if(name.length<2||name.length>60||name.includes('@')||!truth(input.active)||
     typeof input.requestKey!=='string'||!KEY.test(input.requestKey)||
     !Number.isSafeInteger(input.expectedVersion)||input.expectedVersion<0)
   deny('invalid_account_request');
  // Quem já tem ficha no site joga por ela; um convite por cima não teria efeito.
  if(input.active){
   let user=null;
   try{user=await auth.getUserByEmail(email);}catch(e){
    if(e?.code!=='auth/user-not-found')deny('account_lookup_unavailable',503);
   }
   if(user&&await currentAccountAccess(db,snapshotId,user.uid))deny('email_already_registered',409);
   const all=await invites.limit(INVITE_LIMIT+1).get();
   if(!all.docs.some(d=>d.id===email)&&all.docs.length>=INVITE_LIMIT)deny('invite_limit_reached',409);
  }
  const ref=invites.doc(email),nowAt=now();
  const auditRef=audit.doc(hash('game-invite:'+actorUid+':'+input.requestKey));
  const fingerprint=hash(JSON.stringify([email,name,input.active,input.expectedVersion]));
  return db.runTransaction(async tx=>{
   const [live,archived,overlay,previous,done]=await Promise.all([tx.get(runtime),
    tx.get(domain.collection('access').doc(actorUid)),tx.get(accounts.doc(actorUid)),
    tx.get(ref),tx.get(auditRef)]);
   const actorNow=archived.data();
   if(!runtimeReady(live.data(),snapshotId))deny('account_runtime_not_ready',503);
   if(overlay.exists||actorNow?.userId!==actorUid||actorNow.profile!=='narrador'||
      actorNow.admin!==true||actorNow.active!==true)deny('narrator_required',403);
   const old=previous.exists?previous.data():null;
   if(done.exists){
    if(done.data()?.fingerprint!==fingerprint)deny('request_key_conflict',409);
    return {...publicInvite(email,old),duplicate:true};
   }
   if((Number.isSafeInteger(old?.version)?old.version:0)!==input.expectedVersion)deny('version_conflict',409);
   const next={...(old??{}),name,active:input.active,version:input.expectedVersion+1,updatedAt:nowAt,updatedBy:actorUid};
   tx.set(ref,next);
   tx.create(auditRef,{actorUid,targetDigest:hash('game-invite:'+email),fingerprint,
    action:input.active?'game_invite':'game_invite_off',version:next.version,at:nowAt});
   return {...publicInvite(email,next),duplicate:false};
  });
 }

 return {listGameInvites,setGameInvite,submit,list,status,completePassword,googleStatus,prepareGoogleLink,unlinkGoogle};
}
