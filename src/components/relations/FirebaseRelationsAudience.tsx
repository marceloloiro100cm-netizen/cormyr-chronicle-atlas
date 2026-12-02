import {DiplomaticSymbol} from './DiplomaticSymbol';
import {ExportDiplomaticMap} from './ExportDiplomaticMap';
import {useEffect,useMemo,useRef,useState,type FormEvent} from 'react';
import {BookOpen,Handshake,Network,RefreshCw,X} from 'lucide-react';
import {relationsRequest,type AudienceOverview,type DiplomaticBulletin,
  type DiplomaticProposal,type BulletinPage} from './relations-audience-client';
import {FirebaseRelationsIncoming} from './FirebaseRelationsIncoming';
import {FirebaseHouseVassalagePublic} from './FirebaseHouseVassalagePublic';

const typeLabels:Record<string,string>={
  alliance:'Aliança',treaty:'Tratado',trade:'Comércio',truce:'Trégua',
  marriage:'Casamento',vassalage:'Vassalagem',
  announcement:'Comunicado',other:'Outro vínculo',
};
const proposalKinds=[
  ['contact','Contato diplomático'],['alliance','Propor aliança'],
  ['trade','Propor comércio'],['truce','Propor trégua'],
  ['marriage','Propor casamento'],['vassalage','Juramento de vassalagem'],
  ['correction','Corrigir um registro'],['other','Outra proposta'],
] as const;
const inputClass='w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-950';
const buttonClass='rounded-lg border border-amber-900/30 bg-amber-100 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-200 disabled:opacity-50';

function BulletinMap({data,focus,onChoose}:{
  data:AudienceOverview;focus:string;onChoose:(houseId:string)=>void;
}){
  const [page,setPage]=useState(0);
  const svgRef=useRef<SVGSVGElement>(null);
  useEffect(()=>setPage(0),[focus]);
  const connected=data.notices.filter(x=>
    x.sourceHouseId===focus||x.targetHouseId===focus);
  const name=(id:string)=>data.houses.find(h=>h.id===id)?.name??'Casa não identificada';
  // Every published notice is counted. Pagination limits the SVG, not the graph.
  const neighbors=[...new Set(connected.map(row=>row.sourceHouseId===focus?
    row.targetHouseId:row.sourceHouseId).filter((id):id is string=>!!id))]
    .sort((a,b)=>name(a).localeCompare(name(b),'pt-BR'));
  const pageSize=12,totalPages=Math.max(1,Math.ceil(neighbors.length/pageSize));
  const visible=neighbors.slice(page*pageSize,(page+1)*pageSize);
  return <section className="rounded-lg border border-amber-900/20 bg-[#fff8eb] p-3"
    aria-label="Mapa dos vínculos diplomáticos publicados">
    <h3 className="mb-2 font-serif text-lg font-bold">Mapa de relações divulgadas</h3>
    <p className="mb-2 text-xs text-stone-600">
      Apresenta somente comunicados publicados, não disposições secretas.
      Ligações ausentes não significam neutralidade.
      {data.pagination.notices.hasMore&&' Há outras páginas de comunicados que podem ampliar este mapa.'}
    </p>
    <p className="mb-2 text-xs font-semibold text-stone-700" role="status">
      {neighbors.length} {neighbors.length===1?'Casa relacionada':'Casas relacionadas'} nos comunicados carregados
      {neighbors.length>0&&` · exibindo ${page*pageSize+1}–${page*pageSize+visible.length}`}.
    </p>
    <ExportDiplomaticMap svg={svgRef} title={'Teia divulgada · '+name(focus)} caption={data.campaignDate+' · Comunicados autorizados · Página '+(page+1)}/>
    <svg ref={svgRef} viewBox="0 0 720 320" role="img"
      aria-label={'Rede divulgada de '+name(focus)+', com '+visible.length+' Casas nesta página'}
      className="w-full" style={{maxHeight:340}}>
      {visible.map((id,index)=>{
        const angle=(Math.PI*2*index/Math.max(1,visible.length))-Math.PI/2;
        const x=360+245*Math.cos(angle),y=160+112*Math.sin(angle);
        const count=connected.filter(row=>row.sourceHouseId===id||row.targetHouseId===id).length;
        return <g key={id}>
          <line x1={360} y1={160} x2={x} y2={y} stroke="#926e36" strokeWidth={2.5}/>
          <circle cx={x} cy={y} r={26} fill="#f7e5c2" stroke="#78552e" strokeWidth={1.6}/>
          <text x={x} y={y+4} fontSize={12} textAnchor="middle" fill="#422915">✦</text>
          <text x={x} y={y>160?y+41:y-34} fontSize={13}
            textAnchor="middle" fill="#44291a">{name(id).slice(0,22)}</text>
          {count>1&&<text x={(360+x)/2} y={(160+y)/2-7} fontSize={12}
            textAnchor="middle" fill="#5c391d">{count} avisos</text>}
        </g>;
      })}
      <circle cx={360} cy={160} r={36} fill="#54336a" stroke="#a88444" strokeWidth={3}/>
      <text x={360} y={165} fill="white" textAnchor="middle" fontSize={17}>♜</text>
      <text x={360} y={211} fill="#3a2447" textAnchor="middle" fontSize={15}
        fontWeight="bold">{name(focus).slice(0,35)}</text>
    </svg>
    {neighbors.length===0?<p className="text-sm text-stone-600">
      Ainda não há vínculos divulgados para esta Casa nas páginas carregadas.</p>:
      <div className="flex flex-wrap gap-1" aria-label="Lista acessível de Casas relacionadas">
        {visible.map(id=><button className={buttonClass} key={id} type="button"
          onClick={()=>onChoose(id)}>
          {name(id)} ({connected.filter(row=>row.sourceHouseId===id||row.targetHouseId===id).length})
        </button>)}
      </div>}
    {totalPages>1&&<nav className="mt-3 flex items-center gap-3" aria-label="Páginas do mapa">
      <button type="button" className={buttonClass} disabled={page===0}
        onClick={()=>setPage(p=>Math.max(0,p-1))}>Anterior</button>
      <span className="text-sm">Página {page+1} de {totalPages}</span>
      <button type="button" className={buttonClass} disabled={page>=totalPages-1}
        onClick={()=>setPage(p=>Math.min(totalPages-1,p+1))}>Próxima</button>
    </nav>}
  </section>;
}

function SharedContent({role}:{role:'jogador'|'editor'}){
  const [data,setData]=useState<AudienceOverview|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [sending,setSending]=useState(false);
  const [focus,setFocus]=useState('');
  const [search,setSearch]=useState('');
  const [noticeType,setNoticeType]=useState('all');
  const [houseId,setHouseId]=useState('');
  const [targetId,setTargetId]=useState('');
  const [kind,setKind]=useState('contact');
  const [title,setTitle]=useState('');
  const [message,setMessage]=useState('');
  const [notice,setNotice]=useState('');
  const [proposalFilter,setProposalFilter]=useState<'all'|'pending'|'answered'>('all');
  const [showIncoming,setShowIncoming]=useState(false);
  const [view,setView]=useState<'map'|'list'>('map');
  const ticket=useRef<string|null>(null);
  const request=useRef(0);
  async function load(){
    const id=++request.current;setBusy(true);setError('');
    try{
      const next=await relationsRequest<AudienceOverview>({action:'audienceOverview'});
      if(request.current!==id)return;
      if(next.audience!==role)throw Error('Perfil divergente. Reabra a Teia.');
      setData(next);
      setFocus(old=>next.houses.some(h=>h.id===old)?old:
        next.editableHouseIds[0]??next.houses[0]?.id??'');
      setHouseId(old=>next.editableHouseIds.includes(old)?old:next.editableHouseIds[0]??'');
      const firstSource=next.editableHouseIds[0]??'';
      setTargetId(old=>next.houses.some(h=>h.id===old&&h.id!==firstSource&&!h.extinct)
        ?old:next.houses.find(h=>h.id!==firstSource&&!h.extinct)?.id??'');
    }catch(e){if(request.current===id)setError(e instanceof Error?e.message:'Consulta indisponível.');}
    finally{if(request.current===id)setBusy(false);}
  }
  useEffect(()=>{void load();return()=>{request.current++;};},[]);
  async function loadMore(){
    if(!data?.pagination.notices.hasMore||busy)return;
    const cursor=data.pagination.notices.nextCursor;
    if(!cursor)return;
    setBusy(true);setError('');
    try{
      const next=await relationsRequest<BulletinPage>({action:'audiencePage',cursor});
      setData(current=>current?{
        ...current,
        notices:[...current.notices,...next.rows.filter(row=>
          !current.notices.some(existing=>existing.id===row.id))],
        pagination:{...current.pagination,
          notices:{hasMore:next.hasMore,nextCursor:next.nextCursor}},
      }:current);
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível carregar mais.');}
    finally{setBusy(false);}
  }
  async function loadMoreProposals(){
    const cursor=data?.pagination.proposals.nextCursor;
    if(!cursor||busy||!data?.pagination.proposals.hasMore||role!=='jogador')return;
    setBusy(true);setError('');
    try{
      const next=await relationsRequest<{
        rows:DiplomaticProposal[];hasMore:boolean;nextCursor:string|null;
      }>({action:'audienceProposalsPage',cursor});
      setData(current=>current?{
        ...current,
        proposals:[...current.proposals,...next.rows.filter(row=>
          !current.proposals.some(old=>old.id===row.id))],
        pagination:{...current.pagination,proposals:{
          hasMore:next.hasMore,nextCursor:next.nextCursor,
        }},
      }:current);
    }catch(e){setError(e instanceof Error?e.message:'Falha ao carregar propostas.');}
    finally{setBusy(false);}
  }
  async function send(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(role!=='jogador'||sending||!houseId||!targetId||houseId===targetId)return;
    if(!data?.editableHouseIds.includes(houseId)||
      data.houses.some(h=>h.id===targetId&&h.extinct))return;
    const key=ticket.current??crypto.randomUUID();ticket.current=key;
    setSending(true);setNotice('');setError('');
    try{
      await relationsRequest({action:'submitPlayerProposal',houseId,
        targetHouseId:targetId,type:kind,title,message,requestKey:key});
      ticket.current=null;setTitle('');setMessage('');
      setNotice('Sua proposta foi encaminhada ao Narrador. Nenhum tratado foi criado automaticamente.');
      await load();
    }catch(e){setError(e instanceof Error?e.message:'Proposta não enviada.');}
    finally{setSending(false);}
  }
  const houses=data?.houses??[];
  const matches=useMemo(()=>houses.filter(h=>
    (h.name+' '+h.region).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .toLowerCase().includes(search.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())
  ),[houses,search]);
  const shownProposals=data?.proposals.filter(row=>
    proposalFilter==='all'||(proposalFilter==='pending'?row.status==='pending':row.status!=='pending'))??[];
  const filteredNotices=data?.notices.filter(row=>
    (!focus||row.sourceHouseId===focus||row.targetHouseId===focus)&&(noticeType==='all'||row.type===noticeType))??[];
  const name=(id:string|null)=>id?houses.find(h=>h.id===id)?.name??'Casa não identificada':'Reino e região';
  return <div className="space-y-5">
    {error&&<p role="alert" className="rounded border border-red-400 bg-red-50 p-3 text-red-900">{error}</p>}
    {notice&&<p role="status" className="rounded border border-amber-800/30 bg-amber-50 p-3 text-amber-950">{notice}</p>}
    {!data&&busy&&<p role="status">Consultando publicações diplomáticas…</p>}
    {data&&<div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-stone-600">
          {role==='editor'?'Visão pública da Redação · somente leitura':
            'Informações diplomáticas divulgadas às Casas'} · {data.campaignDate}
        </p>
        <button type="button" className={buttonClass} disabled={busy}
          onClick={()=>void load()}><RefreshCw className="mr-1 inline size-4"/>Atualizar</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold">Procurar Casa
          <input className={inputClass} value={search}
            onChange={e=>setSearch(e.target.value)} placeholder="Nome ou região"/>
        </label>
        <label className="text-sm font-semibold">Casa em foco
          <select className={inputClass} value={focus} onChange={e=>setFocus(e.target.value)}>
            <option value="">Todas as Casas</option>
            {focus&&!matches.some(h=>h.id===focus)&&houses.filter(h=>h.id===focus)
              .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
            {matches.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
        </label>
      </div>
      {role==='jogador'&&data.editableHouseIds.length>0&&<div className="flex flex-wrap gap-2">
        <button type="button" className={buttonClass}
          onClick={()=>{setSearch('');setFocus(houseId||data.editableHouseIds[0]||'');}}>
          Acompanhar minha Casa
        </button>
        <button type="button" className={buttonClass}
          onClick={()=>{setSearch('');setFocus('');}}>Ver todas as Casas</button>
      </div>}
      {role==='jogador'&&houseId&&focus===houseId&&<section
        className="rounded border border-amber-900/20 bg-white p-3 text-sm"
        aria-label="Acompanhamento diplomático da minha Casa">
        <h3 className="font-serif text-lg font-bold">Acompanhamento de {name(houseId)}</h3>
        <p>{filteredNotices.length} comunicados relacionados carregados ·
          {' '}{data.proposals.filter(p=>p.houseId===houseId&&p.status==='pending').length} propostas
          minhas em análise nas páginas carregadas.</p>
        {(data.pagination.notices.hasMore||data.pagination.proposals.hasMore)&&
          <p className="text-xs text-stone-600">Há páginas adicionais; estes números não são totais da campanha.</p>}
        <div className="mt-3"><FirebaseHouseVassalagePublic houseId={houseId} onChoose={setFocus}
          onContest={draft=>{
            setKind('correction');setTargetId(draft.targetHouseId);
            setTitle(draft.title.slice(0,140));setMessage(draft.message);ticket.current=null;
            document.getElementById('teia-proposta-jogador')?.scrollIntoView({behavior:'smooth'});
          }}/></div>
      </section>}
      {focus&&!(role==='jogador'&&focus===houseId)&&
        <FirebaseHouseVassalagePublic houseId={focus} onChoose={setFocus}/>}
      <div role="group" aria-label="Visualização diplomática" className="flex gap-2">{(['map','list'] as const).map(mode=><button key={mode} type="button" className={buttonClass} aria-pressed={view===mode} onClick={()=>setView(mode)}>{mode==='map'?'Mapa':'Lista'}</button>)}</div>
      {focus&&view==='map'&&<BulletinMap data={data} focus={focus} onChoose={setFocus}/>}
      <section className="space-y-3" aria-label="Comunicados diplomáticos publicados">
        <h3 className="font-serif text-xl font-bold"><DiplomaticSymbol file="04_visoes_perfis/camada_fato_publico.svg"/> Comunicados oficiais</h3>
        <p className="text-xs text-stone-600">Nenhuma opinião privada, espião, favor,
          obrigação ou rascunho do Narrador é exibido nesta visão.</p>
        {role==='editor'&&<label className="block text-sm font-semibold">Filtrar pautas por vínculo
          <select className={inputClass} value={noticeType} onChange={e=>setNoticeType(e.target.value)}>
            <option value="all">Todos os comunicados</option>
            {Object.entries(typeLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </label>}
        {filteredNotices.length===0?<p className="rounded border p-4 text-sm">
          {data.pagination.notices.hasMore?
            'Nenhum comunicado desta Casa na página carregada. Consulte mais publicações.':
            'Nenhum comunicado publicado para a seleção atual.'}</p>:
          filteredNotices.map((item:DiplomaticBulletin)=><article key={item.id}
            className="space-y-2 rounded-xl border border-amber-900/25 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
              {typeLabels[item.type]??'Comunicado'} · {name(item.sourceHouseId)}
              {item.targetHouseId?' ↔ '+name(item.targetHouseId):''}
            </p>
            <h4 className="font-serif text-lg font-bold">{item.title}</h4>
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{item.summary}</p>
            <p className="text-xs text-stone-500">Publicado em {item.publishedAt}</p>
            {role==='editor'&&<button type="button" className={buttonClass} onClick={async()=>{
              try{await navigator.clipboard.writeText([item.title,item.summary,
                'Fonte: comunicado diplomático '+item.id+' · publicado em '+item.publishedAt].join('\n\n'));
                setNotice('Pauta copiada com a fonte. Cole no rascunho da Folha Sem Selo.');
              }catch{setError('Não foi possível copiar. Selecione o título e o texto do comunicado.');}
            }}>Copiar pauta para a Folha</button>}
          </article>)}
        {data.pagination.notices.hasMore&&<button type="button" className={buttonClass}
          onClick={()=>void loadMore()} disabled={busy}>Carregar mais comunicados</button>}
      </section>
      {role==='jogador'&&houseId&&<div className="space-y-3">
        <button type="button" className={buttonClass} aria-expanded={showIncoming}
          onClick={()=>setShowIncoming(old=>!old)}>
          {showIncoming?'Fechar mensagens mediadas':'Consultar mensagens mediadas para minha Casa'}
        </button>
        {showIncoming&&<FirebaseRelationsIncoming key={houseId} houseId={houseId} houses={houses}/>}
      </div>}
      {role==='jogador'&&<section id="teia-proposta-jogador" className="space-y-3 rounded-xl border border-amber-900/30 bg-[#fff8ea] p-4">
        <h3 className="font-serif text-xl font-bold">Enviar proposta diplomática</h3>
        <p className="text-sm">Sua Casa poderá sugerir um contato, tratado ou acordo.
          A proposta é privada, chega somente ao Narrador e não gera efeitos
          até uma decisão oficial dele.</p>
        {data.editableHouseIds.length===0?<p role="status">
          Nenhuma Casa com permissão de atuação diplomática nesta conta.</p>:
          <form className="grid gap-3" onSubmit={e=>void send(e)}>
            <label className="text-sm font-semibold">Sua Casa
              <select className={inputClass} value={houseId}
                onChange={e=>{setHouseId(e.target.value);
                  if(targetId===e.target.value)setTargetId(houses.find(h=>
                    h.id!==e.target.value&&!h.extinct)?.id??'');
                  ticket.current=null;}}>
                {houses.filter(h=>data.editableHouseIds.includes(h.id))
                  .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Casa de destino
              <select className={inputClass} value={targetId}
                onChange={e=>{setTargetId(e.target.value);ticket.current=null;}}>
                {houses.filter(h=>h.id!==houseId&&!h.extinct)
                  .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Tipo de proposta
              <select className={inputClass} value={kind}
                onChange={e=>{setKind(e.target.value);ticket.current=null;}}>
                {proposalKinds.map(([id,label])=><option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Assunto
              <input required minLength={4} maxLength={140} className={inputClass}
                value={title} onChange={e=>{setTitle(e.target.value);ticket.current=null;}}/>
            </label>
            <label className="text-sm font-semibold">Mensagem ao Narrador
              <textarea required minLength={20} maxLength={1800} rows={4}
                className={inputClass} value={message}
                onChange={e=>{setMessage(e.target.value);ticket.current=null;}}/>
            </label>
            <button type="submit" className={buttonClass}
              disabled={sending||houseId===targetId}>
              <Handshake className="mr-1 inline size-4"/>{sending?'Enviando…':'Enviar ao Narrador'}
            </button>
          </form>}
        <h4 className="font-semibold">Minhas propostas</h4>
        <div role="group" aria-label="Filtrar minhas propostas" className="flex flex-wrap gap-2">
          {([['all','Todas'],['pending','Em análise'],['answered','Respondidas']] as const)
            .map(([value,label])=><button key={value} className={buttonClass} type="button"
              aria-pressed={proposalFilter===value} onClick={()=>setProposalFilter(value)}>
              {label}</button>)}
        </div>
        <p className="text-xs text-stone-600">Histórico pessoal das páginas carregadas.
          Respostas são privadas e não notificam automaticamente outra Casa.</p>
        {shownProposals.length===0?<p className="text-sm">Nenhuma proposta nesta seleção.</p>:
          shownProposals.map(p=><article key={p.id} className="rounded border bg-white p-3 text-sm">
            <p className="font-bold">{p.title} · {p.status==='pending'?'Em análise':
              p.status==='acknowledged'?'Analisada':'Recusada'}</p>
            <p>{name(p.houseId)} → {name(p.targetHouseId)}</p>
            <p className="text-xs text-stone-600">Enviada em {p.createdAt}
              {p.reviewedCampaignDate?' · Respondida em '+p.reviewedCampaignDate:
                p.reviewedAt?' · Respondida em '+p.reviewedAt:''}</p>
            {p.reply&&<p className="mt-1 text-stone-700">Resposta do Narrador: {p.reply}</p>}
          </article>)}
        {data.pagination.proposals.hasMore&&<button type="button" className={buttonClass}
          disabled={busy} onClick={()=>void loadMoreProposals()}>
          {busy?'Consultando…':'Carregar mais propostas'}
        </button>}
      </section>}
    </div>}
  </div>;
}

/**
 * Conteúdo integrado ao Conselho Firebase: a API continua impondo o escopo
 * efetivo do Jogador; montar esta aba nunca concede acesso de Narrador.
 */
export function FirebaseRelationsAudiencePanel(){
  return <section className="space-y-4 rounded-xl border border-amber-900/20 bg-[#f8f2e7] p-3 text-stone-900 sm:p-5"
    aria-label="Relações Diplomáticas da Casa">
    <header className="border-b border-amber-900/20 pb-3">
      <h2 className="font-serif text-2xl font-bold">Relações Diplomáticas</h2>
      <p className="text-sm text-stone-700">
        Comunicados divulgados e suas propostas privadas ao Narrador.
        Outras relações e segredos da Chancelaria não são mostrados.
      </p>
    </header>
    <SharedContent role="jogador"/>
  </section>;
}

export function FirebaseRelationsAudienceLauncher({profile}:{
  profile:'jogador'|'editor';
}){
  const [open,setOpen]=useState(false);
  useEffect(()=>{
    if(!open)return;
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setOpen(false);};
    window.addEventListener('keydown',escape);
    return()=>window.removeEventListener('keydown',escape);
  },[open]);
  return <>
    <button type="button"
      className="fixed bottom-24 right-4 z-[90] flex items-center gap-2 rounded-xl sm:bottom-6 sm:right-6 border-2 border-amber-400 bg-[#3f2554] px-4 py-3 text-sm font-bold text-white shadow-xl"
      aria-label="Abrir Teia de Relações" onClick={()=>setOpen(true)}>
      <Network className="size-5"/> Teia de Relações
    </button>
    {open&&<div className="fixed inset-0 z-[150] flex flex-col bg-[#f8f2e7] text-stone-900"
      role="dialog" aria-modal="true" aria-label="Teia de Relações compartilhada">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-amber-600 bg-[#45275e] p-3 text-white sm:px-6">
        <div className="flex items-center gap-2"><BookOpen className="size-5"/>
          <h2 className="font-serif text-lg font-bold">Teia de Relações</h2>
          <span className="hidden text-xs opacity-80 sm:inline">
            {profile==='editor'?'Visão da Redação':'Diplomacia das Casas'}</span>
        </div>
        <button type="button" className="rounded-lg border border-white/40 px-3 py-2"
          aria-label="Fechar Teia de Relações" onClick={()=>setOpen(false)}>
          <X className="inline size-4"/> Fechar
        </button>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto px-3 py-5 sm:px-6">
        <div className="mx-auto max-w-6xl"><SharedContent role={profile}/></div>
      </main>
    </div>}
  </>;
}
