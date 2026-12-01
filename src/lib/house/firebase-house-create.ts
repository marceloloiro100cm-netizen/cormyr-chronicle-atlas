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
import {constructionStateHash} from './firebase-construction-transaction';
import {newHouseState,RESOURCE_KEYS,type HouseState,type Resources} from './types';

const SHA=/^[a-f0-9]{64}$/;
const SLUG=/^[a-z0-9][a-z0-9-]{1,62}$/;
const ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const EMAIL=/^[^\s@]{1,100}@[^\s@]{1,150}\.[^\s@]{2,24}$/;
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');

export const CORMYR_REGIONS=[
  'Dragon Coast','Horselands','Crownlands','Ferlin','Helmlands',
  'Elfhold','Shieldmark','Stonelands','Swordmark','Veilstone','Volkumburgh',
] as const;

export class HouseCreateError extends Error{
  constructor(readonly code:string,readonly status=400){super(code);this.name='HouseCreateError';}
}
const fail=(code:string,status=400):never=>{throw new HouseCreateError(code,status);};

export function slugifyHouseId(name:string):string{
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/^casa\s+/,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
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

  return {create};
}
