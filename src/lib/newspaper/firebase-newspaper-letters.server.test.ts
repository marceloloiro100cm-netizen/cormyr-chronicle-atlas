/* eslint-disable @typescript-eslint/no-explicit-any -- Firestore simulado. */
import {describe,expect,it} from 'vitest';
import {submitPublicLetter,listApprovedLetters,listEditorLetters,reviewLetter,LETTER_QUOTAS,
  NewspaperLetterError} from './firebase-newspaper-letters.server';

const snapshot='b'.repeat(64);
const visitor='c'.repeat(32),other='d'.repeat(32);
const base={characterName:'Mestra Ilvara',region:'Crownlands',
  text:'Prezada Redação, ouvi na estalagem que o barão anda comprando cavalos demais para um homem em paz.'};

/** Firestore mínimo em memória: documentos, consultas simples e transações. */
function fakeDb(runtime:Record<string,unknown>={status:'active',private:true,sourceSnapshotId:snapshot,
  sourceSnapshotReconciled:true,applicationEnabled:true,newspaperWriteApproved:true}){
  const docs=new Map<string,any>();
  docs.set('campaignCloudRuntime/'+snapshot,runtime);
  const children=(path:string)=>[...docs.entries()].filter(([p])=>p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/'));
  const query=(path:string,filters:{field?:string;value?:unknown;order?:string;max?:number;after?:string})=>({
    where:(field:string,_op:string,value:unknown)=>query(path,{...filters,field,value}),
    orderBy:(order:string)=>query(path,{...filters,order}),
    limit:(max:number)=>query(path,{...filters,max}),
    startAfter:(anchor:{id:string})=>query(path,{...filters,after:anchor.id}),
    async get(){
      let rows=children(path).filter(([,v])=>!filters.field||v?.[filters.field]===filters.value);
      // Ordem do Firestore: campo pedido (desc) e, no empate, o id do documento.
      if(filters.order)rows=rows.sort((a,b)=>String(b[1][filters.order!]).localeCompare(String(a[1][filters.order!]))||
        b[0].localeCompare(a[0]));
      if(filters.after)rows=rows.slice(rows.findIndex(([p])=>p.endsWith('/'+filters.after))+1);
      rows=rows.slice(0,filters.max??rows.length);
      return {docs:rows.map(([p,v])=>({id:p.split('/').pop(),data:()=>structuredClone(v)}))};
    },
  });
  const ref=(path:string):any=>({
    path,
    collection:(k:string)=>({...query(path+'/'+k,{}),doc:(id:string)=>ref(path+'/'+k+'/'+id)}),
    async get(){return {id:path.split('/').pop(),exists:docs.has(path),data:()=>structuredClone(docs.get(path))};},
  });
  const db={
    collection:(name:string)=>({doc:(id:string)=>ref(name+'/'+id)}),
    async runTransaction<T>(work:(tx:any)=>Promise<T>):Promise<T>{
      const writes:{op:string;ref:any;value:any}[]=[];
      const tx={get:(r:any)=>r.get(),
        create:(r:any,value:any)=>writes.push({op:'create',ref:r,value}),
        set:(r:any,value:any)=>writes.push({op:'set',ref:r,value}),
        update:(r:any,value:any)=>writes.push({op:'update',ref:r,value})};
      const result=await work(tx);
      for(const w of writes){
        if(w.op==='create'&&docs.has(w.ref.path))throw Error('already exists');
        if(w.op==='update'&&!docs.has(w.ref.path))throw Error('not found');
        docs.set(w.ref.path,w.op==='update'?{...docs.get(w.ref.path),...structuredClone(w.value)}:structuredClone(w.value));
      }
      return result;
    },
  };
  const under=(segment:string)=>[...docs.entries()].filter(([p])=>p.includes('/'+segment+'/')).map(([,v])=>v);
  return {db,docs,letters:()=>under('newspaperLetters'),audits:()=>under('newspaperLetterAudits')};
}
const code=async(p:Promise<unknown>)=>{
  try{await p;return 'ok';}catch(e){return e instanceof NewspaperLetterError?`${e.status}:${e.code}`:String(e);}
};

describe('Cartas à Redação: envio público',()=>{
  it('guarda a carta normalizada como aguardando, sem publicar',async()=>{
    const f=fakeDb();
    expect(await submitPublicLetter(f.db,snapshot,{...base,characterName:'  Mestra   Ilvara ',visitor}))
      .toEqual({accepted:true,duplicate:false});
    const [letter]=f.letters();
    expect(letter).toMatchObject({characterName:'Mestra Ilvara',region:'Crownlands',state:'pending',version:1,
      reviewedAt:null,source:'public-form'});
    expect(letter.visitorHash).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(letter)).not.toContain(visitor);
    expect(await listApprovedLetters(f.db,snapshot)).toEqual([]);
  });
  it('a mesma carta repetida não duplica e o campo-isca nada grava',async()=>{
    const f=fakeDb();
    await submitPublicLetter(f.db,snapshot,{...base,visitor});
    expect(await submitPublicLetter(f.db,snapshot,{...base,visitor})).toEqual({accepted:true,duplicate:true});
    expect(await submitPublicLetter(f.db,snapshot,{...base,text:base.text+' Outra.',visitor:other,website:'http://spam'}))
      .toEqual({accepted:true,duplicate:false});
    expect(f.letters()).toHaveLength(1);
  });
  it('valida no servidor: campos, região do catálogo, tamanho, links e campos extras',async()=>{
    const f=fakeDb();
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,region:'Atlântida',visitor}))).toBe('400:invalid_region');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,text:'curta',visitor}))).toBe('400:text_too_short');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,text:'x'.repeat(2501),visitor}))).toBe('400:text_too_long');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,text:base.text+' veja https://golpe.example',visitor})))
      .toBe('400:links_not_allowed');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,characterName:'1',visitor}))).toBe('400:invalid_name');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,visitor:'abc'}))).toBe('400:invalid_visitor');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,visitor,state:'approved'}))).toBe('400:invalid_letter');
    expect(f.letters()).toHaveLength(0);
  });
  it('limita cartas por aparelho e por dia',async()=>{
    const f=fakeDb();
    const now=new Date('2026-12-02T10:00:00Z');
    for(let i=0;i<LETTER_QUOTAS.perVisitorDay;i++)
      await submitPublicLetter(f.db,snapshot,{...base,text:base.text+' Parte '+i+'.',visitor},now);
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,text:base.text+' Mais uma.',visitor},now)))
      .toBe('429:visitor_daily_limit');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,text:base.text+' De outro.',visitor:other},now))).toBe('ok');
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,text:base.text+' Amanhã.',visitor},
      new Date('2026-12-03T10:00:00Z')))).toBe('ok');
  });
  it('fecha o correio quando o runtime não está ativo e aprovado',async()=>{
    const f=fakeDb({status:'active',private:true,sourceSnapshotId:snapshot,sourceSnapshotReconciled:true,
      applicationEnabled:false,newspaperWriteApproved:true});
    expect(await code(submitPublicLetter(f.db,snapshot,{...base,visitor}))).toBe('503:letters_unavailable');
    expect(await code(listApprovedLetters(f.db,snapshot))).toBe('503:letters_unavailable');
  });
});

describe('Cartas à Redação: decisão do Editor-Chefe',()=>{
  it('aprovar publica; recusar retira sem apagar; cada decisão é auditada',async()=>{
    const f=fakeDb();
    await submitPublicLetter(f.db,snapshot,{...base,visitor});
    const {letters:[pending]}=await listEditorLetters(f.db,snapshot);
    expect(pending).toMatchObject({state:'pending',version:1,senderTag:expect.stringMatching(/^[a-f0-9]{6}$/)});
    expect(pending).not.toHaveProperty('visitorHash');
    expect(await reviewLetter(f.db,snapshot,'editor',{p_letter:pending!.id,p_state:'approved',p_version:1}))
      .toEqual({changed:true,state:'approved',version:2});
    const published=await listApprovedLetters(f.db,snapshot);
    expect(published).toEqual([{id:pending!.id,characterName:'Mestra Ilvara',region:'Crownlands',text:base.text,
      publishedAt:expect.any(String)}]);
    expect(await reviewLetter(f.db,snapshot,'editor',{p_letter:pending!.id,p_state:'rejected',p_version:2,
      p_note:'Repetia outra carta.'})).toMatchObject({state:'rejected',version:3});
    expect(await listApprovedLetters(f.db,snapshot)).toEqual([]);
    const {letters:[rejected]}=await listEditorLetters(f.db,snapshot);
    expect(rejected).toMatchObject({state:'rejected',reviewNote:'Repetia outra carta.',text:base.text});
    expect(f.letters()).toHaveLength(1);
    expect(f.audits().map(a=>[a.fromState,a.toState,a.actorUid])).toEqual(
      expect.arrayContaining([['pending','approved','editor'],['approved','rejected','editor']]));
  });
  it('recusa versões antigas e entradas inválidas',async()=>{
    const f=fakeDb();
    await submitPublicLetter(f.db,snapshot,{...base,visitor});
    const {letters:[letter]}=await listEditorLetters(f.db,snapshot);
    await reviewLetter(f.db,snapshot,'editor',{p_letter:letter!.id,p_state:'approved',p_version:1});
    expect(await code(reviewLetter(f.db,snapshot,'editor',{p_letter:letter!.id,p_state:'rejected',p_version:1})))
      .toBe('409:letter_version_conflict');
    expect(await code(reviewLetter(f.db,snapshot,'editor',{p_letter:letter!.id,p_state:'deleted',p_version:2})))
      .toBe('400:invalid_letter_state');
    expect(await code(reviewLetter(f.db,snapshot,'editor',{p_letter:'../x',p_state:'approved',p_version:2})))
      .toBe('400:invalid_letter');
    expect(await code(reviewLetter(f.db,snapshot,'editor',{p_letter:'e'.repeat(64),p_state:'approved',p_version:1})))
      .toBe('404:letter_not_found');
  });
  it('lista em páginas (carregar mais), sem repetir nem perder carta, com o total da fila do servidor',async()=>{
    const f=fakeDb();
    const root=`campaignCloudRuntime/${snapshot}`;
    // 120 cartas: algumas no mesmo instante, para o desempate pelo id valer.
    for(let i=0;i<120;i++){
      const id=i.toString(16).padStart(64,'0');
      f.docs.set(`${root}/newspaperLetters/${id}`,{id,characterName:'Leitor '+i,region:'Crownlands',text:base.text,
        state:i%3===0?'pending':'approved',createdAt:new Date(Date.UTC(2026,11,1,0,0,Math.floor(i/2))).toISOString(),
        reviewedAt:null,reviewNote:'',version:1,visitorHash:'f'.repeat(64)});
    }
    f.docs.set(`${root}/newspaperLetterStats/summary`,{pending:40});
    const seen:string[]=[];
    let cursor:string|null=null,pages=0;
    do{
      const page:Awaited<ReturnType<typeof listEditorLetters>>=
        await listEditorLetters(f.db,snapshot,cursor?{p_cursor:cursor}:{});
      expect(page.pending).toBe(40);
      expect(page.letters.length).toBeLessThanOrEqual(LETTER_QUOTAS.pageSize);
      seen.push(...page.letters.map(l=>l.id));
      cursor=page.nextCursor;pages++;
    }while(cursor);
    expect(pages).toBe(3);
    expect(new Set(seen).size).toBe(120);
    expect(seen[0]).toBe((119).toString(16).padStart(64,'0'));
    expect(await code(listEditorLetters(f.db,snapshot,{p_cursor:'../x'}))).toBe('400:invalid_letter_cursor');
    expect(await code(listEditorLetters(f.db,snapshot,{p_cursor:'e'.repeat(64)}))).toBe('409:letter_cursor_unavailable');
    expect(await code(listEditorLetters(f.db,snapshot,{p_limit:LETTER_QUOTAS.pageMax+1}))).toBe('400:invalid_letter_page');
  });
  it('a fila de pendentes acompanha as decisões e devolver à fila conta de novo',async()=>{
    const f=fakeDb();
    await submitPublicLetter(f.db,snapshot,{...base,visitor});
    const stats=()=>f.docs.get(`campaignCloudRuntime/${snapshot}/newspaperLetterStats/summary`)?.pending;
    expect(stats()).toBe(1);
    const {letters:[letter]}=await listEditorLetters(f.db,snapshot);
    await reviewLetter(f.db,snapshot,'editor',{p_letter:letter!.id,p_state:'rejected',p_version:1});
    expect(stats()).toBe(0);
    await reviewLetter(f.db,snapshot,'editor',{p_letter:letter!.id,p_state:'pending',p_version:2});
    expect(stats()).toBe(1);
  });
});
