import {useEffect,useRef,useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {Button} from '@/components/ui/button';
import {CampaignDatePicker} from './date-picker';
import {CampaignCalendar,type CalendarState} from './calendar';
import {campaignTimeView,useCampaignTime} from '@/lib/calendar/campaign-time';
import {useCampaignCalendarRealtime} from './realtime';
import {NarratorCharacterAges} from './narrator-character-ages';
import {TemporalConsumerHub} from './temporal-consumer-hub';
import {validateAgeDashboard} from '@/lib/calendar/character-ages';
import {monthFromHarptosDate,validateHouseTimeImpact} from '@/lib/calendar/house-time-impact';
import {dateKey,formatDate,parseDate} from '@/lib/calendar/harptos';
import {calendarPublicationError} from '@/lib/calendar/publication';
import {campaignTimeRpcArguments,matchesPublishedTime,validateCampaignTimePreview,type CampaignTimeMode,type CampaignTimePreview} from '@/lib/calendar/temporal-publication';
import {temporalQueryKeysForInvalidation} from '@/lib/calendar/time-connections';
import {requireFreshNarratorAccess} from '@/lib/auth/campaign-access-scope';
import {isNarratorAccessRevoked,purgeRevokedNarratorCache} from '@/lib/auth/narrator-revocation';

function calendarErrorMessage(error:unknown):string{
 if(error&&typeof error==='object'&&'message' in error)return String(error.message);
 return error instanceof Error?error.message:'Não foi possível concluir a operação.';
}

type DraftEvent={
 id:string;date:string;title:string;description:string;deleted:boolean;
 version:number;published:boolean;
};

export function NarratorCalendar(){
 const qc=useQueryClient();
 const calendar=useCampaignTime();
 const realtime=useCampaignCalendarRealtime();
 const drafts=useQuery({queryKey:['campaign-schedule-drafts'],queryFn:async()=>{
  const {data,error}=await workspaceDb.rpc('get_campaign_schedule_drafts');
  if(error)throw error;
  return data as unknown as DraftEvent[];
 },refetchInterval:30000});
 const [date,setDate]=useState(''),[mode,setMode]=useState<CampaignTimeMode>('advance'),[count,setCount]=useState(1);
 const [reason,setReason]=useState(''),[allowBackdate,setAllowBackdate]=useState(false);
 const reasonInputRef=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{
  const field=reasonInputRef.current;
  if(!field)return;
  field.style.height='42px';
  field.style.height=Math.max(42,Math.min(field.scrollHeight,180))+'px';
  field.style.overflowY=field.scrollHeight>180?'auto':'hidden';
 },[reason]);
 const [expectedVersion,setExpectedVersion]=useState<number|null>(null);
 const retry=useRef<{payload:string;key:string}|null>(null);
 const [editId,setEditId]=useState<string|null>(null),[editVersion,setEditVersion]=useState<number|null>(null);
 const [eventDate,setEventDate]=useState(''),[title,setTitle]=useState(''),[description,setDescription]=useState('');
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[saveError,setSaveError]=useState(false);
 const [accessRevoked,setAccessRevoked]=useState(false);
 const editedRef=useRef(false),baseVersionRef=useRef<number|null>(null);
 const eventDateEditedRef=useRef(false);
 const [needsVersionRefresh,setNeedsVersionRefresh]=useState(false);
 const preview=useQuery({
  queryKey:['campaign-time-preview',expectedVersion,mode,date,count,allowBackdate],
  enabled:expectedVersion!==null&&!needsVersionRefresh&&(mode!=='set'||Boolean(parseDate(date))),
  queryFn:async()=>{
   const version=expectedVersion!;
   const {data,error}=await workspaceDb.rpc('preview_campaign_time_change',{
    p_version:version,p_mode:mode,p_date:(mode==='set'?date:null) as unknown as string,
    p_count:mode==='advance'?count:0,p_allow_backdate:mode==='set'&&allowBackdate,
   });
   if(error)throw error;
   return validateCampaignTimePreview(data,version,mode);
  },
 });
 const projectedYear=preview.data?parseDate(preview.data.to)?.year:undefined;
 const houseImpact=useQuery({
  queryKey:['house-time-impact',expectedVersion,preview.data?.to],
  enabled:expectedVersion!==null&&Boolean(preview.data&&preview.data.month_delta>0),
  queryFn:async()=>{
   const target=preview.data!.to;
   const day=parseDate(target);
   if(!day)throw new Error('Data de impacto das Casas inválida.');
   const {data,error}=await workspaceDb.rpc('preview_house_time_impacts',{
    p_version:expectedVersion!,p_target_date:target,
   });
   if(error)throw error;
   return validateHouseTimeImpact(data,expectedVersion!,monthFromHarptosDate(day));
  },
 });
 const annualChange=calendar.data!==undefined&&projectedYear!==undefined&&projectedYear!==calendar.data.year;
 const ageImpact=useQuery({
  queryKey:['character-age-impact',calendar.data?.year,projectedYear,calendar.data?.version],
  enabled:Boolean(annualChange),
  queryFn:async()=>{
   const from=calendar.data!.year,to=projectedYear!;
   const {data,error}=await workspaceDb.rpc('get_character_age_dashboard',{
    p_year:from,p_target_year:to,p_limit:2000,
   });
   if(error)throw error;
   return validateAgeDashboard(data,from,to);
  },
 });
 const annualChangeNeedsPreview=Boolean(annualChange)&&(!ageImpact.data||ageImpact.isFetching);
 const history=useQuery({queryKey:['campaign-time-history'],queryFn:async()=>{
  const {data,error}=await workspaceDb.rpc('get_campaign_time_history',{p_limit:15});
  if(error)throw error;
  return data as unknown as {id:string;from:string;to:string;mode:string;reason:string;created_at:string}[];
 },refetchInterval:30000});
 useEffect(()=>{
  if(!calendar.data)return;
  // Polling must not silently replace a date/round edited by the Narrador.
  if(editedRef.current)return;
  const current=dateKey(calendar.data);
  baseVersionRef.current=calendar.data.version;
  setDate(current);
  setExpectedVersion(calendar.data.version);
  setEventDate(previous=>eventDateEditedRef.current?previous:current);
 },[calendar.data?.version]);
 const reset=()=>{setEditId(null);setEditVersion(null);eventDateEditedRef.current=false;setEventDate(date);setTitle('');setDescription('');};
 useEffect(()=>{if(date&&!eventDateEditedRef.current&&!editId)setEventDate(date);},[date,editId]);
 async function saveEvent(deleted=false,override?:DraftEvent){
  if(busy)return;
  setBusy(true);setMessage('');
  try{
   const payload=override
    ?{id:override.id,version:override.version,date:override.date,title:override.title,description:override.description,deleted}
    :{id:editId,version:editVersion,date:eventDate,title,description,deleted};
   await requireFreshNarratorAccess();
   const {error}=await workspaceDb.rpc('save_campaign_schedule_event',{p_payload:payload});
   if(error)throw error;
   await qc.invalidateQueries({queryKey:['campaign-schedule-drafts']});
   setMessage(deleted?'Exclusão marcada. Publique o calendário para aplicá-la a todos os jogadores.':'Evento salvo como rascunho. Publique para torná-lo visível nas fichas.');
   reset();
  }catch(err){if(isNarratorAccessRevoked(err)){purgeRevokedNarratorCache(qc);setAccessRevoked(true);}setMessage(calendarErrorMessage(err));}
  finally{setBusy(false);}
 }
 async function publish(){
  if(!calendar.data||busy||expectedVersion===null)return;
  if(mode==='set'&&!parseDate(date)){setSaveError(true);setMessage('Selecione uma data válida.');return;}
  if(mode==='advance'&&(!Number.isInteger(count)||count<1||count>120)){setSaveError(true);setMessage('Informe entre uma e 120 désdias.');return;}
  if(needsVersionRefresh){setSaveError(true);setMessage('Atualize a versão do calendário antes de tentar novamente.');return;}
  const planned=preview.data as CampaignTimePreview|undefined;
  if(!planned||preview.isError||planned.version!==expectedVersion){setSaveError(true);setMessage('Prévia oficial indisponível ou desatualizada. Não foi possível confirmar.');return;}
  if(planned.backdated&&(!allowBackdate||reason.trim().length<10)){
   setSaveError(true);setMessage('Retrocesso exige autorização expressa e justificativa de pelo menos dez caracteres.');return;
  }
  const params={mode,date:mode==='set'?date:null,count:mode==='advance'?count:0,expectedVersion,reason:reason.trim(),allowBackdate:mode==='set'&&allowBackdate};
  const signature=JSON.stringify(params);
  const annual=ageImpact.data;
  const impact=houseImpact.data;
  if(planned.month_delta>0&&(!impact||houseImpact.isFetching||impact.invalid>0)){
   setSaveError(true);setMessage('Prévia de posses indisponível, em atualização ou com Casas inválidas. Verifique as fichas antes de publicar o mês.');return;
  }
  if(parseDate(planned.to)?.year!==calendar.data.year&&(!annual||ageImpact.isFetching)){
   setSaveError(true);setMessage('Prévia de envelhecimento do servidor ainda indisponível. Consulte a lista antes de publicar o ano.');return;
  }
  const confirmText='Confirmar '+planned.from+' → '+planned.to+' ('+planned.month_delta+
   ' mês(es), '+planned.crossed_years.length+' virada(s) de ano, '+planned.crossed_festivals.length+
   ' festival(is))? '+planned.house_sheets_to_check+
   ' ficha(s) de Casa serão conferidas no avanço. '+(impact?'Casas a processar: '+impact.eligible+'; obras candidatas: '+impact.project_candidates+'. ':'')+(annual?'Nobres com idade alterada: '+annual.totals.aged_nobles+'; pendências: '+annual.totals.pending+'. ':'')+'Missivas não avançarão automaticamente.';
  if(!window.confirm(confirmText))return;
  if(retry.current?.payload!==signature)retry.current={payload:signature,key:crypto.randomUUID()};
  const key=retry.current.key;
  setBusy(true);setSaveError(false);setMessage('Publicando mudança temporal em uma transação…');
  try{
   await requireFreshNarratorAccess();
   const args=campaignTimeRpcArguments(mode,date,count,expectedVersion,key,reason.trim(),allowBackdate);
   const {data:snapshot,error}=await workspaceDb.rpc('publish_campaign_time_change',args as typeof args & {p_date:string});
   if(error)throw error;
   const saved=snapshot as unknown as CalendarState|null;
   if(!matchesPublishedTime(saved,planned,expectedVersion))throw new Error('O banco não retornou a data e versão esperadas; confirme o estado no servidor antes de tentar novamente.');
   retry.current=null;editedRef.current=false;
   baseVersionRef.current=saved!.version;
   setExpectedVersion(saved!.version);
   setDate(dateKey(saved!));setNeedsVersionRefresh(false);setAllowBackdate(false);
   qc.setQueryData(['campaign-calendar'],saved);
   // Narrator, Realtime and polling share one canonical invalidation matrix.
   // In particular, correspondence and character registries stay fresh.
   const invalidations=[...temporalQueryKeysForInvalidation(),['campaign-time-preview']];
   const results=await Promise.allSettled(invalidations.map(queryKey=>
    qc.invalidateQueries({queryKey})
   ));
   const delayed=results.some(r=>r.status==='rejected');
   setMessage('Calendário gravado e confirmado: '+formatDate(dateKey(saved!))+
    '. Versão '+saved!.version+'.'+(delayed?' Algumas consultas precisam ser atualizadas.':''));
  }catch(err){
   if(isNarratorAccessRevoked(err)){purgeRevokedNarratorCache(qc);setAccessRevoked(true);}
   const errorMessage=calendarPublicationError(err);
   setNeedsVersionRefresh(/outra sessão|Calendário alterado|conflito/i.test(errorMessage));
   setSaveError(true);setMessage(errorMessage);
   const code=err&&typeof err==='object'&&'code' in err?String(err.code):'unknown';
   console.warn('[Cormyr temporal publish]',{code,mode,version:expectedVersion});
  }finally{setBusy(false);}
 }
 async function reloadVersion(){
  if(busy)return;
  const result=await calendar.refetch();
  if(result.error||!result.data){setSaveError(true);setMessage('Não foi possível buscar a versão atual. Verifique sua conexão.');return;}
  baseVersionRef.current=result.data.version;
  setExpectedVersion(result.data.version);
  setNeedsVersionRefresh(false);setSaveError(false);
  void qc.invalidateQueries({queryKey:['campaign-time-preview']});
  setMessage('Versão atualizada. Sua seleção foi preservada; confira a nova prévia antes de publicar.');
 }
 if(calendar.isPending||drafts.isPending)return <p role="status">Carregando calendário do Narrador…</p>;
 if(accessRevoked)return <section role="alert">Permissão de Narrador revogada. Os dados privados foram ocultados. Atualize suas autorizações para continuar.</section>;
 if(calendar.error||drafts.error||!calendar.data)return <p role="alert">Não foi possível carregar o calendário. {calendar.error?.message??drafts.error?.message} <Button type="button" onClick={()=>{calendar.refetch();drafts.refetch();}}>Tentar novamente</Button></p>;
 const clock=campaignTimeView(calendar.data);
 const isStale=expectedVersion!==null&&expectedVersion!==calendar.data.version;
 const seasonNames={winter:'Inverno',spring:'Primavera',summer:'Verão',autumn:'Outono'} as const;
 return <section className="narrator-calendar" aria-label="Central Temporal do Narrador">
  <div className="campaign-heading"><div><p className="campaign-eyebrow">NARRADOR · HUB TEMPORAL</p><h2>Calendário da campanha</h2></div></div>
  <div className="temporal-hub-dashboard" role="region" aria-label="Resumo temporal oficial">
   <div><span>Data oficial</span><strong>{clock.label}</strong></div>
   <div><span>Período atual</span><strong>{clock.desdia===null?'Festival intercalar':clock.desdia+'ª désdia'}</strong></div>
   <div><span>Estação</span><strong>{seasonNames[clock.season]}</strong></div>
   <div><span>Estado do relógio</span><strong>{realtime==='live'?'Tempo real conectado':realtime==='fallback'?'Atualização automática (15 s)':'Conectando…'}</strong><small>Versão {clock.version}</small></div>
  </div>
  <nav className="temporal-hub-navigation" aria-label="Seções do Hub Temporal">
   <a href="#temporal-comando">Comando e prévia</a>
   <a href="#temporal-eventos">Eventos oficiais</a>
   <a href="#temporal-posses">Posses e projetos</a>
   <a href="#temporal-conexoes">Conexões temporais</a>
   <a href="#temporal-idades">Idades anuais</a>
   <a href="#temporal-historico">Histórico</a>
   <a href="#temporal-jogadores">Visão dos jogadores</a>
  </nav>
  {isStale&&<p role="alert" className="temporal-hub-stale">O calendário foi alterado em outra sessão. Recarregue a versão antes de confirmar qualquer operação.</p>}
  <p>O calendário oficial é a referência de todas as Casas. Escolha avançar désdias, corrigir a data ou publicar apenas eventos. A numeração das missivas permanece independente do relógio.</p>
  <div className="narrator-calendar-panel" id="temporal-comando">
   <h3>Comando central de tempo</h3>
   <div className="narrator-calendar-settings">
    <label>Ação temporal
     <select value={mode} aria-label="Ação temporal" onChange={e=>{setMode(e.target.value as CampaignTimeMode);setMessage('');}}>
      <option value="advance">Avançar désdias (10 dias ordinários)</option>
      <option value="set">Corrigir / escolher data de Harptos</option>
      <option value="publish">Publicar eventos sem alterar o dia</option>
     </select>
    </label>
    {mode==='advance'&&<label>Quantidade de désdias
     <input type="number" aria-label="Quantidade de désdias" min={1} max={120} value={count} onChange={e=>setCount(Number(e.target.value))}/>
    </label>}
    {mode==='set'&&<CampaignDatePicker value={date} updateOnNavigation onChange={next=>{editedRef.current=true;setDate(next);setMessage('');}}/>}
    {mode==='set'&&<label className="narrator-calendar-check"><input type="checkbox" checked={allowBackdate} onChange={e=>setAllowBackdate(e.target.checked)}/>Autorizar retrocesso histórico (não reverte obras ou ações já concluídas)</label>}
   </div>
   <div className="narrator-calendar-justification-row">
    <label className="narrator-calendar-reason-label">
     Justificativa administrativa (obrigatória no retrocesso)
     <textarea className="narrator-calendar-reason-input"
      aria-label="Justificativa temporal" rows={1}
      maxLength={500} value={reason} ref={reasonInputRef}
      onChange={e=>setReason(e.target.value)}/>
    </label>
    <Button type="button" className="narrator-calendar-publish-button" disabled={busy||isStale||needsVersionRefresh||!preview.data||preview.isFetching||annualChangeNeedsPreview||(preview.data.month_delta>0&&(!houseImpact.data||houseImpact.isFetching||houseImpact.data.invalid>0))||(preview.data.backdated&&(!allowBackdate||reason.trim().length<10))} onClick={()=>void publish()}>{busy?'Publicando…':mode==='advance'?'Confirmar avanço de désdia':mode==='set'?'Confirmar data oficial':'Publicar eventos'}</Button>
   </div>
   <p className="narrator-calendar-selection">Data oficial: <strong>{formatDate(dateKey(calendar.data))}</strong> · Versão <strong>{calendar.data.version}</strong>. Semana legada de missivas: <strong>{calendar.data.published_week??'não informada'}</strong> (não avança o Reino).</p>
   <div role="status" aria-live="polite" className="house-caption">
    {preview.isPending||preview.isFetching?'Calculando prévia no servidor…':preview.error?'Prévia indisponível: '+calendarErrorMessage(preview.error):preview.data?<>
     <strong>Prévia:</strong> {formatDate(preview.data.from)} → <strong>{formatDate(preview.data.to)}</strong> · {preview.data.ordinary_days} dias ordinários · {preview.data.calendar_days} dias cronológicos · {preview.data.month_delta} mês(es) · {preview.data.crossed_years.length} virada(s) de ano · {preview.data.crossed_festivals.length} festival(is).
     {preview.data.crossed_festivals.length>0&&<p>Festivais: {preview.data.crossed_festivals.map(formatDate).join(' · ')}</p>}
     {preview.data.month_delta>0&&<p>{preview.data.house_sheets_to_check} ficha(s) serão conferidas para processamento mensal na transação.</p>}
     {preview.data.month_delta>0&&(houseImpact.isPending||houseImpact.isFetching)&&<p role="status">Conferindo posses e obras no servidor…</p>}
     {preview.data.month_delta>0&&houseImpact.error&&<p role="alert">Não foi possível conferir as posses. A publicação do mês ficará bloqueada.</p>}
     {preview.data.month_delta>0&&houseImpact.data&&<p><strong>Posses:</strong> {houseImpact.data.eligible} Casa(s) serão processadas, {houseImpact.data.project_candidates} obra(s) candidata(s) a conclusão; {houseImpact.data.drafts} rascunho(s), {houseImpact.data.ahead} adiantada(s), {houseImpact.data.invalid} registro(s) inválido(s).</p>}
     {preview.data.backdated&&<p role="alert" className="house-warning">Retrocesso histórico: registros e obras concluídas não serão desfeitos. Exige autorização e justificativa.</p>}
     {ageImpact.data&&<p><strong>Prévia anual:</strong> {ageImpact.data.totals.aged_nobles} nobre(s) muda(m) de idade; {ageImpact.data.totals.pending} registro(s) exigem revisão, sem bloquear o relógio.</p>}
     {ageImpact.error&&<p role="alert">Impacto etário indisponível: não publique uma virada de ano até conferir a prévia do Narrador.</p>}
    </>:null}
   </div>
   <p className="text-sm text-muted-foreground">A publicação é atômica, versionada e protegida por chave de operação. Abrir uma rodada de missivas não altera a data. Viradas anuais já atualizam as projeções etárias; o Lote 10 emite notificações sem executar efeitos automáticos não definidos.</p>
  </div>
  <section id="temporal-posses" className="narrator-calendar-panel" aria-label="Processamento temporal de posses e obras">
   <h3>Posses, construções e projetos</h3>
   <p>O Reino define o mês absoluto. Apenas Casas ativas e elegíveis recebem uma atualização; uma Casa atrasada alcança o mês de destino, e uma Casa já processada não recebe a mesma obra novamente.</p>
   <p>Construções com prazo vencido são conferidas em conjunto com seus pré-requisitos. Uma obra dependente não fica ativa sem a posse de suporte. Sorte, rendimentos, despesas e ações mensais não são geradas automaticamente sem regras próprias.</p>
   {houseImpact.data?<details><summary>Inspecionar situação das Casas ({houseImpact.data.total})</summary>
     {houseImpact.data.houses.map(h=><p key={h.house_id}>
      <strong>{h.house_id}</strong> · {h.status==='advance'?'Processamento previsto':h.status==='draft'?'Rascunho preservado':h.status==='ahead'?'Casa adiantada':h.status==='invalid'?'Ficha inválida — revisar':'Nenhuma atualização necessária'}
      {h.month!==null?' · mês registrado '+h.month:''} · {h.project_candidates} projeto(s) candidato(s)
     </p>)}
    </details>:<p className="house-caption">Selecione um avanço de mês para consultar o impacto exato em todas as Casas.</p>}
  </section>
  <TemporalConsumerHub/>
  <NarratorCharacterAges targetYear={annualChange?projectedYear:undefined}/>
  <div className="narrator-calendar-panel" id="temporal-eventos">
   <h3>{editId?'Editar evento':'Criar evento em uma data'}</h3>
   <form className="campaign-form narrator-event-form" onSubmit={e=>{e.preventDefault();void saveEvent();}}>
    <CampaignDatePicker value={eventDate} onChange={next=>{eventDateEditedRef.current=true;setEventDate(next);}}/>
    <label>Título do evento<input required maxLength={180} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Ex.: Convocação da corte"/></label>
    <label>Descrição<textarea maxLength={4000} rows={3} value={description} onChange={e=>setDescription(e.target.value)}/></label>
    <div className="campaign-actions"><Button disabled={busy||!eventDate||!title.trim()}>{busy?'Salvando…':'Salvar rascunho do evento'}</Button>
     {editId&&<Button type="button" variant="outline" onClick={reset}>Cancelar edição</Button>}
    </div>
   </form>
   <h4>Eventos cadastrados</h4>
   {drafts.data?.length===0&&<p>Nenhum evento criado ainda.</p>}
   <div className="narrator-calendar-event-list">
    {drafts.data?.map(event=><article key={event.id} className="narrator-calendar-event">
     <div><strong>{event.title}</strong><span>{formatDate(event.date)} · {event.deleted?'Exclusão pendente':event.published?'Publicado ou com alterações pendentes':'Rascunho'}</span>
      {event.description&&<p>{event.description}</p>}
     </div>
     <div className="campaign-actions">
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>{
       eventDateEditedRef.current=true;setEditId(event.id);setEditVersion(event.version);setEventDate(event.date);setTitle(event.title);setDescription(event.description);
      }}>Editar</Button>
      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={()=>{
       if(event.deleted){void saveEvent(false,event);return;}
       if(window.confirm('Marcar este evento para exclusão na próxima publicação?'))void saveEvent(true,event);
      }}>{event.deleted?'Restaurar':'Excluir'}</Button>
     </div>
    </article>)}
   </div>
  </div>

  <p role={saveError?'alert':'status'}>{message}</p>
  {(needsVersionRefresh||isStale)&&<Button type="button" variant="outline" disabled={busy} onClick={()=>void reloadVersion()}>Atualizar versão sem perder data selecionada</Button>}
  <p className="text-xs text-muted-foreground">Hub Temporal · Lote 4 · Versão do registro: {calendar.data.version}</p>
  <details id="temporal-historico" open><summary>Histórico de mudanças temporais</summary>{history.error&&<p role="alert">Histórico indisponível.</p>}{history.data?.length===0&&<p>Nenhum avanço registrado pelo Hub.</p>}{history.data?.map(entry=><p key={entry.id}>{formatDate(entry.from)} → {formatDate(entry.to)} · {entry.mode} · {entry.reason||'Sem observação'}</p>)}</details>
  <div className="narrator-calendar-preview" id="temporal-jogadores"><h3>Calendário publicado · visão dos jogadores</h3><CampaignCalendar/></div>
 </section>;
}
