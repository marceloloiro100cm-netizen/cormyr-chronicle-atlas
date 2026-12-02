import {createFileRoute} from '@tanstack/react-router';
import {getFirebaseAdminServices} from '@/lib/firebase/admin.server';
import {crossOriginRejected} from '@/lib/server/request-origin';
import {createFirebaseRegionalMailSync,RegionalMailSyncError} from '@/lib/mail/firebase-regional-mail-sync';

const headers={
  'Cache-Control':'private, no-store, max-age=0',
  'Vary':'Authorization',
  'X-Content-Type-Options':'nosniff',
};
const fail=(status:number,code:string)=>Response.json({error:code},{status,headers});

async function handle(request:Request):Promise<Response>{
  const snapshotId=process.env['CORMYR_FIREBASE_SNAPSHOT_ID']??'';
  if(process.env['CORMYR_FIREBASE_CLOUD_READ_ENABLED']!=='true'||
     process.env['CORMYR_FIREBASE_CLOUD_MAIL_ENABLED']!=='true'||
     !/^[a-f0-9]{64}$/.test(snapshotId)||
     process.env['FIRESTORE_EMULATOR_HOST']||
     process.env['FIREBASE_AUTH_EMULATOR_HOST'])
    return fail(503,'regional_mail_sync_disabled');
  if(new URL(request.url).search||request.headers.has('cookie')||
     crossOriginRejected(request))
    return fail(403,'access_denied');
  const bearer=request.headers.get('authorization')??'';
  if(!/^Bearer [^\s]{10,10000}$/.test(bearer))
    return fail(401,'authentication_required');
  if(request.headers.has('content-encoding')||
     request.headers.get('content-type')?.split(';')[0]?.trim()!=='application/json')
    return fail(415,'json_required');
  try{
    const reader=request.body?.getReader();
    if(!reader)return fail(400,'invalid_request');
    let bytes=0;
    const chunks:Uint8Array[]=[];
    while(true){
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.length;
      if(bytes>120_000){await reader.cancel();return fail(413,'body_too_large');}
      chunks.push(value);
    }
    let input:unknown;
    try{input=JSON.parse(Buffer.concat(chunks).toString('utf8'));}
    catch{return fail(400,'invalid_json');}
    const rec=input&&typeof input==='object'&&!Array.isArray(input)?input as Record<string,unknown>:{};
    const action=typeof rec['action']==='string'?rec['action']:'analyze';
    const {auth,db}=await getFirebaseAdminServices();
    const sync=createFirebaseRegionalMailSync({
      db,auth,snapshotId,projectId:'cormyr',enabled:true,
    });
    const token=bearer.slice(7);
    if(action==='analyze'){
      const result=await sync.analyze(token,rec['houseId']);
      return Response.json({result},{status:200,headers});
    }
    if(action==='deliver'){
      const result=await sync.deliver(token,rec);
      return Response.json({result},{status:200,headers});
    }
    return fail(400,'invalid_action');
  }catch(e){
    if(e instanceof RegionalMailSyncError)return fail(e.status,e.code);
    return fail(503,'regional_mail_sync_unavailable');
  }
}

export const Route=createFileRoute('/api/firebase-regional-mail-sync')({
  server:{handlers:{POST:({request})=>handle(request)}},
});
