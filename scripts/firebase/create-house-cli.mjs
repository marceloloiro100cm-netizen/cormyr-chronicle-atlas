#!/usr/bin/env node
/**
 * CLI para criar/importar uma Casa Nobre operacional + conta de jogador
 * diretamente no Firestore/Firebase Auth (quando ADC/service account estiver
 * configurado no ambiente).
 *
 * Uso:
 *   CORMYR_FIREBASE_SNAPSHOT_ID=<64-hex> node scripts/firebase/create-house-cli.mjs --file casa.json [--crest brasao.png] [--dry-run]
 *
 * Formato do JSON:
 *   {
 *     "name": "Susfridun",
 *     "region": "Dragon Coast",
 *     "lordName": "Lorde ...",
 *     "castle": "...",
 *     "motto": "Our Fist Is Your Instrument",
 *     "attributes": { "defense": 35, "influence": 30, "lands": 42, "law": 40, "population": 30, "power": 42, "wealth": 31 },
 *     "treasury": 0,
 *     "player": { "name": "Davi Vieira", "email": "daviaragaov@gmail.com", "password": "...", "requirePasswordChange": false }
 *   }
 */
import {readFileSync} from 'node:fs';
import {extname,resolve} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
import {getApps,initializeApp} from 'firebase-admin/app';
import {getAuth} from 'firebase-admin/auth';
import {getFirestore} from 'firebase-admin/firestore';
import {houseDocKey,operationalHousesCollection,validCrestUrl} from '../../src/server/firebase/operational-houses.mjs';
import {CORMYR_REGIONS} from '../../src/server/firebase/cloud-relations-catalog.mjs';
import {narrationGroupIdForRegion} from '../../src/server/firebase/narration-groups.mjs';
import {houseSlug} from '../../src/server/firebase/house-name-key.mjs';
import {operationalAccessCollection} from '../../src/server/firebase/operational-account-access.mjs';
import {effectiveCloudCalendar} from '../../src/server/firebase/cloud-operational-calendar.mjs';

const args=process.argv.slice(2);
const flag=name=>{const i=args.indexOf(name);return i>=0?args[i+1]:null;};
const dryRun=args.includes('--dry-run');
const filePath=flag('--file');
const crestFile=flag('--crest');
const snapshotId=flag('--snapshot')??process.env.CORMYR_FIREBASE_SNAPSHOT_ID??'';

if(!filePath){
  console.error('Uso: node scripts/firebase/create-house-cli.mjs --file <casa.json> [--crest <imagem.png|jpg|webp>] [--snapshot <sha256>] [--dry-run]');
  process.exit(1);
}
if(!/^[a-f0-9]{64}$/.test(snapshotId)){
  console.error('Erro: informe CORMYR_FIREBASE_SNAPSHOT_ID (ou --snapshot) com o SHA-256 de 64 caracteres.');
  process.exit(1);
}

const raw=JSON.parse(readFileSync(resolve(filePath),'utf8'));
const slug=houseSlug;
const houseId=raw.houseId?slug(raw.houseId):slug(raw.name??'');
if(!/^[a-z0-9][a-z0-9-]{1,62}$/.test(houseId)){console.error('Erro: nome/id da Casa inválido.');process.exit(1);}

let crest=raw.crest??null;
if(crestFile){
  const ext=extname(crestFile).toLowerCase().replace('.','');
  const mime=ext==='jpg'||ext==='jpeg'?'image/jpeg':ext==='webp'?'image/webp':'image/png';
  const buf=readFileSync(resolve(crestFile));
  crest=`data:${mime};base64,${buf.toString('base64')}`;
}
if(!validCrestUrl(crest)){
  console.error('Erro: imagem de brasão inválida ou maior que 400KB em base64 (redimensione/comprima para WebP/JPEG).');
  process.exit(1);
}

const attrs={defense:0,influence:0,lands:0,law:0,population:0,power:0,wealth:0,...(raw.attributes??{})};
const region=String(raw.region??'Dragon Coast').trim();
if(!CORMYR_REGIONS.includes(region)){
  console.error('Erro: região fora do acervo. Use uma de: '+CORMYR_REGIONS.join(', '));
  process.exit(1);
}
const narrationGroup=narrationGroupIdForRegion(region);
const treasury=Number.isSafeInteger(raw.treasury)?raw.treasury:0;

const summary={
  houseId,name:raw.name,region,narrationGroup,
  lordName:raw.lordName??null,castle:raw.castle??null,motto:raw.motto??null,
  attributes:attrs,treasury,hasCrest:Boolean(crest),
  player:raw.player?{name:raw.player.name,email:raw.player.email,requirePasswordChange:raw.player.requirePasswordChange===true}:null,
};
if(dryRun){
  console.log('[DRY-RUN] Casa pronta para criação:',JSON.stringify(summary,null,2));
  process.exit(0);
}

if(!getApps().length)initializeApp({projectId:'cormyr'});
const db=getFirestore();
const auth=getAuth();
const key=houseDocKey(houseId);
const domain=db.collection('migrationDomainStage').doc(snapshotId);
const time=db.collection('migrationTimeEngineStage').doc(snapshotId);
const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
const opHouses=operationalHousesCollection(db,snapshotId);
const accounts=operationalAccessCollection(db,snapshotId);

const [imp,op,liveSnap,calSnap]=await Promise.all([
  domain.collection('houses').doc(key).get(),
  opHouses.doc(key).get(),
  runtime.get(),
  time.collection('calendar').doc('current').get(),
]);
if(imp.exists||op.exists){console.error(`Erro: Casa "${houseId}" já existe.`);process.exit(1);}
const cal=effectiveCloudCalendar(calSnap.data(),liveSnap.data(),snapshotId);
if(!cal){console.error('Erro: calendário operacional indisponível.');process.exit(1);}
const currentMonth=cal.year*12+cal.month;

const canonical=v=>Array.isArray(v)?`[${v.map(canonical).join(',')}]`
  :v&&typeof v==='object'?`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`
  :JSON.stringify(v);
const state={
  schemaVersion:1,houseId,phase:'active',creationStep:0,
  identity:{region,motto:raw.motto??'',history:[],notes:''},
  method:'budget',budget:null,base:attrs,
  permanent:{defense:0,influence:0,lands:0,law:0,population:0,power:0,wealth:0},
  regionalApplied:false,rolls:[],domains:[],holdings:[],units:[],projects:[],court:[],
  month:currentMonth,treasury,fortunes:[],actions:[],pending:[],importSources:[],
};
const stateHash=createHash('sha256').update(canonical(state)).digest('hex');

let playerUid=null;
if(raw.player){
  const created=await auth.createUser({
    email:String(raw.player.email).trim().toLowerCase(),
    password:String(raw.player.password),
    displayName:String(raw.player.name).trim(),
    disabled:false,
  });
  playerUid=created.uid;
}

const at=new Date().toISOString();
try{
  await db.runTransaction(async tx=>{
    tx.create(opHouses.doc(key),{
      sourceId:houseId,name:raw.name,region,narrationGroup,
      lordName:raw.lordName??null,castle:raw.castle??null,motto:raw.motto??null,
      crest,classification:'Casa de Jogador',narrativeText:raw.narrativeText??null,
      details:raw.narrativeText??'',active:true,season:2,publicReviewed:true,
      createdAt:at,createdBy:'cli',sourceSnapshotId:snapshotId,version:1,
    });
    tx.create(runtime.collection('houseEconomies').doc(key),{
      houseId,status:'active',private:true,operationalOrigin:true,
      sourceSnapshotId:snapshotId,sourceReconciled:true,seedVerified:true,
      sourceSheetVersion:0,sourceStateHash:stateHash,stateHash,version:1,state,
      activatedBy:'cli',activatedAt:at,
    });
    tx.create(runtime.collection('houseTreasuries').doc(key),{
      houseId,status:'active',private:true,operationalOrigin:true,
      sourceSnapshotId:snapshotId,sourceReconciled:true,sourceSheetVersion:0,
      balance:treasury,version:0,activatedBy:'cli',activatedAt:at,
    });
    if(playerUid&&raw.player){
      tx.create(accounts.doc(playerUid),{
        userId:playerUid,name:String(raw.player.name).trim(),
        email:String(raw.player.email).trim().toLowerCase(),
        profile:'jogador',admin:false,active:true,playerId:randomUUID(),
        memberHouseIds:[houseId],editHouseIds:[houseId],
        attrHouseIds:raw.player.canEditAttributes===true?[houseId]:[],
        rosterHouseId:houseId,
        requirePasswordChange:raw.player.requirePasswordChange===true,
        version:1,updatedBy:'cli',updatedAt:at,source:'firebase-house-create-cli',
      });
    }
  });
}catch(e){
  if(playerUid)await auth.deleteUser(playerUid).catch(()=>{});
  throw e;
}
console.log('Casa criada com sucesso:',JSON.stringify({houseId,name:raw.name,region,playerUid},null,2));
