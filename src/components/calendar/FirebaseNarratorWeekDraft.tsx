import {useState,useEffect,type FormEvent} from 'react';
import {HubTemporal} from './hub-temporal/HubTemporal';
import {FESTIVALS,MONTHS,formatCampaignPeriod} from '@/lib/calendar/harptos';
import {buildThirdTendayRequest} from '@/lib/calendar/firebase-third-tenday';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {activateImportedHouses,HouseActivationClientError,houseActivationMessage}
  from '@/lib/house/firebase-house-activation-client';

type DateView={year:number;month:number;day:number;festival:string|null;};
type WeekDraft={
  draftVersion:number;expectedCalendarVersion:number;proposedDate:DateView;
  proposedOpenRound:number;reason:string;updatedAt:string;status:'pending';
};
type WeekView={
  archivedCalendar:DateView&{version:number};
  draft:WeekDraft|null;editable:boolean;
  calendarPublished:boolean;mailEnabled:boolean;saved?:boolean;
  requiresReconciliation?:boolean;
  operationalCalendar?:(DateView&{version:number})|null;
  openRound?:number|null;
  pendingHouseEffectMonths?:number;
};
type HistoryItem={id:string;action:string;at:string;from:DateView|null;to:DateView|null;
  fromRound:number|null;toRound:number|null;monthsCrossed:number;reason:string|null};

type HubAction='get'|'save'|'publish'|'advance'|'changeDate'|'history'|'publishEvents'|'processHouseMonths'|
  'hubData'|'undo'|'startSeason'|'saveFestival'|'deleteFestival'|'saveSettings';
async function requestWeek<T=WeekView>(action:HubAction|string,fields?:Record<string,unknown>):Promise<T>{
  const auth=firebasePilotAuth();
  const token=await auth?.getToken();
  if(!token)throw Error('Entre novamente com sua conta de Narrador.');
  const r=await fetch('/api/firebase-narrator-week',{
    method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify({action,...(fields??{})}),
  });
  if(!r.ok){
    // O código da recusa segue junto: o Hub mostra a mensagem específica.
    let code='';
    try{const b:unknown=await r.clone().json();
      if(b&&typeof b==='object'&&'error' in b)code=String((b as {error:unknown}).error);}catch{/* sem corpo */}
    throw Object.assign(Error(r.status===401
      ?'Sua sessão expirou. Entre novamente.'
      :r.status===403?'Somente o Narrador autorizado pode configurar esta proposta.'
      :r.status===409?await conflictMessage(r)
      :r.status===400?'Revise a data, a rodada e a justificativa.'
      :'A configuração da semana está indisponível neste momento.'),{code,status:r.status});
  }
  const body:unknown=await r.json();
  if(!body||typeof body!=='object'||!('result' in body))
    throw Error('O servidor respondeu de forma inesperada. Tente de novo.');
  return (body as {result:T}).result;
}

async function conflictMessage(r:Response){
  try{
    const b=await r.clone().json();
    if(b?.error==='house_effects_acknowledgement_required')
      return 'Esta abertura vira o mês: confirme que os efeitos mensais das Casas ficam pendentes.';
    if(b?.error==='campaign_not_launched')return 'A campanha ainda não foi publicada.';
  }catch{/* sem corpo */}
  return 'O calendário ou a proposta mudou. Atualize antes de salvar.';
}

/**
 * Weekly opening after launch: one round forward, one decision, audited.
 * Scheduled letters of the new round are delivered automatically and the
 * previous week's letters stop being editable or cancellable. The Hub V2.1
 * (HubTemporal) shows the effects first; the server validates every rule.
 */
function advanceWeek(fields:Record<string,unknown>){
  return requestWeek<{openRound:number;publishedEvents?:number;calendar?:{year:number;month:number;day:number;festival:string|null};
    houses?:{results?:{status:string;completedProjects?:number}[];error?:string}|null}>('advance',fields);
}

/** Ferramenta preservada do Hub anterior: ativa as Casas importadas. */
function HouseActivationTool({onDone}:{onDone:()=>void}){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [confirming,setConfirming]=useState(false);
  async function activate(){
      setBusy(true);setConfirming(false);setMessage('Conferindo o catálogo de Casas…');
      try{
        const auth=firebasePilotAuth(),uid=auth?.current()?.uid;
        const token=await auth?.getToken();
        if(!uid||!token||uid!==auth?.current()?.uid)
          throw Error('Sua sessão expirou. Entre novamente como Narrador.');
        const result=await activateImportedHouses({token,onProgress:p=>{
          setMessage('Casas verificadas: '+p.processed+'/'+p.total+
            ' · ativadas: '+p.activated+' · já existentes: '+p.alreadyInitialized+
            ' · pendentes: '+p.needsReview+'.');
        }});
        if(uid!==auth?.current()?.uid)
          throw Error('A sessão de Narrador mudou durante a operação. Recarregue antes de continuar.');
        const pending=result.results.filter(x=>x.status!=='activated'&&x.status!=='already_initialized');
        setMessage(result.total===0?'Nenhuma Casa ativa foi encontrada no catálogo. Nenhum registro foi criado.':
          'Ativação concluída: '+result.activated+' Casa(s) inicializada(s), '+
          result.alreadyInitialized+' já ativa(s), '+pending.length+' para revisão.'+
          (pending.length?' Pendências: '+pending.map(x=>x.houseId+
            ' ('+houseActivationMessage(x.status)+')').join('; ')+'.':''));
        onDone();
      }catch(e){
        if(e instanceof HouseActivationClientError&&e.progress)
          setMessage('Ativação interrompida depois de '+e.progress.processed+
            ' de '+e.progress.total+' Casas: '+e.message+
            ' Até aqui, '+e.progress.activated+' ativadas e '+
            e.progress.alreadyInitialized+' já existentes. É seguro conferir e repetir: Casas existentes não são sobrescritas.');
        else setMessage(e instanceof Error?e.message:'A ativação não foi confirmada pelo servidor.');
      }finally{setBusy(false);}
  }
  return <div className="space-y-2">
    <p className="text-sm">Confere e ativa individualmente as Casas da temporada, preservando fichas e tesouros importados. Não abre outra semana.</p>
    {confirming?<div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} className="rounded border px-3 py-1 text-sm" onClick={()=>void activate()}>Confirmar ativação</button>
      <button type="button" className="rounded border px-3 py-1 text-sm" onClick={()=>setConfirming(false)}>Cancelar</button></div>
    :<button type="button" disabled={busy} className="rounded border px-3 py-1 text-sm" onClick={()=>setConfirming(true)}>
      Ativar todas as Casas com as fichas importadas</button>}
    {message&&<p role="status" className="text-sm">{message}</p>}
  </div>;
}

/**
 * The user explicitly selects the desired official week and round.
 * Save persists a pending document; it never advances historical time,
 * publishes a season or opens operational House/Mail writes.
 */
export function FirebaseNarratorWeekDraft(){
  const [loaded,setLoaded]=useState<WeekView|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [year,setYear]=useState('');
  const [month,setMonth]=useState('');
  const [day,setDay]=useState('');
  const [festival,setFestival]=useState('');
  const [round,setRound]=useState('');
  const [reason,setReason]=useState('');
  const [adoptSource,setAdoptSource]=useState(false);

  function populate(v:WeekView){
    setLoaded(v);
    const date=v.draft?.proposedDate??v.operationalCalendar??v.archivedCalendar;
    setYear(String(date.year));setMonth(String(date.month));
    setDay(String(date.day));setFestival(date.festival??'');
    setRound(v.draft?String(v.draft.proposedOpenRound):'');
    setReason(v.draft?.reason??'');
  }
  useEffect(()=>{
    let active=true;
    void requestWeek('get').then(v=>{
      if(active)populate(v);
    }).catch(e=>{
      if(active)setMessage(e instanceof Error?e.message:'Serviço indisponível.');
    });
    return()=>{active=false;};
  },[]);

  async function refresh(){
    if(busy)return;
    setBusy(true);setMessage('');
    try{populate(await requestWeek('get'));}
    catch(e){setMessage(e instanceof Error?e.message:'Falha na consulta.');}
    finally{setBusy(false);}
  }
  async function prepareThirdTenday(){
    if(busy||!loaded||!loaded.editable||loaded.calendarPublished)return;
    setBusy(true);setMessage('');
    try{
      const proposal=buildThirdTendayRequest(
        loaded.archivedCalendar,loaded.draft?.draftVersion??0);
      const result=await requestWeek('save',proposal);
      populate(result);
      setMessage('Sugestão salva como proposta: 3ª désdia (dia 21) e rodada 3. Revise e publique abaixo.');
    }catch(e){
      setMessage(e instanceof Error?e.message:'Não foi possível preparar a terceira désdia.');
    }finally{setBusy(false);}
  }
  async function save(event:FormEvent){
    event.preventDefault();
    if(busy||!loaded)return;
    setBusy(true);setMessage('');
    try{
      const v=await requestWeek('save',{
        expectedCalendarVersion:loaded.archivedCalendar.version,
        expectedDraftVersion:loaded.draft?.draftVersion??0,
        proposedDate:{year:Number(year),month:Number(month),
          day:Number(day),festival:festival||null},
        openRound:Number(round),reason:reason.trim(),
      });
      populate(v);
      setMessage('Proposta salva e registrada no histórico. Ela ainda não foi publicada.');
    }catch(e){setMessage(e instanceof Error?e.message:'Falha ao salvar.');}
    finally{setBusy(false);}
  }
  async function publish(){
    if(busy||!loaded?.draft||!adoptSource)return;
    setBusy(true);setMessage('');
    try{
      await requestWeek('publish',{expectedDraftVersion:loaded.draft.draftVersion,
        adoptFirebaseSource:true});
      window.location.reload();
    }catch(e){setMessage(e instanceof Error?e.message:'Falha na publicação.');}
    finally{setBusy(false);}
  }
  // Campanha publicada: o Hub Temporal V2.1 ocupa a tela inteira da seção.
  if(loaded?.calendarPublished&&loaded.operationalCalendar&&loaded.mailEnabled&&loaded.openRound!=null)
    return <HubTemporal calendar={loaded.operationalCalendar} openRound={loaded.openRound}
      pendingHouseEffectMonths={loaded.pendingHouseEffectMonths??0}
      request={requestWeek} advance={advanceWeek} onChanged={()=>void refresh()}/>;
  const draft=loaded?.draft??null;
  const canEdit=Boolean(loaded&&!loaded.calendarPublished&&loaded.editable);
  return <div className="ht" aria-label="Abertura da campanha">
    <header>
      <h1>Abrir a campanha</h1>
      <p className="ht-sub">Defina a data de Harptos e a rodada de Missivas que inauguram a temporada.
        Salvar guarda uma proposta; só a publicação abre as cartas e o Jornal. O histórico importado fica preservado.</p>
    </header>
    {!loaded?<section className="ht-card" aria-busy={!message}>
      <p role={message?'alert':'status'} className={message?'ht-err':'ht-hint'}>{message||'Carregando o calendário e as permissões do Narrador…'}</p>
      {message&&<div><button type="button" className="ht-btn ht-btn--sm" disabled={busy}
        onClick={()=>void refresh()}>Tentar novamente</button></div>}
    </section>:<>
      {loaded.requiresReconciliation&&<p role="alert" className="ht-err">
        O calendário da campanha já está ativo, mas há versões ou aprovações divergentes.
        Não abra outra rodada antes de conferir o calendário com o suporte técnico.
      </p>}
      {loaded.calendarPublished&&<section className="ht-card" role="status">
        <div className="ht-head"><h2>Campanha publicada</h2>
          <span className={'ht-pill '+(loaded.mailEnabled?'ht-pill--ok':'ht-pill--warn')}>{loaded.mailEnabled?'Missivas abertas':'Missivas bloqueadas'}</span></div>
        <p>{loaded.operationalCalendar?formatCampaignPeriod(loaded.operationalCalendar):'Data da campanha ainda não disponível'}
          {' '}· Rodada aberta: {loaded.openRound??'não confirmada'}.</p>
        {!loaded.mailEnabled&&<p className="ht-hint">As Missivas continuam fechadas até a liberação das gravações em Configurações.</p>}
      </section>}
      {canEdit&&<form onSubmit={event=>void save(event)} className="ht-card" aria-labelledby="ht-open-step1">
        <div className="ht-head"><h2 id="ht-open-step1">1. Data e rodada de abertura</h2>
          {draft&&<span className="ht-pill ht-pill--gold">Proposta salva · versão {draft.draftVersion}</span>}</div>
        <p className="ht-hint">Em Harptos, a 2ª désdia termina no dia 20 e a 3ª começa no dia 21.
          A rodada das Missivas é escolhida por você, nunca deduzida da data.</p>
        {!loaded.requiresReconciliation&&<div><button type="button" className="ht-btn ht-btn--ghost ht-btn--sm"
          disabled={busy} onClick={()=>void prepareThirdTenday()}>
          Usar a sugestão: 3ª désdia (dia 21) e rodada 3</button></div>}
        <div className="ht-fg3">
          <div className="ht-fg"><label htmlFor="ht-open-year">Ano (CV)</label>
            <input id="ht-open-year" type="number" min="1" max="9999" required
              value={year} onChange={e=>setYear(e.target.value)}/></div>
          <div className="ht-fg"><label htmlFor="ht-open-month">Mês</label>
            <select id="ht-open-month" value={month} disabled={Boolean(festival)}
              onChange={e=>setMonth(e.target.value)}>
              {MONTHS.map((name,index)=><option key={name} value={index}>{name}</option>)}
            </select></div>
          <div className="ht-fg"><label htmlFor="ht-open-day">Dia</label>
            <input id="ht-open-day" type="number" min="1" max="30" required
              value={day} disabled={Boolean(festival)}
              onChange={e=>setDay(e.target.value)}/></div>
        </div>
        <div className="ht-fg"><label htmlFor="ht-open-festival">Festival (opcional)</label>
          <select id="ht-open-festival" value={festival}
            onChange={e=>{
              const selected=e.target.value;
              setFestival(selected);
              if(selected){
                setDay('30');
                const f=FESTIVALS.find(x=>x.id===selected);
                if(f)setMonth(String(f.month));
              }
            }}>
            <option value="">Dia comum da campanha</option>
            {FESTIVALS.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}
          </select></div>
        <div className="ht-fg"><label htmlFor="ht-open-round">Rodada de Missivas a abrir</label>
          <input id="ht-open-round" type="number" min="1" max="2147483647" required
            value={round} onChange={e=>setRound(e.target.value)} aria-describedby="ht-open-round-hint"/>
          <span id="ht-open-round-hint" className="ht-hint">Informe a rodada oficial; ela não é preenchida sozinha.</span></div>
        <div className="ht-fg"><label htmlFor="ht-open-reason">Motivo, para o histórico</label>
          <textarea id="ht-open-reason" minLength={12} maxLength={300} required rows={2}
            value={reason} onChange={e=>setReason(e.target.value)}
            placeholder="Ex.: Abertura da próxima désdia após conferência do Narrador"/></div>
        <div className="ht-dact">
          <button type="submit" className="ht-btn" disabled={busy||!loaded.editable}>
            {busy?'Salvando…':draft?'Atualizar proposta':'Salvar proposta'}</button>
          <button type="button" className="ht-btn ht-btn--ghost" disabled={busy}
            onClick={()=>void refresh()}>Recarregar</button>
        </div>
      </form>}
      {canEdit&&draft&&<section className="ht-card" aria-labelledby="ht-open-step2">
        <div className="ht-head"><h2 id="ht-open-step2">2. Revisar e publicar</h2></div>
        <dl className="ht-dl">
          <dt>Data de abertura</dt><dd>{formatCampaignPeriod(draft.proposedDate)}</dd>
          <dt>Rodada</dt><dd>{draft.proposedOpenRound}</dd>
          <dt>Motivo</dt><dd>{draft.reason}</dd>
        </dl>
        <p className="ht-hint">Publicar abre as Missivas na rodada {draft.proposedOpenRound} e libera a edição do Jornal.
          Cartas antigas não são entregues de novo.</p>
        <label className="ht-confirm">
          <input type="checkbox" checked={adoptSource}
            onChange={e=>setAdoptSource(e.target.checked)}/>
          <span>Confirmo os dados importados como base oficial, com esta data e esta rodada.</span>
        </label>
      </section>}
      {message&&<p role="status" className="ht-hint">{message}</p>}
      {canEdit&&draft&&<div className="ht-actionbar"><div className="ht-ab"><b>Abrir a temporada · rodada {draft.proposedOpenRound}</b>
        <span>{formatCampaignPeriod(draft.proposedDate)}</span></div>
        <button type="button" className="ht-gold" disabled={busy||!adoptSource}
          onClick={()=>void publish()}>{busy?'Publicando…':'Publicar e abrir as Missivas'}</button></div>}
    </>}
  </div>;
}

