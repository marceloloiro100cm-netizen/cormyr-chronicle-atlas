import {createFileRoute} from '@tanstack/react-router';
import {getFirebaseAdminServices} from '@/lib/firebase/admin.server';
import {crossOriginRejected} from '@/lib/server/request-origin';
import {
  CloudRelationsError,createFirebaseCloudRelations,
} from '../../../scripts/firebase/cloud-relations-service.mjs';

/**
 * Private Teia de Relações API.
 * No GET, no anonymous access, no public projections, no demo fallback.
 */
const headers={
  'Cache-Control':'private, no-store, max-age=0',
  'X-Content-Type-Options':'nosniff',
  'Vary':'Authorization',
};
const fail=(status:number,code:string)=>
  Response.json({error:code},{status,headers});

async function boundedJson(request:Request):Promise<Record<string,unknown>>{
  if(request.headers.has('content-encoding'))
    throw new CloudRelationsError('unsupported_encoding',415);
  if(request.headers.get('content-type')?.split(';')[0]?.trim()!=='application/json')
    throw new CloudRelationsError('json_required',415);
  const reader=request.body?.getReader();
  if(!reader)throw new CloudRelationsError('invalid_request',400);
  const buffers:Uint8Array[]=[];
  let bytes=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    bytes+=value.length;
    if(bytes>25_000){
      await reader.cancel();
      throw new CloudRelationsError('body_too_large',413);
    }
    buffers.push(value);
  }
  try{
    const parsed:unknown=JSON.parse(Buffer.concat(buffers).toString('utf8'));
    if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))
      throw Error('invalid_json');
    return parsed as Record<string,unknown>;
  }catch{throw new CloudRelationsError('invalid_json',400);}
}

async function handle(request:Request):Promise<Response>{
  const snapshotId=process.env['CORMYR_FIREBASE_SNAPSHOT_ID']??'';
  if(process.env['CORMYR_FIREBASE_CLOUD_RELATIONS_ENABLED']!=='true'||
    process.env['CORMYR_FIREBASE_CLOUD_READ_ENABLED']!=='true'||
    !/^[a-f0-9]{64}$/.test(snapshotId)||
    process.env['FIRESTORE_EMULATOR_HOST']||
    process.env['FIREBASE_AUTH_EMULATOR_HOST'])
    return fail(503,'cloud_relations_disabled');
  if(new URL(request.url).search||request.headers.has('cookie')||
    crossOriginRejected(request))
    return fail(403,'access_denied');
  const bearer=request.headers.get('authorization')??'';
  if(!/^Bearer [^\s]{10,10000}$/.test(bearer))
    return fail(401,'authentication_required');
  try{
    const input=await boundedJson(request);
    const {auth,db}=await getFirebaseAdminServices();
    const service=createFirebaseCloudRelations({
      db,auth,snapshotId,projectId:'cormyr',enabled:true,
    });
    const result=await service.execute(bearer.slice(7),input);
    return Response.json({result},{status:200,headers});
  }catch(e){
    if(e instanceof CloudRelationsError)return fail(e.status,e.code);
    return fail(503,'cloud_relations_unavailable');
  }
}

export const Route=createFileRoute('/api/firebase-cloud-relations')({
  server:{handlers:{POST:async({request})=>handle(request)}},
});
