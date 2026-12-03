/**
 * Cópia reserva da mídia do Jornal no Firebase Storage.
 *
 * Cada objeto registrado em newspaperMedia pode ter uma segunda cópia em
 * newspaper-media-backup/{snapshot}/{kind}/{sha256}.{ext} (endereçada pelo
 * conteúdo); imagens das edições históricas têm o registro em
 * newspaperImageBackups. A leitura tenta a cópia principal e, se ela faltar
 * ou não bater com o SHA-256 registrado, usa a reserva — também verificada.
 * Um caminho de reserva só vale se o próprio nome trouxer o SHA-256 esperado.
 */
import {createHash} from 'node:crypto';

const SNAP=/^[a-f0-9]{64}$/;
const SHA=/^[a-f0-9]{64}$/;
const KINDS=['editionImage','editionPdf','commission','engraving'];
const EXT:Record<string,string>={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/pdf':'pdf'};
const MAX_BYTES=15*1024*1024;
const sha256=(b:Buffer)=>createHash('sha256').update(b).digest('hex');

export const legacyEditionBackupDocId=(path:string)=>
 createHash('sha256').update('legacy-edition-image:'+path).digest('hex');

/** Caminho da cópia reserva, derivado do conteúdo (null se a entrada for inválida). */
export function mediaBackupPath(snapshotId:string,kind:string,hash:string,contentType:string):string|null{
 if(!SNAP.test(snapshotId)||!KINDS.includes(kind)||!SHA.test(hash)||!EXT[contentType])return null;
 return `newspaper-media-backup/${snapshotId}/${kind}/${hash}.${EXT[contentType]}`;
}

/** Baixa um objeto e só o devolve se existir, couber no limite e bater com o SHA-256. */
export async function readVerifiedObject(bucket:any,path:string,hash:string,size?:number):Promise<Buffer|null>{
 try{
  const file=bucket.file(path);
  const [exists]=await file.exists();
  if(!exists)return null;
  const [bytes]=await file.download();
  if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>MAX_BYTES||
     (size!==undefined&&bytes.length!==size)||sha256(bytes)!==hash)return null;
  return bytes;
 }catch{return null;}
}

type RegisteredMedia={path:string;kind:string;contentType:string;bytes:number;sha256:string;backupPath?:unknown};
/**
 * Lê uma mídia registrada: principal primeiro, reserva se preciso.
 * Devolve null só quando nenhuma das duas confere com o registro.
 */
export async function readMediaWithBackup(bucket:any,snapshotId:string,entry:RegisteredMedia):Promise<Buffer|null>{
 const primary=await readVerifiedObject(bucket,entry.path,entry.sha256,entry.bytes);
 return primary??readMediaBackup(bucket,snapshotId,entry);
}
/** Só a cópia reserva anotada no registro (quando a principal já falhou). */
export async function readMediaBackup(bucket:any,snapshotId:string,entry:RegisteredMedia):Promise<Buffer|null>{
 const backup=mediaBackupPath(snapshotId,entry.kind,entry.sha256,entry.contentType);
 if(!backup||entry.backupPath!==backup)return null;
 return readVerifiedObject(bucket,backup,entry.sha256,entry.bytes);
}

/** Reserva de uma imagem de edição histórica (gravada pela recuperação de imagens). */
export async function readLegacyEditionBackup(db:any,bucket:any,snapshotId:string,imagePath:string):Promise<Buffer|null>{
 try{
  const doc=await db.collection('campaignCloudRuntime').doc(snapshotId)
   .collection('newspaperImageBackups').doc(legacyEditionBackupDocId(imagePath)).get();
  const v=doc.data();
  if(!doc.exists||v?.sourcePath!==imagePath||typeof v.sha256!=='string'||
     mediaBackupPath(snapshotId,'editionImage',v.sha256,v.contentType)!==v.backupPath)return null;
  return readVerifiedObject(bucket,v.backupPath,v.sha256,Number.isSafeInteger(v.bytes)?v.bytes:undefined);
 }catch{return null;}
}

/**
 * Grava a cópia reserva de uma mídia recém-registrada e anota o caminho no
 * registro. Nunca sobrescreve: se a reserva já existe, exige o mesmo conteúdo.
 * Falhar aqui não desfaz o envio; a recuperação de imagens completa depois.
 */
export async function writeMediaBackup(bucket:any,registryRef:any,snapshotId:string,
 entry:{path:string;kind:string;contentType:string;sha256:string},bytes:Buffer):Promise<string|null>{
 const backup=mediaBackupPath(snapshotId,entry.kind,entry.sha256,entry.contentType);
 if(!backup)return null;
 try{
  try{
   await bucket.file(backup).save(bytes,{resumable:false,validation:'crc32c',
    preconditionOpts:{ifGenerationMatch:0},
    metadata:{contentType:entry.contentType,cacheControl:'private, no-store',
     metadata:{sourceSnapshotId:snapshotId,sha256:entry.sha256,kind:entry.kind,role:'backup'}}});
  }catch(error){
   const e=error as {code?:unknown;statusCode?:unknown};
   if(![e?.code,e?.statusCode].some(v=>v===412||v==='412'||v==='conditionNotMet'))return null;
   if(!await readVerifiedObject(bucket,backup,entry.sha256))return null;
  }
  await registryRef.update({backupPath:backup,backupAt:new Date().toISOString()});
  return backup;
 }catch{return null;}
}
