/**
 * Download das missivas (PDF ou Markdown) no navegador, para o Narrador e
 * para os jogadores. A consulta usa o mail_page do servidor, que já recorta
 * o que cada conta pode ler; o escopo de acesso é conferido antes e depois,
 * e o arquivo não sai se algo mudou no meio do caminho.
 */
import {readExportMail,downloadMailArchive,type ExportMailPage} from '@/components/players/chancelaria/export-mail';
import {loadCampaignAccessScope,assertUnchangedAccessScope} from '@/lib/auth/campaign-access-scope';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {downloadFirebasePrivateImage} from '@/lib/firebase-workspace/private-media-client';
import {vassalCrestUrl} from '@/lib/house/vassal-links';
import {heraldicCrestUrl,heraldicHouseKey} from '@/lib/house/heraldry';
import {archiveFileName,buildMailArchive,formatMailArchiveMarkdown,
 type ArchiveHouse,type ArchivePlayer,type ArchiveViewer,type MailArchive} from './mail-archive';
import type {MailPdfAssets,PdfFonts,PdfImage} from './mail-pdf';

export type MailDownloadFormat='pdf'|'md';
const CORMYR_CREST='/cormyr/brand/cormyr-brasao.svg';
const FONT_DIR='/fonts/chancelaria/';

type Rpc=(name:string,args:Record<string,unknown>)=>PromiseLike<{data:unknown;error:{message:string}|null}>;

export async function collectMailArchive({rpc,viewer,houses,players,campaignDate}:{
 rpc:Rpc;viewer:ArchiveViewer;houses:ArchiveHouse[];players:ArchivePlayer[];campaignDate?:string|null;
}):Promise<MailArchive>{
 const before=await loadCampaignAccessScope();
 if(before.userId!==viewer.uid||(viewer.role==='narrador'?!before.admin||before.profile!=='narrador':before.profile!=='jogador'))
  throw new Error('Sessão ou perfil diferente do esperado. Recarregue a página.');
 const mail=await readExportMail(async(p_page,p_size)=>{
  const result=await rpc('mail_page',{p_filters:{},p_page,p_size});
  if(result.error)throw Error(result.error.message);
  return result.data as ExportMailPage;
 });
 const archive=buildMailArchive({mail,houses,players,viewer,
  extractedAt:new Date().toISOString(),campaignDate:campaignDate??null});
 const after=await loadCampaignAccessScope();
 assertUnchangedAccessScope(before,after);
 return archive;
}

/* ---------- Recursos do PDF ---------- */

function base64(buffer:ArrayBuffer):string{
 const bytes=new Uint8Array(buffer);let out='';
 for(let i=0;i<bytes.length;i+=0x8000)out+=String.fromCharCode(...bytes.subarray(i,i+0x8000));
 return btoa(out);
}
async function loadFonts():Promise<PdfFonts|null>{
 try{
  const get=async(name:string)=>{
   const r=await fetch(FONT_DIR+name,{cache:'force-cache'});
   if(!r.ok)throw Error('font');
   return base64(await r.arrayBuffer());
  };
  const [regular,italic,smallCaps,display,displayBold]=await Promise.all([
   get('IMFellEnglish-Regular.ttf'),get('IMFellEnglish-Italic.ttf'),get('IMFellEnglishSC-Regular.ttf'),
   get('CinzelDecorative-Regular.ttf'),get('CinzelDecorative-Bold.ttf')]);
  return {regular,italic,smallCaps,display,displayBold};
 }catch{return null;}
}
/** Desenha a imagem num canvas: reduz, converte WebP/GIF/SVG e devolve JPEG ou PNG. */
async function rasterize(source:Blob|string,{maxSide,keepAlpha}:{maxSide:number;keepAlpha:boolean}):Promise<PdfImage|null>{
 const url=typeof source==='string'?source:URL.createObjectURL(source);
 try{
  const img=new Image();
  img.decoding='async';
  await new Promise<void>((resolve,reject)=>{
   // Imagem que nunca carrega não pode travar o PDF inteiro.
   const timer=setTimeout(()=>reject(Error('timeout')),12_000);
   img.onload=()=>{clearTimeout(timer);resolve();};
   img.onerror=()=>{clearTimeout(timer);reject(Error('img'));};
   img.src=url;
  });
  const w0=img.naturalWidth||600,h0=img.naturalHeight||600;
  const scale=Math.min(1,maxSide/Math.max(w0,h0));
  const width=Math.max(1,Math.round(w0*scale)),height=Math.max(1,Math.round(h0*scale));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');if(!ctx)return null;
  if(!keepAlpha){ctx.fillStyle='#f4ebd5';ctx.fillRect(0,0,width,height);}
  ctx.drawImage(img,0,0,width,height);
  return keepAlpha?{data:canvas.toDataURL('image/png'),format:'PNG',width,height}
   :{data:canvas.toDataURL('image/jpeg',0.86),format:'JPEG',width,height};
 }catch{return null;}
 finally{if(typeof source!=='string')URL.revokeObjectURL(url);}
}
function crestSources(house:ArchiveHouse|undefined):string[]{
 if(!house)return [CORMYR_CREST];
 const direct=house.crest&&/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(house.crest)?house.crest:null;
 return [direct,vassalCrestUrl(house.crest??null),heraldicCrestUrl(heraldicHouseKey(house.name)),CORMYR_CREST]
  .filter((s):s is string=>Boolean(s));
}

export async function buildMailFile(archive:MailArchive,format:MailDownloadFormat,houses:ArchiveHouse[],
 onProgress?:(message:string)=>void):Promise<{content:string|Blob;filename:string}>{
 if(format==='md')return {content:formatMailArchiveMarkdown(archive),filename:archiveFileName(archive,'md')};
 onProgress?.('Preparando o PDF…');
 const [{jsPDF},{buildMailArchivePdf},fonts]=await Promise.all([import('jspdf'),import('./mail-pdf'),loadFonts()]);
 const byId=new Map(houses.map(h=>[h.id,h]));
 const assets:MailPdfAssets={
  fonts,
  loadImage:async path=>{
   if(!firebaseWorkspaceClient()){
    const r=await workspaceDb.storage.from('campaign-images').download(path);
    return r.data?rasterize(r.data,{maxSide:1600,keepAlpha:false}):null;
   }
   return rasterize(await downloadFirebasePrivateImage(path),{maxSide:1600,keepAlpha:false});
  },
  crest:async id=>{
   for(const src of crestSources(id?byId.get(id):undefined)){
    const img=await rasterize(src,{maxSide:420,keepAlpha:true});
    if(img)return img;
   }
   return null;
  },
  onProgress:(done,total)=>onProgress?.(`Montando o PDF: ${done} de ${total} mensagens…`),
 };
 const bytes=await buildMailArchivePdf(jsPDF,archive,assets);
 return {content:new Blob([bytes],{type:'application/pdf'}),filename:archiveFileName(archive,'pdf')};
}

export function saveMailFile(file:{content:string|Blob;filename:string}){
 downloadMailArchive(file.content,file.filename);
}
