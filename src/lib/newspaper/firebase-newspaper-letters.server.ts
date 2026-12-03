/* eslint-disable @typescript-eslint/no-explicit-any -- limite do Firebase Admin. */
import {createHash,randomUUID} from 'node:crypto';
import {runtimeApprovalEnabled} from '../../../scripts/firebase/runtime-approval-policy.mjs';
import {normalizeLetter,LETTER_LIMITS,LETTER_STATES,type EditorLetter,type LetterState,
  type PublicLetter} from './letters';

/**
 * Cartas à Redação no Firebase (somente servidor, Admin SDK).
 *
 * - Qualquer visitante envia (rota pública), com limites por aparelho e por
 *   dia, e a mesma carta repetida não duplica.
 * - O visitante só lê cartas APROVADAS, sem dados de quem enviou.
 * - O Editor-Chefe (e o Narrador) revisam: aprovar, recusar ou devolver à
 *   fila. Nenhuma carta é apagada; cada decisão grava uma auditoria imutável.
 *
 * As regras do Firestore continuam negando todo acesso direto do navegador a
 * campaignCloudRuntime; a única porta é este módulo.
 */
export class NewspaperLetterError extends Error{
  constructor(readonly code:string,readonly status:number){super(code);}
}
const fail=(code:string,status=400):never=>{throw new NewspaperLetterError(code,status);};
const VISITOR=/^[a-f0-9]{32,64}$/;
const LETTER_ID=/^[a-f0-9]{64}$/;
const digest=(v:string)=>createHash('sha256').update(v).digest('hex');
type Row=Record<string,any>;

export const LETTER_QUOTAS=Object.freeze({perVisitorDay:3,perDay:80,pendingMax:300,listMax:1000,publicMax:150,pageSize:50,pageMax:100});

async function liveRoot(db:any,snapshotId:string){
  const root=db.collection('campaignCloudRuntime').doc(snapshotId);
  const doc=await root.get();
  const v=doc.data();
  if(!doc.exists||v?.status!=='active'||v.private!==true||v.sourceSnapshotId!==snapshotId||
     v.sourceSnapshotReconciled!==true||v.applicationEnabled!==true||
     !runtimeApprovalEnabled(v,'newspaperWriteApproved'))fail('letters_unavailable',503);
  return root;
}
const isState=(v:unknown):v is LetterState=>typeof v==='string'&&(LETTER_STATES as readonly string[]).includes(v);
const stored=(v:Row|undefined):v is Row=>Boolean(v)&&typeof v!['id']==='string'&&LETTER_ID.test(v!['id'])&&
  typeof v!['characterName']==='string'&&typeof v!['region']==='string'&&typeof v!['text']==='string'&&
  isState(v!['state'])&&typeof v!['createdAt']==='string'&&Number.isSafeInteger(v!['version']);

/** Recebe a carta de um visitante. Fica aguardando o Editor-Chefe. */
export async function submitPublicLetter(db:any,snapshotId:string,body:unknown,now=new Date()){
  if(!body||typeof body!=='object'||Array.isArray(body))fail('invalid_letter');
  const input=body as Row;
  const allowed=['characterName','region','text','visitor','website'];
  if(Object.keys(input).some(k=>!allowed.includes(k)))fail('invalid_letter');
  // Campo-isca invisível: robôs o preenchem; nada é guardado e a resposta é a mesma.
  if(typeof input['website']==='string'&&input['website'].trim()!=='')return {accepted:true,duplicate:false};
  const visitor=input['visitor'];
  if(typeof visitor!=='string'||!VISITOR.test(visitor))fail('invalid_visitor');
  const checked=normalizeLetter(input);
  if(!checked.ok)return fail(checked.code);
  const letter=checked.value;
  const root=await liveRoot(db,snapshotId);
  const at=now.toISOString(),day=at.slice(0,10);
  const id=digest('letter:'+snapshotId+':'+visitor+':'+letter.characterName+':'+letter.text);
  const ref=root.collection('newspaperLetters').doc(id);
  const visitorQuota=root.collection('newspaperLetterQuota').doc(digest('visitor:'+day+':'+visitor));
  const dayQuota=root.collection('newspaperLetterQuota').doc(digest('day:'+day));
  const stats=root.collection('newspaperLetterStats').doc('summary');
  return db.runTransaction(async(tx:any)=>{
    const [old,vq,dq,st]=await Promise.all([tx.get(ref),tx.get(visitorQuota),tx.get(dayQuota),tx.get(stats)]);
    if(old.exists)return {accepted:true,duplicate:true};
    const count=(d:any)=>d.exists&&Number.isSafeInteger(d.data()?.count)?d.data().count:0;
    const pending=st.exists&&Number.isSafeInteger(st.data()?.pending)?st.data().pending:0;
    if(count(vq)>=LETTER_QUOTAS.perVisitorDay)fail('visitor_daily_limit',429);
    if(count(dq)>=LETTER_QUOTAS.perDay)fail('daily_limit',429);
    if(pending>=LETTER_QUOTAS.pendingMax)fail('queue_full',429);
    tx.create(ref,{id,...letter,state:'pending',createdAt:at,reviewedAt:null,reviewedBy:null,
      reviewNote:'',version:1,visitorHash:digest('letter-visitor:'+visitor),
      sourceSnapshotId:snapshotId,source:'public-form'});
    tx.set(visitorQuota,{kind:'visitor',day,count:count(vq)+1,updatedAt:at});
    tx.set(dayQuota,{kind:'day',day,count:count(dq)+1,updatedAt:at});
    tx.set(stats,{pending:pending+1,updatedAt:at});
    return {accepted:true,duplicate:false};
  });
}

/** Cartas aprovadas para o leitor público: nome, região, texto e data. */
export async function listApprovedLetters(db:any,snapshotId:string):Promise<PublicLetter[]>{
  const root=await liveRoot(db,snapshotId);
  const snap=await root.collection('newspaperLetters').where('state','==','approved')
    .limit(LETTER_QUOTAS.listMax).get();
  return snap.docs.map((d:any)=>d.data()).filter((v:Row)=>stored(v)&&v['state']==='approved')
    .map((v:Row)=>({id:v['id'],characterName:v['characterName'],region:v['region'],text:v['text'],
      publishedAt:typeof v['reviewedAt']==='string'?v['reviewedAt']:v['createdAt']}))
    .sort((a:PublicLetter,b:PublicLetter)=>b.publishedAt.localeCompare(a.publishedAt))
    .slice(0,LETTER_QUOTAS.publicMax);
}

/**
 * Cartas (aguardando, publicadas e recusadas) para a Redação, em páginas das
 * mais recentes para as mais antigas. `pending` é o total da fila guardado em
 * newspaperLetterStats (mantido nas mesmas transações de envio e decisão), para
 * o contador não depender das páginas já carregadas.
 */
export async function listEditorLetters(db:any,snapshotId:string,args:Row={}):Promise<EditorLetterPage>{
  const cursor=args['p_cursor']??null;
  const size=args['p_limit']??LETTER_QUOTAS.pageSize;
  if(cursor!==null&&(typeof cursor!=='string'||!LETTER_ID.test(cursor)))fail('invalid_letter_cursor');
  if(!Number.isSafeInteger(size)||size<1||size>LETTER_QUOTAS.pageMax)fail('invalid_letter_page');
  const root=await liveRoot(db,snapshotId);
  const letters=root.collection('newspaperLetters');
  let query=letters.orderBy('createdAt','desc');
  if(cursor){
    const anchor=await letters.doc(cursor).get();
    if(!anchor.exists)fail('letter_cursor_unavailable',409);
    query=query.startAfter(anchor);
  }
  const [snap,st]=await Promise.all([query.limit(size+1).get(),
    root.collection('newspaperLetterStats').doc('summary').get()]);
  const docs=snap.docs.slice(0,size);
  const pending=st.exists&&Number.isSafeInteger(st.data()?.pending)?st.data().pending:0;
  return {letters:docs.map((d:any)=>d.data()).filter(stored).map(editorView),
    nextCursor:snap.docs.length>size?docs[docs.length-1]!.id:null,pending};
}
export type EditorLetterPage={letters:EditorLetter[];nextCursor:string|null;pending:number};
function editorView(v:Row):EditorLetter{
  return {
    id:v['id'],characterName:v['characterName'],region:v['region'],text:v['text'],state:v['state'],
    createdAt:v['createdAt'],reviewedAt:typeof v['reviewedAt']==='string'?v['reviewedAt']:null,
    reviewNote:typeof v['reviewNote']==='string'?v['reviewNote']:'',version:v['version'],
    senderTag:typeof v['visitorHash']==='string'?v['visitorHash'].slice(0,6):'',
  };
}

/**
 * Decisão do Editor-Chefe sobre uma carta, com versão otimista. Recusar não
 * apaga: a carta continua guardada e pode voltar à fila ou ser aprovada.
 */
export async function reviewLetter(db:any,snapshotId:string,actorUid:string,args:Row,now=new Date()){
  const id=args['p_letter'],state=args['p_state'],version=args['p_version'];
  const note=args['p_note']??'';
  if(typeof id!=='string'||!LETTER_ID.test(id))fail('invalid_letter');
  if(!isState(state))fail('invalid_letter_state');
  if(!Number.isSafeInteger(version)||(version as number)<1)fail('invalid_letter_version');
  if(typeof note!=='string'||note.length>LETTER_LIMITS.noteMax)fail('invalid_letter_note');
  if(typeof actorUid!=='string'||actorUid.length===0)fail('access_denied',403);
  const root=await liveRoot(db,snapshotId);
  const ref=root.collection('newspaperLetters').doc(id as string);
  const stats=root.collection('newspaperLetterStats').doc('summary');
  const audit=root.collection('newspaperLetterAudits').doc(randomUUID());
  const at=now.toISOString();
  return db.runTransaction(async(tx:any)=>{
    const [doc,st]=await Promise.all([tx.get(ref),tx.get(stats)]);
    const v:Row|undefined=doc.exists?doc.data():undefined;
    if(!stored(v))return fail('letter_not_found',404);
    if(v['version']!==version)fail('letter_version_conflict',409);
    const cleanNote=(note as string).trim();
    if(v['state']===state&&(v['reviewNote']??'')===cleanNote)
      return {changed:false,state,version:v['version']};
    const next=v['version']+1;
    tx.update(ref,{state,reviewedAt:at,reviewedBy:actorUid,reviewNote:cleanNote,version:next});
    tx.create(audit,{letterId:id,actorUid,at,fromState:v['state'],toState:state,
      note:cleanNote,fromVersion:v['version'],toVersion:next});
    const pending=st.exists&&Number.isSafeInteger(st.data()?.pending)?st.data().pending:0;
    const delta=(state==='pending'?1:0)-(v['state']==='pending'?1:0);
    if(delta!==0)tx.set(stats,{pending:Math.max(0,pending+delta),updatedAt:at});
    return {changed:true,state,version:next};
  });
}
