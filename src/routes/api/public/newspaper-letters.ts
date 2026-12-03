import {createFileRoute} from '@tanstack/react-router';
import {getFirebaseAdminServices} from '@/lib/firebase/admin.server';
import {cachedPublicRead} from '@/lib/server/public-cache.server';
import {listApprovedLetters,submitPublicLetter,NewspaperLetterError}
  from '@/lib/newspaper/firebase-newspaper-letters.server';
import {crossOriginRejected} from '@/lib/server/request-origin';

/**
 * Cartas à Redação para o site aberto (sem conta).
 * GET devolve só cartas aprovadas pelo Editor-Chefe (nome do personagem,
 * região, texto e data). POST recebe uma carta nova, que fica aguardando
 * revisão; nunca é publicada automaticamente.
 */
const HEADERS={'Cache-Control':'no-store, max-age=0','X-Content-Type-Options':'nosniff'};
const PUBLIC_GET_HEADERS={
  'Cache-Control':'public, max-age=15, s-maxage=30, stale-while-revalidate=60',
  'X-Content-Type-Options':'nosniff',
};
const MAX_BODY=12_000;
const fail=(status:number,code:string)=>Response.json({error:code},{status,headers:HEADERS});

function config(){
  const snapshotId=process.env['CORMYR_FIREBASE_SNAPSHOT_ID']??'';
  const ok=process.env['CORMYR_FIREBASE_PUBLIC_NEWSPAPER_ENABLED']==='true'&&
    /^[a-f0-9]{64}$/.test(snapshotId)&&!process.env['FIRESTORE_EMULATOR_HOST']&&
    !process.env['FIREBASE_AUTH_EMULATOR_HOST'];
  return ok?snapshotId:null;
}
function failure(error:unknown){
  if(error instanceof NewspaperLetterError)
    return fail(error.status,error.status>=500?'letters_unavailable':error.code);
  return fail(503,'letters_unavailable');
}
async function firestore(){
  const {db}=await getFirebaseAdminServices();
  return db;
}

export async function handleLettersGet(request:Request):Promise<Response>{
  const snapshotId=config();
  if(!snapshotId)return fail(503,'letters_unavailable');
  if(new URL(request.url).search)return fail(400,'invalid_request');
  try{
    const items=await cachedPublicRead('public-newspaper-letters:'+snapshotId,15_000,
      async()=>listApprovedLetters(await firestore(),snapshotId));
    return Response.json({items},{status:200,headers:PUBLIC_GET_HEADERS});
  }catch(error){return failure(error);}
}

export async function handleLettersPost(request:Request):Promise<Response>{
  const snapshotId=config();
  if(!snapshotId)return fail(503,'letters_unavailable');
  if(new URL(request.url).search||request.headers.has('cookie')||crossOriginRejected(request))
    return fail(403,'access_denied');
  if(request.headers.get('content-type')?.split(';')[0]?.trim()!=='application/json')
    return fail(415,'json_required');
  const declared=Number(request.headers.get('content-length')??'0');
  if(Number.isFinite(declared)&&declared>MAX_BODY)return fail(413,'body_too_large');
  const text=await request.text();
  if(text.length>MAX_BODY)return fail(413,'body_too_large');
  let body:unknown;
  try{body=JSON.parse(text);}catch{return fail(400,'invalid_json');}
  try{
    const result=await submitPublicLetter(await firestore(),snapshotId,body);
    return Response.json(result,{status:202,headers:HEADERS});
  }catch(error){return failure(error);}
}

export const Route=createFileRoute('/api/public/newspaper-letters')({
  server:{handlers:{
    GET:async({request})=>handleLettersGet(request),
    POST:async({request})=>handleLettersPost(request),
  }},
});
