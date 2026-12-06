import {DiplomaticNavigation} from './DiplomaticNavigation';
import {DiplomaticSymbol,entitySymbol} from './DiplomaticSymbol';
import {useCallback,useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {FirebaseNarratorConsequences} from './FirebaseNarratorConsequences';
import {FirebaseRelationsSharingDesk} from './FirebaseRelationsSharingDesk';
import {FirebaseRelationsHierarchy} from './FirebaseRelationsHierarchy';
import {FirebaseVassalageDesk} from './FirebaseVassalageDesk';
import {ExpandableHierarchyMap} from './ExpandableHierarchyMap';
import {FirebaseRelationsNarratorPreview} from './FirebaseRelationsNarratorPreview';
import {documentaryMarriageTies,legacyMarriageTiesOutsideCatalog,marriagesForHouse} from '@/lib/relations/documentary-marriages';
import {matchesDiplomaticPolarity,matchesDiplomaticText} from '@/lib/relations/filters';
import {focusReportSlug,formatDiplomaticFocusReport} from '@/lib/relations/focus-report';
import {buildDiplomaticDeadlineAgenda} from '@/lib/relations/deadline-model';
import {compareSpySignalSources} from '@/lib/relations/spy-source-comparison';
import {ArrowRight,Clock3,FileText,Handshake,History,Plus,RefreshCw} from 'lucide-react';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
import {Ref,Entity,Attitude,Tie,Obligation,Consequence,Audit,PageKind,PageReply,FocusRecords,FocusSignals,SuzerainReply,SpyArchiveReply,Overview,Tab,tabs,relationLabels,tieTypes,obligationTypes,tieStatusLabel,obligationStatusLabel,tieChoices,obligationChoices,keyOf,refFromKey,FOCUS_GUILDS,FOCUS_OTHER,isSpyFocusEntry,focusGroup,focusChoices,titleOf,action,relationColor,formClass,actionClass,primaryClass,compactActionClass,compactPrimaryClass} from './narrator-relations-model';
import {RelationshipMap,RelationCrest} from './RelationshipMap';
/** All reads and writes are server-authorized. This component has no demo data. */
// Kept for existing imports: the map now lives in ./RelationshipMap.
export {RelationshipMap} from './RelationshipMap';
const NARRATOR_ONLY_TABS:readonly Tab[]=['sinais','consequencias','divulgacoes'];
/**
 * readOnly: consulta da Redação (Editor-Chefe). Esconde toda escrita e as abas
 * exclusivas do Narrador; o servidor recusa qualquer escrita desse perfil.
 */
export function FirebaseNarratorRelations({readOnly=false}:{readOnly?:boolean}={}){
  const visibleTabs=readOnly?tabs.filter(t=>!NARRATOR_ONLY_TABS.includes(t.key)):tabs;
  const [data,setData]=useState<Overview|null>(null);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');
  const [busy,setBusy]=useState(false);
  const [paging,setPaging]=useState<PageKind|null>(null);
  const [focal,setFocal]=useState<FocusRecords|null>(null);
  const [focalBusy,setFocalBusy]=useState(false);
  const [focalError,setFocalError]=useState('');
  const [signals,setSignals]=useState<FocusSignals|null>(null);
  const [signalsBusy,setSignalsBusy]=useState(false);
  const [signalsError,setSignalsError]=useState('');
  const [spyArchive,setSpyArchive]=useState<SpyArchiveReply|null>(null);
  const [spyArchiveBusy,setSpyArchiveBusy]=useState(false);
  const [spyArchiveError,setSpyArchiveError]=useState('');
  const spyArchiveRequest=useRef(0);
  const [suzerains,setSuzerains]=useState<SuzerainReply|null>(null);
  const [suzerainBusy,setSuzerainBusy]=useState(false);
  const [suzerainError,setSuzerainError]=useState('');
  const suzerainRequest=useRef(0);
  const [tab,setTab]=useState<Tab>('mapa');
  const [focus,setFocus]=useState('');
  const [focusRegion,setFocusRegion]=useState('');
  const [search,setSearch]=useState('');
  const [regionFilter,setRegionFilter]=useState('');
  const [entityTypeFilter,setEntityTypeFilter]=useState<'all'|Ref['kind']>('all');
  const [polarityFilter,setPolarityFilter]=useState<'all'|'positive'|'neutral'|'negative'|'formal'>('all');
  const [relationSearch,setRelationSearch]=useState('');
  const [polar,setPolar]=useState(false);
  const [mapMode,setMapMode]=useState<'hierarchy'|'political'|'marriages'>('hierarchy');
  const [includeFormal,setIncludeFormal]=useState(true);
  const [showSharedPreview,setShowSharedPreview]=useState(false);
  const [form,setForm]=useState<'relation'|'entity'|'tie'|'obligation'|null>(null);
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [score,setScore]=useState(1);
  const [editing,setEditing]=useState<Attitude|null>(null);
  const [editingEntity,setEditingEntity]=useState<Entity|null>(null);
  const [why,setWhy]=useState('');
  const [entityKind,setEntityKind]=useState<Ref['kind']>('npc');
  const [name,setName]=useState('');
  const [region,setRegion]=useState('');
  const [role,setRole]=useState('');
  const [details,setDetails]=useState('');
  const [title,setTitle]=useState('');
  const [tieType,setTieType]=useState('treaty');
  const [obligationType,setObligationType]=useState('minor_favor');
  const [tieStatus,setTieStatus]=useState('proposed');
  const [deadline,setDeadline]=useState('');
  const pending=useRef<{signature:string;requestKey:string}|null>(null);
  const keyed=(payload:Record<string,unknown>)=>{
    const signature=JSON.stringify(payload);
    if(pending.current?.signature!==signature)
      pending.current={signature,requestKey:crypto.randomUUID()};
    return {...payload,requestKey:pending.current.requestKey};
  };
  const load=useCallback(async()=>{
    setBusy(true);setError('');
    try{
      const next=await action<Overview>({action:'overview'});
      setData(next);
      setFocus(old=>old||(next.houses.some(h=>h.id==='phelles'&&!h.extinct)?'house:phelles':
        next.houses[0]?keyOf(next.houses[0]):next.attitudes[0]?keyOf(next.attitudes[0].source):''));
    }catch(e){setData(null);setError(e instanceof Error?e.message:'Erro na consulta.');}
    finally{setBusy(false);}
  },[]);
  useEffect(()=>{
    void load();
    const auth=firebasePilotAuth();
    const initial=auth?.current()?.uid??null;
    const off=auth?.subscribe(next=>{
      if(next?.uid!==initial){spyArchiveRequest.current++;suzerainRequest.current++;setSuzerains(null);setSpyArchive(null);setData(null);setForm(null);
        setError('A sessão mudou. Confirme novamente o acesso do Narrador.');}
    });
    return ()=>{off?.();};
  },[load]);
  useEffect(()=>{
    const ref=refFromKey(focus);
    if(!data||!ref){setFocal(null);setFocalBusy(false);setFocalError('');return;}
    let active=true;
    setFocal(null);setFocalBusy(true);setFocalError('');
    void action<FocusRecords>({action:'focusRecords',focus:ref})
      .then(next=>{if(active)setFocal(next);})
      .catch(()=>{if(active)setFocalError('Não foi possível consultar todas as relações desta Casa. Atualize a Teia.');})
      .finally(()=>{if(active)setFocalBusy(false);});
    return ()=>{active=false;};
  },[data?.houses,data?.entities,focus]);
  useEffect(()=>{
    const ref=refFromKey(focus);
    setSignals(null);setSignalsError('');
    if((tab!=='sinais'&&tab!=='vassalagens')||!data||!ref||ref.kind!=='house'||
      data.houses.some(h=>h.id===ref.id&&h.catalogOnly)){
      setSignalsBusy(false);return;
    }
    let active=true;
    setSignalsBusy(true);
    void action<FocusSignals>({action:'focusSignals',focus:ref})
      .then(next=>{if(active)setSignals(next);})
      .catch(()=>{if(active)setSignalsError(
        'As fontes oficiais não puderam ser verificadas. Nenhuma informação parcial foi exibida.');})
      .finally(()=>{if(active)setSignalsBusy(false);});
    return ()=>{active=false;};
  },[tab,focus,data?.houses,data?.calendarVersion]);
  useEffect(()=>{
    spyArchiveRequest.current++;
    setSpyArchive(null);
    setSpyArchiveBusy(false);
    setSpyArchiveError('');
    suzerainRequest.current++;
    setSuzerains(null);
    setSuzerainBusy(false);
    setSuzerainError('');
  },[focus,data?.calendarVersion]);
  async function readHistoricalSpies(){
    const current=refFromKey(focus);
    if(!current||current.kind!=='house'||spyArchiveBusy)return;
    const request=++spyArchiveRequest.current;
    setSpyArchive(null);setSpyArchiveBusy(true);setSpyArchiveError('');
    try{
      const reply=await action<SpyArchiveReply>({action:'focusSpyArchive',focus:current});
      if(spyArchiveRequest.current===request&&keyOf(reply.focus)===keyOf(current))
        setSpyArchive(reply);
    }catch{
      if(spyArchiveRequest.current===request)setSpyArchiveError(
        'Acervo histórico não disponível ou não íntegro. Nenhuma informação parcial foi exibida.');
    }finally{
      if(spyArchiveRequest.current===request)setSpyArchiveBusy(false);
    }
  }
  async function readSuzerains(){
    const current=refFromKey(focus);
    if(!current||current.kind!=='house'||suzerainBusy)return;
    const request=++suzerainRequest.current;
    setSuzerains(null);setSuzerainBusy(true);setSuzerainError('');
    try{
      const reply=await action<SuzerainReply>({action:'focusSuzerains',focus:current});
      if(suzerainRequest.current===request&&keyOf(reply.focus)===keyOf(current))
        setSuzerains(reply);
    }catch{
      if(suzerainRequest.current===request)setSuzerainError(
        'A consulta inversa não pôde verificar todas as fontes selecionadas. Nenhuma suserania foi presumida.');
    }finally{
      if(suzerainRequest.current===request)setSuzerainBusy(false);
    }
  }
  const entities=useMemo(()=>[...(data?.houses??[]),...(data?.entities??[])], [data]);
  // Legacy vassalage ties from the general pages and the full focal query,
  // deduplicated by ID, only to be audited against the archive.
  const vassalageTies=useMemo(()=>{
    const all=new Map<string,Tie>();
    for(const t of [...(data?.ties??[]),...(focal?.ties??[])])
      if(t.tieType==='vassalage')all.set(t.id,t);
    return [...all.values()];
  },[data?.ties,focal?.ties]);
  const active=entities.filter(e=>!e.archived);
  const regions=[...new Set(active.map(e=>e.region?.trim()).filter((r):r is string=>Boolean(r)))]
    .sort((a,b)=>a.localeCompare(b,CAMPAIGN_LOCALE_TAG));
  const filtered=active.filter(e=>(!regionFilter||e.region?.trim()===regionFilter)&&
    (entityTypeFilter==='all'||e.kind===entityTypeFilter)&&
    e.name.toLocaleLowerCase(CAMPAIGN_LOCALE_TAG).includes(search.toLocaleLowerCase(CAMPAIGN_LOCALE_TAG))).slice(0,250);
  const focusRegions=[...new Set(active.filter(e=>e.kind==='house'&&!isSpyFocusEntry(e))
    .map(e=>e.region?.trim()).filter((r):r is string=>Boolean(r)))]
    .sort((a,b)=>a.localeCompare(b,CAMPAIGN_LOCALE_TAG));
  const focusOptions=focusChoices(active,focusRegion);
  const focusLabel=focusRegion===FOCUS_GUILDS?'Guilda':focusRegion===FOCUS_OTHER?'Entidade':
    focusRegion?'Casa':'Casa ou entidade';
  function changeFocusRegion(group:string){
    const options=focusChoices(active,group);
    setFocusRegion(group);
    if(!options.some(e=>keyOf(e)===focus))setFocus(options[0]?keyOf(options[0]):'');
  }
  function selectFocus(value:string){
    const entity=active.find(e=>keyOf(e)===value);
    // Map navigation may cross regional boundaries; keep the selectors in sync.
    if(focusRegion&&entity&&focusGroup(entity)!==focusRegion)setFocusRegion(isSpyFocusEntry(entity)?'':focusGroup(entity));
    setFocus(value);
  }
  const targetRef=refFromKey(focus);
  const selected=entities.find(e=>keyOf(e)===focus);
  const focused=focal&&keyOf(focal.focus)===focus?focal:null;
  const related=focused?.attitudes??[];
  const activeTies=(focused?.ties??[]).filter(t=>t.status==='active');
  const openObligations=(focused?.obligations??[]).filter(o=>o.status==='open');
  const matchesRelation=(...parts:string[])=>matchesDiplomaticText(relationSearch,...parts);
  const matchesPolarity=(a:Attitude)=>matchesDiplomaticPolarity(a.disposition,polarityFilter);
  const filteredRelated=related.filter(a=>matchesPolarity(a)&&
    matchesRelation(titleOf(a.source,entities),titleOf(a.target,entities),a.reason));
  const filteredList=(data?.attitudes??[]).filter(a=>matchesPolarity(a)&&
    matchesRelation(titleOf(a.source,entities),titleOf(a.target,entities),a.reason));
  // Casamento entre Casas tem fonte única no catálogo documental: pactos
  // antigos de casamento não viram aresta; aparecem como divergência no painel.
  const filteredTies=activeTies.filter(t=>t.tieType!=='political_marriage'&&matchesRelation(
    titleOf(t.source,entities),titleOf(t.target,entities),t.title));
  const marriageRecords=selected?.kind==='house'?marriagesForHouse(selected.id):[];
  const legacyMarriages=focused?legacyMarriageTiesOutsideCatalog(focused.ties):[];
  const currentMarriageIds=useMemo(()=>new Set((data?.houses??[]).filter(h=>!h.archived&&!h.extinct).map(h=>h.id)),[data?.houses]);
  const marriagePairCount=useMemo(()=>{
    const pairs=new Set<string>();
    for(const id of currentMarriageIds)for(const tie of documentaryMarriageTies(id,[],currentMarriageIds))pairs.add(tie.id);
    return pairs.size;
  },[currentMarriageIds]);
  const houseMarriageTies=selected?.kind==='house'?documentaryMarriageTies(selected.id,[],currentMarriageIds):[];
  const documentaryTies=houseMarriageTies.filter(t=>matchesRelation(titleOf(t.source,entities),titleOf(t.target,entities),t.title));
  const marriageMode=mapMode==='marriages'&&selected?.kind==='house';
  const mapTies=[...filteredTies,...documentaryTies];
  const filteredObligations=openObligations.filter(o=>matchesRelation(
    titleOf(o.debtor,entities),titleOf(o.creditor,entities),o.title));
  const filteredMapFormal=polarityFilter==='formal'||polarityFilter==='all'&&includeFormal;
  const deadlineAgenda=useMemo(()=>{
    if(!focused||!data?.campaignDate)return null;
    try{return buildDiplomaticDeadlineAgenda({
      campaignDate:data.campaignDate,ties:focused.ties,obligations:focused.obligations,
    });}catch{return null;}
  },[focused,data?.campaignDate]);
  const spyComparison=useMemo(()=>{
    if(!signals||signals.spyCoverage!=='operational_only'||!spyArchive||
      keyOf(signals.focus)!==focus||keyOf(spyArchive.focus)!==focus)return null;
    try{return compareSpySignalSources({
      operational:signals.spyMissions,archive:spyArchive.missions,
    });}catch{return 'conflict' as const;}
  },[signals,spyArchive,focus]);
  function exportFocusReport(){
    if(!focused||!selected||focalBusy||focalError)return;
    const content=formatDiplomaticFocusReport({
      focus:focused.focus,entities,attitudes:focused.attitudes,
      ties:focused.ties,obligations:focused.obligations,
    });
    const url=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='teia-relacoes-'+focusReportSlug(selected.name)+'.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),0);
  }
  async function loadNextPage(collection:PageKind){
    const current=data?.pagination?.[collection];
    if(!current?.hasMore||!current.nextCursor||paging||busy)return;
    setPaging(collection);setError('');
    try{
      const reply=await action<PageReply<Attitude|Tie|Obligation|Consequence|Audit>>({
        action:'listPage',collection,cursor:current.nextCursor});
      setData(old=>{
        if(!old||old.pagination[collection].nextCursor!==current.nextCursor)return old;
        return {...old,
          attitudes:collection==='attitudes'?
            [...old.attitudes,...reply.rows as Attitude[]]:old.attitudes,
          ties:collection==='ties'?[...old.ties,...reply.rows as Tie[]]:old.ties,
          obligations:collection==='obligations'?
            [...old.obligations,...reply.rows as Obligation[]]:old.obligations,
          consequences:collection==='consequences'?
            [...old.consequences,...reply.rows as Consequence[]]:old.consequences,
          events:collection==='events'?
            [...old.events,...reply.rows as Audit[]]:old.events,
          pagination:{...old.pagination,
            [collection]:{hasMore:reply.hasMore,nextCursor:reply.nextCursor}},
        };
      });
    }catch(e){
      setError(e instanceof Error?e.message:'Não foi possível carregar a próxima página.');
    }finally{setPaging(null);}
  }
  const startForm=(type:typeof form,record?:Attitude)=>{
    setForm(type);setSuccess('');setError('');pending.current=null;
    setEditing(record??null);setEditingEntity(null);
    setFrom(record?keyOf(record.source):focus);
    setTo(record?keyOf(record.target):'');
    setScore(record?.disposition??1);setWhy('');
    setTitle('');setName('');setRegion('');setRole('');setDetails('');setDeadline('');
  };
  const startEntityForm=(record?:Entity)=>{
    startForm('entity');
    setEditingEntity(record??null);
    setEntityKind(record?.kind??'npc');
    setName(record?.name??'');
    setRegion(record?.region??'');
    setRole(record?.role??'');
    setDetails(record?.description??'');
    setTab('entidades');
  };
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!form||busy)return;
    const source=refFromKey(from),target=refFromKey(to);
    let payload:Record<string,unknown>;
    if(form==='entity')payload={action:editingEntity?'updateEntity':'createEntity',
      ...(editingEntity?{id:editingEntity.id}:{}),kind:entityKind,name,
      region,role,description:details,expectedVersion:editingEntity?.version??0};
    else if(!source||!target){setError('Selecione as duas entidades.');return;}
    else if(form==='relation')payload={action:'setAttitude',source,target,
      disposition:score,reason:why,expectedVersion:editing?.version??0};
    else if(form==='tie')payload={action:'createTie',source,target,
      tieType,title,terms:details,status:tieStatus,
      endDate:deadline.trim()||null,reason:why,expectedVersion:0};
    else payload={action:'createObligation',debtor:source,creditor:target,
      obligationType,title,details,dueDate:deadline.trim()||null,
      reason:why,expectedVersion:0};
    setBusy(true);setError('');setSuccess('');
    try{
      await action(keyed(payload));
      pending.current=null;
      setForm(null);setEditingEntity(null);
      try{
        const result=await action<Overview>({action:'overview'});
        setData(result);
        setSuccess('Registro salvo com histórico e data oficial do HUB.');
      }catch{
        setSuccess('O registro foi salvo. Não foi possível atualizar a lista; pressione Atualizar para consultar o resultado.');
      }
    }catch(err){setError(err instanceof Error?err.message:'Falha ao salvar.');}
    finally{setBusy(false);}
  }
  async function transition(kind:'tie'|'obligation',id:string,version:number,status:string){
    if(busy)return;
    const isFinal=['fulfilled','broken','expired','rejected','forgiven','cancelled'].includes(status);
    if(isFinal&&!window.confirm(
      'Confirmar esta decisão definitiva? O histórico será preservado e a situação não poderá ser revertida automaticamente.'))return;
    const reason=window.prompt('Justificativa do Narrador para esta decisão (mínimo 10 caracteres):');
    if(reason===null)return;
    if(reason.trim().length<10){setError('Informe pelo menos 10 caracteres.');return;}
    setBusy(true);setError('');setSuccess('');
    try{
      await action(keyed({action:kind==='tie'?'transitionTie':'transitionObligation',
        id,status,reason,expectedVersion:version}));
      pending.current=null;
      try{
        setData(await action<Overview>({action:'overview'}));
        setSuccess('Estado atualizado e registrado no histórico.');
      }catch{
        setSuccess('A mudança foi registrada. Pressione Atualizar para consultar o resultado.');
      }
    }catch(err){setError(err instanceof Error?err.message:'Erro ao atualizar.');}
    finally{setBusy(false);}
  }
  async function archiveEntity(record:Entity){
    if(busy||record.kind==='house'||!record.version)return;
    const reason=window.prompt('Motivo para arquivar esta entidade (mínimo 10 caracteres):');
    if(reason===null)return;
    if(reason.trim().length<10){setError('Informe uma justificativa com pelo menos 10 caracteres.');return;}
    if(!window.confirm('Arquivar '+record.name+'? O histórico será preservado, mas a entidade deixará de receber novos vínculos.'))return;
    setBusy(true);setError('');setSuccess('');
    try{
      await action(keyed({action:'archiveEntity',id:record.id,expectedVersion:record.version,reason}));
      pending.current=null;
      setSuccess('Entidade arquivada. Os vínculos históricos foram preservados.');
      try{setData(await action<Overview>({action:'overview'}));}
      catch{setSuccess('Entidade arquivada. Atualize a lista para consultar o resultado.');}
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível arquivar a entidade.');}
    finally{setBusy(false);}
  }
  return <section aria-label="Teia de Relações do Narrador"
    className="mx-auto w-full max-w-[1920px] space-y-5 px-4 py-5 sm:px-6 lg:px-8">
    <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-900/20 bg-[#fffdf8] p-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-900"><DiplomaticSymbol file="04_visoes_perfis/perfil_narrador.svg"/> {readOnly?'Chancelaria · Consulta da Redação':'Chancelaria · Narrador'}</p>
        <h2 className="font-serif text-2xl font-bold text-stone-900">Teia de Relações</h2>
        <p className="text-sm text-stone-600">{readOnly?
          'Registros políticos e compromissos de Cormyr, somente para consulta. Alterações ficam com o Narrador.':
          'Registros políticos e compromissos de Cormyr. Consulta reservada.'}</p>
      </div>
      <button type="button" className={actionClass} disabled={busy} onClick={()=>void load()}>
        <RefreshCw className="mr-2 inline size-4" aria-hidden="true"/>Atualizar
      </button>
    </header>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-7" aria-label="Indicadores diplomáticos">
      {[
        ['Vassalagens documentais',data?data.houses.filter(h=>
          h.parentHouseId&&data.houses.some(p=>p.id===h.parentHouseId)).length:'—'],
        ['Casamentos · vínculos vigentes',data?marriagePairCount:'—'],
        ['Relações carregadas',data?String(data.attitudes.length)+(data.pagination.attitudes.hasMore?'+':''):'—'],
        ['Pactos ativos carregados',data?String(data.ties.filter(t=>t.status==='active').length)+(data.pagination.ties.hasMore?'+':''):'—'],
        ['Obrigações abertas carregadas',data?String(data.obligations.filter(o=>o.status==='open').length)+(data.pagination.obligations.hasMore?'+':''):'—'],
        ['Entidades disponíveis',data?.totals.entities??'—'],
        ['Consequências pendentes carregadas',data?String(data.consequences.filter(c=>c.status==='pending').length)+(data.pagination.consequences.hasMore?'+':''):'—'],
      ].map(([label,value])=><div key={label} className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
        <p className="text-xs text-stone-600">{label}</p>
        <p className="font-mono text-2xl font-bold text-stone-900">{value}</p>
      </div>)}
    </div>
    {error&&<div role="alert" className="rounded border border-red-600/40 bg-red-50 p-3 text-sm text-red-900">{error}</div>}
    {success&&<div role="status" className="rounded border border-green-700/30 bg-green-50 p-3 text-sm text-green-900">{success}</div>}
    {busy&&!data&&<p role="status">Conferindo acesso e carregando registros…</p>}
    {data&&<>
      <DiplomaticNavigation tab={tab} tabs={visibleTabs} onChange={next=>{
        setTab(next);setForm(null);
        if(next==='relacoes'&&polarityFilter==='formal')setPolarityFilter('all');
      }}/>
      <div className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-2"
        style={{display:'flex',flexWrap:'wrap',alignItems:'flex-end',gap:8}}>
        <div style={{display:'grid',gridTemplateColumns:'minmax(0, 1fr) minmax(0, 1.15fr)',gap:8,flex:'0 1 400px',minWidth:0,maxWidth:'100%'}}>
          <div style={{display:'flex',flexDirection:'column',gap:4,minWidth:0}}>
          <label className="text-xs font-semibold" htmlFor="teia-focus-region">Região</label>
          <select id="teia-focus-region" className="rounded-md border border-amber-900/25 bg-white px-2 text-sm text-stone-900"
            style={{width:"100%",minWidth:0,maxWidth:"100%",height:36,minHeight:36,padding:"0 8px",boxSizing:"border-box"}}
            value={focusRegion} onChange={e=>changeFocusRegion(e.target.value)}>
            <option value="">Todas as regiões</option>
            {focusRegions.map(r=><option key={r} value={'region:'+r}>{r}</option>)}
            <option value={FOCUS_GUILDS}>Guildas</option>
            {active.some(e=>focusGroup(e)===FOCUS_OTHER)&&<option value={FOCUS_OTHER}>Outras entidades</option>}
          </select>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:4,minWidth:0}}>
          <label className="text-xs font-semibold" htmlFor="teia-focus">{focusLabel}</label>
          <select id="teia-focus" className="rounded-md border border-amber-900/25 bg-white px-2 text-sm text-stone-900"
            style={{width:"100%",minWidth:0,maxWidth:"100%",height:36,minHeight:36,padding:"0 8px",boxSizing:"border-box"}}
            value={focusOptions.some(e=>keyOf(e)===focus)?focus:''} onChange={e=>selectFocus(e.target.value)}
            disabled={!focusOptions.length}>
            {!focusOptions.some(e=>keyOf(e)===focus)&&<option value="" disabled>{focusOptions.length?'Selecione':'Nenhum registro'}</option>}
            {focusOptions.map(e=><option key={keyOf(e)} value={keyOf(e)}>{e.name}</option>)}
          </select>
          </div>
        </div>
        {!readOnly&&<div style={{display:"flex",flexWrap:"wrap",alignItems:"center",gap:8,minWidth:0,maxWidth:"100%"}}>
        <button type="button" className={compactPrimaryClass} onClick={()=>startForm('relation')}>
          <Plus className="mr-1 inline size-4" aria-hidden="true"/>Nova relação
        </button>
        <button type="button" className={compactActionClass} onClick={()=>startForm('tie')}>Novo pacto</button>
        <button type="button" className={compactActionClass} onClick={()=>startForm('obligation')}>Novo favor</button>
        <button type="button" className={compactActionClass} onClick={()=>startEntityForm()}>Nova entidade</button>
        </div>}
      </div>
      {form&&!readOnly&&<form onSubmit={e=>void submit(e)} className="space-y-3 rounded-lg border-2 border-amber-900/30 bg-[#fffdf8] p-4">
        <h3 className="font-serif text-lg font-bold">
          {form==='relation'?'Registrar disposição política':
            form==='entity'?(editingEntity?'Editar entidade':'Cadastrar entidade'):
            form==='tie'?'Registrar pacto':'Registrar obrigação'}
        </h3>
        {form==='entity'?<div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">Tipo
            <select className={formClass} value={entityKind} disabled={Boolean(editingEntity)}
              onChange={e=>setEntityKind(e.target.value as Ref['kind'])}>
              <option value="npc">NPC ou personalidade</option>
              <option value="merchant">Casa mercantil</option>
              <option value="faction">Facção ou ordem</option>
              <option value="crown_institution">Instituição da Coroa</option>
            </select></label>
          <label className="text-sm">Nome oficial
            <input required className={formClass} value={name} onChange={e=>setName(e.target.value)}/></label>
          <label className="text-sm">Sede ou região
            <input required className={formClass} value={region} onChange={e=>setRegion(e.target.value)}/></label>
          <label className="text-sm">Cargo ou ramo
            <input required className={formClass} value={role} onChange={e=>setRole(e.target.value)}/></label>
        </div>:<div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm">{form==='obligation'?'Devedor':'Origem'}
            <select required className={formClass} value={from} onChange={e=>setFrom(e.target.value)}>
              <option value="">Selecionar…</option>
              {active.map(row=><option key={keyOf(row)} value={keyOf(row)}>{row.name}</option>)}
            </select></label>
          <label className="text-sm">{form==='obligation'?'Credor':'Destino'}
            <select required className={formClass} value={to} onChange={e=>setTo(e.target.value)}>
              <option value="">Selecionar…</option>
              {active.map(row=><option key={keyOf(row)} value={keyOf(row)}>{row.name}</option>)}
            </select></label>
          {form==='relation'?<label className="text-sm sm:col-span-2">Disposição política: {score>0?'+':''}{score} · {relationLabels[score]}
            <input type="range" min="-3" max="3" step="1" className="block w-full"
              value={score} onChange={e=>setScore(Number(e.target.value))}/></label>:
            <>
              <label className="text-sm">{form==='tie'?'Natureza do pacto':'Tipo de obrigação'}
                <select className={formClass} value={form==='tie'?tieType:obligationType}
                  onChange={e=>form==='tie'?setTieType(e.target.value):setObligationType(e.target.value)}>
                  {(form==='tie'?tieTypes.filter(([id])=>id!=='vassalage'&&id!=='political_marriage'):obligationTypes).map(([id,label])=>
                    <option key={id} value={id}>{label}</option>)}
                </select></label>
              {form==='tie'&&<label className="text-sm">Situação inicial
                <select className={formClass} value={tieStatus} onChange={e=>setTieStatus(e.target.value)}>
                  <option value="proposed">Proposto</option><option value="active">Ativo</option>
                </select></label>}
              <label className="text-sm sm:col-span-2">Título do registro
                <input required className={formClass} value={title} onChange={e=>setTitle(e.target.value)}/></label>
              <label className="text-sm sm:col-span-2">
                {form==='tie'?'Fim de vigência no calendário de Harptos (opcional)':'Prazo de cumprimento no calendário de Harptos (opcional)'}
                <input className={formClass} type="text" value={deadline} maxLength={32}
                  onChange={e=>setDeadline(e.target.value)} placeholder="1522-10-21 ou 1524-F-shieldmeet"/>
                <span className="mt-1 block text-xs text-stone-600">
                  Use ano-mês-dia de Harptos (meses 01–12, dias 01–30) ou uma festividade válida.
                  O servidor confirma o calendário oficial antes de registrar.
                </span>
              </label>
            </>}
        </div>}
        {form!=='relation'&&<label className="block text-sm">Descrição e cláusulas (opcional)
          <textarea className={formClass} rows={2} value={details} onChange={e=>setDetails(e.target.value)}/></label>}
        {form!=='entity'&&<label className="block text-sm">Justificativa do Narrador (mínimo 10 caracteres)
          <textarea required minLength={10} className={formClass} rows={2}
            value={why} onChange={e=>setWhy(e.target.value)}/></label>}
        <div className="flex flex-wrap gap-2">
          <button className={primaryClass} type="submit" disabled={busy}>
            {busy?'Salvando…':'Salvar registro'}</button>
          <button className={actionClass} type="button" onClick={()=>setForm(null)}>Cancelar</button>
        </div>
      </form>}
      {tab==='vassalagens'&&<div className="space-y-6">
        <FirebaseVassalageDesk houses={data.houses}
          focusId={selected?.kind==='house'?selected.id:''}
          ties={vassalageTies}
          sheetVassals={signals&&keyOf(signals.focus)===focus?signals.vassals:null}
          sheetCoverage={selected?.kind!=='house'?null:selected.catalogOnly?'catalog_only':
            signals&&keyOf(signals.focus)===focus?signals.vassalCoverage:null}
          sheetBusy={signalsBusy} sheetError={signalsError}
          suzerains={suzerains&&keyOf(suzerains.focus)===focus?suzerains.links:null}
          suzerainBusy={suzerainBusy} suzerainError={suzerainError}
          onReadSuzerains={()=>void readSuzerains()}
          onFocus={id=>selectFocus('house:'+id)}
          onOpenPacts={()=>setTab('pactos')}
          onOpenMap={id=>{selectFocus('house:'+id);setMapMode('hierarchy');setTab('mapa');}}/>
        <FirebaseRelationsHierarchy
          houses={data.houses} focus={selected?.kind==='house'?selected.id:''}
          onFocus={id=>selectFocus('house:'+id)}/>
      </div>}
      {tab==='mapa'&&<div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold">{mapMode==='hierarchy'&&selected?.kind==='house'?'Mapa de vassalagens':marriageMode?'Mapa de casamentos':'Mapa de relações políticas'}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {selected?.kind==='house'&&<><button className={mapMode==='hierarchy'?compactPrimaryClass:compactActionClass} type="button" aria-pressed={mapMode==='hierarchy'} onClick={()=>setMapMode('hierarchy')}>Hierarquia do reino</button>
            <button className={mapMode==='political'?compactPrimaryClass:compactActionClass} type="button" aria-pressed={mapMode==='political'} onClick={()=>{setMapMode('political');setIncludeFormal(true);setPolarityFilter('all');setRelationSearch('');}}>Relações políticas</button>
            <button className={marriageMode?compactPrimaryClass:compactActionClass} type="button" aria-pressed={marriageMode} onClick={()=>{setMapMode('marriages');setRelationSearch('');}}>Casamentos ({houseMarriageTies.length})</button>
            <button className={compactActionClass} type="button" onClick={()=>{selectFocus('house:phelles');setMapMode('hierarchy');}} disabled={!data.houses.some(h=>h.id==='phelles')}>Centralizar Phelles</button></>}
            {(mapMode==='political'||selected?.kind!=='house')&&<><button className={compactActionClass} type="button" onClick={()=>setPolar(s=>!s)}>
              {polar?'Visualização distribuída':'Visualização polarizada'}</button>
            <button className={compactActionClass} type="button" aria-pressed={includeFormal}
              onClick={()=>setIncludeFormal(s=>!s)}>
              {includeFormal?'Ocultar pactos, casamentos e favores':'Mostrar pactos, casamentos e favores'}</button></>}
            {!readOnly&&selected?.kind==='house'&&<button type="button" className={compactActionClass}
              aria-expanded={showSharedPreview}
              onClick={()=>setShowSharedPreview(value=>!value)}>
              {showSharedPreview?'Fechar prévia pública':'Prévia publicada para esta Casa'}
            </button>}
            <button className={compactActionClass} type="button" disabled={!focused||focalBusy||Boolean(focalError)}
              onClick={exportFocusReport} aria-label="Exportar relatório diplomático da entidade selecionada">
              <FileText className="mr-1 inline size-4" aria-hidden="true"/>Exportar relatório</button>
          </div>
        </div>
        {selected?.kind==='house'&&<div className="flex flex-wrap items-center justify-between gap-3
          rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3 text-sm" aria-label="Suserania documental da Casa">
          <p><strong>Hierarquia nobre:</strong>{' '}
            {selected.parentHouseId?
              'Suserano indicado: '+(data.houses.find(h=>h.id===selected.parentHouseId)?.name??'Não localizado'):
              selected.hierarchyKind==='crown'?'Casa da Coroa':
                'Suserano não definido no acervo'}
            {' · '}Natureza: {selected.hierarchyKind??'Não informada'}
            {selected.catalogOnly?' · Casa do catálogo público, sem ficha operacional conciliada':''}
          </p>
          <button type="button" className={actionClass} onClick={()=>setTab('vassalagens')}>
            Conferir vassalagens</button>
        </div>}
        {(mapMode==='political'||selected?.kind!=='house')&&<div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filtros diplomáticos do mapa">
          {([['all','Todos'],['positive','Favoráveis'],['neutral','Neutras'],
            ['negative','Hostis'],['formal','Pactos e Favores']] as const).map(([value,label])=>
            <button key={value} type="button"
              aria-pressed={polarityFilter===value}
              className={polarityFilter===value?primaryClass:actionClass}
              onClick={()=>setPolarityFilter(value)}>{label}</button>)}
          <label className="min-w-[180px] flex-1 text-sm">Buscar vínculo ou Casa
            <input className={formClass} value={relationSearch}
              onChange={e=>setRelationSearch(e.target.value)}
              placeholder="Nome, motivo ou compromisso…"/>
          </label>
        </div>}
        {!readOnly&&showSharedPreview&&selected?.kind==='house'&&
          <FirebaseRelationsNarratorPreview key={selected.id}
            playerName={selected.name}
            houses={[{id:selected.id,name:selected.name}]}
            onReturn={()=>setShowSharedPreview(false)}/>}
        {marriageMode&&<p className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-2 text-sm">
          <strong>{selected?.name} · {houseMarriageTies.length} vínculo(s) matrimonial(is) vigente(s).</strong>{' '}
          Linhas rosas representam casamentos documentados, não alianças políticas. Clique em outra Casa para consultar seus vínculos.
          {!houseMarriageTies.length&&' Nenhuma conexão vigente entre Casas foi documentada para esta Casa.'}
        </p>}
        {marriageMode?<RelationshipMap key="marriages" focus={focus} entities={active}
          attitudes={[]} ties={houseMarriageTies} obligations={[]} onSelect={selectFocus}
          polar={false} includeFormal={true} includeVassalage={false} campaignDate={data.campaignDate}/>:
          mapMode==='hierarchy'&&selected?.kind==='house'?<ExpandableHierarchyMap key={selected.id} rootId={selected.id} entities={data.houses} campaignDate={data.campaignDate}
          crest={(id,x,y,diameter)=><RelationCrest entity={data.houses.find(h=>h.id===id)} x={x} y={y} diameter={diameter}/>}
          onFocus={selectFocus}/>:focalBusy?<p role="status" className="text-sm">Consultando vínculos diplomáticos desta Casa…</p>:
          focalError?<p role="alert" className="text-sm text-red-800">{focalError}</p>:
          focused?<RelationshipMap focus={focus} entities={active}
            attitudes={filteredRelated} ties={mapTies} obligations={filteredObligations}
            onSelect={selectFocus} polar={polar} includeFormal={filteredMapFormal} campaignDate={data.campaignDate}/>:
            <p className="text-sm">Selecione uma entidade para consultar seus vínculos.</p>}
        {selected?.kind==='house'&&<section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3" aria-label="Vínculos matrimoniais documentais">
           <div className="flex flex-wrap items-center justify-between gap-2">
             <h3 className="font-semibold">Casamentos e vínculos familiares</h3>
             <button type="button" className={actionClass} onClick={()=>{setMapMode('marriages');setRelationSearch('');}}>Ver no mapa de casamentos</button>
           </div>
           <p className="text-xs text-stone-600">Auditoria documental das 173 Casas · 1522 CV. Casamentos não implicam aliança, pontuação ou obrigação política. Histórico, divergências e Casas extintas não formam arestas vigentes.</p>
           {!marriageRecords.length?<p className="text-sm">Nenhum vínculo matrimonial entre Casas do catálogo registrado. Isso não significa ausência de casamento.</p>:
             <div className="grid gap-2 md:grid-cols-2">{marriageRecords.map(m=>{
               const other=m.a===selected.id?m.b:m.a;
               const target=entities.find(e=>e.kind==='house'&&e.id===other);
               return <article className="rounded-lg border border-amber-900/20 p-3 text-sm" key={m.a+':'+m.b+':'+m.personA}>
                 <p className="font-semibold">{m.personA} × {m.personB}</p>
                 <p className="text-xs">{m.status==='current'?'Vigente · documental':m.status==='historical'?'Histórico · sem vínculo vigente':'Divergência · a confirmar'}</p>
                 <p className="mt-1 text-xs text-stone-600">{m.note}</p>
                 {target&&!target.archived&&<button type="button" className="mt-2 text-xs font-semibold underline" onClick={()=>selectFocus('house:'+other)}>Consultar Casa {target.name}</button>}
               </article>;
             })}</div>}
           {legacyMarriages.length>0&&<div className="rounded border border-red-900/30 bg-red-50 p-2 text-sm" role="note">
             <p className="font-semibold">Pactos de casamento antigos fora do catálogo — precisam de decisão</p>
             <p className="text-xs text-stone-700">O catálogo documental é a única fonte de casamento entre Casas. Estes pactos da Teia não aparecem no mapa: para mantê-los, registre a união em src/lib/relations/documentary-marriages.ts; senão, encerre o pacto.</p>
             <ul className="mt-1 list-disc pl-5">{legacyMarriages.map(t=><li key={t.id}>
               {titleOf(t.source,entities)} × {titleOf(t.target,entities)} · {t.title} ({t.status})</li>)}</ul>
           </div>}
         </section>}
         {!marriageMode&&focused&&!focalBusy&&!focalError&&<>
        <h3 className="font-semibold">Relações da entidade selecionada</h3>
        {filteredRelated.length===0?<p className="text-sm text-stone-600">
          {related.length===0?'Nenhuma disposição política registrada para esta entidade.':
            'Nenhuma disposição política corresponde aos filtros atuais.'}
          Disposição desconhecida não significa neutralidade.
        </p>:
          <div className="grid gap-2 md:grid-cols-2">
            {filteredRelated.map(a=><div className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3" key={a.id}>
              <p className="text-sm font-medium">{titleOf(a.source,entities)} → {titleOf(a.target,entities)}</p>
              <p className="text-sm" style={{color:relationColor(a.disposition)}}>
                {a.disposition>0?'+':''}{a.disposition} · {relationLabels[a.disposition]}</p>
              <p className="text-xs text-stone-600">{a.reason}</p>
              {!readOnly&&<button className="mt-2 text-xs font-semibold underline" type="button"
                onClick={()=>startForm('relation',a)}>Revisar disposição</button>}
            </div>)}
          </div>}
        {filteredMapFormal&&(filteredTies.length>0||filteredObligations.length>0)&&
          <section className="space-y-2" aria-label="Compromissos vigentes da entidade">
            <h3 className="font-semibold">Pactos e favores vigentes</h3>
            <div className="grid gap-2 md:grid-cols-2">
              {filteredTies.map(t=><article key={t.id}
                className="rounded-lg border border-sky-900/20 bg-[#fffdf8] p-3">
                <p className="text-sm font-semibold text-sky-900">Pacto ativo · {t.title}</p>
                <p className="text-xs">{titleOf(t.source,entities)} → {titleOf(t.target,entities)}</p>
              </article>)}
              {filteredObligations.map(o=><article key={o.id}
                className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
                <p className="text-sm font-semibold text-amber-900">Obrigação aberta · {o.title}</p>
                <p className="text-xs">{titleOf(o.debtor,entities)} deve a {titleOf(o.creditor,entities)}</p>
              </article>)}
            </div>
            <button type="button" className={actionClass} onClick={()=>setTab('pactos')}>
              Consultar todos os compromissos</button>
          </section>}
        </>}
      </div>}
      {tab==='relacoes'&&<div className="space-y-2">
        <h3 className="font-serif text-lg font-bold">Disposições registradas</h3>
        <div className="flex flex-wrap items-end gap-2" role="group" aria-label="Filtros das relações">
          {([['all','Todas'],['positive','Favoráveis'],['neutral','Neutras'],
            ['negative','Hostis']] as const).map(([value,label])=>
            <button type="button" key={value} aria-pressed={polarityFilter===value}
              className={polarityFilter===value?primaryClass:actionClass}
              onClick={()=>setPolarityFilter(value)}>{label}</button>)}
          <label className="min-w-[180px] flex-1 text-sm">Buscar Casa ou justificativa
            <input className={formClass} value={relationSearch}
              onChange={e=>setRelationSearch(e.target.value)}/>
          </label>
        </div>
        <p className="text-xs text-stone-600">
          Exibindo {data.attitudes.length} registro(s). Use “Carregar mais” para percorrer todo o arquivo, sem perder vínculos antigos.
        </p>
        {filteredList.length===0?<p className="text-sm">Nenhuma disposição encontrada entre os registros carregados. Relação ausente não equivale a neutra.</p>:
          filteredList.map(a=><article key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-900/20 p-3">
            <div><p className="font-medium">{titleOf(a.source,entities)} <ArrowRight className="inline size-4"/> {titleOf(a.target,entities)}</p>
              <p className="text-sm">{relationLabels[a.disposition]} · {a.disposition>0?'+':''}{a.disposition} · v{a.version}</p>
              <p className="text-xs text-stone-600">{a.reason}</p></div>
            {!readOnly&&<button className={actionClass} type="button" onClick={()=>startForm('relation',a)}>Editar</button>}
          </article>)}
        {data.pagination.attitudes.hasMore&&<p className="text-xs text-amber-900">Há relações em outras páginas ainda não carregadas; o filtro atual não equivale a uma busca global.</p>}
        {data.pagination.attitudes.hasMore&&<button type="button" className={actionClass}
          disabled={busy||paging!==null} onClick={()=>void loadNextPage('attitudes')}>
          {paging==='attitudes'?'Carregando…':'Carregar mais 100 relações'}</button>}
      </div>}
      {tab==='pactos'&&<div className="space-y-4">
        <section><h3 className="mb-2 font-serif text-lg font-bold"><Handshake className="mr-2 inline size-5"/>Pactos e tratados</h3>
          {data.ties.length===0?<p className="text-sm">Nenhum pacto registrado.</p>:
            data.ties.map(t=><article className="mb-2 rounded-lg border p-3" key={t.id}>
              <p className="font-semibold">{t.title}</p>
              <p className="text-sm">{titleOf(t.source,entities)} → {titleOf(t.target,entities)} · {tieTypes.find(v=>v[0]===t.tieType)?.[1]??t.tieType} · {tieStatusLabel[t.status]??t.status}</p>
              {t.terms&&<p className="text-sm text-stone-600">{t.terms}</p>}
              {t.endDate&&<p className="text-xs text-stone-600">Fim de vigência: {t.endDate} (Harptos)</p>}
              {!readOnly&&(tieChoices[t.status]??[]).length>0&&<div className="mt-2 flex flex-wrap gap-2">
                {(tieChoices[t.status]??[]).map(([status,label])=>
                  <button key={status} className={actionClass} disabled={busy||paging!==null}
                    type="button" onClick={()=>void transition('tie',t.id,t.version,status)}>
                    {label}</button>)}
              </div>}
            </article>)}
          {data.pagination.ties.hasMore&&<button type="button" className={actionClass}
            disabled={busy||paging!==null} onClick={()=>void loadNextPage('ties')}>
            {paging==='ties'?'Carregando…':'Carregar mais 100 pactos'}</button>}
        </section>
        <section><h3 className="mb-2 font-serif text-lg font-bold"><Handshake className="mr-2 inline size-5"/>Favores e obrigações</h3>
          {data.obligations.length===0?<p className="text-sm">Nenhuma obrigação registrada.</p>:
            data.obligations.map(o=><article className="mb-2 rounded-lg border p-3" key={o.id}>
              <p className="font-semibold">{o.title} · {obligationStatusLabel[o.status]??o.status}</p>
              <p className="text-sm">{titleOf(o.debtor,entities)} deve a {titleOf(o.creditor,entities)}</p>
              <p className="text-xs text-stone-600">{o.details}</p>
              {o.dueDate&&<p className="text-xs text-stone-600">Prazo: {o.dueDate} (Harptos)</p>}
              {!readOnly&&(obligationChoices[o.status]??[]).length>0&&<div className="mt-2 flex flex-wrap gap-2">
                {(obligationChoices[o.status]??[]).map(([status,label])=>
                  <button key={status} className={actionClass} disabled={busy||paging!==null}
                    type="button" onClick={()=>void transition('obligation',o.id,o.version,status)}>
                    {label}</button>)}
              </div>}
            </article>)}
          {data.pagination.obligations.hasMore&&<button type="button" className={actionClass}
            disabled={busy||paging!==null} onClick={()=>void loadNextPage('obligations')}>
            {paging==='obligations'?'Carregando…':'Carregar mais 100 obrigações'}</button>}
        </section>
      </div>}
      {tab==='prazos'&&<section className="space-y-3" aria-label="Agenda de prazos diplomáticos">
         <h3 className="font-serif text-lg font-bold"><Clock3 className="mr-2 inline size-5" aria-hidden="true"/>Agenda diplomática</h3>
         <p className="text-sm text-stone-700">Casa ou entidade: <strong>{selected?.name??'Selecione uma entidade'}</strong>
           {' · '}Data oficial do HUB: <strong>{data.campaignDate}</strong> (Harptos, versão {data.calendarVersion}).</p>
         <p className="text-xs text-stone-600">
           Esta agenda consulta todos os compromissos da entidade selecionada, não apenas os primeiros 100 registros.
           Vencimentos são alertas informativos: nenhum pacto expira e nenhuma dívida é cobrada automaticamente.
           O Narrador decide e registra o desfecho em Pactos e Favores.
         </p>
         {focalBusy?<p role="status">Consultando prazos diplomáticos…</p>:
           focalError?<p role="alert" className="text-sm text-red-800">{focalError}</p>:
           !focused?<p role="status">Selecione uma entidade para consultar seus prazos.</p>:
           deadlineAgenda===null?<p role="alert" className="text-sm text-red-800">
             A data oficial ou um prazo registrado não pôde ser interpretado. Nenhum prazo foi ocultado como concluído.
           </p>:
           deadlineAgenda.length===0?<p className="rounded-lg border border-amber-900/20 p-3 text-sm">
             Nenhum prazo definido em pactos ativos ou obrigações em aberto desta entidade.
           </p>:
           <div className="space-y-2">
             <p className="text-xs text-stone-600">{deadlineAgenda.length} compromisso(s) com prazo.</p>
             {deadlineAgenda.map(item=><article key={item.kind+':'+item.id}
               className="rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
               <div className="flex flex-wrap items-center justify-between gap-2">
                 <div>
                   <p className="font-semibold">{item.title}</p>
                   <p className="text-xs text-stone-600">{item.kind==='tie'?'Pacto ativo':'Obrigação em aberto'}
                     {' · '}Prazo: {item.dueDate} (Harptos)</p>
                 </div>
                 <span className={item.state==='overdue'?'text-sm font-bold text-red-800':
                   item.state==='today'?'text-sm font-bold text-amber-900':
                   'text-sm font-semibold text-stone-700'}>
                   {item.state==='overdue'?'Prazo ultrapassado há '+(-item.daysRemaining)+' dia(s)':
                     item.state==='today'?'Vence na data atual':
                     item.state==='soon'?'Vence em '+item.daysRemaining+' dia(s)':
                     'Previsto em '+item.daysRemaining+' dia(s)'}
                 </span>
               </div>
             </article>)}
             <button className={actionClass} type="button" onClick={()=>setTab('pactos')}>
               Consultar Pactos e Favores</button>
           </div>}
       </section>}
       {tab==='sinais'&&!readOnly&&<section className="space-y-4" aria-label="Fontes oficiais consultivas">
         <h3 className="font-serif text-lg font-bold">Espionagem — {selected?.name??'Casa não selecionada'}</h3>
         <p className="text-sm text-stone-700">
           Consulta privada do Narrador. Os registros não criam alianças,
           vassalagem diplomática, efeitos automáticos ou alterações na Espionagem.
         </p>
         {selected?.kind!=='house'?<p className="text-sm text-stone-600">
           Selecione uma Casa oficial para consultar os registros operacionais.
         </p>:selected.catalogOnly?<p className="rounded border border-amber-900/20 p-3 text-sm">
           Esta Casa está no acervo público, mas não possui ficha operacional
           reconciliada na Teia. Consulte Vassalagem para a hierarquia do acervo;
           nenhuma lealdade ou espionagem operacional foi presumida.
         </p>:signalsBusy?<p role="status">Verificando fontes operacionais…</p>:
         signalsError?<p role="alert" className="text-red-800">{signalsError}</p>:
         !signals||keyOf(signals.focus)!==focus?<p role="status">Consulta indisponível.</p>:
         <>
           <p className="rounded border border-amber-900/20 bg-[#fffdf8] p-3 text-sm">
             Vassalos e suseranos das fichas agora são conferidos contra o acervo em{' '}
             <button type="button" className="font-semibold underline" onClick={()=>setTab('vassalagens')}>
               Mesa diplomática → Vassalagem</button>.
           </p>
           <section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
             <h4 className="font-semibold">Espionagem — operações no Atlas</h4>
             {signals.spyCoverage==='disabled'?
               <p className="text-sm">Integração operacional de Espionagem desabilitada.
                 Consulte o módulo original de Espionagem para o acervo.</p>:
               signals.spyCoverage==='not_approved'?
               <p className="text-sm">A consulta operacional ainda não foi aprovada.
                 Nenhum dado de agentes foi carregado.</p>:
               <>
                 <p className="text-xs text-stone-600">
                   Apenas operações adicionais da camada operacional aprovada.
                   Não representa o acervo importado completo de Espionagem.
                 </p>
                 {signals.spyMissions.length===0?
                   <p className="text-sm">Nenhuma operação adicional vinculada a esta Casa no overlay consultado.</p>:
                   <div className="space-y-2">
                     {signals.spyMissions.map(m=><article key={m.id}
                       className="rounded border border-amber-900/20 p-3">
                       <p className="text-sm font-semibold">
                         {m.role==='origin'?'Casa de origem':'Casa investigada'} · {m.status}
                       </p>
                       <p className="text-xs text-stone-600">Operação: {m.missionKind} · ID: {m.id}</p>
                       <p className="text-xs text-stone-600">
                         Origem: {titleOf({kind:'house',id:m.ownerHouseId},entities)}
                         {' → '}Destino: {titleOf({kind:'house',id:m.targetHouseId},entities)}
                       </p>
                     </article>)}
                   </div>}
               </>}
             <p className="text-xs text-stone-600">
               Esta tela não resolve missões, não revela dossiês e não modifica a situação dos espiões.
             </p>
           </section>
           <section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
             <h4 className="font-semibold">Arquivo histórico de Espionagem</h4>
             <p className="text-xs text-stone-600">
               Consulta opcional do acervo importado. Os estados correspondem
               ao momento da importação e podem ter sido alterados no módulo de Espionagem.
               Nenhuma operação histórica é tratada como missão ativa atual.
             </p>
             <button className={actionClass} type="button"
               onClick={()=>void readHistoricalSpies()} disabled={spyArchiveBusy}
               aria-label="Consultar arquivo histórico de espionagem da Casa selecionada">
               {spyArchiveBusy?'Consultando arquivo…':'Consultar arquivo histórico'}
             </button>
             {spyArchiveError&&<p role="alert" className="text-sm text-red-800">{spyArchiveError}</p>}
             {spyArchive&&keyOf(spyArchive.focus)===focus&&(
               spyArchive.missions.length===0?
                 <p className="text-sm">Nenhuma missão desta Casa no acervo importado verificado.
                   Isso não exclui operações posteriores.</p>:
                 <div className="space-y-2">
                   <p className="text-xs text-stone-600">
                     {spyArchive.missions.length} registro(s) histórico(s) para esta Casa.
                   </p>
                   {spyArchive.missions.map(m=><article key={m.id}
                     className="rounded border border-amber-900/20 p-3">
                     <p className="text-sm font-semibold">
                       {m.role==='origin'?'Casa de origem':'Casa investigada'}
                       {' · '}Estado na importação: {m.statusAtImport}
                     </p>
                     <p className="text-xs text-stone-600">
                       {m.missionKind} · Registro: {m.id}
                     </p>
                     <p className="text-xs text-stone-600">
                       Origem: {titleOf({kind:'house',id:m.ownerHouseId},entities)}
                       {' → '}Destino: {titleOf({kind:'house',id:m.targetHouseId},entities)}
                     </p>
                   </article>)}
                 </div>)}
           </section>
           {spyComparison==='conflict'?<p role="alert"
             className="rounded border border-red-700/30 bg-red-50 p-3 text-sm text-red-900">
             Os registros históricos e operacionais não conferem na identidade de uma operação.
             Não é possível conciliá-los nesta tela. Verifique a Espionagem antes de tomar decisões.
           </p>:spyComparison&&<section className="space-y-2 rounded-lg border border-amber-900/20 p-3"
             aria-label="Conciliação consultiva entre fontes de Espionagem">
             <h4 className="font-semibold">Conciliação histórica × operacional</h4>
             <p className="text-xs text-stone-600">
               Comparação de identificadores da mesma operação, sem fundir as duas fontes.
               Um registro sem correspondência não comprova situação atual nem encerramento.
             </p>
             <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
               <p><strong>{spyComparison.changedCount}</strong> alterada(s) desde a importação</p>
               <p><strong>{spyComparison.unchangedCount}</strong> mesmo estado nas duas fontes</p>
               <p><strong>{spyComparison.archivedOnly}</strong> só no arquivo importado</p>
               <p><strong>{spyComparison.operationalOnly}</strong> só na camada operacional</p>
             </div>
             {spyComparison.matched.filter(item=>item.changed).map(item=>
               <p key={item.id} className="border-t border-amber-900/10 pt-2 text-sm">
                 Operação {item.id}: <strong>{item.statusAtImport}</strong>
                 {' → '}<strong>{item.operationalStatus}</strong>
               </p>)}
             <p className="text-xs text-stone-600">
               Leitura de conferência, sem atualizar agentes, dossiês, disposição política ou HUB.
             </p>
           </section>}
         </>}
       </section>}
       {tab==='consequencias'&&!readOnly&&<div className="space-y-3"><FirebaseNarratorConsequences
        entities={active} attitudes={data.attitudes} consequences={data.consequences}
        busy={busy} onMutation={payload=>action(payload)}
        onRefresh={load} />
        {data.pagination.consequences.hasMore&&<button type="button" className={actionClass}
          disabled={busy||paging!==null} onClick={()=>void loadNextPage('consequences')}>
          {paging==='consequences'?'Carregando…':'Carregar mais 100 consequências'}</button>}
      </div>}
      {tab==='entidades'&&<section className="space-y-3">
        <h3 className="font-serif text-lg font-bold">Banco de entidades</h3>
        <div className="flex flex-wrap gap-3">
          <label className="block min-w-[220px] flex-1 text-sm">Pesquisar entre Casas e entidades
            <input value={search} className={formClass}
              onChange={e=>setSearch(e.target.value)} placeholder="Nome da Casa, mercador, facção…"/></label>
          <label className="block min-w-[200px] flex-1 text-sm">Região
            <select className={formClass} value={regionFilter} onChange={e=>setRegionFilter(e.target.value)}>
              <option value="">Todas as regiões</option>
              {regions.map(region=><option key={region} value={region}>{region}</option>)}
            </select>
          </label>
          <label className="block min-w-[200px] flex-1 text-sm">Tipo de entidade
            <select className={formClass} value={entityTypeFilter}
              onChange={e=>setEntityTypeFilter(e.target.value as 'all'|Ref['kind'])}>
              <option value="all">Todos os tipos</option>
              <option value="house">Casa Nobre</option>
              <option value="merchant">Casa Mercantil</option>
              <option value="npc">NPC</option>
              <option value="faction">Facção ou ordem</option>
              <option value="crown_institution">Instituição da Coroa</option>
            </select>
          </label>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map(row=><div key={keyOf(row)}
            className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-900/20 bg-white p-3">
            <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-left hover:underline"
              onClick={()=>{selectFocus(keyOf(row));setTab('mapa');}}>
              <DiplomaticSymbol file={entitySymbol[row.kind]!}/>
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{row.name}</span>
                <span className="block truncate text-xs text-stone-600">{row.region||row.kind}</span></span>
            </button>
            {!readOnly&&row.kind!=='house'&&!row.catalogOnly&&<div className="flex flex-wrap gap-1">
              <button type="button" className={actionClass} disabled={busy}
                aria-label={'Editar entidade '+row.name}
                onClick={()=>startEntityForm(row)}>Editar</button>
              <button type="button" className={actionClass} disabled={busy}
                aria-label={'Arquivar entidade '+row.name}
                onClick={()=>void archiveEntity(row)}>Arquivar</button>
            </div>}
          </div>)}
        </div>
        {filtered.length===250&&<p className="text-xs">Refine a busca para localizar outras entidades.</p>}
      </section>}
      {tab==='divulgacoes'&&!readOnly&&<FirebaseRelationsSharingDesk
        onOpenVassalage={id=>{selectFocus('house:'+id);setTab('vassalagens');}}
        onDraftTie={draft=>{
          // Pre-fills the private form only. The Narrator still reviews,
          // justifies and saves; status starts as "Proposto".
          startForm('tie');
          setFrom('house:'+draft.sourceHouseId);setTo('house:'+draft.targetHouseId);
          setTieType(draft.tieType);setTieStatus('proposed');
          setTitle(draft.title.slice(0,140));setDetails(draft.terms.slice(0,3000));setWhy(draft.reason);
          setTab('pactos');
          window.scrollTo?.({top:0,behavior:'smooth'});
        }}/>}
      {tab==='historico'&&<section className="space-y-2">
        <h3 className="font-serif text-lg font-bold"><History className="mr-2 inline size-5"/>Últimos acontecimentos</h3>
        {data.events.length===0?<p className="text-sm">Nenhum acontecimento registrado.</p>:
          data.events.map(e=><article key={e.id} className="rounded-lg border p-3">
            <p className="text-sm font-semibold">{e.action} · {e.kind}</p>
            <p className="text-xs text-stone-600"><Clock3 className="mr-1 inline size-3"/>
              {e.campaignDate} · {e.at}</p>
            <p className="text-sm">{e.reason}</p>
            <p className="text-xs text-stone-600">Registro: {e.subjectId}</p>
          </article>)}
        {data.pagination.events.hasMore&&<button type="button" className={actionClass}
          disabled={busy||paging!==null} onClick={()=>void loadNextPage('events')}>
          {paging==='events'?'Carregando…':'Carregar mais 100 acontecimentos'}</button>}
      </section>}
    </>}
  </section>;
}
