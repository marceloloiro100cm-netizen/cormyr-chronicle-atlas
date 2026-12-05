import {HEX64 as SHA} from '../../../scripts/firebase/validators.mjs';
/**
 * Criação transacional de Casa Nobre operacional + Ficha/Economia/Tesouro + Conta de Jogador.
 *
 * Exclusivo do Narrador. Nunca altera os snapshots imutáveis de migração:
 * grava em campaignCloudRuntime/{snapshot}/(operationalHouses, houseEconomies,
 * houseTreasuries, accountAccess, houseCreationAudits) e cria o usuário no
 * Firebase Auth (com rollback automático se a transação do Firestore falhar).
 */
import {createHash,randomUUID} from 'node:crypto';
import type {Auth} from 'firebase-admin/auth';
import type {Firestore} from 'firebase-admin/firestore';
import {effectiveCloudCalendar} from '../../../scripts/firebase/cloud-operational-calendar.mjs';
import {chooseCurrentAccountAccess,operationalAccessCollection}
  from '../../../scripts/firebase/operational-account-access.mjs';
import {houseDocKey,operationalHousesCollection,validCrestUrl}
  from '../../../scripts/firebase/operational-houses.mjs';
import {monthFromHarptosDate} from '@/lib/calendar/house-time-impact';
import {narrationGroupIdForRegion} from '@/lib/mail-groups';
import {CORMYR_REGIONS} from '../../../scripts/firebase/cloud-relations-catalog.mjs';
import {houseSlug} from '../../../scripts/firebase/house-name-key.mjs';
import {constructionStateHash} from './firebase-construction-transaction';
import {validateHarptosDate,harptosKey} from '../../../scripts/firebase/stage-temporal-emulator.mjs';
import {newHouseState,RESOURCE_KEYS,type HouseState,type Resources} from './types';

const SLUG=/^[a-z0-9][a-z0-9-]{1,62}$/;
const ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const EMAIL=/^[^\s@]{1,100}@[^\s@]{1,150}\.[^\s@]{2,24}$/;
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
const RESOURCE_LABELS:Record<keyof Resources,string>={defense:'Defesa',influence:'Influência',
  lands:'Terras',law:'Lei',population:'População',power:'Poder',wealth:'Riqueza'};

/** Regiões vêm só do acervo (public/cormyr/data.js → catálogo gerado). */
export {CORMYR_REGIONS};

export class HouseCreateError extends Error{
  constructor(readonly code:string,readonly status=400){super(code);this.name='HouseCreateError';}
}
const fail=(code:string,status=400):never=>{throw new HouseCreateError(code,status);};

export function slugifyHouseId(name:string):string{
  return houseSlug(name);
}

export type CreateHouseInput={
  houseId?:string;
  name:string;
  region:string;
  lordName?:string|null;
  castle?:string|null;
  motto?:string|null;
  narrativeText?:string|null;
  crest?:string|null;
  attributes?:Partial<Resources>;
  treasury?:number;
  player?:{
    name:string;
    email:string;
    password:string;
    requirePasswordChange?:boolean;
    canEditAttributes?:boolean;
  }|null;
};

export type CreateHouseResult={
  houseId:string;
  name:string;
  region:string;
  playerUid:string|null;
  playerEmail:string|null;
};

function cleanText(v:unknown,max:number):string|null{
  if(v===undefined||v===null)return null;
  if(typeof v!=='string')return fail('invalid_house_input',400);
  const t=(v as string).trim();
  if(!t)return null;
  if(t.length>max)return fail('invalid_house_input',400);
  return t;
}

function parseAttributes(raw:unknown):Resources{
  const out:Resources={defense:0,influence:0,lands:0,law:0,population:0,power:0,wealth:0};
  if(raw===undefined||raw===null)return out;
  if(typeof raw!=='object'||Array.isArray(raw))fail('invalid_attributes',400);
  const rec=raw as Record<string,unknown>;
  for(const k of RESOURCE_KEYS){
    const val=rec[k];
    if(val===undefined||val===null||val==='')continue;
    const n=typeof val==='number'?val:Number(val);
    if(!Number.isSafeInteger(n)||n<0||n>200)fail('invalid_attributes',400);
    out[k]=n;
  }
  return out;
}

export function createFirebaseHouseCreator({
  db,auth,snapshotId,projectId,enabled=false,env=process.env,
  now=()=>new Date().toISOString(),
}:{
  db:Firestore;auth:Auth;snapshotId:string;projectId:string;
  enabled?:boolean;env?:NodeJS.ProcessEnv;now?:()=>string;
}){
  if(!enabled||projectId!=='cormyr'||!SHA.test(snapshotId)||
     env['FIRESTORE_EMULATOR_HOST']||env['FIREBASE_AUTH_EMULATOR_HOST']||
     typeof db?.runTransaction!=='function'||typeof auth?.verifyIdToken!=='function'||
     typeof auth?.getUser!=='function')
    fail('house_create_disabled',503);

  const domain=db.collection('migrationDomainStage').doc(snapshotId);
  const authRoot=db.collection('migrationAuthStage').doc(snapshotId);
  const time=db.collection('migrationTimeEngineStage').doc(snapshotId);
  const noble=db.collection('migrationNobleHouseStage').doc(snapshotId);
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const opHouses=operationalHousesCollection(db,snapshotId);
  const accounts=operationalAccessCollection(db,snapshotId);

  async function verifyNarrator(token:string):Promise<string>{
    if(typeof token!=='string'||token.length<10||token.length>10000)
      fail('authentication_required',401);
    let uid='';
    try{
      const decoded=await auth.verifyIdToken(token,true);
      if(!ID.test(decoded?.uid??''))fail('authentication_required',401);
      const user=await auth.getUser(decoded.uid);
      if(user.uid!==decoded.uid||user.disabled===true)fail('authentication_required',401);
      uid=decoded.uid;
    }catch(e){
      if(e instanceof HouseCreateError)throw e;
      fail('authentication_required',401);
    }
    const [archived,overlay,live]=await Promise.all([
      domain.collection('access').doc(uid).get(),
      accounts.doc(uid).get(),
      runtime.get(),
    ]);
    let access;
    try{
      access=chooseCurrentAccountAccess(uid,archived.exists?archived.data():null,
        overlay.exists?overlay.data():null,live.data());
    }catch{fail('narrator_required',403);}
    if(access?.userId!==uid||access.profile!=='narrador'||access.admin!==true||
       access.active!==true||access.requirePasswordChange!==false||
       !Array.isArray(access.memberHouseIds)||access.memberHouseIds.length||
       !Array.isArray(access.editHouseIds)||access.editHouseIds.length)
      fail('narrator_required',403);
    return uid;
  }

  async function create(token:string,raw:unknown):Promise<CreateHouseResult>{
    const actorUid=await verifyNarrator(token);
    if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('invalid_house_input',400);
    const input=raw as CreateHouseInput;
    const name=cleanText(input.name,120);
    if(!name||name.length<2)return fail('house_name_required',400);
    const houseId=(typeof input.houseId==='string'&&input.houseId.trim())
      ?slugifyHouseId(input.houseId.trim())
      :slugifyHouseId(name);
    if(!SLUG.test(houseId))return fail('invalid_house_id',400);
    const region=cleanText(input.region,120);
    if(!region||!(CORMYR_REGIONS as readonly string[]).includes(region))
      return fail('invalid_region',400);
    const lordName=cleanText(input.lordName,160);
    const castle=cleanText(input.castle,160);
    const motto=cleanText(input.motto,240);
    const narrativeText=cleanText(input.narrativeText,15000);
    const crest=typeof input.crest==='string'&&input.crest.trim()?input.crest.trim():null;
    if(!validCrestUrl(crest))fail('invalid_crest_image',400);
    const attributes=parseAttributes(input.attributes);
    const treasuryRaw=input.treasury===undefined||input.treasury===null?0:Number(input.treasury);
    if(!Number.isSafeInteger(treasuryRaw)||treasuryRaw<0||treasuryRaw>1_000_000_000)
      fail('invalid_treasury',400);

    let playerSpec:null|{name:string;email:string;password:string;requirePasswordChange:boolean;canEditAttributes:boolean}=null;
    if(input.player!==undefined&&input.player!==null){
      if(typeof input.player!=='object'||Array.isArray(input.player))fail('invalid_player_input',400);
      const pName=cleanText(input.player.name,160);
      const pEmail=typeof input.player.email==='string'?input.player.email.trim().toLowerCase():'';
      const pPass=typeof input.player.password==='string'?input.player.password:'';
      if(!pName||pName.length<2)return fail('player_name_required',400);
      if(!EMAIL.test(pEmail))return fail('invalid_player_email',400);
      if(pPass.length<6||pPass.length>128)return fail('invalid_player_password',400);
      playerSpec={
        name:pName,email:pEmail,password:pPass,
        requirePasswordChange:input.player.requirePasswordChange===true,
        canEditAttributes:input.player.canEditAttributes===true,
      };
    }

    const key=houseDocKey(houseId);
    // Pré-checagem antes de criar usuário no Firebase Auth.
    const [existingImported,existingOp]=await Promise.all([
      domain.collection('houses').doc(key).get(),
      opHouses.doc(key).get(),
    ]);
    if(existingImported.exists||existingOp.exists)fail('house_already_exists',409);

    let createdUserUid:string|null=null;
    if(playerSpec){
      try{
        const existingUser=await auth.getUserByEmail(playerSpec.email).catch(()=>null);
        if(existingUser)fail('player_email_already_exists',409);
        const created=await auth.createUser({
          email:playerSpec.email,
          password:playerSpec.password,
          displayName:playerSpec.name,
          disabled:false,
        });
        createdUserUid=created.uid;
      }catch(e){
        if(e instanceof HouseCreateError)throw e;
        fail('player_auth_create_failed',502);
      }
    }

    const at=now();
    const playerId=createdUserUid?randomUUID():null;
    try{
      await db.runTransaction(async tx=>{
        const refs=[
          domain,authRoot,time,noble,runtime,
          time.collection('calendar').doc('current'),
          domain.collection('houses').doc(key),
          runtime.collection('operationalHouses').doc(key),
          runtime.collection('houseEconomies').doc(key),
          runtime.collection('houseTreasuries').doc(key),
        ];
        const docs=await Promise.all(refs.map(r=>tx.get(r)));
        if(!docs.slice(0,4).every(d=>d.exists&&d.data()?.['status']==='complete'&&d.data()?.['private']===true))
          fail('source_stage_unavailable',503);
        const live=docs[4]?.data();
        if(!docs[4]?.exists||live?.['status']!=='active'||live['private']!==true||
           live['applicationEnabled']!==true||live['sourceSnapshotId']!==snapshotId||
           live['sourceSnapshotReconciled']!==true)
          fail('campaign_runtime_not_ready',503);
        const calendar=effectiveCloudCalendar(docs[5]?.data(),live,snapshotId);
        if(!calendar)fail('calendar_unavailable',503);
        if(docs[6]?.exists||docs[7]?.exists||docs[8]?.exists||docs[9]?.exists)
          fail('house_already_exists',409);

        const currentMonth=monthFromHarptosDate(calendar);
        const state:HouseState={
          ...newHouseState(houseId,region,currentMonth),
          phase:'active',
          identity:{
            region,
            motto:motto??'',
            history:[],
            notes:'',
          },
          base:attributes,
          treasury:treasuryRaw,
        };
        const stateHash=constructionStateHash(state);
        const narrationGroup=narrationGroupIdForRegion(region);

        tx.create(opHouses.doc(key),{
          sourceId:houseId,
          name,
          region,
          narrationGroup,
          lordName,
          castle,
          motto,
          crest,
          classification:'Casa de Jogador',
          narrativeText,
          details:narrativeText??'',
          active:true,
          season:2,
          publicReviewed:true,
          createdAt:at,
          createdBy:actorUid,
          sourceSnapshotId:snapshotId,
          version:1,
        });
        tx.create(runtime.collection('houseEconomies').doc(key),{
          houseId,
          status:'active',
          private:true,
          operationalOrigin:true,
          sourceSnapshotId:snapshotId,
          sourceReconciled:true,
          seedVerified:true,
          sourceSheetVersion:0,
          sourceStateHash:stateHash,
          stateHash,
          version:1,
          state,
          activatedBy:actorUid,
          activatedAt:at,
        });
        tx.create(runtime.collection('houseTreasuries').doc(key),{
          houseId,
          status:'active',
          private:true,
          operationalOrigin:true,
          sourceSnapshotId:snapshotId,
          sourceReconciled:true,
          sourceSheetVersion:0,
          balance:treasuryRaw,
          version:0,
          activatedBy:actorUid,
          activatedAt:at,
        });
        if(createdUserUid&&playerSpec&&playerId){
          tx.create(accounts.doc(createdUserUid),{
            userId:createdUserUid,
            name:playerSpec.name,
            email:playerSpec.email,
            profile:'jogador',
            admin:false,
            active:true,
            playerId,
            memberHouseIds:[houseId],
            editHouseIds:[houseId],
            attrHouseIds:playerSpec.canEditAttributes?[houseId]:[],
            rosterHouseId:houseId,
            requirePasswordChange:playerSpec.requirePasswordChange,
            version:1,
            updatedBy:actorUid,
            updatedAt:at,
            source:'firebase-house-create',
          });
        }
        tx.create(runtime.collection('houseCreationAudits').doc(hash('create-house:'+houseId+':'+at)),{
          action:'create_operational_house',
          actorUid,
          houseId,
          name,
          region,
          playerUid:createdUserUid,
          sourceSnapshotId:snapshotId,
          at,
        });
      });
    }catch(e){
      if(createdUserUid){
        await auth.deleteUser(createdUserUid).catch(()=>{});
      }
      if(e instanceof HouseCreateError)throw e;
      fail('house_create_failed',503);
    }

    return {
      houseId,
      name,
      region,
      playerUid:createdUserUid,
      playerEmail:playerSpec?.email??null,
    };
  }

  async function get(token:string,houseIdRaw:unknown){
    await verifyNarrator(token);
    if(typeof houseIdRaw!=='string'||!SLUG.test(houseIdRaw))return fail('invalid_house_id',400);
    const houseId=houseIdRaw;
    const key=houseDocKey(houseId);
    const [importedDoc,opDoc,econDoc,sheetDoc,treasDoc]=await Promise.all([
      domain.collection('houses').doc(key).get(),
      opHouses.doc(key).get(),
      runtime.collection('houseEconomies').doc(key).get(),
      noble.collection('sheets').doc(hash('noble-sheet:'+houseId)).get(),
      runtime.collection('houseTreasuries').doc(key).get(),
    ]);
    if(!opDoc.exists&&!importedDoc.exists)return fail('house_not_found',404);
    const op=opDoc.exists?(opDoc.data() as Record<string,unknown>):null;
    const imp=importedDoc.exists?(importedDoc.data() as Record<string,unknown>):null;
    const econ=econDoc.exists?(econDoc.data() as Record<string,unknown>):null;
    const sheet=sheetDoc.exists?(sheetDoc.data() as Record<string,unknown>):null;
    const state=(econ?.['state'] as HouseState|undefined)??(sheet?.['state'] as HouseState|undefined)??null;
    const treas=treasDoc.exists?(treasDoc.data() as Record<string,unknown>):null;
    const region=String(op?.['region']??state?.identity?.region??imp?.['region']??'Dragon Coast');
    const versionOf=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)?v:null;
    return {
      houseId,
      name:String(op?.['name']??imp?.['name']??houseId),
      region:(CORMYR_REGIONS as readonly string[]).includes(region)?region:'Dragon Coast',
      lordName:(op?.['lordName'] as string|null)??(imp?.['lordName'] as string|null)??(imp?.['lord_name'] as string|null)??null,
      castle:(op?.['castle'] as string|null)??(imp?.['castle'] as string|null)??null,
      motto:(op?.['motto'] as string|null)??(state?.identity?.motto||null),
      narrativeText:(op?.['narrativeText'] as string|null)??null,
      crest:(op?.['crest'] as string|null)??null,
      attributes:state?.base??{defense:0,influence:0,lands:0,law:0,population:0,power:0,wealth:0},
      treasury:typeof treas?.['balance']==='number'?treas['balance']:(state?.treasury??0),
      version:typeof op?.['version']==='number'?op['version']:0,
      // Versões lidas agora: a edição só grava atributos e Tesouro se nada mudou desde então.
      economyVersion:econ?versionOf(econ['version']):null,
      treasuryVersion:treas?versionOf(treas['version']):null,
      // Sem economia ativa, atributos e Tesouro não podem ser ajustados por esta tela.
      economyActive:Boolean(econ),
      canDelete:!importedDoc.exists,
    };
  }

  async function update(token:string,raw:unknown):Promise<{houseId:string;name:string;region:string}>{
    const actorUid=await verifyNarrator(token);
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return fail('invalid_house_input',400);
    const input=raw as CreateHouseInput&{houseId?:string;expectedVersion?:unknown;
      expectedEconomyVersion?:unknown;expectedTreasuryVersion?:unknown;requestKey?:unknown};
    const houseId=typeof input.houseId==='string'?input.houseId.trim():'';
    if(!SLUG.test(houseId))return fail('invalid_house_id',400);
    const name=cleanText(input.name,120);
    if(!name||name.length<2)return fail('house_name_required',400);
    const region=cleanText(input.region,120);
    if(!region||!(CORMYR_REGIONS as readonly string[]).includes(region))
      return fail('invalid_region',400);
    const lordName=cleanText(input.lordName,160);
    const castle=cleanText(input.castle,160);
    const motto=cleanText(input.motto,240);
    const narrativeText=cleanText(input.narrativeText,15000);
    const hasCrest='crest' in input;
    const crest=typeof input.crest==='string'&&input.crest.trim()?input.crest.trim():null;
    if(hasCrest&&!validCrestUrl(crest))return fail('invalid_crest_image',400);
    const version=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0?v:null;
    // Atributos e Tesouro só chegam quando o Narrador muda algum deles, sempre
    // com a versão lida na abertura: um gasto do jogador nesse meio-tempo
    // recusa a gravação em vez de ser desfeito em silêncio.
    const changesAttributes=input.attributes!==undefined&&input.attributes!==null;
    const changesTreasury=input.treasury!==undefined&&input.treasury!==null;
    const attributes=changesAttributes?parseAttributes(input.attributes):null;
    if(attributes&&RESOURCE_KEYS.some(k=>{
      const v=(input.attributes as Record<string,unknown>)[k];
      return v===undefined||v===null||v==='';
    }))return fail('invalid_attributes',400);
    const treasuryRaw=changesTreasury?Number(input.treasury):null;
    if(treasuryRaw!==null&&(!Number.isSafeInteger(treasuryRaw)||treasuryRaw<0||treasuryRaw>1_000_000_000))
      return fail('invalid_treasury',400);
    const expectedEconomy=version(input.expectedEconomyVersion);
    const expectedTreasury=version(input.expectedTreasuryVersion);
    if((changesAttributes||changesTreasury)&&expectedEconomy===null)
      return fail('house_version_required',400);
    const expectedOp=input.expectedVersion===undefined?null:version(input.expectedVersion);
    if(input.expectedVersion!==undefined&&expectedOp===null)
      return fail('house_version_required',400);
    const requestKey=typeof input.requestKey==='string'&&/^[A-Za-z0-9_-]{8,128}$/.test(input.requestKey)
      ?input.requestKey:null;

    const key=houseDocKey(houseId);
    const at=now();
    await db.runTransaction(async tx=>{
      const impRef=domain.collection('houses').doc(key);
      const opRef=runtime.collection('operationalHouses').doc(key);
      const econRef=runtime.collection('houseEconomies').doc(key);
      const treasRef=runtime.collection('houseTreasuries').doc(key);
      const calendarRef=time.collection('calendar').doc('current');
      const [impDoc,opDoc,econDoc,treasDoc,calendarDoc,liveDoc]=await Promise.all([
        tx.get(impRef),tx.get(opRef),tx.get(econRef),tx.get(treasRef),
        tx.get(calendarRef),tx.get(runtime),
      ]);
      if(!opDoc.exists&&!impDoc.exists)return fail('house_not_found',404);
      const prevOp=opDoc.exists?(opDoc.data() as Record<string,unknown>):null;
      const currentOpVersion=typeof prevOp?.['version']==='number'?prevOp['version']:0;
      if(expectedOp!==null&&expectedOp!==currentOpVersion)
        return fail('house_changed_since_loaded',409);
      const nextOpVersion=currentOpVersion+1;
      const prevEcon=econDoc.exists?(econDoc.data() as Record<string,unknown>):null;
      if((changesAttributes||changesTreasury)&&!prevEcon)
        return fail('house_economy_not_active',409);
      if(prevEcon&&(changesAttributes||changesTreasury)&&
         (typeof prevEcon['version']==='number'?prevEcon['version']:1)!==expectedEconomy)
        return fail('house_changed_since_loaded',409);
      const prevTreas=treasDoc.exists?(treasDoc.data() as Record<string,unknown>):null;
      const prevTreasVersion=typeof prevTreas?.['version']==='number'?prevTreas['version']:0;
      const prevTreasBalance=typeof prevTreas?.['balance']==='number'?prevTreas['balance']:null;
      if(changesTreasury&&prevTreas&&expectedTreasury!==prevTreasVersion)
        return fail('house_changed_since_loaded',409);
      tx.set(opRef,{
        sourceId:houseId,
        classification:'Casa de Jogador',
        active:true,
        season:2,
        publicReviewed:true,
        createdAt:prevOp?.['createdAt']??at,
        createdBy:prevOp?.['createdBy']??actorUid,
        sourceSnapshotId:snapshotId,
        ...(prevOp??{}),
        name,
        region,
        narrationGroup:narrationGroupIdForRegion(region),
        lordName,
        castle,
        motto,
        narrativeText,
        details:narrativeText??(typeof prevOp?.['details']==='string'?prevOp['details']:''),
        ...(hasCrest?{crest}:{}),
        updatedAt:at,
        updatedBy:actorUid,
        version:nextOpVersion,
      });
      const changes:string[]=[];
      let delta=0;
      if(prevEcon){
        const prevState=prevEcon['state'] as HouseState;
        // Tesouro exibido = saldo auditado (houseTreasuries) quando existe.
        const shownTreasury=prevTreasBalance??prevState.treasury??0;
        delta=treasuryRaw!==null?treasuryRaw-shownTreasury:0;
        const nextBase=attributes??prevState.base;
        if(attributes)for(const k of RESOURCE_KEYS){
          if(prevState.base?.[k]!==attributes[k])
            changes.push(`${RESOURCE_LABELS[k]} ${prevState.base?.[k]??0}→${attributes[k]}`);
        }
        if(delta!==0)changes.push(`Tesouro ${shownTreasury}→${treasuryRaw}`);
        const nextState:HouseState={
          ...prevState,
          identity:{
            ...prevState.identity,
            region,
            motto:motto??'',
          },
          base:nextBase,
          // O ajuste do Narrador soma ao saldo da ficha; nunca o substitui.
          treasury:Math.max(0,(prevState.treasury??0)+delta),
        };
        const nextHash=constructionStateHash(nextState);
        const prevEconVersion=typeof prevEcon['version']==='number'?prevEcon['version']:1;
        const nextEconVersion=prevEconVersion+1;
        tx.set(econRef,{
          ...prevEcon,
          state:nextState,
          stateHash:nextHash,
          version:nextEconVersion,
          updatedAt:at,
          updatedBy:actorUid,
        });
        if(changes.length){
          const calendar=effectiveCloudCalendar(calendarDoc?.data(),liveDoc?.data(),snapshotId);
          const ledgerId=hash('narrator-house-edit:'+houseId+':'+nextEconVersion+':'+(requestKey??at));
          tx.create(runtime.collection('houseOperationLedger').doc(ledgerId),{
            id:ledgerId,houseId,action:'narrator_adjust',actorUid,
            version:nextEconVersion,
            explanation:'Ajuste do Narrador na edição da Casa: '+changes.join('; ')+'.',
            rule:'Edição da Casa pelo Narrador',
            ...(calendar?{campaignMonth:monthFromHarptosDate(calendar)}:{}),
            created_at:at,
            beforeTreasury:prevState.treasury??0,afterTreasury:nextState.treasury,
            beforeStateHash:typeof prevEcon['stateHash']==='string'?prevEcon['stateHash']:null,
            afterStateHash:nextHash,
            sourceSnapshotId:snapshotId,
          });
        }
      }
      if(prevTreas&&delta!==0&&treasuryRaw!==null){
        // Mesmo encadeamento do ajuste de Tesouro: cada versão tem seu registro.
        if(Math.abs(delta)>10_000)return fail('treasury_adjust_too_large',409);
        const calendar=effectiveCloudCalendar(calendarDoc?.data(),liveDoc?.data(),snapshotId);
        if(!calendar||!validateHarptosDate(calendar.year,calendar.month,calendar.day,calendar.festival??null))
          return fail('calendar_unavailable',503);
        const before=prevTreasBalance??0;
        const nextTreasVersion=prevTreasVersion+1;
        const auditId=hash('treasury-adjust:'+actorUid+':house-edit:'+houseId+':'+nextTreasVersion+':'+(requestKey??at));
        tx.set(treasRef,{
          ...prevTreas,
          balance:treasuryRaw,
          version:nextTreasVersion,
          updatedAt:at,
          updatedBy:actorUid,
        });
        tx.create(runtime.collection('houseTreasuryAudits').doc(auditId),{
          id:auditId,action:'adjust',sourceSnapshotId:snapshotId,
          actorUid,houseId,
          requestFingerprint:hash(JSON.stringify(['house-edit',houseId,before,treasuryRaw,nextTreasVersion])),
          requestKey:requestKey??auditId.slice(0,32),
          reason:'Ajuste do Narrador na edição da Casa',
          delta,before,after:treasuryRaw,
          expectedVersion:prevTreasVersion,version:nextTreasVersion,
          campaignDate:harptosKey(calendar.year,calendar.month,calendar.day,calendar.festival??null),
          createdAt:at,
        });
      }
      tx.create(runtime.collection('houseCreationAudits').doc(hash('update-house:'+houseId+':'+at+':'+nextOpVersion)),{
        action:'update_operational_house',
        actorUid,
        houseId,
        name,
        region,
        ...(changes.length?{economyChanges:changes}:{}),
        sourceSnapshotId:snapshotId,
        at,
      });
    });
    return {houseId,name,region};
  }

  async function remove(token:string,raw:unknown):Promise<{houseId:string;deleted:boolean;deletedPlayerUids:string[]}>{
    const actorUid=await verifyNarrator(token);
    if(!raw||typeof raw!=='object'||Array.isArray(raw))return fail('invalid_house_input',400);
    const rec=raw as Record<string,unknown>;
    const houseId=typeof rec['houseId']==='string'?rec['houseId'].trim():'';
    if(!SLUG.test(houseId))return fail('invalid_house_id',400);
    const deletePlayerAccounts=rec['deletePlayerAccounts']!==false;
    const key=houseDocKey(houseId);

    // Nunca permite apagar Casas do acervo importado.
    const [importedDoc,opDoc]=await Promise.all([
      domain.collection('houses').doc(key).get(),
      opHouses.doc(key).get(),
    ]);
    if(importedDoc.exists)return fail('imported_house_cannot_be_deleted',409);
    if(!opDoc.exists)return fail('house_not_found',404);

    // Localiza contas operacionais ligadas a esta Casa; cada uma é relida na transação.
    const accSnap=await accounts.limit(251).get();
    const linkedIds:string[]=(accSnap?.docs??[])
      .filter((d:any)=>{const v=d.data();return Array.isArray(v?.memberHouseIds)&&v.memberHouseIds.includes(houseId);})
      .map((d:any)=>String(d.id));

    const at=now();
    const exclusiveUids:string[]=[];
    await db.runTransaction(async tx=>{
      const opRef=runtime.collection('operationalHouses').doc(key);
      const econRef=runtime.collection('houseEconomies').doc(key);
      const treasRef=runtime.collection('houseTreasuries').doc(key);
      const [opCheck,econCheck,treasCheck,...accountDocs]=await Promise.all([
        tx.get(opRef),tx.get(econRef),tx.get(treasRef),
        ...linkedIds.map(id=>tx.get(accounts.doc(id))),
      ]);
      if(!opCheck.exists)return fail('house_not_found',404);
      tx.delete(opRef);
      if(econCheck.exists)tx.delete(econRef);
      if(treasCheck.exists)tx.delete(treasRef);
      linkedIds.forEach((id,index)=>{
        const doc=accountDocs[index];
        const data=doc?.exists?(doc.data() as Record<string,any>):null;
        if(!data||!Array.isArray(data['memberHouseIds'])||!data['memberHouseIds'].includes(houseId))return;
        const remainingMembers=(data['memberHouseIds'] as string[]).filter(h=>h!==houseId);
        const remainingEdits=((data['editHouseIds']??[]) as string[]).filter(h=>h!==houseId);
        const remainingAttrs=((data['attrHouseIds']??[]) as string[]).filter(h=>h!==houseId);
        const nextVersion=(typeof data['version']==='number'?data['version']:1)+1;
        if(remainingMembers.length===0){
          exclusiveUids.push(id);
          if(deletePlayerAccounts){tx.delete(accounts.doc(id));return;}
          // Conta mantida: fica inativa e sem Casa, visível em Configurações
          // para ser vinculada a outra Casa (o e-mail continua utilizável).
          tx.set(accounts.doc(id),{
            ...data,
            memberHouseIds:[],editHouseIds:[],attrHouseIds:[],rosterHouseId:null,
            active:false,version:nextVersion,updatedAt:at,updatedBy:actorUid,
          });
          return;
        }
        tx.set(accounts.doc(id),{
          ...data,
          memberHouseIds:remainingMembers,
          editHouseIds:remainingEdits,
          attrHouseIds:remainingAttrs,
          rosterHouseId:data['rosterHouseId']===houseId?remainingMembers[0]:data['rosterHouseId'],
          version:nextVersion,
          updatedAt:at,
          updatedBy:actorUid,
        });
      });
      tx.create(runtime.collection('houseCreationAudits').doc(hash('delete-house:'+houseId+':'+at)),{
        action:'delete_operational_house',
        actorUid,
        houseId,
        ...(deletePlayerAccounts?{deletedPlayerUids:exclusiveUids}:{deactivatedPlayerUids:exclusiveUids}),
        sourceSnapshotId:snapshotId,
        at,
      });
    });

    const deletedPlayerUids:string[]=[];
    for(const uid of exclusiveUids){
      if(deletePlayerAccounts){
        await auth.deleteUser(uid).then(()=>deletedPlayerUids.push(uid)).catch(()=>{});
      }else{
        // Conta inativa não mantém sessão aberta.
        await auth.updateUser(uid,{disabled:true}).catch(()=>{});
        if(typeof auth.revokeRefreshTokens==='function')
          await auth.revokeRefreshTokens(uid).catch(()=>{});
      }
    }
    return {houseId,deleted:true,deletedPlayerUids};
  }

  return {create,get,update,remove};
}
