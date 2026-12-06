/**
 * Recupera as imagens do Jornal no Firebase, com cópia reserva.
 *
 * Gravuras sem imagem utilizável (caminhos do armazenamento anterior ao
 * Firebase) são procuradas, nesta ordem:
 *   1. no Firebase Storage, na cópia do bucket antigo de gravuras;
 *   2. em backups locais (pastas ou ZIPs exportados do bucket antigo);
 *   3. nas edições já escritas (históricas, publicadas e rascunhos), pela
 *      impressão SHA-256 registrada no inventário do backup;
 *   4. no arquivo fixo do site (gravuras originais do Reino).
 * A imagem achada vai ao acervo Firebase (newspaper-media/…), com registro
 * em newspaperMedia (sha256, origem) e uma segunda cópia em
 * newspaper-media-backup/…; a gravura passa a apontar para o Firebase pela
 * camada auditada (workspaceTableRows), guardando o caminho antigo.
 *
 * Também garante a cópia reserva de toda mídia já registrada no Firebase e
 * das imagens das edições históricas, e lista o que não for achado.
 *
 * Seguro para repetir: caminhos derivados do conteúdo, gravações só se o
 * objeto não existe (ou já tem o mesmo conteúdo), nada é apagado. Sem
 * --apply, só mostra o plano.
 */
import {createHash} from 'node:crypto';
import {readFile,readdir,stat} from 'node:fs/promises';
import {basename,join,resolve,sep} from 'node:path';
import {inflateRawSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {readWorkspaceTable} from '../../src/server/firebase/workspace-import.mjs';

export const ENGRAVING_TABLE='campaign_newspaper_engravings';
export const RECOVERY_ACTOR='migration:recover-newspaper-images';
const SNAP=/^[a-f0-9]{64}$/;
const SHA256=/^[a-f0-9]{64}$/;
const MAX_IMAGE_BYTES=15*1024*1024;
const MAX_EDITION_SCAN=400;
const LEGACY_NAME=/^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/;
const KINDS=['engraving','editionImage','editionPdf','commission'];
const EXT={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/pdf':'pdf'};

export const sha256=bytes=>createHash('sha256').update(bytes).digest('hex');
export const mediaDocId=path=>sha256('newspaper-media:'+path);
export const overlayDocId=key=>sha256(ENGRAVING_TABLE+':'+JSON.stringify(key));
export const legacyEditionBackupDocId=path=>sha256('legacy-edition-image:'+path);

/** Tipo real pelo conteúdo (nunca pelo nome do arquivo). */
export function contentType(bytes){
  if(!Buffer.isBuffer(bytes)||bytes.length<1)return null;
  if(bytes.length>=8&&bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))return 'image/png';
  if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return 'image/jpeg';
  if(bytes.length>=12&&bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP')return 'image/webp';
  if(bytes.length>=5&&bytes.subarray(0,5).toString()==='%PDF-')return 'application/pdf';
  return null;
}
/** UUID estável derivado do conteúdo: repetir a migração não cria cópias novas. */
export function uuidFromSha(hash){
  if(!SHA256.test(hash))throw Error('invalid_sha256');
  return hash.slice(0,8)+'-'+hash.slice(8,12)+'-4'+hash.slice(13,16)+'-8'+hash.slice(17,20)+'-'+hash.slice(20,32);
}
export function recoveryPaths(snapshotId,kind,hash,type){
  if(!SNAP.test(snapshotId)||!KINDS.includes(kind)||!EXT[type])throw Error('invalid_recovery_path');
  return {
    primary:`newspaper-media/${snapshotId}/${kind}/${uuidFromSha(hash)}.${EXT[type]}`,
    backup:`newspaper-media-backup/${snapshotId}/${kind}/${hash}.${EXT[type]}`,
  };
}
export const BACKUP_PATH=/^newspaper-media-backup\/[a-f0-9]{64}\/(?:engraving|editionImage|editionPdf|commission)\/[a-f0-9]{64}\.(?:png|jpg|webp|pdf)$/;
const firebaseEngraving=snapshotId=>new RegExp('^newspaper-media/'+snapshotId+
  '/engraving/[0-9a-f]{8}-[0-9a-f-]{27,36}\\.(?:png|jpe?g|webp)$');
const legacyName=path=>typeof path==='string'&&LEGACY_NAME.test(path)?path:null;
const precondition=e=>[e?.code,e?.statusCode,e?.status].some(v=>v===412||v==='412'||v==='conditionNotMet');

async function download(bucket,path){
  const file=bucket.file(path);
  const [exists]=await file.exists();
  if(!exists)return null;
  const [bytes]=await file.download();
  return Buffer.isBuffer(bytes)&&bytes.length>0&&bytes.length<=MAX_IMAGE_BYTES?bytes:null;
}
/** Grava só se o objeto não existe; se já existe, exige o mesmo conteúdo. */
async function saveOnce(bucket,path,bytes,type,hash,tags){
  const file=bucket.file(path);
  try{
    await file.save(bytes,{resumable:false,validation:'crc32c',preconditionOpts:{ifGenerationMatch:0},
      metadata:{contentType:type,cacheControl:'private, no-store',metadata:{sha256:hash,...tags}}});
    return 'written';
  }catch(error){
    if(!precondition(error))throw error;
    const existing=await download(bucket,path);
    if(existing&&sha256(existing)===hash)return 'present';
    throw Error('object_conflict');
  }
}

/** Leitor mínimo de ZIP (stored/deflate), sem dependências. */
export function readZipEntries(zip){
  const out=new Map();
  let eocd=-1;
  for(let i=zip.length-22;i>=Math.max(0,zip.length-65557);i--)
    if(zip.readUInt32LE(i)===0x06054b50){eocd=i;break;}
  if(eocd<0)throw Error('invalid_zip');
  const count=zip.readUInt16LE(eocd+10);
  let at=zip.readUInt32LE(eocd+16);
  for(let n=0;n<count;n++){
    if(zip.readUInt32LE(at)!==0x02014b50)throw Error('invalid_zip');
    const method=zip.readUInt16LE(at+10),compressed=zip.readUInt32LE(at+20),size=zip.readUInt32LE(at+24);
    if(compressed===0xffffffff||size===0xffffffff)throw Error('zip64_not_supported');
    const nameLen=zip.readUInt16LE(at+28),extraLen=zip.readUInt16LE(at+30),commentLen=zip.readUInt16LE(at+32);
    const local=zip.readUInt32LE(at+42);
    const name=zip.toString('utf8',at+46,at+46+nameLen);
    at+=46+nameLen+extraLen+commentLen;
    if(name.endsWith('/'))continue;
    if(zip.readUInt32LE(local)!==0x04034b50)throw Error('invalid_zip');
    const start=local+30+zip.readUInt16LE(local+26)+zip.readUInt16LE(local+28);
    const raw=zip.subarray(start,start+compressed);
    if(size>MAX_IMAGE_BYTES*8)continue;
    const bytes=method===0?Buffer.from(raw):method===8?inflateRawSync(raw):null;
    if(bytes&&bytes.length===size)out.set(name,bytes);
  }
  return out;
}

/**
 * Backups locais: pastas (recursivas) e ZIPs, inclusive ZIPs dentro de ZIPs
 * (como o pacote de corte de 15/11). Indexados pelo nome do arquivo.
 * Inventários JSON achados no caminho (INVENTARIO.json, manifestos) entram
 * em `hints` com as impressões SHA-256 de cada arquivo.
 */
export async function loadLocalSources(paths,hints=new Map()){
  const sources=new Map();
  const add=(name,bytes,label)=>{
    const key=basename(name);
    if(key.toLowerCase().endsWith('.json')&&bytes.length<5*1024*1024){
      try{for(const [k,v] of parseHashHints(JSON.parse(bytes.toString('utf8'))))if(!hints.has(k))hints.set(k,v);}catch{}
      return;
    }
    if(!LEGACY_NAME.test(key)||!contentType(bytes)||sources.has(key))return;
    sources.set(key,{bytes,from:'backup:'+label});
  };
  const fromZip=(bytes,label,depth=0)=>{
    for(const [name,entry] of readZipEntries(bytes)){
      if(name.toLowerCase().endsWith('.zip')&&depth<2)fromZip(entry,label+'>'+basename(name),depth+1);
      else add(name,entry,label+'>'+basename(name));
    }
  };
  const walk=async(path,label)=>{
    const info=await stat(path);
    if(info.isDirectory()){
      for(const child of await readdir(path))await walk(join(path,child),label);
    }else if(info.isFile()){
      const bytes=await readFile(path);
      if(path.toLowerCase().endsWith('.zip'))fromZip(bytes,label===basename(path)?label:label+'>'+basename(path));
      else add(path,bytes,label);
    }
  };
  for(const p of paths)await walk(resolve(p),basename(p));
  return sources;
}
/** Impressões SHA-256 conhecidas (INVENTARIO.json do corte ou manifesto {files:[{path,sha256}]}). */
export function parseHashHints(json){
  const hints=new Map();
  const add=(path,hash)=>{if(typeof path==='string'&&SHA256.test(hash??''))hints.set(basename(path),hash);};
  for(const item of json?.itens??[])for(const f of item?.arquivos_internos??[])add(f?.path,f?.sha256);
  for(const f of json?.files??[])add(f?.path,f?.sha256);
  return hints;
}

/** Todas as imagens citadas nas edições (históricas, publicadas e rascunhos). */
async function editionImageRefs(db,snapshotId){
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const stage=db.collection('migrationNewspaperRuntimeStage').doc(snapshotId);
  const refs=[];
  const scan=async(collection,label)=>{
    const snap=await collection.limit(MAX_EDITION_SCAN+1).get();
    if(snap.docs.length>MAX_EDITION_SCAN)throw Error('too_many_editions');
    for(const doc of snap.docs){
      const e=doc.data()??{};
      const blocks=Array.isArray(e.blocks)?e.blocks:[];
      blocks.forEach((b,index)=>{
        if(!b||(b.type??b.kind)!=='image')return;
        const where=`${label}:${doc.id}#${index}`;
        if(typeof b.imagePath==='string')refs.push({where,path:b.imagePath,historic:label==='historica'});
        if(typeof b.imageSrc==='string'&&b.imageSrc.startsWith('data:image/'))refs.push({where,dataUrl:b.imageSrc});
      });
    }
  };
  await scan(stage.collection('editions'),'historica');
  await scan(runtime.collection('publishedNewspapers'),'publicada');
  await scan(runtime.collection('newspaperHistoricalDrafts'),'rascunho');
  return refs;
}
const legacyEditionLocations=path=>['migration-staging/campaign-newspapers/'+path,'campaign-newspapers/'+path];
async function editionImageBytes(bucket,ref,snapshotId){
  if(ref.dataUrl){
    const m=/^data:image\/(?:png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(ref.dataUrl);
    return m?{bytes:Buffer.from(m[1],'base64'),location:'data-url'}:null;
  }
  if(ref.path.startsWith('newspaper-media/'+snapshotId+'/')){
    const bytes=await download(bucket,ref.path);
    return bytes?{bytes,location:ref.path}:null;
  }
  if(!legacyName(ref.path))return null;
  for(const location of legacyEditionLocations(ref.path)){
    const bytes=await download(bucket,location);
    if(bytes)return {bytes,location};
  }
  return null;
}

/**
 * Executa (ou só planeja, sem apply) a recuperação. Devolve um relatório
 * com o destino de cada gravura, a origem da imagem e o que faltou.
 */
export async function recoverNewspaperImages({db,bucket,snapshotId,apply=false,
  now=new Date().toISOString(),localSources=new Map(),hints=new Map(),
  publicFile=async()=>null,readImported=readWorkspaceTable}){
  if(!SNAP.test(snapshotId)||!db?.collection||!bucket?.file)throw Error('invalid_recovery_setup');
  const runtime=db.collection('campaignCloudRuntime').doc(snapshotId);
  const registry=runtime.collection('newspaperMedia');
  const overlays=runtime.collection('workspaceTableRows');
  const audits=runtime.collection('workspaceTableAudits');
  const recoveries=runtime.collection('newspaperImageRecoveries');
  const legacyBackups=runtime.collection('newspaperImageBackups');
  const report={snapshotId,apply,engravings:[],media:{checked:0,backedUp:0,alreadyBackedUp:0,failed:[]},
    editions:{images:0,backedUp:0,alreadyBackedUp:0,missing:[]}};

  // Gravuras: acervo importado + camada auditada (a última versão vale).
  let imported=[];
  try{imported=await readImported(db,snapshotId,ENGRAVING_TABLE);}
  catch(e){if(!String(e?.message??e).includes('workspace_table_not_supported'))throw e;}
  const rows=new Map(imported.filter(r=>r&&r.id!=null).map(r=>[JSON.stringify(r.id),{row:r,deleted:false}]));
  const overlaySnap=await overlays.where('table','==',ENGRAVING_TABLE).get();
  for(const doc of overlaySnap.docs){
    const v=doc.data();
    if(v?.table!==ENGRAVING_TABLE)continue;
    rows.set(JSON.stringify(v.key),{row:v.deleted?rows.get(JSON.stringify(v.key))?.row??null:v.row,deleted:v.deleted===true});
  }

  let editionRefs=null;
  const editionCache=new Map();
  const findInEditions=async hash=>{
    editionRefs??=await editionImageRefs(db,snapshotId);
    for(const ref of editionRefs){
      const key=ref.path??ref.where;
      if(!editionCache.has(key))editionCache.set(key,await editionImageBytes(bucket,ref,snapshotId).catch(()=>null));
      const found=editionCache.get(key);
      if(found&&sha256(found.bytes)===hash)return {bytes:found.bytes,from:'edição '+ref.where+' ('+found.location+')'};
    }
    return null;
  };

  const ensureBackup=async(entry,bytes,docRef)=>{
    const {backup}=recoveryPaths(snapshotId,entry.kind,entry.sha256,entry.contentType);
    if(entry.backupPath===backup)return 'present';
    if(!apply)return 'planned';
    await saveOnce(bucket,backup,bytes,entry.contentType,entry.sha256,{kind:entry.kind,role:'backup',sourceSnapshotId:snapshotId});
    await db.runTransaction(async tx=>{
      const cur=await tx.get(docRef);
      const v=cur.data();
      if(!cur.exists||v.path!==entry.path||v.sha256!==entry.sha256)throw Error('registry_changed');
      if(v.backupPath!==backup)tx.update(docRef,{backupPath:backup,backupAt:now});
    });
    return 'written';
  };

  for(const [, {row,deleted}] of rows){
    if(!row||deleted)continue;
    const item={id:row.id,name:String(row.name??''),status:'',from:null,sha256:null,
      primaryPath:null,backupPath:null,backup:null,tried:[]};
    report.engravings.push(item);
    try{
      // Já no acervo Firebase: só confere registro e cópia reserva.
      if(typeof row.image_path==='string'&&firebaseEngraving(snapshotId).test(row.image_path)){
        const ref=registry.doc(mediaDocId(row.image_path));
        const doc=await ref.get();
        const entry=doc.data();
        const bytes=await download(bucket,row.image_path);
        if(doc.exists&&entry?.state==='ready'&&bytes&&sha256(bytes)===entry.sha256){
          Object.assign(item,{status:'ja_no_firebase',from:entry.recoveredFrom??'acervo Firebase',
            sha256:entry.sha256,primaryPath:entry.path});
          item.backup=await ensureBackup(entry,bytes,ref);
          item.backupPath=recoveryPaths(snapshotId,entry.kind,entry.sha256,entry.contentType).backup;
          continue;
        }
        item.tried.push('acervo Firebase ('+(doc.exists?'conteúdo divergente ou ausente':'sem registro')+')');
      }
      // Procura a imagem em todas as origens conhecidas.
      const names=[...new Set([legacyName(row.image_path),legacyName(row.legacy_image_path)].filter(Boolean))];
      const candidates=[];
      for(const name of names){
        for(const location of ['migration-staging/campaign-newspaper-engravings/'+name,'campaign-newspaper-engravings/'+name]){
          candidates.push(async()=>{const b=await download(bucket,location);return b&&{bytes:b,from:'Firebase Storage '+location,name};});
        }
        candidates.push(async()=>{const s=localSources.get(name);return s&&{bytes:s.bytes,from:s.from,name};});
        candidates.push(async()=>{const h=hints.get(name);if(!h)return null;const f=await findInEditions(h);return f&&{...f,name};});
      }
      if(typeof row.public_src==='string'&&row.public_src)
        candidates.push(async()=>{const b=await publicFile(row.public_src);return b&&{bytes:b,from:'site '+row.public_src};});
      let found=null;
      for(const next of candidates){
        const c=await next();
        if(!c)continue;
        const type=contentType(c.bytes),hash=sha256(c.bytes);
        const expected=c.name?hints.get(c.name):undefined;
        if(!type||type==='application/pdf'||c.bytes.length>MAX_IMAGE_BYTES){item.tried.push(c.from+' (não é imagem)');continue;}
        if(expected&&expected!==hash){item.tried.push(c.from+' (SHA-256 diferente do inventário)');continue;}
        found={...c,type,hash};break;
      }
      if(!found){
        item.status='nao_encontrada';
        if(item.tried.length===0)item.tried.push(names.length?'nenhuma cópia de '+names.join(', '):'gravura sem caminho de imagem');
        continue;
      }
      const {primary,backup}=recoveryPaths(snapshotId,'engraving',found.hash,found.type);
      Object.assign(item,{from:found.from,sha256:found.hash,primaryPath:primary,backupPath:backup});
      if(!apply){item.status='a_recuperar';item.backup='planned';continue;}
      const tags={kind:'engraving',sourceSnapshotId:snapshotId,recoveredBy:RECOVERY_ACTOR};
      await saveOnce(bucket,primary,found.bytes,found.type,found.hash,{...tags,role:'primary'});
      item.backup=await saveOnce(bucket,backup,found.bytes,found.type,found.hash,{...tags,role:'backup'});
      const entry={path:primary,kind:'engraving',contentType:found.type,bytes:found.bytes.length,
        sha256:found.hash,sourceSnapshotId:snapshotId,createdBy:RECOVERY_ACTOR,createdAt:now,
        editionId:null,houseId:null,state:'ready',backupPath:backup,recoveredFrom:found.from};
      const mediaRef=registry.doc(mediaDocId(primary));
      const rowRef=overlays.doc(overlayDocId(row.id));
      const legacy=legacyName(row.legacy_image_path)??legacyName(row.image_path);
      const next={...row,image_path:primary,...(legacy?{legacy_image_path:legacy}:{})};
      await db.runTransaction(async tx=>{
        const [media,overlay]=await Promise.all([tx.get(mediaRef),tx.get(rowRef)]);
        const m=media.data();
        if(media.exists&&(m.path!==primary||m.sha256!==found.hash))throw Error('registry_conflict');
        if(!media.exists)tx.create(mediaRef,entry);
        else if(m.backupPath!==backup)tx.update(mediaRef,{backupPath:backup,backupAt:now});
        const o=overlay.data();
        if(overlay.exists&&o?.deleted===true)throw Error('engraving_deleted_meanwhile');
        if(!(overlay.exists&&o?.row?.image_path===primary)){
          const version=(overlay.exists&&Number.isSafeInteger(o?.version)?o.version:0)+1;
          tx.set(rowRef,{table:ENGRAVING_TABLE,key:row.id,row:next,deleted:false,version,
            updatedBy:RECOVERY_ACTOR,updatedAt:now,sourceSnapshotId:snapshotId});
          tx.create(audits.doc(sha256(overlayDocId(row.id)+':'+version+':'+now)),
            {table:ENGRAVING_TABLE,key:row.id,action:'write',version,actorUid:RECOVERY_ACTOR,occurredAt:now});
        }
        tx.set(recoveries.doc(overlayDocId(row.id)),{engravingId:row.id,name:item.name,sha256:found.hash,
          primaryPath:primary,backupPath:backup,recoveredFrom:found.from,previousImagePath:row.image_path??null,
          publicSrc:row.public_src??null,recoveredAt:now,recoveredBy:RECOVERY_ACTOR});
      });
      item.status='recuperada';
    }catch(error){
      item.status='erro';
      item.tried.push(String(error?.message??error).slice(0,120));
    }
  }

  // Toda mídia já registrada no Firebase ganha a cópia reserva.
  const media=await registry.get();
  for(const doc of media.docs){
    const entry=doc.data();
    if(!entry||entry.state!=='ready'||!KINDS.includes(entry.kind)||!SHA256.test(entry.sha256??'')||!EXT[entry.contentType])continue;
    report.media.checked++;
    if(entry.backupPath===recoveryPaths(snapshotId,entry.kind,entry.sha256,entry.contentType).backup){report.media.alreadyBackedUp++;continue;}
    try{
      const bytes=await download(bucket,entry.path);
      if(!bytes||sha256(bytes)!==entry.sha256){report.media.failed.push({path:entry.path,reason:'principal ausente ou diferente do registro'});continue;}
      const result=await ensureBackup(entry,bytes,doc.ref??registry.doc(doc.id));
      if(result!=='present')report.media.backedUp++;
    }catch(error){report.media.failed.push({path:entry.path,reason:String(error?.message??error).slice(0,120)});}
  }

  // Imagens das edições históricas (armazenamento importado): cópia reserva e faltas.
  editionRefs??=await editionImageRefs(db,snapshotId);
  const seen=new Set();
  for(const ref of editionRefs){
    if(!ref.historic||!legacyName(ref.path)||seen.has(ref.path))continue;
    seen.add(ref.path);
    report.editions.images++;
    const found=editionCache.get(ref.path)??await editionImageBytes(bucket,ref,snapshotId).catch(()=>null);
    const type=found&&contentType(found.bytes);
    if(!found||!type||type==='application/pdf'){report.editions.missing.push({where:ref.where,path:ref.path});continue;}
    const hash=sha256(found.bytes);
    const {backup}=recoveryPaths(snapshotId,'editionImage',hash,type);
    const docRef=legacyBackups.doc(legacyEditionBackupDocId(ref.path));
    const current=await docRef.get();
    if(current.exists&&current.data()?.backupPath===backup&&current.data()?.sha256===hash){report.editions.alreadyBackedUp++;continue;}
    if(!apply){report.editions.backedUp++;continue;}
    await saveOnce(bucket,backup,found.bytes,type,hash,{kind:'editionImage',role:'backup',sourceSnapshotId:snapshotId});
    await docRef.set({sourcePath:ref.path,sourceLocation:found.location,backupPath:backup,sha256:hash,
      bytes:found.bytes.length,contentType:type,sourceSnapshotId:snapshotId,backupAt:now,createdBy:RECOVERY_ACTOR});
    report.editions.backedUp++;
  }
  return report;
}

export function formatReport(r){
  const lines=[`Recuperação de imagens do Jornal (${r.apply?'GRAVANDO':'só plano, sem --apply'})`,''];
  const label={ja_no_firebase:'já no Firebase',recuperada:'RECUPERADA',a_recuperar:'será recuperada',
    nao_encontrada:'NÃO ENCONTRADA',erro:'ERRO'};
  lines.push('Gravuras:');
  for(const e of r.engravings){
    lines.push(`- ${e.name||e.id}: ${label[e.status]??e.status}`+(e.from?` · origem: ${e.from}`:'')+
      (e.sha256?` · sha256 ${e.sha256.slice(0,12)}…`:'')+(e.backup?` · cópia reserva: ${e.backup}`:''));
    if(['nao_encontrada','erro'].includes(e.status))for(const t of e.tried)lines.push(`    procurado: ${t}`);
  }
  const count=s=>r.engravings.filter(e=>e.status===s).length;
  lines.push('',`Total: ${r.engravings.length} gravuras · ${count('recuperada')+count('a_recuperar')} a recuperar/recuperadas · `+
    `${count('ja_no_firebase')} já no Firebase · ${count('nao_encontrada')} não encontradas · ${count('erro')} com erro`);
  lines.push(`Mídia Firebase: ${r.media.checked} registros · ${r.media.backedUp} cópias reservas ${r.apply?'feitas':'a fazer'} · `+
    `${r.media.alreadyBackedUp} já tinham · ${r.media.failed.length} falhas`);
  for(const f of r.media.failed)lines.push(`    falha: ${f.path} (${f.reason})`);
  lines.push(`Edições históricas: ${r.editions.images} imagens · ${r.editions.backedUp} cópias reservas ${r.apply?'feitas':'a fazer'} · `+
    `${r.editions.alreadyBackedUp} já tinham · ${r.editions.missing.length} sem arquivo`);
  for(const m of r.editions.missing)lines.push(`    sem arquivo: ${m.where} (${m.path})`);
  return lines.join('\n');
}

/** Arquivo fixo do site (public/), sem sair da pasta. */
export function publicFileReader(root){
  const base=resolve(root);
  return async src=>{
    if(typeof src!=='string'||!/^\/newspaper\/gravuras\/[A-Za-z0-9._-]+\.(?:png|jpe?g|webp)$/.test(src))return null;
    const path=resolve(base,'.'+src);
    if(!path.startsWith(base+sep))return null;
    try{return await readFile(path);}catch{return null;}
  };
}

async function main(argv){
  const args={apply:false,sources:[],hints:[],publicRoot:'public',snapshot:null};
  for(let i=0;i<argv.length;i++){
    const a=argv[i];
    if(a==='--apply')args.apply=true;
    else if(a==='--source')args.sources.push(argv[++i]);
    else if(a==='--hints')args.hints.push(argv[++i]);
    else if(a==='--public-root')args.publicRoot=argv[++i];
    else if(a==='--snapshot')args.snapshot=argv[++i];
    else throw Error('Opção desconhecida: '+a);
  }
  const {initializeApp,applicationDefault}=await import('firebase-admin/app');
  const {getFirestore}=await import('firebase-admin/firestore');
  const {getStorage}=await import('firebase-admin/storage');
  const app=initializeApp({projectId:'cormyr',credential:applicationDefault(),storageBucket:'cormyr.firebasestorage.app'},
    'cormyr-newspaper-image-recovery');
  const db=getFirestore(app);
  let snapshotId=args.snapshot;
  if(!snapshotId){
    const roots=await db.collection('campaignWorkspaceImports').limit(7).get();
    const ok=roots.docs.filter(d=>SNAP.test(d.id)&&d.data()?.status==='complete'&&d.data()?.private===true&&d.data()?.sourceSnapshotId===d.id);
    if(ok.length!==1)throw Error('Não foi possível identificar o acervo ativo; use --snapshot.');
    snapshotId=ok[0].id;
  }
  const hints=new Map();
  for(const h of args.hints)for(const [k,v] of parseHashHints(JSON.parse(await readFile(h,'utf8'))))hints.set(k,v);
  const localSources=await loadLocalSources(args.sources,hints);
  console.log(`Backups locais: ${localSources.size} imagens, ${hints.size} impressões SHA-256 conhecidas.`);
  const report=await recoverNewspaperImages({db,bucket:getStorage(app).bucket(),snapshotId,apply:args.apply,
    localSources,hints,publicFile:publicFileReader(args.publicRoot)});
  console.log(formatReport(report));
  if(report.engravings.some(e=>e.status==='erro')||report.media.failed.length)process.exitCode=2;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  main(process.argv.slice(2)).catch(e=>{console.error('ERRO:',e?.message??e);process.exit(1);});
}
