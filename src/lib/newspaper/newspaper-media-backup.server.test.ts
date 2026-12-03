import {describe,expect,it,vi} from 'vitest';
import {createHash} from 'node:crypto';
vi.mock('../../../scripts/firebase/newspaper-deleted.mjs',()=>({deletedNewspaperIds:async()=>new Set()}));
import {legacyEditionBackupDocId,mediaBackupPath,readMediaWithBackup,writeMediaBackup}
 from './newspaper-media-backup.server';
import {readPublishedNewspaperImage} from './firebase-published-image.server';

const snap='d'.repeat(64);
const png=(tag:string)=>Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.from('fictional-'+tag)]);
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
const bucketOf=(objects:Map<string,Buffer>)=>({file:(path:string)=>({
 exists:async()=>[objects.has(path)],
 getMetadata:async()=>[{size:String(objects.get(path)?.length??0)}],
 download:async()=>[objects.get(path)],
 save:async(bytes:Buffer,opts:any)=>{
  if(opts?.preconditionOpts?.ifGenerationMatch===0&&objects.has(path))throw {code:412};
  objects.set(path,Buffer.from(bytes));
 },
})});

describe('Cópia reserva da mídia do Jornal',()=>{
 const image=png('capa');
 const entry={path:`newspaper-media/${snap}/engraving/00000000-0000-4000-8000-000000000001.png`,
  kind:'engraving',contentType:'image/png',bytes:image.length,sha256:sha(image),
  backupPath:mediaBackupPath(snap,'engraving',sha(image),'image/png')};
 it('usa a principal quando confere e a reserva quando ela falta ou diverge',async()=>{
  const objects=new Map([[entry.path,image],[entry.backupPath!,image]]);
  expect(await readMediaWithBackup(bucketOf(objects),snap,entry)).toEqual(image);
  objects.set(entry.path,png('corrompida'));
  expect(await readMediaWithBackup(bucketOf(objects),snap,entry)).toEqual(image);
  objects.delete(entry.path);
  expect(await readMediaWithBackup(bucketOf(objects),snap,entry)).toEqual(image);
 });
 it('não aceita reserva fora do caminho derivado do conteúdo nem com outro conteúdo',async()=>{
  const objects=new Map([[entry.backupPath!,png('outra')]]);
  expect(await readMediaWithBackup(bucketOf(objects),snap,entry)).toBeNull();
  const forged=new Map([['qualquer/arquivo.png',image]]);
  expect(await readMediaWithBackup(bucketOf(forged),snap,{...entry,backupPath:'qualquer/arquivo.png'})).toBeNull();
  expect(mediaBackupPath('x','engraving',sha(image),'image/png')).toBeNull();
 });
 it('grava a reserva uma vez, anota o registro e não sobrescreve conteúdo diferente',async()=>{
  const objects=new Map<string,Buffer>();
  const update=vi.fn(async()=>undefined);
  expect(await writeMediaBackup(bucketOf(objects),{update},snap,entry,image)).toBe(entry.backupPath);
  expect(objects.get(entry.backupPath!)).toEqual(image);
  expect(update).toHaveBeenCalledWith(expect.objectContaining({backupPath:entry.backupPath}));
  expect(await writeMediaBackup(bucketOf(objects),{update},snap,entry,image)).toBe(entry.backupPath);
  objects.set(entry.backupPath!,png('intrusa'));
  expect(await writeMediaBackup(bucketOf(objects),{update},snap,entry,image)).toBeNull();
  expect(objects.get(entry.backupPath!)).toEqual(png('intrusa'));
 });
});

describe('Imagem de edição publicada usa a reserva do Firebase',()=>{
 const image=png('edicao-historica');
 const legacy='fict/historica.png';
 const backupPath=mediaBackupPath(snap,'editionImage',sha(image),'image/png')!;
 const published={id:'ed-1',editionNo:1,state:'published',publishedAt:'2026-11-19T12:00:00Z',cancelledAt:null,
  blocks:[{type:'image',imagePath:legacy}]};
 const ctx=(objects:Map<string,Buffer>,record:Record<string,unknown>|null)=>{
  const docs=new Map<string,unknown>([
   ['migrationNewspaperRuntimeStage/'+snap,{private:true,status:'complete'}],
   ['migrationNewspaperRuntimeStage/'+snap+'/editions/ed-1',published],
  ]);
  if(record)docs.set('campaignCloudRuntime/'+snap+'/newspaperImageBackups/'+legacyEditionBackupDocId(legacy),record);
  const doc=(p:string):any=>({get:async()=>({exists:docs.has(p),data:()=>docs.get(p)}),
   collection:(n:string)=>({doc:(id:string)=>doc(p+'/'+n+'/'+id)})});
  return {db:{collection:(n:string)=>({doc:(id:string)=>doc(n+'/'+id)})},bucket:bucketOf(objects),
   snapshotId:snap,editionId:'ed-1',index:0};
 };
 const record={sourcePath:legacy,backupPath,sha256:sha(image),bytes:image.length,contentType:'image/png'};
 it('serve a reserva verificada quando o original histórico sumiu',async()=>{
  const r=await readPublishedNewspaperImage(ctx(new Map([[backupPath,image]]),record));
  expect(r.data).toEqual(image);
  expect(r.contentType).toBe('image/png');
 });
 it('sem reserva válida mantém o 404 de antes',async()=>{
  await expect(readPublishedNewspaperImage(ctx(new Map(),record))).rejects.toMatchObject({status:404});
  await expect(readPublishedNewspaperImage(ctx(new Map([[backupPath,png('outra')]]),record)))
   .rejects.toMatchObject({status:404});
  await expect(readPublishedNewspaperImage(ctx(new Map([[backupPath,image]]),{...record,sourcePath:'outra.png'})))
   .rejects.toMatchObject({status:404});
 });
 it('o original continua sendo a primeira escolha',async()=>{
  const original=png('original');
  const r=await readPublishedNewspaperImage(ctx(new Map([
   ['migration-staging/campaign-newspapers/'+legacy,original],[backupPath,image]]),record));
  expect(r.data).toEqual(original);
 });
});
