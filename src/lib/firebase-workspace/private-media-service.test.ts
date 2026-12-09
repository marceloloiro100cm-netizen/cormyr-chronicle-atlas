import {Readable} from 'node:stream';
import {beforeEach,afterEach,describe,it,expect,vi} from 'vitest';
const state=vi.hoisted(()=>({
 viewer:{uid:'alice',profile:'jogador',playerId:'p1',
  memberHouseIds:['h1'],editHouseIds:['h1']} as any,
 rows:{} as Record<string,any[]>,
}));
vi.mock('../../server/firebase/cloud-readonly-service.mjs',()=>({
 createFirebaseCloudReadonly:()=>({workspaceScope:async()=>state.viewer}),
}));
vi.mock('./service',()=>({
 createWorkspaceService:()=>({execute:async(_token:string,input:any)=>({
  data:state.rows[input.table]??[],
 })}),
}));
import {createFirebasePrivateMedia,legacyStorageStageMatches} from './private-media-service';
import {privateMediaHash} from './private-media-core';

const snap='a'.repeat(64),root='campaignCloudRuntime/'+snap;
const image=Buffer.from('89504e470d0a1a0a0000000000','hex');
const body={action:'upload',id:'11111111-1111-4111-8111-111111111111',
 contentType:'image/png',dataBase64:image.toString('base64')};
function fixture(afterSave?:(docs:Map<string,any>,blobs:Map<string,Buffer>,path:string)=>void){
 const docs=new Map<string,any>([[root,{
  status:'active',private:true,sourceSnapshotId:snap,
  sourceSnapshotReconciled:true,applicationEnabled:true,
  privateMediaReadApproved:true,privateMediaWriteApproved:true,
 }]]);
 const blobs=new Map<string,Buffer>();
 const replicas=new Map<string,Buffer>();
 const reference=(path:string):any=>({
  path,
  collection:(k:string)=>reference(path+'/'+k),
  doc:(id:string)=>reference(path+'/'+id),
  get:async()=>({exists:docs.has(path),data:()=>docs.get(path)}),
 });
 const db={
  collection:(name:string)=>reference(name),
  runTransaction:async<T,>(work:(tx:any)=>Promise<T>)=>{
   const writes:{op:string;path:string;value?:any}[]=[];
   const tx={
    get:(r:any)=>r.get(),
    create:(r:any,value:any)=>writes.push({op:'create',path:r.path,value}),
    update:(r:any,value:any)=>writes.push({op:'update',path:r.path,value}),
   };
   const result=await work(tx);
   for(const w of writes){
    if(w.op==='create'&&docs.has(w.path))throw Error('duplicate');
    docs.set(w.path,w.op==='update'?{...docs.get(w.path),...w.value}:w.value);
   }
   return result;
  },
 };
 const bucket={file:(path:string)=>({
  path,
  save:async(data:Buffer)=>{if(blobs.has(path))throw Error('duplicate');
   blobs.set(path,Buffer.from(data));afterSave?.(docs,blobs,path);},
  setMetadata:async()=>[{}],
  createReadStream:()=>Readable.from([blobs.get(path)??Buffer.from('')]),
  delete:async()=>{blobs.delete(path);},
  exists:async()=>[blobs.has(path)],
  getSignedUrl:async(o:{expires:number})=>['https://storage.example/signed?exp='+String(Math.round((o.expires-Date.now())/1000))],
  download:async()=>[blobs.get(path)??Buffer.from('')],
   getMetadata:async()=>[{size:String(blobs.get(path)?.length??0),
     crc32c:blobs.get(path)?.toString('base64')??'absent'}],
 }),
 combine:async(parts:{path:string}[],dest:{path:string})=>{
  blobs.set(dest.path,Buffer.concat(parts.map(p=>blobs.get(p.path)??Buffer.from(''))));
 }};
 const verifiedBucket={file:(path:string)=>({
  exists:async()=>[replicas.has(path)],
  getMetadata:async()=>[{size:String(replicas.get(path)?.length??0),
    crc32c:replicas.get(path)?.toString('base64')??'absent'}],
 })};
 return {docs,blobs,replicas,api:createFirebasePrivateMedia({
  db,auth:{},bucket,verifiedBucket,snapshotId:snap,
 })};
}
beforeEach(()=>{
 vi.stubEnv('CORMYR_FIREBASE_PRIVATE_MEDIA_ENABLED','true');
 state.viewer={uid:'alice',profile:'jogador',playerId:'p1',
  memberHouseIds:['h1'],editHouseIds:['h1']};
 state.rows={};
});
afterEach(()=>vi.unstubAllEnvs());
describe('Item 11, gateway privado do Storage',()=>{
 it('aceita manifesto legado versão 1 sem snapshot duplicado no campo, mas recusa qualquer desvio',()=>{
  expect(legacyStorageStageMatches({status:'complete',private:true,formatVersion:1},snap)).toBe(true);
  expect(legacyStorageStageMatches({status:'complete',private:true,formatVersion:1,
   sourceSnapshotId:'b'.repeat(64)},snap)).toBe(false);
  expect(legacyStorageStageMatches({status:'complete',private:true},snap)).toBe(false);
  expect(legacyStorageStageMatches({status:'pending',private:true,formatVersion:1},snap)).toBe(false);
  expect(legacyStorageStageMatches({status:'complete',private:false,formatVersion:1},snap)).toBe(false);
 });

 it('verifica bytes, guarda metadata e devolve caminho determinístico',async()=>{
  const f=fixture(),first=await f.api.upload('valid-token',body);
  const path='private/'+snap+'/alice/'+body.id+'.png';
  expect(first).toMatchObject({path,duplicate:false});
  expect(f.blobs.get(path)).toEqual(image);
  expect(f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path)))
   .toMatchObject({ownerUid:'alice',status:'ready',size:image.length});
  expect(await f.api.upload('valid-token',body))
   .toMatchObject({path,duplicate:true});
  const data=await f.api.download('valid-token',{action:'download',path});
  expect(data.bytes).toEqual(image);
  expect((await f.api.signed('valid-token',{action:'sign',path})).signedUrl)
   .toMatch(/^https:/);
 });
 it('um jogador não lê imagem alheia sem referência autorizada',async()=>{
  const f=fixture(),{path}=await f.api.upload('valid-token',body);
  state.viewer={uid:'bob',profile:'jogador',playerId:'p2',
   memberHouseIds:['h2'],editHouseIds:['h2']};
  await expect(f.api.signed('valid-token',{action:'sign',path}))
   .rejects.toThrow('private_media_denied');
  state.rows['campaign_letters']=[{content:'[cormyr-image:'+path+'|Leitura]'}];
  expect((await f.api.signed('valid-token',{action:'sign',path})).signedUrl)
   .toContain('signed');
 });

 it('Editor-Chefe lê imagens das missivas que já pode ler, mas nunca envia',async()=>{
  const f=fixture(),{path}=await f.api.upload('valid-token',body);
  state.viewer={uid:'editor',profile:'editor',playerId:null,memberHouseIds:[],editHouseIds:[]};
  await expect(f.api.download('valid-token',{action:'download',path}))
   .rejects.toThrow('private_media_denied');
  state.rows['letter_replies']=[{content:'[cormyr-image:'+path+'|Bárbaro]'}];
  expect((await f.api.download('valid-token',{action:'download',path})).bytes).toEqual(image);
  await expect(f.api.upload('valid-token',{...body,id:'22222222-2222-4222-8222-222222222222'}))
   .rejects.toThrow('private_media_denied');
 });
 it('brasão da Casa fica visível aos membros autorizados e ao Narrador',async()=>{
  const f=fixture(),{path}=await f.api.upload('valid-token',body);
  f.docs.set(root+'/privateMediaHouseLinks/'+
   privateMediaHash('house-crest:'+path),{
   path,sourceSnapshotId:snap,houseId:'h1',ownerUid:'alice',version:1,
  });
  f.docs.set(root+'/houseEconomies/'+privateMediaHash('house:h1'),{
   houseId:'h1',sourceSnapshotId:snap,sourceReconciled:true,status:'active',
   state:{houseId:'h1',identity:{crestPath:path}},
  });
  state.viewer={uid:'bob',profile:'jogador',playerId:'p2',
   memberHouseIds:['h2'],editHouseIds:['h2']};
  await expect(f.api.signed('valid-token',{action:'sign',path}))
   .rejects.toThrow('private_media_denied');
  state.viewer={uid:'clara',profile:'jogador',playerId:'p3',
   memberHouseIds:['h1'],editHouseIds:['h1']};
  expect((await f.api.signed('valid-token',{action:'sign',path})).signedUrl)
   .toContain('signed');
  state.viewer={uid:'narrator',profile:'narrador',playerId:null,
   memberHouseIds:[],editHouseIds:[]};
  expect((await f.api.signed('valid-token',{action:'sign',path})).signedUrl)
   .toContain('signed');
  f.docs.set(root+'/houseEconomies/'+privateMediaHash('house:h1'),{
   houseId:'h1',sourceSnapshotId:snap,sourceReconciled:true,status:'active',
   state:{houseId:'h1',identity:{crestPath:'arquivo-substituido'}},
  });
  await expect(f.api.signed('valid-token',{action:'sign',path}))
   .rejects.toThrow('private_media_denied');
 });
 it('não publica nem conserva bytes corrompidos durante o upload',async()=>{
  const f=fixture((_docs,blobs,path)=>blobs.set(path,Buffer.alloc(image.length)));
  await expect(f.api.upload('valid-token',body))
   .rejects.toThrow('private_media_integrity_failed');
  const path='private/'+snap+'/alice/'+body.id+'.png';
  // Os bytes órfãos seguem privados até a retentativa segura.
  expect(f.blobs.has(path)).toBe(true);
  expect(f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path)))
   .toMatchObject({status:'pending'});
  expect(f.docs.has(root+'/privateMediaAudits/'+privateMediaHash('upload:'+path)))
   .toBe(false);
 });
 it.each([
  ['status','inactive'],['private',false],['sourceSnapshotId','b'.repeat(64)],
  ['sourceSnapshotReconciled',false],['applicationEnabled',false],
  ['privateMediaReadApproved',false],['privateMediaWriteApproved',false],
 ] as const)('nega confirmação se %s for revogado durante o envio',async(field,value)=>{
  const f=fixture(docs=>docs.set(root,{...docs.get(root),[field]:value}));
  await expect(f.api.upload('valid-token',body))
   .rejects.toThrow('private_media_upload_revoked');
  const path='private/'+snap+'/alice/'+body.id+'.png';
  expect(f.blobs.has(path)).toBe(true);
  expect(f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path)))
   .toMatchObject({status:'pending'});
  expect(f.docs.has(root+'/privateMediaAudits/'+privateMediaHash('upload:'+path)))
   .toBe(false);
 });
 it('não apaga objeto já existente após falha por geração duplicada',async()=>{
  const f=fixture(),path='private/'+snap+'/alice/'+body.id+'.png';
  const original=Buffer.from(image);
  f.blobs.set(path,original);
  await expect(f.api.upload('valid-token',body)).rejects.toThrow('duplicate');
  expect(f.blobs.get(path)).toEqual(original);
  const meta=f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path));
  expect(meta).toMatchObject({status:'pending',ownerUid:'alice'});
 });
 it('rejeita MIME forjado, flag de homologação e conta editorial',async()=>{
  const f=fixture(),docs=f.docs;
  await expect(f.api.upload('valid-token',{...body,dataBase64:Buffer.from('fake').toString('base64')}))
   .rejects.toThrow('private_media_upload_invalid');
  docs.set(root,{...docs.get(root),privateMediaWriteApproved:false});
  await expect(f.api.upload('valid-token',body))
   .rejects.toThrow('private_media_not_approved');
  docs.set(root,{...docs.get(root),privateMediaWriteApproved:true});
  state.viewer={uid:'editor',profile:'editor',playerId:null,memberHouseIds:[],editHouseIds:[]};
  await expect(f.api.upload('valid-token',body)).rejects.toThrow('private_media_denied');
 });
 it('retoma o mesmo upload após revogação temporária, sem apagar bytes nem duplicar auditoria',async()=>{
  const f=fixture(docs=>docs.set(root,{
   ...docs.get(root),privateMediaWriteApproved:false,
  }));
  const path='private/'+snap+'/alice/'+body.id+'.png';
  await expect(f.api.upload('valid-token',body))
   .rejects.toThrow('private_media_upload_revoked');
  expect(f.blobs.get(path)).toEqual(image);
  expect(f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path)))
   .toMatchObject({status:'pending'});
  f.docs.set(root,{...f.docs.get(root),privateMediaWriteApproved:true});
  expect(await f.api.upload('valid-token',body))
   .toMatchObject({path,duplicate:true});
  expect(f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path)))
   .toMatchObject({status:'ready'});
  expect([...f.docs.keys()].filter(k=>k.includes('/privateMediaAudits/'))).toHaveLength(1);
 });
 it('uma reserva pendente sem objeto reenvia sem sobrescrever outros arquivos',async()=>{
  const f=fixture(),path='private/'+snap+'/alice/'+body.id+'.png';
  f.blobs.set(path,Buffer.from(image));
  await expect(f.api.upload('valid-token',body)).rejects.toThrow('duplicate');
  f.blobs.delete(path);
  expect(await f.api.upload('valid-token',body))
   .toMatchObject({path,duplicate:true});
  expect(f.blobs.get(path)).toEqual(image);
 });
 it('não confirma upload duplicado quando o objeto ready desaparece ou muda',async()=>{
  const f=fixture(),{path}=await f.api.upload('valid-token',body);
  f.blobs.delete(path);
  await expect(f.api.upload('valid-token',body))
   .rejects.toThrow('private_media_integrity_failed');
  f.blobs.set(path,Buffer.alloc(image.length));
  await expect(f.api.upload('valid-token',body))
   .rejects.toThrow('private_media_integrity_failed');
  expect([...f.docs.keys()].filter(k=>k.includes('/privateMediaAudits/'))).toHaveLength(1);
 });

 it('leitura histórica exige duas cópias iguais e referência legível',async()=>{
   const f=fixture(),historical='alice/legacy/portrait.png';
   f.docs.set('migrationStorageStage/'+snap,{
     status:'complete',private:true,formatVersion:1,
   });
   state.rows['campaign_records']=[{content:'[cormyr-image:'+historical+'|Retrato]'}];
   f.blobs.set('migration-staging/campaign-images/'+historical,image);
   f.replicas.set('campaign-images/'+historical,image);
   const got=await f.api.download('valid-token',{action:'download',path:historical});
   expect(got.bytes).toEqual(image);
   expect(got.contentType).toBe('image/png');
   f.docs.set(root,{...f.docs.get(root),privateMediaReadApproved:false});
   await expect(f.api.download('valid-token',{action:'download',
     path:'private/'+snap+'/alice/'+body.id+'.png'}))
     .rejects.toThrow('private_media_not_approved');
 });
 it('não entrega imagem antiga se estágio ou cópia falhar',async()=>{
   const f=fixture(),historical='alice/legacy/portrait.png';
   state.rows['campaign_records']=[{content:'[cormyr-image:'+historical+'|Retrato]'}];
   f.blobs.set('migration-staging/campaign-images/'+historical,image);
   await expect(f.api.download('valid-token',{action:'download',path:historical}))
     .rejects.toThrow('private_media_archive_not_approved');
   f.docs.set('migrationStorageStage/'+snap,{
     status:'complete',private:true,sourceSnapshotId:snap,
   });
   await expect(f.api.download('valid-token',{action:'download',path:historical}))
     .rejects.toThrow('private_media_not_found');
   f.replicas.set('campaign-images/'+historical,Buffer.from('different'));
   await expect(f.api.download('valid-token',{action:'download',path:historical}))
     .rejects.toThrow('private_media_archive_integrity_failed');
   f.replicas.set('campaign-images/'+historical,image);
   state.rows={};
   state.viewer={uid:'bob',profile:'jogador',playerId:'p2',memberHouseIds:['h2'],editHouseIds:['h2']};
   await expect(f.api.download('valid-token',{action:'download',path:historical}))
     .rejects.toThrow('private_media_denied');
 });

 describe('Missivas em áudio e vídeo',()=>{
  const CHUNK=4*1024*1024;
  const webm=(size:number)=>{const b=Buffer.alloc(size,7);b.set([0x1a,0x45,0xdf,0xa3],0);return b;};
  const avId='22222222-2222-4222-8222-222222222222';
  const send=async(api:any,file:Buffer,contentType='audio/webm')=>{
   const chunks=Math.ceil(file.length/CHUNK);
   const base={id:avId,contentType,size:file.length,chunks};
   for(let index=0;index<chunks;index++)
    await api.avChunk('valid-token',{action:'avChunk',...base,index,
     dataBase64:file.subarray(index*CHUNK,(index+1)*CHUNK).toString('base64')});
   return api.avFinish('valid-token',{action:'avFinish',...base});
  };
  it('junta as partes, confere a assinatura e libera o arquivo só ao autor e a quem lê a missiva',async()=>{
   const f=fixture(),file=webm(CHUNK+1234);
   const {path}=await send(f.api,file);
   expect(path).toBe('private/'+snap+'/alice/'+avId+'.webm');
   expect(f.blobs.get(path)).toEqual(file);
   expect([...f.blobs.keys()].some(k=>k.includes('.part'))).toBe(false);
   expect(f.docs.get(root+'/privateMedia/'+privateMediaHash('private-media:'+path)))
    .toMatchObject({ownerUid:'alice',status:'ready',size:file.length,kind:'audio'});
   // Link assinado de reprodução dura a sessão de escuta (1 hora).
   const signed=await f.api.signed('valid-token',{action:'sign',path});
   expect(Number(new URL(signed.signedUrl).searchParams.get('exp'))).toBeGreaterThan(3000);
   const streamed=await f.api.download('valid-token',{action:'download',path});
   expect((streamed as {stream?:unknown}).stream).toBeTruthy();expect(streamed.bytes).toBeUndefined();
   state.viewer={uid:'bob',profile:'jogador',playerId:'p2',memberHouseIds:['h2'],editHouseIds:['h2']};
   await expect(f.api.signed('valid-token',{action:'sign',path})).rejects.toThrow('private_media_denied');
   state.rows['campaign_letters']=[{content:'[cormyr-audio:'+path+'|Recado]'}];
   expect((await f.api.signed('valid-token',{action:'sign',path})).signedUrl).toMatch(/^https:/);
   // Repetir o envio inteiro não duplica.
   state.viewer={uid:'alice',profile:'jogador',playerId:'p1',memberHouseIds:['h1'],editHouseIds:['h1']};
   expect(await send(f.api,file)).toMatchObject({path,duplicate:true});
  });
  it('recusa arquivo disfarçado, parte trocada, tamanho errado e conta sem Casa',async()=>{
   const f=fixture();
   const fake=Buffer.from('<html>evil</html>');
   await expect(f.api.avChunk('valid-token',{action:'avChunk',id:avId,contentType:'audio/webm',
    size:fake.length,chunks:1,index:0,dataBase64:fake.toString('base64')})).rejects.toThrow('private_media_upload_invalid');
   await expect(f.api.avChunk('valid-token',{action:'avChunk',id:avId,contentType:'text/html',
    size:10,chunks:1,index:0,dataBase64:'AAAA'})).rejects.toThrow('private_media_type_invalid');
   await expect(f.api.avChunk('valid-token',{action:'avChunk',id:avId,contentType:'audio/webm',
    size:121*1024*1024,chunks:31,index:0,dataBase64:'AAAA'})).rejects.toThrow('private_media_upload_invalid');
   const file=webm(1000);
   const base={id:avId,contentType:'audio/webm',size:file.length,chunks:1};
   await f.api.avChunk('valid-token',{action:'avChunk',...base,index:0,dataBase64:file.toString('base64')});
   const other=Buffer.from(file);other[500]=1;
   await expect(f.api.avChunk('valid-token',{action:'avChunk',...base,index:0,dataBase64:other.toString('base64')}))
    .rejects.toThrow('private_media_request_conflict');
   await expect(f.api.avFinish('valid-token',{action:'avFinish',...base,size:999,chunks:1}))
    .rejects.toThrow('private_media_request_conflict');
   state.viewer={uid:'carol',profile:'jogador',playerId:'p3',memberHouseIds:[],editHouseIds:[]};
   await expect(f.api.avChunk('valid-token',{action:'avChunk',...base,index:0,dataBase64:file.toString('base64')}))
    .rejects.toThrow('private_media_denied');
  });
  it('não finaliza com parte faltando',async()=>{
   const f=fixture(),file=webm(CHUNK+10);
   const base={id:avId,contentType:'audio/webm',size:file.length,chunks:2};
   await f.api.avChunk('valid-token',{action:'avChunk',...base,index:0,dataBase64:file.subarray(0,CHUNK).toString('base64')});
   await expect(f.api.avFinish('valid-token',{action:'avFinish',...base})).rejects.toThrow('private_media_incomplete');
  });
 });

});
