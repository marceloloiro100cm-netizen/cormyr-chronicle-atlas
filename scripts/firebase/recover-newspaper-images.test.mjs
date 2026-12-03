import test from 'node:test';
import assert from 'node:assert/strict';
import {deflateRawSync} from 'node:zlib';
import {
  recoverNewspaperImages,formatReport,readZipEntries,parseHashHints,contentType,uuidFromSha,
  recoveryPaths,sha256,mediaDocId,overlayDocId,legacyEditionBackupDocId,ENGRAVING_TABLE,
} from './recover-newspaper-images.mjs';

// Dados fictícios: nenhum nome, caminho ou imagem da campanha real.
const snap='c'.repeat(64);
const png=tag=>Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.from('fictional-'+tag)]);
const jpg=tag=>Buffer.concat([Buffer.from([255,216,255,224]),Buffer.from('fictional-'+tag)]);
const LEGACY_A='11111111-2222-4333-8444-555555555555.png';
const LEGACY_B='66666666-7777-4888-8999-aaaaaaaaaaaa.png';
const LEGACY_C='bbbbbbbb-cccc-4ddd-8eee-ffffffffffff.png';

/** Firestore em memória: documentos por caminho completo, transações simples. */
function fakeDb(){
  const docs=new Map();
  const snapOf=(path,v)=>({id:path.split('/').pop(),exists:v!==undefined,data:()=>v===undefined?undefined:structuredClone(v),
    ref:docRef(path)});
  function docRef(path){
    return {
      path,id:path.split('/').pop(),
      collection:name=>collRef(path+'/'+name),
      get:async()=>snapOf(path,docs.get(path)),
      set:async v=>{docs.set(path,structuredClone(v));},
      create:async v=>{if(docs.has(path))throw Object.assign(Error('exists'),{code:6});docs.set(path,structuredClone(v));},
      update:async v=>{if(!docs.has(path))throw Error('missing');docs.set(path,{...docs.get(path),...structuredClone(v)});},
    };
  }
  function collRef(path,filter=null){
    const list=()=>[...docs.entries()].filter(([p])=>p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/'))
      .filter(([,v])=>!filter||v?.[filter[0]]===filter[1]).map(([p,v])=>snapOf(p,v));
    return {
      doc:id=>docRef(path+'/'+id),
      where:(field,op,value)=>collRef(path,[field,value]),
      limit:()=>collRef(path,filter),
      get:async()=>({docs:list(),size:list().length}),
    };
  }
  return {
    docs,
    collection:name=>collRef(name),
    runTransaction:async fn=>{
      const writes=[];
      const tx={get:async ref=>ref.get(),
        create:(ref,v)=>writes.push(()=>ref.create(v)),set:(ref,v)=>writes.push(()=>ref.set(v)),
        update:(ref,v)=>writes.push(()=>ref.update(v))};
      const result=await fn(tx);
      for(const w of writes)await w();
      return result;
    },
  };
}
/** Storage em memória com a pré-condição ifGenerationMatch:0. */
function fakeBucket(initial={}){
  const objects=new Map(Object.entries(initial));
  return {objects,file:path=>({
    exists:async()=>[objects.has(path)],
    download:async()=>{if(!objects.has(path))throw Error('missing');return [Buffer.from(objects.get(path))];},
    save:async(bytes,opts)=>{
      if(opts?.preconditionOpts?.ifGenerationMatch===0&&objects.has(path))throw Object.assign(Error('precondition'),{code:412});
      objects.set(path,Buffer.from(bytes));
    },
  })};
}
const runtime=p=>'campaignCloudRuntime/'+snap+'/'+p;
function world({engravings,editions=[],objects={},media=[]}){
  const db=fakeDb(),bucket=fakeBucket(objects);
  for(const e of editions)db.docs.set('migrationNewspaperRuntimeStage/'+snap+'/editions/'+e.id,e);
  for(const m of media)db.docs.set(runtime('newspaperMedia/'+mediaDocId(m.path)),m);
  return {db,bucket,readImported:async(_db,s,table)=>{assert.equal(s,snap);assert.equal(table,ENGRAVING_TABLE);return structuredClone(engravings);}};
}
const row=(id,name,over={})=>({id,name,image_path:null,public_src:null,in_collection:true,created_at:'2026-10-01T00:00:00Z',...over});

test('formatos: tipo real, UUID estável e caminhos do acervo e da reserva',()=>{
  assert.equal(contentType(png('x')),'image/png');
  assert.equal(contentType(jpg('x')),'image/jpeg');
  assert.equal(contentType(Buffer.from('<html>')),null);
  const h=sha256(png('x'));
  assert.match(uuidFromSha(h),/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  const p=recoveryPaths(snap,'engraving',h,'image/png');
  // O mesmo formato que a camada auditada aceita para gravuras do Firebase.
  assert.match(p.primary,/^newspaper-media\/[a-f0-9]{64}\/engraving\/[0-9a-f]{8}-[0-9a-f-]{27,36}\.(?:png|jpe?g|webp)$/);
  assert.equal(p.backup,`newspaper-media-backup/${snap}/engraving/${h}.png`);
  assert.throws(()=>recoveryPaths('x','engraving',h,'image/png'));
});

test('lê ZIP (stored e deflate) e o inventário de SHA-256',()=>{
  const entries=[['pasta/a.png',png('a'),0],['b.png',png('b'),8]];
  const locals=[],centrals=[];let offset=0;
  for(const [name,bytes,method] of entries){
    const data=method===8?deflateRawSync(bytes):bytes,n=Buffer.from(name);
    const local=Buffer.alloc(30);local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(method,8);
    local.writeUInt32LE(data.length,18);local.writeUInt32LE(bytes.length,22);local.writeUInt16LE(n.length,26);
    const central=Buffer.alloc(46);central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(method,10);
    central.writeUInt32LE(0xdeadbeef,16);central.writeUInt32LE(data.length,20);central.writeUInt32LE(bytes.length,24);
    central.writeUInt16LE(n.length,28);central.writeUInt32LE(offset,42);
    locals.push(local,n,data);centrals.push(central,n);offset+=30+n.length+data.length;
  }
  const cd=Buffer.concat(centrals),eocd=Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(2,10);eocd.writeUInt32LE(cd.length,12);eocd.writeUInt32LE(offset,16);
  const zip=readZipEntries(Buffer.concat([...locals,cd,eocd]));
  assert.deepEqual([...zip.keys()],['pasta/a.png','b.png']);
  assert.ok(zip.get('b.png').equals(png('b')));
  const hints=parseHashHints({itens:[{arquivos_internos:[{path:'x/'+LEGACY_A,sha256:'a'.repeat(64)},{path:'y',sha256:'curto'}]}],
    files:[{path:LEGACY_B,sha256:'b'.repeat(64)}]});
  assert.deepEqual([...hints],[[LEGACY_A,'a'.repeat(64)],[LEGACY_B,'b'.repeat(64)]]);
});

test('sem --apply só planeja: acha a gravura numa edição publicada pelo SHA-256 e não grava nada',async()=>{
  const image=png('gravura-perdida');
  const w=world({
    engravings:[row('e1','Gravura perdida',{image_path:LEGACY_A})],
    editions:[{id:'ed-1',blocks:[{type:'text'},{type:'image',imagePath:'edicao-1.png'}]}],
    objects:{'migration-staging/campaign-newspapers/edicao-1.png':image},
  });
  const before=new Map(w.bucket.objects),docsBefore=w.db.docs.size;
  const r=await recoverNewspaperImages({...w,snapshotId:snap,hints:new Map([[LEGACY_A,sha256(image)]])});
  assert.equal(r.engravings[0].status,'a_recuperar');
  assert.match(r.engravings[0].from,/edição historica:ed-1#1/);
  assert.equal(r.engravings[0].sha256,sha256(image));
  assert.deepEqual(w.bucket.objects,before);
  assert.equal(w.db.docs.size,docsBefore);
  assert.match(formatReport(r),/será recuperada/);
});

test('com --apply grava no Firebase com reserva, registro, origem e auditoria; repetir não duplica',async()=>{
  const fromEdition=png('da-edicao'),fromStorage=jpg('do-bucket-antigo'),fromZip=png('do-backup');
  const original=jpg('original-do-site');
  const w=world({
    engravings:[
      row('e1','Da edição',{image_path:LEGACY_A}),
      row('e2','Do bucket antigo',{image_path:LEGACY_B}),
      row('e3','Do backup local',{image_path:LEGACY_C}),
      row('e4','Original do Reino',{public_src:'/newspaper/gravuras/fict.jpg'}),
    ],
    editions:[{id:'ed-1',blocks:[{type:'image',imagePath:'edicao-1.png'}]}],
    objects:{'migration-staging/campaign-newspapers/edicao-1.png':fromEdition,
      ['migration-staging/campaign-newspaper-engravings/'+LEGACY_B]:fromStorage},
  });
  const args={...w,snapshotId:snap,apply:true,now:'2026-12-03T12:00:00.000Z',
    hints:new Map([[LEGACY_A,sha256(fromEdition)]]),
    localSources:new Map([[LEGACY_C,{bytes:fromZip,from:'backup:fict.zip'}]]),
    publicFile:async src=>src==='/newspaper/gravuras/fict.jpg'?original:null};
  const r=await recoverNewspaperImages(args);
  assert.deepEqual(r.engravings.map(e=>e.status),['recuperada','recuperada','recuperada','recuperada']);
  assert.match(r.engravings[1].from,/^Firebase Storage migration-staging\/campaign-newspaper-engravings\//);
  assert.equal(r.engravings[2].from,'backup:fict.zip');
  assert.equal(r.engravings[3].from,'site /newspaper/gravuras/fict.jpg');
  for(const [e,bytes] of [[r.engravings[0],fromEdition],[r.engravings[1],fromStorage],[r.engravings[2],fromZip],[r.engravings[3],original]]){
    assert.ok(w.bucket.objects.get(e.primaryPath).equals(bytes));
    assert.ok(w.bucket.objects.get(e.backupPath).equals(bytes));
    const m=w.db.docs.get(runtime('newspaperMedia/'+mediaDocId(e.primaryPath)));
    assert.equal(m.sha256,sha256(bytes));assert.equal(m.backupPath,e.backupPath);assert.equal(m.recoveredFrom,e.from);
    assert.equal(m.kind,'engraving');assert.equal(m.state,'ready');
  }
  const o=w.db.docs.get(runtime('workspaceTableRows/'+overlayDocId('e1')));
  assert.equal(o.table,ENGRAVING_TABLE);assert.equal(o.version,1);assert.equal(o.deleted,false);
  assert.equal(o.row.image_path,r.engravings[0].primaryPath);
  assert.equal(o.row.legacy_image_path,LEGACY_A);
  const site=w.db.docs.get(runtime('workspaceTableRows/'+overlayDocId('e4')));
  assert.equal(site.row.public_src,'/newspaper/gravuras/fict.jpg');
  assert.equal(w.db.docs.get(runtime('newspaperImageRecoveries/'+overlayDocId('e1'))).previousImagePath,LEGACY_A);
  // Nada antigo foi apagado.
  assert.ok(w.bucket.objects.has('migration-staging/campaign-newspaper-engravings/'+LEGACY_B));
  // A imagem da edição histórica também ganhou cópia reserva registrada.
  const legacy=w.db.docs.get(runtime('newspaperImageBackups/'+legacyEditionBackupDocId('edicao-1.png')));
  assert.equal(legacy.sha256,sha256(fromEdition));
  assert.ok(w.bucket.objects.get(legacy.backupPath).equals(fromEdition));

  const audits=[...w.db.docs.keys()].filter(k=>k.includes('/workspaceTableAudits/')).length;
  assert.equal(audits,4);
  const again=await recoverNewspaperImages({...args,now:'2026-12-03T13:00:00.000Z'});
  assert.deepEqual(again.engravings.map(e=>e.status),Array(4).fill('ja_no_firebase'));
  assert.deepEqual(again.engravings.map(e=>e.backup),Array(4).fill('present'));
  assert.equal([...w.db.docs.keys()].filter(k=>k.includes('/workspaceTableAudits/')).length,audits);
  assert.equal(again.editions.alreadyBackedUp,1);
});

test('lista o que não acha e recusa cópia com SHA-256 diferente do inventário',async()=>{
  const w=world({
    engravings:[row('e1','Sumida',{image_path:LEGACY_A}),row('e2','Trocada',{image_path:LEGACY_B}),row('e3','Vazia')],
    editions:[{id:'ed-1',blocks:[{type:'image',imagePath:'faltando.png'}]}],
  });
  const r=await recoverNewspaperImages({...w,snapshotId:snap,apply:true,
    hints:new Map([[LEGACY_B,'0'.repeat(64)]]),
    localSources:new Map([[LEGACY_B,{bytes:png('outra'),from:'backup:fict.zip'}]])});
  assert.deepEqual(r.engravings.map(e=>e.status),['nao_encontrada','nao_encontrada','nao_encontrada']);
  assert.match(r.engravings[0].tried.join(),new RegExp('nenhuma cópia de '+LEGACY_A));
  assert.match(r.engravings[1].tried.join(),/SHA-256 diferente do inventário/);
  assert.match(r.engravings[2].tried.join(),/sem caminho de imagem/);
  assert.deepEqual(r.editions.missing,[{where:'historica:ed-1#0',path:'faltando.png'}]);
  const text=formatReport(r);
  assert.match(text,/NÃO ENCONTRADA/);assert.match(text,/sem arquivo: historica:ed-1#0/);
  assert.equal(w.bucket.objects.size,0);
});

test('nunca sobrescreve: objeto existente com outro conteúdo vira erro, sem gravar a gravura',async()=>{
  const image=png('certa');
  const {primary}=recoveryPaths(snap,'engraving',sha256(image),'image/png');
  const w=world({engravings:[row('e1','Conflito',{image_path:LEGACY_A})],objects:{[primary]:png('intrusa')}});
  const r=await recoverNewspaperImages({...w,snapshotId:snap,apply:true,
    localSources:new Map([[LEGACY_A,{bytes:image,from:'backup:fict.zip'}]])});
  assert.equal(r.engravings[0].status,'erro');
  assert.match(r.engravings[0].tried.join(),/object_conflict/);
  assert.ok(w.bucket.objects.get(primary).equals(png('intrusa')));
  assert.equal(w.db.docs.get(runtime('workspaceTableRows/'+overlayDocId('e1'))),undefined);
});

test('a mídia já registrada no Firebase ganha a reserva; registro divergente é apontado',async()=>{
  const ok=png('capa'),bad=png('corrompida');
  const path=n=>`newspaper-media/${snap}/editionImage/0000000${n}-0000-4000-8000-000000000000.png`;
  const entry=(p,bytes)=>({path:p,kind:'editionImage',contentType:'image/png',bytes:bytes.length,sha256:sha256(bytes),
    sourceSnapshotId:snap,state:'ready'});
  const w=world({engravings:[],objects:{[path(1)]:ok,[path(2)]:bad},
    media:[entry(path(1),ok),{...entry(path(2),bad),sha256:'0'.repeat(64)}]});
  const plan=await recoverNewspaperImages({...w,snapshotId:snap});
  assert.equal(plan.media.backedUp,1);
  assert.equal(w.bucket.objects.size,2);
  const r=await recoverNewspaperImages({...w,snapshotId:snap,apply:true});
  assert.equal(r.media.checked,2);assert.equal(r.media.backedUp,1);
  assert.deepEqual(r.media.failed.map(f=>f.path),[path(2)]);
  const backup=recoveryPaths(snap,'editionImage',sha256(ok),'image/png').backup;
  assert.ok(w.bucket.objects.get(backup).equals(ok));
  assert.equal(w.db.docs.get(runtime('newspaperMedia/'+mediaDocId(path(1)))).backupPath,backup);
  const again=await recoverNewspaperImages({...w,snapshotId:snap,apply:true});
  assert.equal(again.media.alreadyBackedUp,1);assert.equal(again.media.backedUp,0);
});
