import {useMemo,useRef,useState,type FormEvent} from 'react';
import {ArrowRight,CheckCircle2,Clock3,FileCheck2,ShieldAlert,XCircle} from 'lucide-react';

type EntityKind='house'|'merchant'|'npc'|'faction'|'crown_institution';
type Ref={kind:EntityKind;id:string};
type Entity=Ref&{name:string;archived?:boolean};
type Attitude={source:Ref;target:Ref;disposition:number;version:number};
type Consequence={
  id:string;source:Ref;target:Ref;delta:number;reason:string;
  status:'pending'|'applied'|'rejected';version:number;createdAt:string;
  evidenceModule:'manual'|'cloud_mail'|'cloud_newspaper';evidenceId:string|null;
  beforeDisposition?:number;afterDisposition?:number;reviewReason?:string;
  reviewedCampaignDate?:string;
};
type Props={
  entities:Entity[];attitudes:Attitude[];consequences:Consequence[];
  busy:boolean;
  onMutation:(request:Record<string,unknown>)=>Promise<unknown>;
  onRefresh:()=>Promise<void>;
};
const formClass='w-full rounded-md border border-amber-900/25 bg-white px-3 py-2 text-sm text-stone-900';
const primary='rounded-md bg-[#7c2d12] px-3 py-2 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50';
const secondary='rounded-md border border-amber-900/30 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50';
const keyOf=(v:Ref)=>JSON.stringify([v.kind,v.id]);
const sourceTitle=(kind:Consequence['evidenceModule'])=>
  kind==='manual'?'Registro manual':kind==='cloud_mail'?'Missiva Firebase entregue':'Jornal Firebase publicado';

export function FirebaseNarratorConsequences({
  entities,attitudes,consequences,busy,onMutation,onRefresh,
}:Props){
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [delta,setDelta]=useState(1);
  const [reason,setReason]=useState('');
  const [evidenceModule,setEvidenceModule]=useState<Consequence['evidenceModule']>('manual');
  const [evidenceId,setEvidenceId]=useState('');
  const [evidenceCatalog,setEvidenceCatalog]=useState<{
    mail:{id:string;title:string;campaignDate:string|null}[];
    newspaper:{id:string;title:string;campaignDate:string|null}[];
  }|null>(null);
  const [reviewReasons,setReviewReasons]=useState<Record<string,string>>({});
  const [working,setWorking]=useState(false);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');
  const pendingKey=useRef<{fingerprint:string;key:string}|null>(null);
  const sorted=useMemo(()=>[...consequences].sort((a,b)=>
    (a.status==='pending'?0:1)-(b.status==='pending'?0:1)||
      (b.createdAt??'').localeCompare(a.createdAt??'')),[consequences]);
  const refs=entities.filter(e=>!e.archived).map(e=>({name:e.name,key:keyOf(e),ref:{kind:e.kind,id:e.id}}));
  const index=new Map(refs.map(e=>[e.key,e]));
  const byRef=(r:Ref)=>index.get(keyOf(r))?.name??'Entidade não localizada';
  const findRef=(k:string)=>index.get(k)?.ref??null;
  const locked=working||busy;

  // A requestId survives an uncertain network response when the same action
  // is retried. A changed payload gets a different idempotency key.
  async function execute(request:Record<string,unknown>){
    const fingerprint=JSON.stringify(request);
    if(pendingKey.current?.fingerprint!==fingerprint)
      pendingKey.current={fingerprint,key:crypto.randomUUID()};
    setWorking(true);setError('');setSuccess('');
    try{
      await onMutation({...request,requestKey:pendingKey.current.key});
      pendingKey.current=null;
      try{await onRefresh();}
      catch{
        // The server mutation succeeded. Never offer a second create attempt
        // because a refresh was lost. The Narrator can reload the page.
        setSuccess('A ação foi gravada; a atualização da lista falhou. Atualize a Teia para consultar o registro.');
      }
      return true;
    }catch(e){
      setError(e instanceof Error?e.message:'Não foi possível salvar. Tente novamente.');
      return false;
    }finally{setWorking(false);}
  }
  async function loadEvidence(){
    if(locked)return;
    setWorking(true);setError('');
    try{
      const results=await onMutation({action:'listEvidence'}) as {
        mail:{id:string;title:string;campaignDate:string|null}[];
        newspaper:{id:string;title:string;campaignDate:string|null}[];
      };
      if(!Array.isArray(results.mail)||!Array.isArray(results.newspaper))
        throw Error('Lista de evidências inválida.');
      setEvidenceCatalog(results);
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível consultar as fontes.');}
    finally{setWorking(false);}
  }
  async function propose(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(locked)return;
    const source=findRef(from),target=findRef(to);
    if(!source||!target||keyOf(source)===keyOf(target)){
      setError('Selecione duas entidades diferentes.');return;
    }
    if(reason.trim().length<10){
      setError('Descreva o motivo em pelo menos 10 caracteres.');return;
    }
    const saved=await execute({action:'proposeConsequence',
      source,target,delta,reason:reason.trim(),evidenceModule,
      evidenceId:evidenceModule==='manual'?null:evidenceId.trim(),
      expectedVersion:0});
    if(saved){
      setReason('');setEvidenceId('');
      setSuccess('Consequência registrada para revisão. Nenhuma relação foi alterada.');
    }
  }
  async function review(item:Consequence,kind:'apply'|'reject'){
    if(locked)return;
    const why=(reviewReasons[item.id]??'').trim();
    if(why.length<10){setError('Escreva uma justificativa de revisão com pelo menos 10 caracteres.');return;}
    // A relation may be outside the first 100 registered dispositions.
    // Resolve its current version from the narrator-only API, not from a
    // potentially incomplete page, before the transactional approval.
    let relation:Attitude|null=attitudes.find(a=>keyOf(a.source)===keyOf(item.source)&&
      keyOf(a.target)===keyOf(item.target))??null;
    if(kind==='apply'){
      try{relation=await onMutation({action:'getAttitude',
        source:item.source,target:item.target}) as Attitude|null;}
      catch{setError('Não foi possível consultar a versão atual da relação. Atualize e tente novamente.');return;}
      if(!relation){
        setError('Não há disposição política registrada entre estas entidades. Cadastre a relação A→B antes de aplicar.');
        return;
      }
    }
    const saved=await execute({
      action:kind==='apply'?'applyConsequence':'rejectConsequence',
      id:item.id,expectedVersion:item.version,reason:why,
      ...(kind==='apply'?{expectedAttitudeVersion:relation!.version}:{}),
    });
    if(saved){
      setReviewReasons(old=>({...old,[item.id]:''}));
      setSuccess(kind==='apply'?
        'Efeito aplicado somente à Teia. A Missiva, a Espionagem e o Jornal não foram modificados.':
        'Proposta rejeitada e registrada no histórico.');
    }
  }
  return <section className="space-y-5" aria-label="Fila privada de consequências da Teia">
    <div className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-4">
      <h3 className="font-serif text-xl font-bold text-stone-900">Consequências diplomáticas</h3>
      <p className="mt-1 text-sm text-stone-600">
        A proposta não tem efeito imediato. O Narrador decide aprovar ou rejeitar;
        uma aprovação modifica somente a disposição política registrada na Teia,
        preservando a Missiva, a Espionagem, o Jornal e a economia.
      </p>
    </div>

    <form className="grid gap-3 rounded-lg border border-amber-900/20 p-4 md:grid-cols-2"
      onSubmit={event=>void propose(event)}>
      <h4 className="font-serif text-lg font-bold md:col-span-2">Propor uma nova consequência</h4>
      <label className="text-sm">Origem da relação
        <select required className={formClass} value={from} onChange={e=>setFrom(e.target.value)}>
          <option value="">Selecionar Casa ou entidade…</option>
          {refs.map(e=><option key={e.key} value={e.key}>{e.name}</option>)}
        </select>
      </label>
      <label className="text-sm">Destino da relação
        <select required className={formClass} value={to} onChange={e=>setTo(e.target.value)}>
          <option value="">Selecionar Casa ou entidade…</option>
          {refs.map(e=><option key={e.key} value={e.key}>{e.name}</option>)}
        </select>
      </label>
      <label className="text-sm">Intensidade sugerida
        <select className={formClass} value={delta} onChange={e=>setDelta(Number(e.target.value))}>
          <option value="-2">-2 · Impacto negativo grave</option>
          <option value="-1">-1 · Impacto negativo</option>
          <option value="1">+1 · Impacto positivo</option>
          <option value="2">+2 · Impacto positivo marcante</option>
        </select>
      </label>
      <label className="text-sm">Fonte comprovável
        <select className={formClass} value={evidenceModule}
          onChange={e=>setEvidenceModule(e.target.value as Consequence['evidenceModule'])}>
          <option value="manual">Decisão manual do Narrador</option>
          <option value="cloud_mail">Missiva entregue pelo Firebase</option>
          <option value="cloud_newspaper">Edição publicada no Firebase</option>
        </select>
      </label>
      {evidenceModule!=='manual'&&<div className="space-y-2 md:col-span-2">
        <button type="button" className={secondary} disabled={locked}
          onClick={()=>void loadEvidence()}>Consultar Missivas e edições verificadas</button>
        <label className="block text-sm">Registro oficial utilizado como evidência
          {evidenceCatalog&&
            (evidenceModule==='cloud_mail'?evidenceCatalog.mail:evidenceCatalog.newspaper).length>0?
            <select className={formClass} required value={evidenceId}
              onChange={e=>setEvidenceId(e.target.value)}>
              <option value="">Selecionar registro…</option>
              {(evidenceModule==='cloud_mail'?evidenceCatalog.mail:evidenceCatalog.newspaper)
                .map(item=><option key={item.id} value={item.id}>
                  {item.title} {item.campaignDate?' · '+item.campaignDate:''}
                </option>)}
            </select>:
            <input className={formClass} required value={evidenceId}
              onChange={e=>setEvidenceId(e.target.value)}
              placeholder={evidenceModule==='cloud_mail'?'ID da Missiva Cloud':'ID da edição Cloud'}/>}
        </label>
        <p className="text-xs text-stone-600">
          São oferecidas somente fontes definitivas do Firebase, sem exibir o conteúdo das cartas.
          Se a fonte não aparecer, utilize seu identificador oficial.</p>
      </div>}
      <label className="text-sm md:col-span-2">Por que essa relação deve mudar?
        <textarea required minLength={10} maxLength={2000} className={formClass}
          rows={3} value={reason} onChange={e=>setReason(e.target.value)}
          placeholder="Descreva o acontecimento, quem esteve envolvido e seu significado político."/>
      </label>
      <div className="md:col-span-2">
        <button className={primary} type="submit" disabled={locked}>
          {locked?'Conferindo…':'Adicionar à fila de revisão'}
        </button>
      </div>
    </form>

    {error&&<div role="alert" className="rounded border border-red-700/30 bg-red-50 p-3 text-sm text-red-900">
      <ShieldAlert className="mr-2 inline size-4"/>{error}</div>}
    {success&&<div role="status" className="rounded border border-green-800/30 bg-green-50 p-3 text-sm text-green-900">
      <CheckCircle2 className="mr-2 inline size-4"/>{success}</div>}

    <div className="space-y-3">
      <h4 className="font-serif text-lg font-bold">Fila de revisão ({consequences.filter(c=>c.status==='pending').length} pendentes)</h4>
      {sorted.length===0&&<p className="text-sm text-stone-600">Nenhuma proposta foi registrada.</p>}
      {sorted.map(item=>{
        const existing=attitudes.find(a=>keyOf(a.source)===keyOf(item.source)&&
          keyOf(a.target)===keyOf(item.target));
        return <article key={item.id} className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-semibold text-stone-900">{byRef(item.source)}
              <ArrowRight className="mx-2 inline size-4"/> {byRef(item.target)}</p>
            <span className="text-xs font-semibold uppercase text-stone-600">
              {item.status==='pending'?<Clock3 className="mr-1 inline size-4"/>:
                item.status==='applied'?<FileCheck2 className="mr-1 inline size-4"/>:
                <XCircle className="mr-1 inline size-4"/>}
              {item.status==='pending'?'Aguardando Narrador':item.status==='applied'?'Aplicada':'Rejeitada'}
            </span>
          </div>
          <p className="text-sm">Impacto proposto: <strong>{item.delta>0?'+':''}{item.delta}</strong> ·
            Disposição atual: <strong>{existing?String(existing.disposition):'Não estabelecida'}</strong></p>
          <p className="text-sm text-stone-700">{item.reason}</p>
          <p className="break-words text-xs text-stone-600">
            Fonte: {sourceTitle(item.evidenceModule)}
            {item.evidenceId?' · '+item.evidenceId:''}</p>
          {item.status==='applied'&&<p className="text-sm">
            Histórico: {item.beforeDisposition} → {item.afterDisposition}
            {item.reviewedCampaignDate?' · '+item.reviewedCampaignDate:''}</p>}
          {item.reviewReason&&<p className="text-xs text-stone-600">Decisão: {item.reviewReason}</p>}
          {item.status==='pending'&&<div className="space-y-2 border-t border-amber-900/10 pt-3">
            <label className="block text-sm">Justificativa para aprovar ou rejeitar
              <textarea className={formClass} minLength={10} maxLength={2000}
                rows={2} value={reviewReasons[item.id]??''}
                onChange={e=>setReviewReasons(old=>({...old,[item.id]:e.target.value}))}
                placeholder="A decisão será registrada de maneira permanente."/>
            </label>
            {!existing&&<p className="text-xs font-medium text-amber-900">
              Antes de aplicar, registre a disposição inicial em Relações.</p>}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={primary} disabled={locked||!existing}
                onClick={()=>void review(item,'apply')}>Aplicar somente à Teia</button>
              <button type="button" className={secondary} disabled={locked}
                onClick={()=>void review(item,'reject')}>Rejeitar e arquivar</button>
            </div>
          </div>}
        </article>;
      })}
    </div>
  </section>;
}
