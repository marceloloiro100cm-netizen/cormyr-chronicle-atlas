import type {FirebaseOfficialModule} from '@/components/firebase/FirebaseOfficialFrame';
import {createFileRoute,useNavigate} from '@tanstack/react-router';
import {CouncilOpening} from '@/components/firebase/CouncilOpening';
import {FirebaseFirstAccessPassword} from '@/components/firebase/FirebaseFirstAccessPassword';
import {firebaseAccountRequest} from '@/lib/firebase-workspace/account-client';
import {Button} from '@/components/ui/button';
import {hasStoredFirebaseSession,handOffLoginMessage} from '@/lib/auth/firebase-login-handoff';
import {lazy,Suspense,useEffect,useRef,useState,type FormEvent} from 'react';
import {runFirebaseRoleSelfAcceptance}
  from '@/lib/auth/firebase-role-self-acceptance';
import {firebasePilotAuth as firebaseAuth} from '@/lib/auth/firebase-pilot-session';
import {firebasePilotLoginFailure} from '@/lib/auth/firebase-pilot-login-feedback';
import {canApplyPilotResourceLoad} from '@/lib/auth/firebase-pilot-resource-loader';
import {canApplyPilotPrivateResult} from '@/lib/auth/firebase-pilot-private-result';
import {describeFirebasePilotSignals} from '@/lib/auth/firebase-pilot-readiness-ui';
import type {ConstructionQuoteView} from '@/components/houses/FirebaseConstructionQuote';
import type {OperationalEconomyView} from '@/components/houses/FirebaseOperationalEconomy';
import type {PendingAccessReview,PendingDecisionProposal,PendingDecisionPreview}
  from '@/components/firebase/FirebasePendingAccessReview';
import type {HouseReconciliationReport} from '@/lib/house/firebase-house-reconciliation-audit';

// Componentes legados do piloto mantidos sob demanda para não inflar o bundle de login.
const FirebaseHouseActivation=lazy(()=>import('@/components/houses/FirebaseHouseActivation').then(m=>({default:m.FirebaseHouseActivation})));
const FirebaseEditorialDesk=lazy(()=>import('@/components/newspaper/FirebaseEditorialDesk').then(m=>({default:m.FirebaseEditorialDesk})));
const FirebaseOfficialFrame=lazy(()=>import('@/components/firebase/FirebaseOfficialFrame').then(m=>({default:m.FirebaseOfficialFrame})));
const FirebaseOfficialHome=lazy(()=>import('@/components/firebase/FirebaseOfficialFrame').then(m=>({default:m.FirebaseOfficialHome})));
const GmEventos=lazy(()=>import('@/components/gm-panels').then(m=>({default:m.GmEventos})));
const GmAventuras=lazy(()=>import('@/components/gm-panels').then(m=>({default:m.GmAventuras})));
const FirebaseNewspaperReader=lazy(()=>import('@/components/newspaper/FirebaseNewspaperReader').then(m=>({default:m.FirebaseNewspaperReader})));
const FirebaseCalendarSnapshot=lazy(()=>import('@/components/calendar/FirebaseCalendarSnapshot').then(m=>({default:m.FirebaseCalendarSnapshot})));
const FirebaseNarratorWeekDraft=lazy(()=>import('@/components/calendar/FirebaseNarratorWeekDraft').then(m=>({default:m.FirebaseNarratorWeekDraft})));
const FirebaseHouseSheet=lazy(()=>import('@/components/houses/FirebaseHouseSheet').then(m=>({default:m.FirebaseHouseSheet})));
const FirebaseArmyRoster=lazy(()=>import('@/components/houses/FirebaseArmyRoster').then(m=>({default:m.FirebaseArmyRoster})));
const FirebaseHoldingsRoster=lazy(()=>import('@/components/houses/FirebaseHoldingsRoster').then(m=>({default:m.FirebaseHoldingsRoster})));
const FirebaseConstructionSchedule=lazy(()=>import('@/components/houses/FirebaseConstructionSchedule').then(m=>({default:m.FirebaseConstructionSchedule})));
const FirebaseConstructionQuote=lazy(()=>import('@/components/houses/FirebaseConstructionQuote').then(m=>({default:m.FirebaseConstructionQuote})));
const FirebaseHouseCourtDomains=lazy(()=>import('@/components/houses/FirebaseHouseCourtDomains').then(m=>({default:m.FirebaseHouseCourtDomains})));
const FirebaseHouseResources=lazy(()=>import('@/components/houses/FirebaseHouseResources').then(m=>({default:m.FirebaseHouseResources})));
const FirebaseHouseBalances=lazy(()=>import('@/components/houses/FirebaseHouseBalances').then(m=>({default:m.FirebaseHouseBalances})));
const FirebaseOperationalEconomy=lazy(()=>import('@/components/houses/FirebaseOperationalEconomy').then(m=>({default:m.FirebaseOperationalEconomy})));
const FirebaseHouseChronicle=lazy(()=>import('@/components/houses/FirebaseHouseChronicle').then(m=>({default:m.FirebaseHouseChronicle})));
const FirebaseNarratorRelations=lazy(()=>import('@/components/relations/FirebaseNarratorRelations').then(m=>({default:m.FirebaseNarratorRelations})));
const FirebaseHouseReconciliationAudit=lazy(()=>import('@/components/houses/FirebaseHouseReconciliationAudit').then(m=>({default:m.FirebaseHouseReconciliationAudit})));
const FirebaseHouseReconciliationOverview=lazy(()=>import('@/components/houses/FirebaseHouseReconciliationOverview').then(m=>({default:m.FirebaseHouseReconciliationOverview})));
const FirebasePendingAccessReview=lazy(()=>import('@/components/firebase/FirebasePendingAccessReview').then(m=>({default:m.FirebasePendingAccessReview})));

// Área interna original (Conselho), carregada só após a sessão Firebase validada.
const FirebaseCampaignWorkspace=lazy(()=>import('@/components/firebase/FirebaseCampaignWorkspace'));

/**
 * Firebase campaign workspace. Server-side role checks protect each operation;
 * the browser never accesses private Firestore migration collections directly.
 */
export const Route=createFileRoute('/firebase-access')({
  ssr:false,
  component:FirebaseAccess,
  head:()=>({meta:[{title:'Atlas de Cormyr · Campanha'}]}),
});

type SessionView={authenticated:boolean;profile:'jogador'|'narrador'|'editor';
  memberHouseIds:string[];readOnly:boolean;snapshotReconciliationPending:boolean};
type House={id:string;name:string;castle:string|null;crest:string|null;
  season?:number|null};
type HouseView={id:string;name:string;castle:string|null;crest:string|null;
  state:Record<string,unknown>;version:number;readOnly:boolean};
type Calendar={year:number;month:number;day:number;festival:string|null;version:number};
type MailEntry={id:string;source:'imported'|'firebase-cloud';subject:string;
  content:string;senderName:string|null;recipientHouseId:string|null;
  createdAt:string;campaignDate:string|null;canMarkRead:boolean;readAt:string|null;
  canReply:boolean};
type Inbox={items:MailEntry[];totalVisible:number;truncated:boolean};
type MailStatus={enabled:boolean;canSend:boolean;originHouseIds:string[];readOnly:boolean};
type MailReply={id:string;duplicate:boolean;state:string;deliveryRound:number};
type EditionSummary={id:string;title:string;subtitle:string;editionNo:number;
  publishedAt:string;campaignDate:string|null};
type Edition={id:string;title:string;subtitle:string;blocks:unknown[];editionNo:number;campaignDate?:string|null};
type PaperStatus={enabled:boolean;canPublish:boolean;readOnly:boolean};
type PaperReply={id:string;editionNo:number;duplicate:boolean;state:string};
type TreasuryStatus={enabled:boolean;canAdjust:boolean;readOnly:boolean;
  balance:number|null;version:number|null};
type TreasurySummary={available:boolean;readOnly:true;
  balance:number|null;version:number|null};
type TreasuryReply={id:string;duplicate:boolean;houseId:string;
  balance:number;version:number};
type SpyAgent={id:string;codename:string;status:string;missionSuccesses:number};
type BattleSummary={
  id:string;title:string;status:'active'|'completed'|'closed';
  stateVersion:number;attackerHouseId:string;defenderHouseId:string;
  createdAt:string|null;
};
type BattleOverview={houseId:string;items:BattleSummary[];
  totalVisible:number;truncated:boolean;readOnly:true;};
type SpyFinding={objective:'house_resources'|'army'|'possessions';
  subjectKey:string;valueSnapshot:Record<string,unknown>;
  discoveredDateKey:string|null;verifiedDateKey:string|null};
type SpyDossier={id:string;targetHouseId:string;findings:SpyFinding[]};
type SpyDossierCatalog={ownerHouseId:string;items:SpyDossier[];readOnly:boolean};
const spyCategory=(key:SpyFinding['objective'])=>
  key==='house_resources'?'Recursos':key==='army'?'Exército':'Posses';
function spyValue(value:unknown):string {
  if(value===null||value===undefined)return 'Não informado';
  if(typeof value==='string')return value.slice(0,2000);
  if(typeof value==='number'||typeof value==='boolean')return String(value);
  try{return JSON.stringify(value).slice(0,2000);}catch{return 'Registro não disponível';}
}

async function readCloud<T>(action:'session'|'listAccessRemediation'|
  'previewAccessRemediation'|'listHouses'|'getHouse'|'getCalendar'|
  'listMailbox'|'listNewspaper'|'getNewspaper'|'listSpyAgents'|'listSpyDossiers'|'listHouseBattles',
  houseId?:string,editionId?:string,
  remediation?:{targetUid:string;proposal:PendingDecisionProposal}):Promise<T>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-cloud-read',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify({action,...(houseId?{houseId}:{}),
      ...(editionId?{editionId}:{}),...(remediation??{})}),
  });
  if(!response.ok)throw Object.assign(Error(response.status===403
    ? 'Seu perfil não tem permissão para esta consulta.'
    :response.status===401?'Sua sessão não está ativa no Firebase.'
    :'Serviço Firebase indisponível ou ainda não liberado.'),{status:response.status});
  const body:unknown=await response.json();
  if(!body||typeof body!=='object'||!('result' in body))
    throw Error('Resposta inválida do serviço Firebase.');
  return (body as {result:T}).result;
}

async function cloudMail<T>(body:Record<string,unknown>):Promise<T>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-cloud-mail',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify(body),
  });
  if(!response.ok)throw Error(
    response.status===409?'Essa chave já pertence a outra missiva.':
    response.status===403?'Seu perfil não está autorizado a enviar essa missiva.':
    response.status===429?'Limite de missivas desta rodada atingido.':
    'Envio Firebase ainda não liberado ou indisponível.'
  );
  const raw:unknown=await response.json();
  if(!raw||typeof raw!=='object'||!('result' in raw))
    throw Error('Resposta inválida do serviço de missivas.');
  return (raw as {result:T}).result;
}

async function cloudPaper<T>(body:Record<string,unknown>):Promise<T>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-cloud-newspaper',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify(body),
  });
  if(!response.ok)throw Error(response.status===409
    ?'Esta chave já foi usada para outra edição.'
    :response.status===403?'Seu perfil não tem permissão para publicar.'
    :'Publicação do jornal ainda não autorizada ou indisponível.');
  const bodyValue:unknown=await response.json();
  if(!bodyValue||typeof bodyValue!=='object'||!('result' in bodyValue))
    throw Error('Resposta inválida do serviço editorial.');
  return (bodyValue as {result:T}).result;
}

async function cloudTreasury<T>(input:Record<string,unknown>):Promise<T>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-cloud-treasury',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify(input),
  });
  if(!response.ok)throw Error(
    response.status===409
      ?'Versão de Tesouro desatualizada ou chave de lançamento já utilizada.'
      :response.status===403?'Somente o Narrador autorizado pode registrar esta operação.'
      :response.status===400?'Lançamento inválido: confira valor e justificativa.'
      :'Tesouro operacional não autorizado ou indisponível no Firebase.'
  );
  const payload:unknown=await response.json();
  if(!payload||typeof payload!=='object'||!('result' in payload))
    throw Error('Resposta inválida do serviço de Tesouro.');
  return (payload as {result:T}).result;
}

async function cloudHouseReconciliation(houseId:string):Promise<HouseReconciliationReport>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-house-reconciliation-audit',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify({action:'inspect',houseId}),
  });
  if(!response.ok)throw Error('Diagnóstico de reconciliação indisponível.');
  const raw:unknown=await response.json();
  if(!raw||typeof raw!=='object'||!('result' in raw))
    throw Error('Diagnóstico com resposta inválida.');
  return (raw as {result:HouseReconciliationReport}).result;
}

async function cloudOperationalEconomy(houseId:string):Promise<OperationalEconomyView>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-operational-economy',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify({action:'getHouse',houseId}),
  });
  if(!response.ok)throw Error('Economia operacional ainda não homologada.');
  const raw:unknown=await response.json();
  if(!raw||typeof raw!=='object'||!('result' in raw))
    throw Error('Consulta operacional inválida.');
  return (raw as {result:OperationalEconomyView}).result;
}

async function cloudHouseQuote(input:Record<string,unknown>):Promise<ConstructionQuoteView>{
  const token=await firebaseAuth()?.getToken();
  if(!token)throw Error('Entre novamente com sua conta Firebase.');
  const response=await fetch('/api/firebase-cloud-house-quote',{
    method:'POST',credentials:'omit',cache:'no-store',
    headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
    body:JSON.stringify({action:'quote',...input}),
  });
  if(!response.ok)throw Error(response.status===403
    ?'Seu perfil não pode consultar a ficha desta Casa.'
    :response.status===404?'Item, domínio ou posse não localizado.'
    :response.status===503?'Ficha ou simulador Firebase indisponível.'
    :'Dados inválidos para a simulação.');
  const raw:unknown=await response.json();
  if(!raw||typeof raw!=='object'||!('result' in raw))
    throw Error('Simulação Firebase com resposta inválida.');
  return (raw as {result:ConstructionQuoteView}).result;
}

function FirebaseAccess(){
  const [configured]=useState(()=>firebaseAuth()!==null);
  const navigate=useNavigate();
  const [loadError,setLoadError]=useState<string|null>(null);
  const [,setEmail]=useState('');
  const [,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [view,setView]=useState<SessionView|null>(null);
  const [passwordPending,setPasswordPending]=useState(false);
  const [activeModule,setActiveModule]=useState<FirebaseOfficialModule>('inicio');
  const selectedRole=useRef<SessionView['profile']|null>(null);
  const loadGeneration=useRef(0);
  const houseRequestVersion=useRef(0);
  const editionRequestVersion=useRef(0);
  const [houseCatalogAvailable,setHouseCatalogAvailable]=useState(true);
  const [narratorLibraryOpen,setNarratorLibraryOpen]=useState(false);
  const [roleCheck,setRoleCheck]=useState<
    Awaited<ReturnType<typeof runFirebaseRoleSelfAcceptance>>|null>(null);
  const [houses,setHouses]=useState<House[]>([]);
  const [house,setHouse]=useState<HouseView|null>(null);
  const [calendar,setCalendar]=useState<Calendar|null>(null);
  const [inbox,setInbox]=useState<Inbox|null>(null);
  const [editions,setEditions]=useState<EditionSummary[]>([]);
  const [edition,setEdition]=useState<Edition|null>(null);
  const [agents,setAgents]=useState<SpyAgent[]|null>(null);
  const [dossiers,setDossiers]=useState<SpyDossierCatalog|null>(null);
  const [battles,setBattles]=useState<BattleOverview|null>(null);
  const [mailStatus,setMailStatus]=useState<MailStatus|null>(null);
  const [paperStatus,setPaperStatus]=useState<PaperStatus|null>(null);
  const [paperTitle,setPaperTitle]=useState('');
  const [treasuryStatus,setTreasuryStatus]=useState<TreasuryStatus|null>(null);
  const [treasurySummary,setTreasurySummary]=useState<TreasurySummary|null>(null);
  const [operationalEconomy,setOperationalEconomy]=useState<OperationalEconomyView|null>(null);
  const [houseReconciliation,setHouseReconciliation]=useState<HouseReconciliationReport|null>(null);
  const [treasuryDelta,setTreasuryDelta]=useState('');
  const [treasuryReason,setTreasuryReason]=useState('');
  const [treasuryKey,setTreasuryKey]=useState<string|null>(null);
  const [paperSubtitle,setPaperSubtitle]=useState('');
  const [paperArticle,setPaperArticle]=useState('');
  const [paperKey,setPaperKey]=useState<string|null>(()=>{
    return typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'
      ?crypto.randomUUID():null;
  });
  const [originHouseId,setOriginHouseId]=useState('');
  const [mailRecipientKind,setMailRecipientKind]=useState<'house'|'narrator'>('house');
  const [mailRecipientHouse,setMailRecipientHouse]=useState('');
  const [mailSubject,setMailSubject]=useState('');
  const [mailContent,setMailContent]=useState('');
  const [replyLetter,setReplyLetter]=useState<MailEntry|null>(null);
  const [replyContent,setReplyContent]=useState('');
  const [replyKey,setReplyKey]=useState<string|null>(null);
  const [mailKey,setMailKey]=useState<string|null>(()=>
    typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'
      ?crypto.randomUUID():null);

  async function load(){
    const generation=++loadGeneration.current;
    const expectedUid=firebaseAuth()?.current()?.uid;
    if(!expectedUid)throw Error('Firebase session unavailable');
    // Only the server-side Firebase "session" result can authorize a profile.
    // Independent read-only modules are optional and never grant permissions.
    let profile:SessionView;
    try{
      profile=await readCloud<SessionView>('session');
    }catch(error){
      // Só a verificação de acesso restrito libera a tela de troca de senha.
      // Nenhuma leitura da campanha acontece antes de concluir a rotação.
      const status=(error as {status?:unknown}|null)?.status;
      if(status===403){
        try{
          const account=await firebaseAccountRequest<{
            profile:string;active:boolean;requirePasswordChange:boolean;
          }>('status');
          if(account.active&&account.requirePasswordChange&&
             ['jogador','editor'].includes(account.profile)){
            setView(null);setPasswordPending(true);return;
          }
        }catch{
          // Conta sem acesso ou recurso desabilitado: preservar o bloqueio
          // original da sessão, sem substituir por indisponibilidade.
        }
      }
      throw error;
    }
    setPasswordPending(false);
    if(profile?.authenticated!==true||
       !['jogador','narrador','editor'].includes(profile.profile))
      throw Error('Firebase session not authorized');
    // Após a sessão, a área interna (Conselho) carrega os próprios dados.
    // Não buscar aqui caixa de correio, jornal ou calendário evita esperar
    // por consultas que nenhuma tela usa.
    const resources={houses:[] as House[],houseCatalogAvailable:true,
      calendar:null as Calendar|null,inbox:null as Inbox|null,
      newspaper:null as {items:EditionSummary[]}|null,
      mailStatus:null as MailStatus|null,publishing:null as PaperStatus|null};
    // A stale response must never repopulate another user's private views
    // after sign-out, a fresh login, a retry, or an unmounted page.
    if(!canApplyPilotResourceLoad(generation,loadGeneration.current)||
       firebaseAuth()?.current()?.uid!==expectedUid)return;
    // Never reuse a previously loaded House-scoped document or response.
    setHouse(null);
    setHouseReconciliation(null);
    setOperationalEconomy(null);
    setTreasuryStatus(null);
    setTreasurySummary(null);
    setAgents(null);
    setDossiers(null);
    setBattles(null);
    setEdition(null);
    setRoleCheck(null);
    if(selectedRole.current!==profile.profile){
      setActiveModule(profile.profile==='narrador'?'hub':
        profile.profile==='editor'?'jornal':'casas');
      selectedRole.current=profile.profile;
    }
    setView(profile);
    setNarratorLibraryOpen(false);
    setHouses(resources.houses);
    setHouseCatalogAvailable(resources.houseCatalogAvailable);
    setCalendar(resources.calendar);
    setInbox(resources.inbox);
    setEditions(resources.newspaper?.items??[]);
    setMailStatus(resources.mailStatus);
    setPaperStatus(resources.publishing);
    setOriginHouseId(resources.mailStatus?.originHouseIds?.[0]??'');
    setMailRecipientKind('house');
    setMailRecipientHouse(resources.houses[0]?.id??'');
  }

  /** Reabre a sessão desta aba. Falha temporária não desloga nem apaga nada. */
  async function restore(){
    setLoadError(null);
    const token=await firebaseAuth()?.getToken();
    if(!token){signOut('Sua sessão expirou. Entre novamente.');return;}
    try{await load();}catch(e){
      const status=(e as {status?:unknown}|null)?.status;
      if(status===401||status===403||
         (e instanceof Error&&e.message==='Firebase session not authorized'))
        signOut(firebasePilotLoginFailure(true));
      else setLoadError('Não foi possível abrir o Conselho agora. Sua sessão continua ativa: tente novamente em instantes.');
    }
  }

  useEffect(()=>{
    if(!configured)return;
    // Uma só tela de login: sem sessão, volta para /auth.
    if(!hasStoredFirebaseSession(firebaseAuth()?.current())){
      // Guarda a tela pedida (aba, Casa, carta...) para voltar a ela após o login.
      void navigate({to:'/auth',search:{next:window.location.pathname+window.location.search},replace:true});
      return;
    }
    // Baixa o chunk do Conselho em paralelo à verificação da sessão no servidor.
    void import('@/components/firebase/FirebaseCampaignWorkspace');
    void restore();
    return ()=>{loadGeneration.current++;};
  },[]);

  async function retryHouseCatalog(){
    setBusy(true);
    try{await load();}
    catch{
      // Only a revoked/invalid server-side session aborts the pilot entirely.
      signOut();
      setMessage('Sua sessão Firebase não pôde ser confirmada. Entre novamente.');
    }finally{setBusy(false);}
  }

  async function checkOwnRole(){
    if(!view)return;
    setBusy(true);setRoleCheck(null);
    try{
      const token=await firebaseAuth()?.getToken();
      if(!token)throw Error('Sessão Firebase indisponível.');
      const report=await runFirebaseRoleSelfAcceptance({
        token,session:view,houses,
      });
      setRoleCheck(report);
    }catch{
      setRoleCheck({passed:false,scope:view.profile,checks:[
        {label:'Verificação indisponível',passed:false,httpStatus:null},
      ]});
    }finally{setBusy(false);}
  }

  async function selectHouse(id:string){
    const requestVersion=++houseRequestVersion.current;
    const sessionVersion=loadGeneration.current;
    const uid=firebaseAuth()?.current()?.uid;
    if(!uid)return;
    const current=()=>canApplyPilotPrivateResult({
      requestVersion,activeRequestVersion:houseRequestVersion.current,
      sessionVersion,activeSessionVersion:loadGeneration.current,
      uid,currentUid:firebaseAuth()?.current()?.uid,
    });
    setBusy(true);setMessage('');setHouse(null);
    setAgents(null);setDossiers(null);setBattles(null);
    setTreasuryStatus(null);setTreasurySummary(null);
    setOperationalEconomy(null);setHouseReconciliation(null);
    setTreasuryDelta('');setTreasuryReason('');
    setTreasuryKey(typeof crypto!=='undefined'&&
      typeof crypto.randomUUID==='function'?crypto.randomUUID():null);
    try{
      const [selected,spy,intelligence,treasury,summary,operational,audit,battleList]=await Promise.all([
        readCloud<HouseView>('getHouse',id),
        readCloud<{items:SpyAgent[]}>('listSpyAgents',id).catch(()=>null),
        readCloud<SpyDossierCatalog>('listSpyDossiers',id).catch(()=>null),
        view?.profile==='narrador'
          ?cloudTreasury<TreasuryStatus>({action:'status',houseId:id}).catch(()=>null)
          :Promise.resolve(null),
        view?.profile==='jogador'
          ?cloudTreasury<TreasurySummary>({action:'summary',houseId:id}).catch(()=>null)
          :Promise.resolve(null),
        view?.profile==='editor'?Promise.resolve(null)
          :cloudOperationalEconomy(id).catch(()=>null),
        view?.profile==='narrador'
          ?cloudHouseReconciliation(id).catch(()=>null):Promise.resolve(null),
        view?.profile==='editor'?Promise.resolve(null)
          :readCloud<BattleOverview>('listHouseBattles',id).catch(()=>null),
      ]);
      if(!current())return;
      setHouse(selected);
      setAgents(spy?.items??null);
      setDossiers(intelligence);
      setBattles(battleList?.houseId===selected.id?battleList:null);
      setTreasuryStatus(treasury);
      setTreasurySummary(summary);
      setOperationalEconomy(operational?.houseId===selected.id?operational:null);
      setHouseReconciliation(audit?.houseId===selected.id?audit:null);
    }catch(e){if(current())setMessage(e instanceof Error?e.message:'Falha na leitura da Casa.');}
    finally{if(current())setBusy(false);}
  }

  async function openEdition(id:string){
    const requestVersion=++editionRequestVersion.current;
    const sessionVersion=loadGeneration.current;
    const uid=firebaseAuth()?.current()?.uid;
    if(!uid)return;
    const current=()=>canApplyPilotPrivateResult({
      requestVersion,activeRequestVersion:editionRequestVersion.current,
      sessionVersion,activeSessionVersion:loadGeneration.current,
      uid,currentUid:firebaseAuth()?.current()?.uid,
    });
    setBusy(true);setMessage('');setEdition(null);
    try{
      const article=await readCloud<Edition>('getNewspaper',undefined,id);
      if(current())setEdition(article);
    }catch(e){
      if(current())setMessage(e instanceof Error?e.message:'Jornal indisponível.');
    }finally{if(current())setBusy(false);}
  }

  async function markMailRead(item:MailEntry){
    if(busy||!item.canMarkRead||item.readAt)return;
    setBusy(true);setMessage('');
    try{
      await cloudMail<{recorded:boolean;readAt:string}>({
        action:'markRead',source:item.source,letterId:item.id,
      });
      const updated=await readCloud<Inbox>('listMailbox');
      setInbox(updated);
      setMessage('Leitura registrada no Firebase.');
    }catch{
      setMessage('Não foi possível registrar a leitura. A mensagem original foi preservada.');
    }finally{setBusy(false);}
  }

  async function sendReply(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||!replyLetter?.canReply||!mailStatus?.canSend||!replyKey||
       !replyContent.trim())return;
    setBusy(true);setMessage('');
    try{
      const result=await cloudMail<MailReply>({
        action:'reply',requestKey:replyKey,letterId:replyLetter.id,
        content:replyContent,
      });
      setMessage(result.duplicate
        ?'Esta resposta já havia sido enviada.'
        :'Resposta enviada pelo Firebase.');
      setReplyLetter(null);setReplyContent('');setReplyKey(null);
      try{setInbox(await readCloud<Inbox>('listMailbox'));}
      catch{setMessage('Resposta enviada. Atualize a caixa postal para vê-la.');}
    }catch(e){
      // Preserve the same retry key and draft if the server is unavailable.
      setMessage(e instanceof Error?e.message:'Não foi possível responder.');
    }finally{setBusy(false);}
  }

  async function submitTreasury(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||!house||view?.profile!=='narrador'||
       !treasuryStatus?.canAdjust||treasuryStatus.version===null||
       !treasuryKey)return;
    const delta=Number(treasuryDelta);
    if(!Number.isSafeInteger(delta)||delta===0||Math.abs(delta)>10000||
       !treasuryReason.trim())return;
    setBusy(true);setMessage('');
    try{
      const result=await cloudTreasury<TreasuryReply>({
        action:'adjust',houseId:house.id,requestKey:treasuryKey,
        expectedVersion:treasuryStatus.version,delta,reason:treasuryReason,
      });
      setTreasuryStatus({...treasuryStatus,balance:result.balance,
        version:result.version});
      setMessage(result.duplicate?'Lançamento já registrado.':
        'Lançamento registrado no Tesouro operacional Firebase.');
      setTreasuryDelta('');setTreasuryReason('');
      setTreasuryKey(typeof crypto!=='undefined'&&
        typeof crypto.randomUUID==='function'?crypto.randomUUID():null);
    }catch(e){
      // Preserve the request key and input to permit safe network retries.
      setMessage(e instanceof Error?e.message:'Falha no lançamento do Tesouro.');
    }finally{setBusy(false);}
  }

  async function sendMail(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!mailKey||!mailStatus?.canSend||!view)return;
    setBusy(true);setMessage('');
    try{
      const result=await cloudMail<MailReply>({
        action:'send',requestKey:mailKey,
        originHouseId:view.profile==='narrador'?null:originHouseId,
        recipientKind:mailRecipientKind,
        recipientHouseId:mailRecipientKind==='house'?mailRecipientHouse:null,
        subject:mailSubject,content:mailContent,
      });
      setMessage(result.duplicate
        ?'Esta missiva já havia sido enviada.'
        :'Missiva enviada pelo Firebase nesta rodada.');
      setMailSubject('');setMailContent('');
      setMailKey(typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'
        ?crypto.randomUUID():null);
      // Refresh failures must never turn a successful send into a
      // misleading failure (which could invite a duplicate new submission).
      try{
        const updated=await readCloud<Inbox>('listMailbox');
        setInbox(updated);
      }catch{
        setMessage('Missiva enviada. Atualize a caixa postal para vê-la.');
      }
    }catch(e){
      // Preserve the original idempotency key and draft on send failure.
      setMessage(e instanceof Error?e.message:'Não foi possível enviar.');
    }finally{setBusy(false);}
  }

  async function publishPaper(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!paperStatus?.canPublish||!paperKey||busy)return;
    setBusy(true);setMessage('');
    try{
      const result=await cloudPaper<PaperReply>({
        action:'publish',requestKey:paperKey,title:paperTitle,
        subtitle:paperSubtitle,article:paperArticle,
      });
      setMessage(result.duplicate
        ?`Edição ${result.editionNo} já estava publicada no Firebase.`
        :`Edição ${result.editionNo} publicada no Firebase.`);
      setPaperTitle('');setPaperSubtitle('');setPaperArticle('');
      setPaperKey(typeof crypto!=='undefined'&&typeof crypto.randomUUID==='function'
        ?crypto.randomUUID():null);
      try{
        const available=await readCloud<{items:EditionSummary[]}>('listNewspaper');
        setEditions(available.items);
      }catch{setMessage('Edição publicada. Atualize a lista para vê-la.');}
    }catch(e){
      // Preserve draft and request key on failure to avoid duplicate editions.
      setMessage(e instanceof Error?e.message:'Publicação não concluída.');
    }finally{setBusy(false);}
  }

  function signOut(notice?:string){
    loadGeneration.current++;
    houseRequestVersion.current++;
    editionRequestVersion.current++;
    firebaseAuth()?.signOut();
    selectedRole.current=null;
    setActiveModule('inicio');
    setPasswordPending(false);
    setView(null);setHouse(null);setHouseReconciliation(null);setRoleCheck(null);
    setNarratorLibraryOpen(false);
    setHouseCatalogAvailable(true);
    setHouses([]);setCalendar(null);
    setInbox(null);setEditions([]);setEdition(null);setAgents(null);
    setDossiers(null);setBattles(null);
    setOperationalEconomy(null);
    setMailStatus(null);setPaperStatus(null);setPaperTitle('');
    setPaperSubtitle('');setPaperArticle('');setOriginHouseId('');setMailRecipientKind('house');
    setMailRecipientHouse('');setMailSubject('');setMailContent('');setEmail('');
    setPassword('');setMessage('');setReplyLetter(null);
    setReplyContent('');setReplyKey(null);
    setTreasuryStatus(null);setTreasurySummary(null);
    setTreasuryDelta('');setTreasuryReason('');
    setTreasuryKey(null);
    setPaperKey(null);setMailKey(null);
    setBusy(false);
    handOffLoginMessage(notice);
    void navigate({to:'/auth',search:{next:'/'},replace:true});
  }

  const pilotStatus=view?describeFirebasePilotSignals({
    profile:view.profile,sessionConfirmed:view.authenticated===true,
    snapshotReconciliationPending:view.snapshotReconciliationPending===true,
    roleSelfTestPassed:roleCheck?.passed===true,
    houseLoaded:house!==null,calendarLoaded:calendar!==null,
    mailboxLoaded:inbox!==null,mailCanSend:mailStatus?.canSend===true,
  }):null;

  // Após o login ("Portões de Cormyr"), a área interna é a interface original
  // da segunda temporada. Os módulos Firebase abaixo seguem disponíveis no código
  // para a ligação dos conectores.
  const council=view?<Suspense fallback={<CouncilOpening publicTime/>}>
    <FirebaseCampaignWorkspace key={view.profile+'|'+view.memberHouseIds.join(',')}
      profile={view.profile} memberHouseIds={view.memberHouseIds} onSignOut={()=>signOut()}/>
  </Suspense>:null;
  if(council)return council;
  if(passwordPending)return <FirebaseFirstAccessPassword
    onDone={()=>signOut('Senha alterada. Entre novamente com a nova senha.')}
    onSignOut={()=>signOut()}/>;
  // Enquanto a sessão é conferida: a mesma tela de abertura, nunca um
  // segundo formulário de login (Portões de Cormyr foi unificado em /auth).
  if(!view)return <CouncilOpening publicTime>
    {!configured?<p role="alert">A configuração pública do Firebase Auth ainda
      não foi disponibilizada neste ambiente.</p>
    :loadError?<div role="alert"><p>{loadError}</p>
      <div className="campaign-actions">
        <Button type="button" onClick={()=>void restore()}>Tentar novamente</Button>
        <Button type="button" variant="outline" onClick={()=>signOut()}>Sair</Button>
      </div></div>
    :<p role="status">Abrindo o Conselho…</p>}
  </CouncilOpening>;

  return <FirebaseOfficialFrame profile={view?.profile??null}
    active={activeModule} onSelect={setActiveModule} onSignOut={signOut}>
    {view&&!houseCatalogAvailable&&
      (activeModule==='inicio'||activeModule==='casas')&&<section role="status"
      aria-label="Catálogo de Casas temporariamente indisponível"
      className="rounded border border-current/25 p-4 space-y-2">
      <p className="text-sm">Sua sessão Firebase foi validada, mas o
        catálogo de Casas está indisponível nesta consulta. As funções
        que dependem das Casas continuam bloqueadas; os demais módulos
        autorizados podem ser consultados.</p>
      <button type="button" disabled={busy}
        className="rounded border px-3 py-1 text-sm disabled:opacity-50"
        onClick={()=>void retryHouseCatalog()}>Tentar carregar Casas novamente</button>
    </section>}
    {view&&<section className="space-y-4">
      {activeModule==='inicio'&&<FirebaseOfficialHome
        profile={view.profile} onSelect={setActiveModule}
        mailAvailable={mailStatus?.canSend===true}
        hasCalendar={calendar!==null}
        hasHouses={houseCatalogAvailable&&houses.length>0}/>}
      {view.profile==='narrador'&&activeModule==='teia'&&
        <section id="teia" className="firebase-module">
          <Suspense fallback={<p role="status">Carregando Teia de Relações…</p>}>
            <FirebaseNarratorRelations/>
          </Suspense>
        </section>}
      {view.profile==='narrador'&&<div id="hub"
        className="firebase-module" hidden={activeModule!=='hub'}>
        <FirebaseNarratorWeekDraft/></div>}
      <section id="meu-acesso" className="firebase-module space-y-3"
        hidden={activeModule!=='meu-acesso'}>
        <h2>Meu acesso e diagnóstico dos serviços</h2>
      {pilotStatus&&<section className="rounded border border-current/25 p-4 space-y-3"
        aria-label="Situação dos serviços desta sessão">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">Situação do acesso</h2>
          <p className="text-sm">Estes indicadores
            representam apenas as consultas realizadas nesta sessão; não
            autorizam a abertura geral da campanha.</p>
        </div>
        <ul className="space-y-2 text-sm">
          {pilotStatus.signals.map(signal=><li key={signal.key}
            className="border-t border-current/15 pt-2">
            <span className="font-medium">{signal.label}: </span>
            <span>{signal.status==='conferido'?'Conferido nesta sessão':
              signal.status==='nao-aplicavel'?'Não se aplica':'Pendente'}</span>
            <p className="text-xs opacity-75">{signal.detail}</p>
          </li>)}
        </ul>
        <p className="text-xs font-medium">A liberação dos jogadores depende de
          aceite real entre contas diferentes, reconciliação e persistência
          das ações. Nenhum resultado aqui habilita usuários.</p>
      </section>}
      <section className="rounded border border-current/25 p-3 space-y-2"
        aria-label="Teste de isolamento Firebase da conta atual">
        <h2 className="font-semibold">Homologação de acesso desta conta</h2>
        <p className="text-xs">Comprova respostas reais do Firebase, incluindo
          bloqueio anônimo e acesso ou recusa entre Casas. Não libera
          automaticamente outros jogadores ou a produção.</p>
        <button type="button" disabled={busy}
          className="rounded border px-3 py-1 text-sm"
          onClick={()=>void checkOwnRole()}>Testar permissões agora</button>
        {roleCheck&&<div role="status" className="text-sm space-y-1">
          <p><strong>{roleCheck.passed
            ?'Esta conta passou nos testes.'
            :'Acesso desta conta não homologado.'}</strong></p>
          <ul className="list-disc pl-5">
            {roleCheck.checks.map((check,index)=><li key={index}>
              {check.passed?'Aprovado':'Pendente'}: {check.label}
              {check.httpStatus!==null?' (HTTP '+check.httpStatus+')':''}
            </li>)}
          </ul>
          <p className="text-xs">O relatório fica somente nesta sessão,
            não grava tokens, UIDs ou conteúdo de outras Casas.</p>
        </div>}
      </section>
      {view.profile==='narrador'&&
        <FirebasePendingAccessReview
          inspect={()=>readCloud<PendingAccessReview>('listAccessRemediation')}
          resolveHouseName={id=>houses.find(h=>h.id===id)?.name??'Casa não localizada'}
          availableHouses={houses.filter(h=>h.season===2)
            .map(h=>({id:h.id,name:h.name}))}
          plan={(uid,proposal)=>readCloud<PendingDecisionPreview>(
            'previewAccessRemediation',undefined,undefined,
            {targetUid:uid,proposal})}/>}
      </section>
      {view.profile==='narrador'&&
        <section aria-label="Acervo reservado do Narrador"
          hidden={activeModule!=='administracao'}
          className="firebase-module space-y-3">
          <h2 className="font-semibold">Eventos e aventuras do Narrador</h2>
          <p className="text-sm">Conteúdo privado do Firebase, liberado apenas
            após a revisão dos dados e autorização desta conta.</p>
          <button type="button" className="rounded border px-3 py-1 text-sm"
            aria-expanded={narratorLibraryOpen}
            onClick={()=>setNarratorLibraryOpen(v=>!v)}>
            {narratorLibraryOpen?'Fechar acervo':'Consultar acervo privado'}
          </button>
          {narratorLibraryOpen&&<div className="space-y-4">
            <GmEventos/>
            <GmAventuras/>
          </div>}
        </section>}
      {view.profile==='narrador'&&<div
        className="firebase-module" hidden={activeModule!=='administracao'}>
        <FirebaseHouseReconciliationOverview houses={houses}
          inspect={cloudHouseReconciliation}
          onSelectHouse={id=>{setActiveModule('casas');void selectHouse(id);}}/>
      </div>}
      <div id="calendario" className="firebase-module"
        hidden={activeModule!=='calendario'}>
        {calendar?<FirebaseCalendarSnapshot date={calendar}/>:
          <p role="status">O calendário ainda não está disponível nesta sessão Firebase.</p>}
      </div>
      {view.profile!=='editor'&&<div id="casas"
        className="firebase-module space-y-2" hidden={activeModule!=='casas'}>
        <label className="block text-sm">Consultar Casa autorizada</label>
        <select className="max-w-md rounded border p-2" value={house?.id??''}
          disabled={busy} onChange={e=>{if(e.target.value)void selectHouse(e.target.value);}}>
          <option value="">Escolha uma Casa</option>
          {houses.filter(h=>view.profile==='narrador'||
            view.memberHouseIds.includes(h.id)).map(h=>
              <option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
        {house&&<FirebaseHouseSheet sheet={house}/>}
        {house&&view.profile==='narrador'&&<FirebaseHouseActivation key={house.id}
          houseId={house.id} houseName={house.name} onActivated={()=>{void selectHouse(house.id);}}/>}
        {house&&<FirebaseHouseResources houseName={house.name} state={house.state}/>}
        {house&&<FirebaseHouseBalances houseName={house.name} state={house.state}/>}
        {house&&<FirebaseOperationalEconomy houseName={house.name}
          houseId={house.id} data={operationalEconomy}/>}
        {house&&view.profile==='narrador'&&
          <FirebaseHouseReconciliationAudit houseId={house.id}
            report={houseReconciliation}/>}
        {house&&view.profile==='jogador'&&
          <section aria-label="Tesouro operacional da Casa"
            className="rounded border border-current/25 p-4 space-y-2">
            <h2 className="text-lg font-semibold">Tesouro operacional</h2>
            {treasurySummary?.available&&
             treasurySummary.balance!==null&&
             treasurySummary.version!==null
              ?<>
                <p>Saldo conciliado: <strong>
                  {treasurySummary.balance.toLocaleString('pt-BR')}
                </strong></p>
                <p className="text-sm">Versão operacional: {treasurySummary.version}</p>
                <p className="text-xs">
                  Consulta da sua Casa no Firebase, sem acesso a lançamentos.
                  O Tesouro do snapshot é preservado separadamente.
                </p>
              </>
              :<p className="text-sm">
                O saldo operacional ainda não foi homologado para consulta.
                O Tesouro histórico permanece disponível na ficha.
              </p>}
          </section>}
        {house&&view.profile==='narrador'&&
          <section className="rounded border border-current/25 p-4 space-y-3">
            <h2 className="text-lg font-semibold">Tesouro operacional · Narrador</h2>
            <p className="text-xs">
              O Tesouro do snapshot histórico não é editado. O lançamento
              separado exige saldo inicial e versão reconciliados no Firebase.
              Não modifica Defesa, Influência, Terras, Lei, População, Poder,
              Riqueza ou construções.
            </p>
            {!treasuryStatus?.canAdjust||treasuryStatus.version===null
              ?<p className="text-sm">
                Alterações de Tesouro bloqueadas até homologação do Firebase Cloud.
              </p>
              :<>
                <p className="text-sm">
                  Saldo operacional registrado: <strong>
                    {treasuryStatus.balance?.toLocaleString('pt-BR')}
                  </strong> · Versão {treasuryStatus.version}
                </p>
                <form onSubmit={submitTreasury} className="space-y-2">
                  <label className="block text-sm">Variação do Tesouro
                    <input type="number" required step={1} min={-10000}
                      max={10000} value={treasuryDelta}
                      onChange={e=>setTreasuryDelta(e.target.value)}
                      className="mt-1 block w-full rounded border p-2"
                      placeholder="Ex.: -10 ou 20"/>
                  </label>
                  <label className="block text-sm">Justificativa
                    <textarea required rows={3} maxLength={500}
                      value={treasuryReason}
                      onChange={e=>setTreasuryReason(e.target.value)}
                      className="mt-1 block w-full rounded border p-2"/>
                  </label>
                  <button type="submit" className="rounded border px-4 py-2"
                    disabled={busy||!treasuryKey||!treasuryReason.trim()||
                      !Number.isSafeInteger(Number(treasuryDelta))||
                      !Number(treasuryDelta)||
                      Math.abs(Number(treasuryDelta))>10000}>
                    {busy?'Registrando…':'Registrar lançamento'}
                  </button>
                </form>
              </>}
          </section>}
        {house&&<FirebaseArmyRoster houseName={house.name} state={house.state}/>}
        {house&&<section aria-label="Batalhas registradas da Casa"
          className="rounded-lg border border-current/25 p-4 space-y-3">
          <h2 className="text-lg font-semibold">Batalhas registradas</h2>
          {!battles?<p className="text-sm">
            Batalhas do Firebase ainda não disponíveis para consulta.
          </p>:battles.items.length===0?<p className="text-sm">
            Nenhuma batalha registrada para esta Casa.
          </p>:<ul className="space-y-2">
            {battles.items.map(b=><li key={b.id}
              className="rounded border border-current/20 p-3">
              <p className="font-semibold">{b.title}</p>
              <p className="text-sm opacity-75">
                {b.status==='active'?'Em andamento':
                  b.status==='completed'?'Concluída':'Encerrada'}
                {' '}· versão {b.stateVersion}
              </p>
            </li>)}
          </ul>}
          {battles?.truncated&&<p className="text-sm">
            Lista parcial: existem mais registros no histórico preservado.
          </p>}
          <p className="text-xs opacity-75">
            Apenas confrontos envolvendo esta Casa, sem ordens,
            replays ou ações de combate.
          </p>
        </section>}
        {house&&<FirebaseHoldingsRoster houseName={house.name} state={house.state}/>}
        {house&&<FirebaseConstructionSchedule houseName={house.name}
          state={house.state} calendar={calendar}/>}
        {house&&<FirebaseConstructionQuote
          key={house.id} houseId={house.id} state={house.state}
          onQuote={cloudHouseQuote}/>}

        {house&&<FirebaseHouseCourtDomains houseName={house.name} state={house.state}/>}
        {house&&<FirebaseHouseChronicle houseName={house.name} state={house.state}/>}
      </div>}
      {agents&&house&&<section className="firebase-module space-y-2"
        hidden={activeModule!=='casas'}>
        <h2 className="text-lg font-semibold">Agentes da Casa</h2>
        {agents.length===0?<p>Não há agentes neste snapshot.</p>:
          <ul className="space-y-1">{agents.map(a=><li key={a.id}>
            {a.codename} — {a.status} · {a.missionSuccesses} sucessos
          </li>)}</ul>}
      </section>}
      {dossiers&&house&&dossiers.ownerHouseId===house.id&&
        <section className="firebase-module space-y-3"
          hidden={activeModule!=='casas'}>
          <h2 className="text-lg font-semibold">Dossiês de Espionagem</h2>
          <p className="text-xs">Apenas informações já descobertas pela
            Casa selecionada. Consulta preservada, sem novas missões.</p>
          {dossiers.items.length===0
            ?<p>Nenhum dossiê de inteligência registrado para esta Casa.</p>
            :<div className="space-y-2">{dossiers.items.map(d=>{
              const name=houses.find(h=>h.id===d.targetHouseId)?.name
                ??'Casa investigada';
              return <details key={d.id} className="rounded border p-3">
                <summary className="cursor-pointer font-semibold">
                  {name} — Segredos {d.findings.length}
                </summary>
                {d.findings.length===0
                  ?<p className="pt-2 text-sm">Ainda não há segredos descobertos.</p>
                  :<ul className="space-y-3 pt-3">{d.findings.map((finding,i)=>
                    <li key={finding.objective+':'+finding.subjectKey+':'+i}
                      className="border-t pt-2 text-sm">
                      <p className="font-semibold">
                        {spyCategory(finding.objective)} · {finding.subjectKey}
                      </p>
                      <dl className="mt-1 space-y-1">
                        {Object.entries(finding.valueSnapshot).map(([key,value])=>
                          <div key={key} className="break-words">
                            <dt className="inline font-medium">{key}: </dt>
                            <dd className="inline whitespace-pre-wrap">
                              {spyValue(value)}
                            </dd>
                          </div>)}
                      </dl>
                      {finding.verifiedDateKey&&
                        <p className="mt-2 text-xs">Última verificação:
                          {' '}{finding.verifiedDateKey}</p>}
                    </li>)}</ul>}
              </details>;
            })}</div>}
        </section>}
      {view.profile!=='editor'&&<section id="missivas"
        className="firebase-module space-y-2" hidden={activeModule!=='missivas'}>
        <h2 className="text-lg font-semibold">Escrever missiva</h2>
        {!mailStatus?.canSend&&<p className="text-sm">
          O envio ficará disponível após o Narrador publicar a configuração inicial no HUB.
          Você ainda pode consultar as cartas preservadas.
        </p>}
        {mailStatus?.canSend&&<form onSubmit={sendMail} className="space-y-3">
          {view.profile==='jogador'&&<label className="block text-sm">
            Casa remetente
            <select required className="block w-full rounded border p-2"
              value={originHouseId}
              onChange={e=>setOriginHouseId(e.target.value)}>
              {houses.filter(h=>mailStatus.originHouseIds.includes(h.id))
                .map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>}
          <label className="block text-sm">Destino
            <select className="block w-full rounded border p-2"
              value={mailRecipientKind}
              onChange={e=>setMailRecipientKind(e.target.value as 'house'|'narrator')}>
              <option value="house">Outra Casa</option>
              {view.profile==='jogador'&&<option value="narrator">Narrador</option>}
            </select>
          </label>
          {mailRecipientKind==='house'&&<label className="block text-sm">Casa destinatária
            <select className="block w-full rounded border p-2" required
              value={mailRecipientHouse}
              onChange={e=>setMailRecipientHouse(e.target.value)}>
              {houses.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </label>}
          <label className="block text-sm">Assunto
            <input className="block w-full rounded border p-2" required
              maxLength={180} value={mailSubject}
              onChange={e=>setMailSubject(e.target.value)}/>
          </label>
          <label className="block text-sm">Texto da missiva
            <textarea rows={6} className="block w-full rounded border p-2" required
              maxLength={18000} value={mailContent}
              onChange={e=>setMailContent(e.target.value)}/>
          </label>
          <button type="submit" className="rounded border px-4 py-2"
            disabled={busy||!mailKey||!mailSubject.trim()||!mailContent.trim()||
              (view.profile==='jogador'&&!originHouseId)||
              (mailRecipientKind==='house'&&!mailRecipientHouse)}>
            {busy?'Enviando…':'Enviar missiva'}
          </button>
        </form>}
      </section>}
      {inbox&&<section className="firebase-module space-y-2"
        hidden={activeModule!=='missivas'}>
        <h2 className="text-lg font-semibold">Missivas entregues</h2>
        <p className="text-xs">Exibindo {inbox.items.length} de {inbox.totalVisible}
          {inbox.truncated?' · Mais cartas disponíveis no acervo':''}</p>
        {inbox.items.map(m=><details key={m.source+':'+m.id}
          className="border-t py-2">
          <summary className="cursor-pointer">
            {m.canMarkRead&&!m.readAt&&<span className="mr-2 font-semibold">
              Nova
            </span>}
            {m.subject}{' '}· {m.campaignDate??m.createdAt.slice(0,10)}
          </summary>
          <p className="whitespace-pre-wrap text-sm">{m.content}</p>
          {m.canReply&&mailStatus?.canSend&&
            <button type="button" disabled={busy}
              className="mt-2 rounded border px-3 py-1 text-sm"
              onClick={()=>{
                setReplyLetter(m);setReplyContent('');setMessage('');
                setReplyKey(typeof crypto!=='undefined'&&
                  typeof crypto.randomUUID==='function'?crypto.randomUUID():null);
              }}>
              Responder
            </button>}
          {m.canMarkRead&&<div className="mt-2">
            {m.readAt?<p className="text-xs">Lida em {new Date(m.readAt).toLocaleString('pt-BR')}</p>:
              <button type="button" className="rounded border px-3 py-1 text-sm"
                disabled={busy} onClick={()=>void markMailRead(m)}>
                Marcar como lida
              </button>}
          </div>}
        </details>)}
        {replyLetter&&replyLetter.canReply&&mailStatus?.canSend&&
          <form onSubmit={sendReply} className="space-y-3 border-t pt-3">
            <h3 className="font-semibold">Responder: {replyLetter.subject}</h3>
            <p className="text-xs">Destino definido pelo Firebase a partir da missiva original.</p>
            <label className="block text-sm">Texto da resposta
              <textarea rows={5} required maxLength={18000}
                className="block w-full rounded border p-2"
                value={replyContent}
                onChange={e=>setReplyContent(e.target.value)}/>
            </label>
            <div className="flex gap-2">
              <button type="submit" className="rounded border px-4 py-2"
                disabled={busy||!replyKey||!replyContent.trim()}>
                {busy?'Respondendo…':'Enviar resposta'}
              </button>
              <button type="button" className="rounded border px-4 py-2"
                disabled={busy}
                onClick={()=>{setReplyLetter(null);setReplyContent('');setReplyKey(null);}}>
                Cancelar
              </button>
            </div>
          </form>}
      </section>}
      <section id="jornal" className="firebase-module space-y-2"
        hidden={activeModule!=='jornal'}>
        <h2 className="text-lg font-semibold">A Folha Sem Selo</h2>
        {editions.length===0?<p>Nenhuma edição publicada disponível.</p>:
          <ul>{editions.map(e=><li key={e.id} className="py-1">
            <button type="button" disabled={busy}
              className="underline text-left" onClick={()=>void openEdition(e.id)}>
              Edição {e.editionNo} — {e.title}
            </button>
          </li>)}</ul>}
        {edition&&<div className="border-t pt-4">
          <FirebaseNewspaperReader edition={edition}/>
        </div>}
      </section>
      {(view.profile==='editor'||view.profile==='narrador')&&
        (paperStatus?.canPublish?<FirebaseEditorialDesk onChanged={()=>{
          const generation=loadGeneration.current;
          setEdition(null);
          void readCloud<{items:EditionSummary[]}>('listNewspaper').then(result=>{
            if(generation===loadGeneration.current)setEditions(result.items);
          }).catch(()=>{});
        }}/>:<p className="rounded border p-4 text-sm">
          A redação será aberta após o Narrador publicar a configuração inicial no HUB.
        </p>)}
    </section>}
    {message&&<p role="alert" className="firebase-official-module-note">{message}</p>}
  </FirebaseOfficialFrame>;
}

