import {UUID} from '../../server/firebase/validators.mjs';
/**
 * Ponte única de imagens privadas no workspace Firebase.
 * O navegador nunca obtém acesso direto ao bucket nem utiliza tokens Supabase.
 */
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {AV_PATH,AV_TYPES,avContentType,validateAudioVideo} from '@/lib/campaign-content';

const accepted=new Set(['image/png','image/jpeg','image/webp','image/gif']);
const PATH=/^private\/[a-f0-9]{64}\/[^/\u0000-\u001f\u007f]{1,128}\/[0-9a-f-]{36}\.(?:png|jpg|webp|gif)$/i;

async function currentAuth(){
 const session=firebasePilotAuth(),beforeUid=session?.current()?.uid;
 const token=await session?.getToken();
 // A primeira renovação pode hidratar o UID após o início da consulta.
 const uid=session?.current()?.uid;
 if(!session||!uid||!token||(beforeUid&&beforeUid!==uid)||
    uid!==session.current()?.uid)
  throw Error('Sessão encerrada. Entre novamente.');
 return {session,uid,token};
}
async function requestJson(action:'upload'|'sign'|'avChunk'|'avFinish',args:Record<string,unknown>){
 const {session,uid,token}=await currentAuth();
 const response=await fetch('/api/firebase-private-media',{
  method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({action,...args}),
 });
 if(uid!==session.current()?.uid)throw Error('Sessão alterada durante a operação.');
 if(!response.ok)throw Error(response.status===503
  ?'Armazenamento privado ainda não homologado no Atlas.'
  :'Arquivo privado indisponível ou sem permissão.');
 const data:unknown=await response.json();
 if(!data||typeof data!=='object'||!('result' in data)||
    typeof data.result!=='object'||!data.result)
  throw Error('O Atlas não confirmou o arquivo privado.');
 return data.result as Record<string,unknown>;
}
/** ID estável por operação e posição, evitando duplicações em reenvios. */
export async function mediaUploadId(mutation:string,index:number):Promise<string>{
 if(!UUID.test(mutation)||!Number.isSafeInteger(index)||index<0||index>100)
  throw Error('Identificador da imagem inválido.');
 const encoded=new TextEncoder().encode(mutation+':'+index);
 const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',encoded));
 const bytes=digest.slice(0,16);
 bytes[6]=(bytes[6]!&15)|64;
 bytes[8]=(bytes[8]!&63)|128;
 const hex=[...bytes].map(x=>x.toString(16).padStart(2,'0')).join('');
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),
  hex.slice(16,20),hex.slice(20)].join('-');
}
export async function mediaFileBase64(file:File):Promise<string>{
 if(!accepted.has(file.type)||file.size<1||file.size>5*1024*1024)
  throw Error('Imagem inválida para o armazenamento privado.');
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{
   const value=String(reader.result);
   const raw=value.slice(value.indexOf(',')+1);
   if(!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))
    reject(Error('Dados da imagem inválidos.'));
   else resolve(raw);
  };
  reader.onerror=()=>reject(Error('Não foi possível ler a imagem.'));
  reader.readAsDataURL(file);
 });
}
export async function uploadFirebasePrivateImage(id:string,contentType:string,dataBase64:string):
 Promise<{path:string;duplicate:boolean}>{
 if(!UUID.test(id)||!accepted.has(contentType)||typeof dataBase64!=='string'||
    !dataBase64.length||dataBase64.length>7_000_000)
  throw Error('Arquivo privado inválido.');
 const response=await requestJson('upload',{id,contentType,dataBase64});
 if(typeof response['path']!=='string'||!PATH.test(response['path']))
  throw Error('Referência privada inválida.');
 return {path:response['path'],duplicate:response['duplicate']===true};
}
/** Caminho histórico do acervo (galeria, Corte, missivas), servido da cópia migrada. */
const LEGACY=/^[A-Za-z0-9_-][A-Za-z0-9_./-]{0,299}$/;
const PRIVATE_IMAGE_READ_TIMEOUT_MS=18_000;
export async function downloadFirebasePrivateImage(path:string):Promise<Blob>{
 const controller=new AbortController();
 let timer:ReturnType<typeof setTimeout>|undefined;
 const deadline=new Promise<never>((_,reject)=>{
  timer=setTimeout(()=>{
   reject(new Error('A imagem demorou além do limite. Tente novamente.'));
   controller.abort();
  },PRIVATE_IMAGE_READ_TIMEOUT_MS);
 });
 const read=async()=>{
 const legacy=!path.startsWith('private/');
 if(legacy?(!LEGACY.test(path)||path.includes('..')):!PATH.test(path))throw Error('Referência privada inválida.');
 const {session,uid,token}=await currentAuth();
 if(controller.signal.aborted)throw Error('Leitura cancelada por tempo excedido.');
 const response=await fetch('/api/firebase-private-media',{
  method:'POST',credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({action:'download',path}),
 });
 if(uid!==session.current()?.uid)throw Error('Sessão alterada durante a leitura.');
 if(!response.ok)throw Error('Imagem privada indisponível ou sem permissão.');
 const type=response.headers.get('content-type')||'';
 if(!accepted.has(type))throw Error('Tipo de imagem não autorizado.');
 const blob=await response.blob();
 if(blob.size>(legacy?20:5)*1024*1024||blob.size<1)
  throw Error('Imagem privada inválida.');
 return blob;
 };
 return Promise.race([read(),deadline]).finally(()=>{
  if(timer!==undefined)clearTimeout(timer);
 });
}

/* ---------- Áudio e vídeo privados ---------- */

/** Mesmo tamanho de parte aceito pelo servidor (cabe no limite de corpo da rota). */
const AV_CHUNK=4*1024*1024;
function blobBase64(blob:Blob):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>{
   const value=String(reader.result);
   const raw=value.slice(value.indexOf(',')+1);
   if(!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))reject(Error('Dados do arquivo inválidos.'));
   else resolve(raw);
  };
  reader.onerror=()=>reject(Error('Não foi possível ler o arquivo.'));
  reader.readAsDataURL(blob);
 });
}
/**
 * Envia um áudio ou vídeo em partes, com o mesmo identificador estável das
 * imagens (reenvio após queda continua do ponto certo, sem duplicar).
 */
export async function uploadFirebasePrivateAudioVideo(id:string,file:File,
 onProgress?:(fraction:number)=>void):Promise<{path:string;kind:'audio'|'video'}>{
 if(!UUID.test(id))throw Error('Identificador do arquivo inválido.');
 const kind=validateAudioVideo(file);
 const contentType=avContentType(file.type,file.name);
 if(!contentType||AV_TYPES[contentType]?.kind!==kind)throw Error('Tipo de arquivo não aceito.');
 // O servidor guarda o tipo canônico (ex.: audio/x-m4a vira audio/mp4).
 const canonical:Record<string,string>={'audio/mp3':'audio/mpeg','audio/x-m4a':'audio/mp4',
  'audio/x-wav':'audio/wav','audio/wave':'audio/wav'};
 const serverType=canonical[contentType]??contentType;
 const chunks=Math.ceil(file.size/AV_CHUNK);
 const base={id,contentType:serverType,size:file.size,chunks};
 for(let index=0;index<chunks;index++){
  const dataBase64=await blobBase64(file.slice(index*AV_CHUNK,Math.min(file.size,(index+1)*AV_CHUNK)));
  let attempt=0;
  for(;;){
   try{
    const result=await requestJson('avChunk',{...base,index,dataBase64});
    if(result['complete']===true){index=chunks;break;}
    break;
   }catch(err){
    if(++attempt>=3)throw err instanceof Error?err:Error('Falha ao enviar o arquivo.');
    await new Promise(r=>setTimeout(r,800*attempt));
   }
  }
  onProgress?.(Math.min(1,(index+1)/chunks)*0.95);
 }
 const done=await requestJson('avFinish',base);
 const path=done['path'];
 if(typeof path!=='string'||!AV_PATH.test(path))throw Error('Referência privada inválida.');
 onProgress?.(1);
 return {path,kind};
}
/**
 * Endereço de reprodução: link privado assinado e temporário (1 hora).
 * Se o servidor não puder assinar, baixa pelo próprio Atlas e toca localmente.
 */
export async function privateAvPlaybackUrl(path:string):Promise<{url:string;revoke?:()=>void}>{
 if(!AV_PATH.test(path))throw Error('Referência privada inválida.');
 try{
  const result=await requestJson('sign',{path});
  const url=result['signedUrl'];
  if(typeof url==='string'&&url.startsWith('https://'))return {url};
 }catch{/* tenta pelo download autenticado */}
 const {session,uid,token}=await currentAuth();
 const response=await fetch('/api/firebase-private-media',{
  method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
  headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
  body:JSON.stringify({action:'download',path}),
 });
 if(uid!==session.current()?.uid)throw Error('Sessão alterada durante a leitura.');
 if(!response.ok)throw Error('Áudio ou vídeo indisponível ou sem permissão.');
 const type=(response.headers.get('content-type')||'').split(';')[0]!.trim();
 if(!AV_TYPES[type])throw Error('Tipo de arquivo não autorizado.');
 const url=URL.createObjectURL(await response.blob());
 return {url,revoke:()=>URL.revokeObjectURL(url)};
}
