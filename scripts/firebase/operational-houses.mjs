/**
 * Casas operacionais criadas no Firebase (overlay sobre o acervo imutável).
 *
 * O snapshot importado (migrationDomainStage / migrationNobleHouseStage)
 * permanece imutável. Casas novas criadas pelo Narrador (via sistema ou CLI)
 * vivem em campaignCloudRuntime/{snapshot}/operationalHouses e são integradas
 * de forma transparente em login, Contas, Conselho, Missivas, Nobreza, Regiões,
 * Ficha, Tesouro e Construções.
 */
import {createHash} from 'node:crypto';

const SNAPSHOT=/^[a-f0-9]{64}$/;
const SLUG=/^[a-z0-9][a-z0-9-]{0,63}$/;
const SAFE_ID=/^[^/\u0000-\u001f\u007f]{1,128}$/;
const hash=text=>createHash('sha256').update(text).digest('hex');

export const houseDocKey=houseId=>hash('house:'+houseId);

export const operationalHousesCollection=(db,snapshotId)=>
  db.collection('campaignCloudRuntime').doc(snapshotId).collection('operationalHouses');

export const isLiveRuntime=v=>Boolean(
  v&&typeof v==='object'&&v.status==='active'&&v.private===true&&
  v.applicationEnabled===true&&v.sourceSnapshotReconciled===true,
);

export function validCrestUrl(v){
  if(v===null||v===undefined||v==='')return true;
  if(typeof v!=='string'||v.length>400_000)return false;
  if(v.startsWith('data:image/')){
    return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
  }
  return v.length<=1024&&(v.startsWith('https://')||(v.startsWith('/')&&!v.startsWith('//')));
}

export function isValidOperationalHouse(v,expectedId,snapshotId){
  if(!v||typeof v!=='object'||Array.isArray(v))return false;
  const id=v.sourceId;
  if(typeof id!=='string'||!SLUG.test(id))return false;
  if(expectedId&&id!==expectedId)return false;
  if(snapshotId&&v.sourceSnapshotId!==snapshotId)return false;
  return v.active===true&&v.season===2&&
    typeof v.name==='string'&&v.name.trim().length>=2&&v.name.length<=120&&
    typeof v.region==='string'&&v.region.trim().length>=2&&v.region.length<=120&&
    (v.lordName===null||v.lordName===undefined||(typeof v.lordName==='string'&&v.lordName.length<=160))&&
    (v.castle===null||v.castle===undefined||(typeof v.castle==='string'&&v.castle.length<=160))&&
    (v.motto===null||v.motto===undefined||(typeof v.motto==='string'&&v.motto.length<=240))&&
    (v.narrativeText===null||v.narrativeText===undefined||(typeof v.narrativeText==='string'&&v.narrativeText.length<=15000))&&
    validCrestUrl(v.crest);
}

/**
 * Lê a Casa tanto do acervo importado quanto das Casas operacionais.
 * Retorna um objeto compatível com DocumentSnapshot ({ exists, data() }).
 */
export async function readHouseDoc(db,snapshotId,houseId){
  if(!SNAPSHOT.test(snapshotId)||typeof houseId!=='string'||!SAFE_ID.test(houseId)){
    return {exists:false,data:()=>undefined};
  }
  const key=houseDocKey(houseId);
  const importedRef=db.collection('migrationDomainStage').doc(snapshotId).collection('houses').doc(key);
  const opRef=operationalHousesCollection(db,snapshotId).doc(key);
  const [imported,op]=await Promise.all([
    importedRef.get(),
    opRef.get().catch(()=>({exists:false,data:()=>undefined})),
  ]);
  if(imported?.exists)return imported;
  if(op?.exists&&isValidOperationalHouse(op.data(),houseId,snapshotId))return op;
  return {exists:false,data:()=>undefined};
}

/** Versão transacional de readHouseDoc (todas as leituras dentro do tx). */
export async function txReadHouseDoc(tx,db,snapshotId,houseId){
  if(!SNAPSHOT.test(snapshotId)||typeof houseId!=='string'||!SAFE_ID.test(houseId)){
    return {exists:false,data:()=>undefined};
  }
  const key=houseDocKey(houseId);
  const importedRef=db.collection('migrationDomainStage').doc(snapshotId).collection('houses').doc(key);
  const opRef=operationalHousesCollection(db,snapshotId).doc(key);
  const [imported,op]=await Promise.all([tx.get(importedRef),tx.get(opRef)]);
  if(imported?.exists)return imported;
  if(op?.exists&&isValidOperationalHouse(op.data(),houseId,snapshotId))return op;
  return {exists:false,data:()=>undefined};
}

/** Lista todas as Casas operacionais ativas da Temporada 2 (limite seguro 250). */
export async function listOperationalHouses(db,snapshotId){
  if(!SNAPSHOT.test(snapshotId))return [];
  const col=operationalHousesCollection(db,snapshotId);
  if(typeof col?.limit!=='function')return [];
  const snap=await col.limit(251).get();
  const docs=Array.isArray(snap?.docs)?snap.docs:[];
  if(docs.length>250)throw Error('operational_houses_too_large');
  const out=[];
  const seen=new Set();
  for(const d of docs){
    const v=d.data?.();
    if(!isValidOperationalHouse(v,undefined,snapshotId))continue;
    if(d.id!==houseDocKey(v.sourceId)||seen.has(v.sourceId))continue;
    seen.add(v.sourceId);
    out.push(v);
  }
  return out;
}

/** Converte um documento operationalHouses para o formato de campaign_houses. */
export function toCampaignHouseRow(v){
  return {
    id:v.sourceId,
    name:v.name,
    region:v.region,
    crest:v.crest??null,
    castle:v.castle??null,
    lord_name:v.lordName??null,
    motto:v.motto??null,
    season:v.season,
    active:v.active===true,
    details:typeof v.details==='string'?v.details:(v.narrativeText??''),
    operational:true,
  };
}

/** Converte um documento operationalHouses para o formato de house_catalog. */
export function toHouseCatalogRow(v){
  return {
    id:v.sourceId,
    name:v.name,
    region:v.region,
    classification:v.classification||'Casa de Jogador',
    public_reviewed:v.publicReviewed!==false,
    updated_at:v.createdAt??null,
    gallery:v.crest?[v.crest]:[],
    narrative_text:v.narrativeText??null,
    archive_data:{
      crest:v.crest??null,
      leader:v.lordName??null,
      castle:v.castle??null,
      motto:v.motto??null,
      region:v.region,
    },
  };
}
