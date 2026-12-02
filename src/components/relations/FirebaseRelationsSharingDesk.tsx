import {useEffect,useRef,useState,type FormEvent} from 'react';
import {AlertTriangle,BookOpen,Check,Handshake,Send,Trash2} from 'lucide-react';
import {relationsRequest,type AudienceOverview} from './relations-audience-client';
import {FirebaseRelationsForwardedDesk} from './FirebaseRelationsForwardedDesk';

type SharingPage<T>={rows:T[];hasMore:boolean;nextCursor:string|null};
type BulletinRecord={
  id:string;title:string;summary:string;state:'published'|'withdrawn';
  createdAt?:string;publishedAt?:string;withdrawnAt?:string;
  type:string;sourceHouseId:string;targetHouseId:string|null;version:number;
};
type RequestRecord={
  id:string;houseId:string;targetHouseId:string;type:string;
  title:string;message:string;status:'pending'|'acknowledged'|'declined';
  version:number;createdBy:string;reply:string|null;
  createdAt?:string;reviewedAt?:string|null;reviewedCampaignDate?:string|null;
};
const types=[
  ['alliance','Aliança'],['treaty','Tratado'],['trade','Comércio'],
  ['truce','Trégua'],['marriage','Casamento'],['vassalage','Vassalagem'],
  ['announcement','Comunicado'],['other','Outro'],
] as const;
const requestLabels:Record<string,string>={contact:'Contato',alliance:'Aliança',trade:'Comércio',
  truce:'Trégua',marriage:'Casamento',vassalage:'Vassalagem',correction:'Correção de registro',other:'Outra'};
/** Pact type the Narrator would register for an accepted proposal (never automatic). */
const draftTieType:Record<string,string|undefined>={alliance:'alliance',trade:'trade_contract',
  truce:'truce'};
const field='w-full rounded border border-amber-900/25 bg-white px-3 py-2 text-sm';
const btn='rounded border border-amber-900/40 bg-amber-100 px-3 py-2 text-sm font-semibold hover:bg-amber-200 disabled:opacity-50';

export type DiplomaticTieDraft={sourceHouseId:string;targetHouseId:string;
  tieType:string;title:string;terms:string;reason:string};
export function FirebaseRelationsSharingDesk({onDraftTie,onOpenVassalage}:{
  /** Opens the Narrator's private pact form pre-filled; nothing is saved here. */
  onDraftTie?:(draft:DiplomaticTieDraft)=>void;
  onOpenVassalage?:(houseId:string)=>void;
}={}){
  const [audience,setAudience]=useState<AudienceOverview|null>(null);
  const [bulletins,setBulletins]=useState<BulletinRecord[]>([]);
  const [requests,setRequests]=useState<RequestRecord[]>([]);
  const [requestFilter,setRequestFilter]=useState<'pending'|'all'>('pending');
  const [bulletinCursor,setBulletinCursor]=useState<string|null>(null);
  const [requestCursor,setRequestCursor]=useState<string|null>(null);
  const [moreBulletins,setMoreBulletins]=useState(false);
  const [moreRequests,setMoreRequests]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [showForwardPanel,setShowForwardPanel]=useState(false);
  const [source,setSource]=useState('');
  const [target,setTarget]=useState('');
  const [type,setType]=useState('announcement');
  const [title,setTitle]=useState('');
  const [summary,setSummary]=useState('');
  const [withdrawReason,setWithdrawReason]=useState<Record<string,string>>({});
  const [replies,setReplies]=useState<Record<string,string>>({});
  // Retain idempotency keys after a network timeout. Never repeat a write
  // with a different requestKey unless its user-visible payload changed.
  const publishKey=useRef<string|null>(null);
  const withdrawKeys=useRef<Record<string,string>>({});
  const reviewKeys=useRef<Record<string,string>>({});
  async function refresh(){
    setBusy(true);setError('');
    try{
      const [a,b,r]=await Promise.all([
        relationsRequest<AudienceOverview>({action:'audienceOverview'}),
        relationsRequest<SharingPage<BulletinRecord>>({action:'listNarratorBulletins'}),
        relationsRequest<SharingPage<RequestRecord>>({
          action:'listNarratorRequests',status:requestFilter,
        }),
      ]);
      if(a.audience!=='narrador')throw Error('Acesso restrito ao Narrador.');
      setAudience(a);setBulletins(b.rows);setRequests(r.rows);
      setBulletinCursor(b.nextCursor);setRequestCursor(r.nextCursor);
      setMoreBulletins(b.hasMore);setMoreRequests(r.hasMore);
      setSource(old=>a.houses.some(h=>h.id===old)?old:a.houses[0]?.id??'');
    }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar publicações.');}
    finally{setBusy(false);}
  }
  useEffect(()=>{void refresh();},[requestFilter]);
  async function loadMore(type:'bulletins'|'requests'){
    if(busy)return;
    const cursor=type==='bulletins'?bulletinCursor:requestCursor;
    if(!cursor)return;
    setBusy(true);setError('');
    try{
      if(type==='bulletins'){
        const next=await relationsRequest<SharingPage<BulletinRecord>>({
          action:'listNarratorBulletins',cursor,
        });
        setBulletins(current=>[...current,...next.rows.filter(row=>
          !current.some(old=>old.id===row.id))]);
        setBulletinCursor(next.nextCursor);
        setMoreBulletins(next.hasMore);
      }else{
        const next=await relationsRequest<SharingPage<RequestRecord>>({
          action:'listNarratorRequests',cursor,status:requestFilter,
        });
        setRequests(current=>[...current,...next.rows.filter(row=>
          !current.some(old=>old.id===row.id))]);
        setRequestCursor(next.nextCursor);
        setMoreRequests(next.hasMore);
      }
    }catch(e){setError(e instanceof Error?e.message:'Falha ao consultar mais registros.');}
    finally{setBusy(false);}
  }
  const house=(id:string|null)=>id?audience?.houses.find(h=>h.id===id)?.name??'Casa não localizada':'Comunicado geral';
  async function publish(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||!source||source===target)return;
    if(!window.confirm('Publicar este comunicado para jogadores e Editor-chefe? O texto será visível para ambos.'))return;
    setBusy(true);setError('');setNotice('');
    const key=publishKey.current??crypto.randomUUID();
    publishKey.current=key;
    try{
      await relationsRequest({action:'publishBulletin',sourceHouseId:source,
        targetHouseId:target||null,type,title,summary,expectedVersion:0,
        requestKey:key});
      publishKey.current=null;
      setNotice('Comunicado publicado. Apenas o texto aprovado foi compartilhado.');
      setTitle('');setSummary('');
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:'Publicação não concluída.');}
    finally{setBusy(false);}
  }
  async function withdraw(b:BulletinRecord){
    const reason=withdrawReason[b.id]??'';
    if(reason.trim().length<10)return;
    if(!window.confirm('Retirar este comunicado das visões de jogador e Editor-chefe?'))return;
    setBusy(true);setError('');setNotice('');
    const key=withdrawKeys.current[b.id]??crypto.randomUUID();
    withdrawKeys.current[b.id]=key;
    try{
      await relationsRequest({action:'withdrawBulletin',id:b.id,
        reason,expectedVersion:b.version,requestKey:key});
      delete withdrawKeys.current[b.id];
      setNotice('Comunicado retirado da camada compartilhada.');
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:'Retirada não concluída.');}
    finally{setBusy(false);}
  }
  async function review(req:RequestRecord,decision:'acknowledged'|'declined'){
    const reply=replies[req.id]??'';
    if(reply.trim().length<10)return;
    const verb=decision==='acknowledged'?'Registrar análise':'Recusar proposta';
    if(!window.confirm(verb+'? A decisão não criará tratados nem alterará a Teia privada.'))return;
    setBusy(true);setError('');setNotice('');
    const scope=req.id+':'+decision;
    const key=reviewKeys.current[scope]??crypto.randomUUID();
    reviewKeys.current[scope]=key;
    try{
      await relationsRequest({action:'reviewPlayerProposal',id:req.id,
        decision,reply,expectedVersion:req.version,requestKey:key});
      delete reviewKeys.current[scope];
      setNotice('Resposta registrada e disponível apenas à Casa autora.');
      await refresh();
    }catch(e){setError(e instanceof Error?e.message:'Revisão não concluída.');}
    finally{setBusy(false);}
  }
  return <section className="space-y-5" aria-label="Publicação diplomática e propostas das Casas">
    <header className="space-y-1">
      <h3 className="flex items-center gap-2 font-serif text-xl font-bold">
        <BookOpen className="size-5"/> Visão compartilhada</h3>
      <p className="text-sm text-stone-600">
        Só você publica comunicados para jogadores e Editor-chefe. Todo o restante
        da Teia, inclusive opiniões privadas, dívidas, consequências e Espionagem,
        permanece reservado ao Narrador.
      </p>
    </header>
    {error&&<p role="alert" className="rounded border border-red-500 bg-red-50 p-3 text-red-900">{error}</p>}
    {notice&&<p role="status" className="rounded border border-amber-900/20 p-3">{notice}</p>}
    {!audience&&busy&&<p role="status">Carregando camada compartilhada…</p>}
    {audience&&<div className="space-y-5">
      <form className="grid gap-3 rounded-lg border border-amber-900/25 bg-[#fff9ed] p-4"
        onSubmit={e=>void publish(e)}>
        <h4 className="font-serif text-lg font-bold">Publicar comunicado diplomático</h4>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">Casa de origem
            <select className={field} value={source} onChange={e=>{setSource(e.target.value);publishKey.current=null;}}>
              {audience.houses.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">Casa relacionada (opcional)
            <select className={field} value={target} onChange={e=>{setTarget(e.target.value);publishKey.current=null;}}>
              <option value="">Comunicado geral</option>
              {audience.houses.filter(h=>h.id!==source)
                .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>
        </div>
        <label className="text-sm font-semibold">Natureza do comunicado
          <select className={field} value={type} onChange={e=>{setType(e.target.value);publishKey.current=null;}}>
            {types.map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm font-semibold">Título público
          <input className={field} value={title} minLength={4} maxLength={140}
            required onChange={e=>{setTitle(e.target.value);publishKey.current=null;}} placeholder="Ex.: Trégua na estrada"/>
        </label>
        <label className="text-sm font-semibold">Texto exato que será divulgado
          <textarea className={field} value={summary} required minLength={20}
            maxLength={1600} rows={4} onChange={e=>{setSummary(e.target.value);publishKey.current=null;}}
            placeholder="Redija somente informações que podem chegar a todas as Casas e à Redação."/>
        </label>
        <p className="flex gap-2 text-xs text-amber-950">
          <AlertTriangle className="size-4 shrink-0"/>
          Esta publicação não copia texto privado de missivas, tratados ou dossiês.
          Você precisa redigir expressamente o conteúdo público.
        </p>
        <button className={btn} disabled={busy||!source||source===target} type="submit">
          <Send className="mr-1 inline size-4"/> {busy?'Salvando…':'Publicar para Casas e Redação'}
        </button>
      </form>
      <section className="space-y-3">
        <h4 className="font-serif text-lg font-bold">Comunicados publicados e retirados</h4>
        {bulletins.length===0?<p className="text-sm">Nenhum comunicado publicado até agora.</p>:
          bulletins.map(b=><article key={b.id} className="space-y-2 rounded-lg border bg-white p-3">
            <p className="font-bold">{b.title}
              <span className="ml-2 text-xs font-normal text-stone-500">
                {b.state==='published'?'Publicado':'Retirado'}</span></p>
            <p className="text-xs">{house(b.sourceHouseId)}
              {b.targetHouseId?' ↔ '+house(b.targetHouseId):''}</p>
            <p className="whitespace-pre-wrap text-sm">{b.summary}</p>
            {b.state==='published'&&<div className="flex flex-wrap items-end gap-2">
              <label className="min-w-[220px] flex-1 text-xs font-semibold">
                Motivo da retirada (mínimo 10 caracteres)
                <input value={withdrawReason[b.id]??''} className={field}
                  onChange={e=>{setWithdrawReason(v=>({...v,[b.id]:e.target.value}));
                    delete withdrawKeys.current[b.id];}}/>
              </label>
              <button className={btn} type="button" disabled={busy||
                (withdrawReason[b.id]??'').trim().length<10} onClick={()=>void withdraw(b)}>
                <Trash2 className="mr-1 inline size-4"/> Retirar publicação
              </button>
            </div>}
          </article>)}
        {moreBulletins&&<button className={btn} type="button" disabled={busy}
          onClick={()=>void loadMore('bulletins')}>
          {busy?'Consultando…':'Carregar mais comunicados'}
        </button>}
      </section>
      <section className="space-y-3">
        <h4 className="font-serif text-lg font-bold">Propostas enviadas pelos jogadores</h4>
        {requestFilter==='pending'&&<p role="status" className="text-sm font-semibold">
          Pendências diplomáticas da Teia: {requests.length}{moreRequests?'+':''}.
          {moreRequests&&' Continue carregando para consultar as demais.'}
        </p>}
        <div role="group" aria-label="Filtro de propostas diplomáticas"
          className="flex flex-wrap gap-2">
          {(['pending','all'] as const).map(value=><button key={value}
            type="button" className={btn} disabled={busy}
            aria-pressed={requestFilter===value}
            onClick={()=>setRequestFilter(value)}>
            {value==='pending'?'Pendentes de análise':'Todas as propostas'}
          </button>)}
        </div>
        <p className="text-xs text-stone-600">
          Analisar ou recusar responde apenas ao autor. Nenhuma resposta
          ratifica pactos, altera opiniões ou publica informações.
        </p>
        {requests.length===0?<p className="text-sm">
          {requestFilter==='pending'?'Nenhuma proposta aguardando análise nesta página.':
            'Nenhuma proposta recebida.'}
        </p>:
          requests.map(req=><article key={req.id} className="space-y-2 rounded-lg border bg-white p-3">
            <p className="font-bold">{req.title}
              <span className="ml-2 text-xs font-normal text-stone-500">
                {req.status==='pending'?'Aguardando Narrador':
                  req.status==='acknowledged'?'Analisada':'Recusada'}
              </span>
            </p>
            <p className="text-xs"><span className="font-semibold">{requestLabels[req.type]??'Proposta'}</span>
              {' · '}{house(req.houseId)} → {house(req.targetHouseId)}</p>
            {req.createdAt&&<p className="text-xs text-stone-500">Recebida em {req.createdAt}
              {req.reviewedCampaignDate?' · Resolvida em '+req.reviewedCampaignDate:
                req.reviewedAt?' · Resolvida em '+req.reviewedAt:''}</p>}
            <p className="whitespace-pre-wrap text-sm">{req.message}</p>
            {req.status==='pending'?<>
              <label className="text-xs font-semibold">Resposta privada à Casa
                <textarea rows={2} className={field} maxLength={1000}
                  value={replies[req.id]??''}
                  onChange={e=>{setReplies(v=>({...v,[req.id]:e.target.value}));
                    delete reviewKeys.current[req.id+':acknowledged'];
                    delete reviewKeys.current[req.id+':declined'];}}/>
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={btn} disabled={busy||
                  (replies[req.id]??'').trim().length<10}
                  onClick={()=>void review(req,'acknowledged')}>
                  <Check className="mr-1 inline size-4"/> Marcar analisada
                </button>
                <button type="button" className={btn} disabled={busy||
                  (replies[req.id]??'').trim().length<10}
                  onClick={()=>void review(req,'declined')}>Recusar</button>
                {onDraftTie&&draftTieType[req.type]&&<button type="button" className={btn}
                  onClick={()=>onDraftTie({sourceHouseId:req.houseId,targetHouseId:req.targetHouseId,
                    tieType:draftTieType[req.type]!,title:req.title,terms:req.message,
                    reason:'Proposta enviada pela Casa '+house(req.houseId)+' na Teia compartilhada.'})}>
                  <Handshake className="mr-1 inline size-4"/> Registrar como pacto proposto
                </button>}
                {onOpenVassalage&&(req.type==='vassalage'||req.type==='correction')&&<button type="button"
                  className={btn} onClick={()=>onOpenVassalage(req.houseId)}>
                  Conferir vassalagem de {house(req.houseId)}</button>}
              </div>
              {req.type==='vassalage'&&<p className="text-xs text-stone-600">
                Vassalagem tem fonte única no acervo das Casas: para aceitar, altere a hierarquia em
                public/cormyr/data.js e regenere o catálogo da Teia.</p>}
              {req.type==='marriage'&&<p className="text-xs text-stone-600">
                Casamento entre Casas tem fonte única no catálogo documental: para aceitar, registre a
                união em src/lib/relations/documentary-marriages.ts.</p>}
            </>:req.reply&&<p className="text-sm text-stone-600">
              Resposta registrada: {req.reply}</p>}
          </article>)}
        {moreRequests&&<button className={btn} type="button" disabled={busy}
          onClick={()=>void loadMore('requests')}>
          {busy?'Consultando…':'Carregar mais propostas'}
        </button>}
      </section>
      <div className="space-y-3">
        <button className={btn} type="button" aria-expanded={showForwardPanel}
          onClick={()=>setShowForwardPanel(old=>!old)}>
          {showForwardPanel?'Fechar encaminhamentos':'Gerenciar encaminhamentos entre Casas'}
        </button>
        {showForwardPanel&&<FirebaseRelationsForwardedDesk requests={requests}
          houses={audience.houses}/>}
      </div>
      <button className={btn} type="button" onClick={()=>void refresh()} disabled={busy}>
        Atualizar publicações e propostas
      </button>
    </div>}
  </section>;
}
