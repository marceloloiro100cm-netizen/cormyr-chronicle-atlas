import {CouncilTabBoundary} from './CouncilTabBoundary';
import {useTranslation} from '@/lib/i18n/context';
import './player-workspace.css';
import { useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, useRef, useState, type MouseEvent } from 'react';
import { workspaceDb } from '@/lib/firebase-workspace/db';
import { ChangePassword, ChangePasswordButton } from '@/components/change-password';
import { NpcHub, CollapsibleText } from '@/components/npc-hub';
import {useWeekFestivals,WeekFestivalBanner} from '@/components/calendar/hub-temporal/week-festivals';
import { CampaignShell } from '@/components/campaign-shell';
import {FirebaseNarratorWeekDraft} from '@/components/calendar/FirebaseNarratorWeekDraft';
import { Button } from '@/components/ui/button';
import { CampaignContent } from '@/components/campaign-content';
import { narrativeText } from '@/lib/campaign-content';
import { isFichaCasa, isFichaPersonagem } from '@/lib/ficha';
import { unreadReceivedCount, type LetterRow } from '@/lib/letters';
import {clearRepresentationQueryCache} from '@/lib/auth/session-boundary';
import {CAMPAIGN_ACCESS_SCOPE_KEY,CAMPAIGN_ACCESS_SCOPE_POLL_MS,loadCampaignAccessScope,clearRevokedAccessCache} from '@/lib/auth/campaign-access-scope';
import {NARRATOR_ACCESS_REVOKED_KEY,canReleaseNarratorLock,watchNarratorPrivateReadRevocations,type NarratorRevocationMarker} from '@/lib/auth/narrator-revocation';
import { loadPanel,loadFirebasePanelMail } from '@/components/players/panel-data';
import { RecordList, RecordEditor, RecordForm } from '@/components/players/records';
import { MissivasTab } from '@/components/players/missivas-tab';
import {EditorMailReader} from '@/components/players/editor-mail-reader';
import {MissivasArea} from '@/components/players/chancelaria/MissivasArea';
import {yourTurnCount,type MailRow,type ReplyRow} from '@/components/players/chancelaria/chancelaria-model';
import {CouncilOpening} from '@/components/firebase/CouncilOpening';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';
import {useUnreadNewspaperCount,useUnseenCommissionAnswers} from '@/components/newspaper/newspaper-notifications';
import { HouseIdentity } from '@/components/players/house-identity';
import {HousePlaylistButton} from '@/components/players/house-playlist-button';
import {PlayerWeekDashboard} from '@/components/players/PlayerWeekDashboard';
import {heraldicHouseKey,type HeraldicHouse} from '@/lib/house/heraldry';
import { NarratorMissivasHub, NARRATOR_MENU } from '@/components/players/narrator-missives-hub';
import {NarratorWorkspace,RepresentationOptions} from '@/components/players/narrator/NarratorWorkspace';
import {NarratorCouncil} from '@/components/players/narrator/NarratorCouncil';
import {NESTED_URL_PARAMS,hrefWithParams,isPlainLeftClick,readUrlParam,setUrlParams,useUrlParam,useUrlSearch} from '@/lib/navigation/url-state';

// Módulos pesados carregados sob demanda por aba/seção para acelerar a abertura do Conselho.
const NewspaperHub=lazy(()=>import('@/components/newspaper/NewspaperHub').then(m=>({default:m.NewspaperHub})));
const FichaTab=lazy(()=>import('@/components/players/ficha-tab').then(m=>({default:m.FichaTab})));
/** Teia do Narrador em modo de consulta, só para a Redação do Editor-Chefe. */
const RedacaoTeia=lazy(()=>import('@/components/relations/FirebaseNarratorRelations')
  .then(m=>({default:()=> <m.FirebaseNarratorRelations readOnly/>})));
const GalleryTab=lazy(()=>import('@/components/players/gallery-tab').then(m=>({default:m.GalleryTab})));
const AdminPanel=lazy(()=>import('@/components/players/admin-panel').then(m=>({default:m.AdminPanel})));
const CampaignCalendar=lazy(()=>import('@/components/calendar/calendar').then(m=>({default:m.CampaignCalendar})));
const NarratorCalendar=lazy(()=>import('@/components/calendar/narrator-calendar').then(m=>({default:m.NarratorCalendar})));
const PlayerRepresentation=lazy(()=>import('@/components/player-representation').then(m=>({default:m.PlayerRepresentation})));
const GmEventos=lazy(()=>import('@/components/gm-panels').then(m=>({default:m.GmEventos})));
const GmAventuras=lazy(()=>import('@/components/gm-panels').then(m=>({default:m.GmAventuras})));
const FirebaseAccountManager=lazy(()=>import('@/components/firebase/FirebaseAccountManager').then(m=>({default:m.FirebaseAccountManager})));
const SpyNarratorDossiers=lazy(()=>import('@/components/house/espionage/spy-dossier-panel').then(m=>({default:m.SpyNarratorDossiers})));
const tabLoading=<p role="status" className="py-4 text-sm opacity-75">Carregando módulo…</p>;
/** Abas que pertencem à Casa e aparecem como seções dela. */
const HOUSE_TABS=['casa','ficha','galeria','documentos'];



/**
 * Área interna original da segunda temporada (Conselho dos jogadores, do
 * Narrador e do Editor-Chefe). Compartilhada pela rota legada /jogadores e
 * pela área interna exibida após o login Firebase (/firebase-access).
 */
export type PlayersAreaProps={
  /** Substitui a saída padrão (Supabase + /auth), por exemplo pelo logout Firebase. */
  onSignOut?:(()=>void)|undefined;
  /** Oculta o módulo de batalha mesmo quando habilitado no build. */
};
/** Encerra a sessão limpando o cache privado antes de sair. */
function useAreaSignout(onSignOut:PlayersAreaProps['onSignOut']){
  const qc=useQueryClient(),navigate=useNavigate();
  return async()=>{
    await qc.cancelQueries();qc.clear();
    if(onSignOut){onSignOut();return;}
    await workspaceDb.auth.signOut();
    await navigate({to:'/auth',search:{next:'/'},replace:true});
  };
}

/**
 * Representação do Narrador: escolher o jogador não troca a identidade;
 * só o botão "Entrar" inicia a sessão representada (uma seta no teclado
 * dentro do seletor não dispara mais a RPC).
 */
function RepresentAsPlayer({players,houses,selfUserId,onStart}:{
  players:Parameters<typeof RepresentationOptions>[0]['players'];
  houses:Parameters<typeof RepresentationOptions>[0]['houses'];
  selfUserId:string;onStart:(playerId:string)=>Promise<void>;
}){
  const [playerId,setPlayerId]=useState(''),[busy,setBusy]=useState(false);
  return <form className="nw-represent-form" onSubmit={async e=>{
    e.preventDefault();if(!playerId||busy)return;
    setBusy(true);try{await onStart(playerId);setPlayerId('');}finally{setBusy(false);}
  }}>
    <select aria-label="Acessar como jogador" className="nw-represent" value={playerId} onChange={e=>setPlayerId(e.target.value)}>
      <option value="">Acessar como jogador…</option>
      <RepresentationOptions players={players} houses={houses} selfUserId={selfUserId}/>
    </select>
    <Button type="submit" size="sm" variant="outline" disabled={!playerId||busy} aria-label="Entrar como o jogador escolhido">{busy?'Entrando…':'Entrar'}</Button>
  </form>;
}

/** Negativas do servidor (nunca repetidas): sessão, perfil ou vínculo recusados. */
const ACCESS_DENIAL=/access_denied|authentication_required|invalid_access_scope|não autorizad|Identidade alterada|divergentes|expirada/i;
/** Access can be revoked without any Supabase auth event. The live route
 * must first prove the CURRENT memberships before showing cached private data.
 * Refetch on focus/reconnect, plus a 15s fallback for missed RLS Realtime.
 */
export function PlayersArea({onSignOut}:PlayersAreaProps={}){
  const qc=useQueryClient();
  const signout=useAreaSignout(onSignOut);
  const scope=useQuery({
    queryKey:CAMPAIGN_ACCESS_SCOPE_KEY,
    queryFn:loadCampaignAccessScope,
    refetchInterval:CAMPAIGN_ACCESS_SCOPE_POLL_MS,
    refetchIntervalInBackground:false,
    refetchOnWindowFocus:'always',
    refetchOnReconnect:'always',
    // Uma oscilação de rede não pode derrubar o Conselho e apagar o que está
    // sendo escrito. Negativas de acesso continuam bloqueando na hora.
    retry:(failures,error)=>failures<2&&!ACCESS_DENIAL.test(error instanceof Error?error.message:''),
    retryDelay:1500,
    staleTime:0,
  });
  // An administrative RPC denial locks the ENTIRE workspace immediately, not
  // just the calendar tab. Never trust the old role while the new RPC is pending.
  const revoked=useQuery({
    queryKey:NARRATOR_ACCESS_REVOKED_KEY,
    queryFn:async()=>null as NarratorRevocationMarker|null,
    enabled:false,
    initialData:null as NarratorRevocationMarker|null,
  });
  useEffect(()=>{
    if(!revoked.data)return;
    if(canReleaseNarratorLock(revoked.data,{
      dataUpdatedAt:scope.dataUpdatedAt,
      hasData:Boolean(scope.data),
      isError:scope.isError,
      isFetching:scope.isFetching,
    }))qc.setQueryData(NARRATOR_ACCESS_REVOKED_KEY,null);
  },[qc,revoked.data?.revokedAt,scope.dataUpdatedAt,scope.data?.fingerprint,scope.isError,scope.isFetching]);
  // Scope is the only source of admin authority; a failed private temporal
  // read still removes private QueryCache data and locks the entire workspace.
  useEffect(()=>{
    if(!scope.data?.admin||revoked.data)return;
    return watchNarratorPrivateReadRevocations(qc);
  },[qc,scope.data?.admin,revoked.data?.revokedAt]);
  const previous=useRef<string|null>(null);
  const [approved,setApproved]=useState<string|null>(null);
  useEffect(()=>{
    if(scope.isError){
      clearRevokedAccessCache(qc);
      previous.current=null;
      setApproved(null);
      return;
    }
    const next=scope.data?.fingerprint;
    if(!next||next===previous.current)return;
    if(previous.current!==null){
      // Revoke stale letters, administrative controls, and House forms before
      // mounting the newly authorized workspace. Server RLS remains mandatory.
      clearRevokedAccessCache(qc);
      sessionStorage.removeItem('campaign-selected-house');
    }
    previous.current=next;
    setApproved(next);
  },[qc,scope.data?.fingerprint,scope.isError]);
  if(revoked.data)return <CouncilOpening><section role="alert">
    <p>O acesso de Narrador foi suspenso enquanto as permissões são conferidas de novo. Nada foi apagado.</p>
    <div className="campaign-actions"><Button onClick={()=>void scope.refetch()}>Verificar permissões novamente</Button>
    <Button variant="outline" onClick={()=>void signout()}>Sair</Button></div>
  </section></CouncilOpening>;
  if(scope.isError)return <CouncilOpening><section role="alert">
    <p>Não foi possível confirmar seus vínculos com a campanha. Por segurança, o acervo reservado fica fechado até a próxima verificação.</p>
    <div className="campaign-actions"><Button onClick={()=>void scope.refetch()}>Tentar novamente</Button>
    <Button variant="outline" onClick={()=>void signout()}>Sair</Button></div>
    {scope.error instanceof Error&&<details className="campaign-tech-detail"><summary>Detalhe técnico</summary><code>{scope.error.message}</code></details>}
  </section></CouncilOpening>;
  // Mesma tela de abertura do login até o acervo carregar (uma única tela).
  if(!scope.data||approved!==scope.data.fingerprint)return <CouncilOpening/>;
  // Mandatory first-login password change precedes all private campaign reads.
  // A freshly provisioned player cannot rely on loadPanel(), since its RLS
  // queries may be restricted until the credential is rotated.
  if(!scope.data.admin&&scope.data.playerId&&
    (!scope.data.active||scope.data.passwordChangeRequired))
   return <CampaignShell>
    <h1>{scope.data.active?'Altere sua senha para continuar':'Acesso à campanha inativo'}</h1>
    {scope.data.passwordChangeRequired&&scope.data.active&&<ChangePassword/>}
    <Button variant="outline" onClick={signout}>Sair</Button>
   </CampaignShell>;
  if(scope.data.profile==='editor')return <EditorialWorkspace key={approved} expectedUserId={scope.data.userId} onSignOut={onSignOut}/>;
  if(scope.data.profile!=='jogador'&&scope.data.profile!=='narrador')return <CouncilOpening><section role="alert">
    <p>Esta conta entrou, mas ainda não tem um papel na campanha. Peça ao Narrador para vinculá-la a uma Casa.</p>
    <div className="campaign-actions"><Button variant="outline" onClick={()=>void signout()}>Sair</Button></div>
  </section></CouncilOpening>;
  return <PlayersWorkspace key={approved} expectedUserId={scope.data.userId} onSignOut={onSignOut}/>;
}
function EditorialWorkspace({expectedUserId,onSignOut}:{expectedUserId:string;onSignOut:PlayersAreaProps['onSignOut']}){
  const signout=useAreaSignout(onSignOut);
  // Editor-Chefe lê as missivas entregues (somente leitura) para escrever o Jornal:
  // um item do menu da Redação, acima de Configurações.
  // A Teia de Relações entra no mesmo menu, em modo de consulta: o servidor
  // só libera as leituras ao Editor-Chefe e recusa qualquer escrita.
  return <Suspense fallback={tabLoading}><NewspaperHub userId={expectedUserId} editor editorial onSignout={()=>{void signout();}}
    missivas={<EditorMailReader userId={expectedUserId}/>}
    {...(firebaseWorkspaceClient()!==null?{teia:<Suspense fallback={<p role="status">Carregando Teia de Relações…</p>}>
      <RedacaoTeia/></Suspense>}:{})}/></Suspense>;
}
function PlayersWorkspace({expectedUserId,onSignOut}:{expectedUserId:string;onSignOut:PlayersAreaProps['onSignOut']}){
  const {t}=useTranslation();
  const qc=useQueryClient();
  const signout=useAreaSignout(onSignOut);
  // A área interna Firebase não exibe o módulo de batalha.
  const firebaseMode=firebaseWorkspaceClient()!==null;
  const {data:baseData,error,isPending}=useQuery({queryKey:['campaign-panel'],queryFn:loadPanel});
  const mailbox=useQuery({
    queryKey:['campaign-panel-mail',expectedUserId],
    queryFn:loadFirebasePanelMail,
    enabled:firebaseMode&&Boolean(baseData),
    staleTime:30_000,
    retry:1,
  });
  const data=baseData&&mailbox.data?{...baseData,...mailbox.data}:baseData;
  const {count:editionsUnread}=useUnreadNewspaperCount(expectedUserId);
  const commissionAnswers=useUnseenCommissionAnswers(expectedUserId);
  const newspaperUnread=editionsUnread+commissionAnswers;
  // Hub Temporal V2.1: bolinha de festival na aba Calendário dos jogadores.
  const weekFestivals=useWeekFestivals(firebaseMode&&baseData!==undefined&&!baseData.admin,expectedUserId);
  // Aba, Casa e módulo ficam no endereço: cada tela pode ser aberta em nova guia.
  const [tabParam,setTabParam]=useUrlParam('aba','',{reset:NESTED_URL_PARAMS}),[house,setHouseParam]=useUrlParam('casa',''),[section,setSectionParam]=useUrlParam('secao','painel',{reset:NESTED_URL_PARAMS});
  const [mailHouse]=useUrlParam('filtroCasa','');
  useUrlSearch();
  const [message,setMessage]=useState(''),[representing,setRepresenting]=useState(false),[representedTheme,setRepresentedTheme]=useState<HeraldicHouse|null>(null);
  // Jogador e Narrador abrem na Casa: a Mesa do Conselho é o resumo da semana.
  // Bookmarks for retired tabs (e.g. batalha) must still open a usable panel.
  const tab=HOUSE_TABS.includes(tabParam)||tabParam==='calendario'||
    (!data?.admin&&(tabParam==='missivas'||tabParam==='jornal'))?tabParam:'casa';
  const setTab=(id:string)=>setTabParam(id);
  const setHouse=(id:string)=>setHouseParam(id);
  const setSection=(id:string)=>setSectionParam(id);
  // Abrir o Calendário apaga a bolinha de festival desta semana.
  useEffect(()=>{if(tab==='calendario'&&weekFestivals.unseen)weekFestivals.markSeen();},[tab,weekFestivals.unseen]);// eslint-disable-line react-hooks/exhaustive-deps
  /** Link real de uma aba ou módulo (nova guia, Ctrl+clique); clique comum troca aqui mesmo. */
  const tabLink=(changes:Record<string,string|null>,go:()=>void)=>({href:hrefWithParams(changes,NESTED_URL_PARAMS),
    onClick:(e:MouseEvent<HTMLAnchorElement>)=>{if(!isPlainLeftClick(e))return;e.preventDefault();go();}});
  const refresh=async()=>{
    await Promise.all([
      qc.invalidateQueries({queryKey:['campaign-panel']}),
      ...(firebaseMode?[qc.invalidateQueries({queryKey:['campaign-panel-mail',expectedUserId]})]:[]),
    ]);
  };
  useEffect(()=>{
    // Sem Casa no endereço, retoma a última Casa escolhida nesta aba.
    if(!readUrlParam('casa')){const stored=sessionStorage.getItem('campaign-selected-house');if(stored)setUrlParams({casa:stored},{replace:true});}
    let debounce:ReturnType<typeof setTimeout>|null=null;
    const channel=workspaceDb.channel('campaign-'+crypto.randomUUID())
      .on('postgres_changes',{event:'*',schema:'public'},()=>{
        if(debounce)clearTimeout(debounce);
        debounce=setTimeout(()=>{
          void qc.invalidateQueries({queryKey:CAMPAIGN_ACCESS_SCOPE_KEY});
          void qc.invalidateQueries({queryKey:['campaign-panel']});
          void qc.invalidateQueries({queryKey:['sync-queue']});
          debounce=null;
        },400);
      }).subscribe();
    return()=>{if(debounce)clearTimeout(debounce);void workspaceDb.removeChannel(channel);};
  },[qc]);
  if(isPending)return <CouncilOpening/>;
  if(data&&data.user.id!==expectedUserId)return <p role="status">Revalidando a identidade do acervo…</p>;
  if(error||!data){
    return <CampaignShell><h1>Não foi possível abrir o Conselho</h1>
      <p role="alert">O acervo da campanha não respondeu agora. Seus textos e cartas continuam guardados.</p>
      <div className="campaign-actions"><Button onClick={()=>void refresh()}>Tentar novamente</Button>
      <Button variant="outline" onClick={()=>void signout()}>Sair</Button></div>
      {error instanceof Error&&<details className="campaign-tech-detail"><summary>Detalhe técnico</summary><code>{error.message}</code></details>}
    </CampaignShell>;
  }
  const mailPanel=firebaseMode&&(mailbox.isPending||mailbox.isError)
    ?<section role="status" className="campaign-form">
      <p>{mailbox.isPending?'Carregando Missivas…':
        'As Missivas estão temporariamente indisponíveis. As demais áreas da campanha continuam acessíveis.'}</p>
      {mailbox.isError&&<Button variant="outline" onClick={()=>void mailbox.refetch()}>Tentar novamente</Button>}
    </section>:null;
  const me=data.players.find(p=>p.user_id===data.user.id);
  if(me&&!data.admin&&(!me.active||me.require_password_change))return <CampaignShell><h1>{me.active?'Altere sua senha para continuar':'Acesso à campanha inativo'}</h1>{me.require_password_change&&<ChangePassword/>}<Button variant="outline" onClick={signout}>Sair</Button></CampaignShell>;
  const authorized=data.admin?data.houses.filter(h=>h.active&&h.season===2):data.houses.filter(h=>data.members.some(m=>m.house_id===h.id&&m.player_id===me?.id));
  const current=data.admin?(authorized.find(h=>h.id===house)??authorized[0]):(authorized.find(h=>h.id===me?.roster_house_id)??authorized[0]);
  const canEdit=data.admin||data.members.some(m=>m.player_id===me?.id&&m.house_id===current?.id&&m.can_edit);
  const openRound=data.rounds.filter(r=>r.status==='open').map(r=>r.number).sort((a,b)=>b-a)[0]??null;
  const editHouses=new Set(data.members.filter(m=>m.player_id===me?.id&&m.can_edit).map(m=>m.house_id));
  const unread=firebaseMode
    ?yourTurnCount(data.letters as MailRow[],data.replies as ReplyRow[],data.receipts,data.user.id,data.admin,openRound,editHouses,me?.id,me?.roster_house_id)
    :unreadReceivedCount(data.letters as LetterRow[],data.replies,data.receipts,data.user.id,data.admin);
  const afterSave=async()=>{await refresh();if(!current)return;setMessage(t('workspace.player.saved'));};
  const playerTabs:Record<string,string>={
    casa:t('nav.house'),missivas:t('nav.missives'),calendario:t('ficha.calendar'),jornal:t('workspace.player.paper'),
    ficha:t('nav.sheet'),galeria:t('workspace.player.gallery'),documentos:t('nav.documents'),
  };
  const conselho=!current&&!data.admin?<section>
    <h2>{t('workspace.player.pending')}</h2>
    <p>{t('workspace.player.contact')}</p>
    <details className="campaign-tech-detail"><summary>{t('workspace.player.account')}</summary><code>{data.user.id}</code></details>
  </section>:<>
    <div className="campaign-toolbar">
      {current&&<HouseIdentity house={current}/>}
      {current&&<HousePlaylistButton key={current.id} houseName={current.name}/>}
      {data.admin&&<select aria-label="Selecionar casa para administração" value={current?.id??''} onChange={e=>{setHouse(e.target.value);sessionStorage.setItem('campaign-selected-house',e.target.value);}}>{authorized.map(h=><option value={h.id} key={h.id}>{h.name}</option>)}</select>}
    </div>
    {/* Quatro abas principais; Ficha, Galeria e Documentos vivem dentro da Casa
        (os endereços ?aba=ficha|galeria|documentos continuam válidos). */}
    <nav className="campaign-tabs" aria-label="Painel do jogador">{[['casa','Casa'],...(!data.admin?[['missivas','Missivas']]:[]),['calendario','Calendário'],...(!data.admin?[['jornal','Jornal']]:[])].map(([id,label])=>{const active=id==='casa'?HOUSE_TABS.includes(tab):tab===id;return <Button asChild key={id} variant={active?'default':'outline'}><a {...tabLink({aba:id??'casa'},()=>setTab(id??'casa'))} aria-current={active?'page':undefined} aria-label={id==='calendario'&&weekFestivals.unseen?'Calendário: festival nesta semana':id==='jornal'&&newspaperUnread>0?`Jornal: ${newspaperUnread} novidade(s)`:id==='missivas'&&unread>0?`${label}: ${unread} missiva${unread===1?'':'s'} aguardando sua resposta`:undefined}>{data.admin?label:playerTabs[id??'casa']}{id==='calendario'&&weekFestivals.unseen&&<span className="campaign-tab-count" aria-hidden="true">✦</span>}{id==='missivas'&&unread>0&&<span className="campaign-tab-count" aria-hidden="true">{unread}</span>}{id==='jornal'&&newspaperUnread>0&&<span className="campaign-tab-count" aria-hidden="true">{newspaperUnread}</span>}</a></Button>;})}</nav>
    {HOUSE_TABS.includes(tab)&&<nav className="campaign-subtabs" aria-label="Seções da Casa">{[['casa','Resumo'],['ficha','Ficha'],['galeria','Galeria'],['documentos','Documentos']].map(([id,label])=>
      <a key={id} {...tabLink({aba:id??'casa'},()=>setTab(id??'casa'))} aria-current={tab===id?'page':undefined}>{data.admin?label:id==='casa'?t('workspace.player.overview'):playerTabs[id??'casa']}</a>)}</nav>}
    <Suspense fallback={tabLoading}>
    <CouncilTabBoundary key={tab}>
    {tab==='casa'&&current&&<>{!data.admin&&<PlayerWeekDashboard house={current} data={data} unreadMail={unread} mailStatus={firebaseMode&&mailbox.isError?'error':firebaseMode&&mailbox.isPending?'loading':'ready'} newspaperUnread={newspaperUnread} weekFestivals={weekFestivals.festivals} onOpenTab={(nextTab,extra)=>setUrlParams({aba:nextTab,...(extra??{})},{reset:NESTED_URL_PARAMS})}/>}<section className="player-house-story">
      {current.region&&<p className="campaign-eyebrow">{current.region}</p>}
      <h2>{current.name}</h2><CampaignContent content={narrativeText(current.details)}/>
    </section><CollapsibleText title={<h2>{t('workspace.player.houseTexts')}</h2>}><RecordList rows={data.records.filter(r=>r.house_id===current.id&&r.kind!=='document'&&r.kind!=='character'&&!isFichaCasa(r.title,r.content)&&!isFichaPersonagem(r.title,r.content)&&Boolean(narrativeText(r.content)))} narrativeOnly canEdit={canEdit} onSave={afterSave}/></CollapsibleText></>}
    {tab==='galeria'&&current&&<GalleryTab key={current.id} houseId={current.id}
     houseName={current.name} records={data.records.filter(r=>r.house_id===current.id)}/>}
    {tab==='calendario'&&<><WeekFestivalBanner festivals={weekFestivals.festivals}/><CampaignCalendar/></>}
    {tab==='ficha'&&current&&<FichaTab key={current.id} playerId={me?.id} admin={data.admin} npcManager={<NpcHub records={data.records.filter(r=>r.house_id===current.id)} houseId={current.id} playerId={me?.id} admin={data.admin} canEdit={canEdit} onSave={afterSave} renderEditor={row=><RecordEditor row={row} canEdit={canEdit} onSave={afterSave}/>}/>} current={current} records={data.records.filter(r=>r.house_id===current.id)} canEdit={canEdit} onSave={afterSave}/>}
    {tab==='documentos'&&current&&<><h2>{t('workspace.player.houseDocuments')}</h2><RecordList rows={data.records.filter(r=>r.house_id===current.id&&r.kind==='document')} canEdit={canEdit} onSave={afterSave}/>{canEdit&&<RecordForm houseId={current.id} playerId={me?.id} admin={data.admin} onSave={afterSave} kind="document"/>}</>}
    {tab==='jornal'&&!data.admin&&<NewspaperHub userId={data.user.id} editor={false} {...(current?{houseId:current.id}:{})}/>}
    {tab==='missivas'&&!data.admin&&(mailPanel??<MissivasArea data={data} me={me} onSave={afterSave} onError={setMessage} onManage={id=>{sessionStorage.setItem('campaign-selected-house',id);setUrlParams({casa:id,aba:'ficha'},{reset:NESTED_URL_PARAMS});}} classic={<MissivasTab data={data} me={me} onSave={afterSave} onError={setMessage} onManage={id=>{sessionStorage.setItem('campaign-selected-house',id);setUrlParams({casa:id,aba:'ficha'},{reset:NESTED_URL_PARAMS});}}/>}/>)}
    </CouncilTabBoundary>
    </Suspense>
    </>;
  if(data.admin&&representing)return <CampaignShell heraldry={representedTheme}><Suspense fallback={tabLoading}><PlayerRepresentation onHouseTheme={setRepresentedTheme} onReturn={()=>{clearRepresentationQueryCache(qc);setRepresentedTheme(null);setRepresenting(false);void refresh();}}/></Suspense></CampaignShell>;
  if(data.admin){
    // Visão do Narrador (layout v5): cabeçalho de uma linha, rail de módulos e área do módulo em tela cheia.
    const goSection=(id:string)=>setSection(id);
    const manage=(id:string)=>{sessionStorage.setItem('campaign-selected-house',id);setUrlParams({casa:id,aba:'ficha',secao:null},{reset:NESTED_URL_PARAMS});
      requestAnimationFrame(()=>document.getElementById('nw-house-admin')?.scrollIntoView({behavior:'smooth',block:'start'}));};
    const narratorSection=data.admin?<div className={'narrator-section'+(section==='missivas'?' narrator-section--app':'')}><Suspense fallback={tabLoading}>{section==='acessos-firebase'?
      // Contas: gestão unificada de jogadores e Editor-Chefe (sem chaves técnicas de migração).
      <div className="nw-page nw-accounts">
        {firebaseWorkspaceClient()!==null
          ?<FirebaseAccountManager houses={data.houses}/>
          :<section aria-label="Administração"><h2 className="nw-group-title">Administração</h2><AdminPanel data={data} onSave={afterSave}/></section>}
      </div>:
      section==='missivas'?(mailPanel??<MissivasArea data={data} me={me} onSave={()=>{void refresh();}} onError={setMessage} onManage={manage}
        onOpenHub={()=>goSection('calendario')} initialHouse={mailHouse||undefined}
        classic={<NarratorMissivasHub filterHost={null} data={data} me={me} onSave={()=>{void refresh();}} onError={setMessage} onManage={manage}/>}/>):
      <div className="nw-page">{section==='jornal'?<NewspaperHub userId={data.user.id} editor/>:section==='calendario'?firebaseWorkspaceClient()!==null?<FirebaseNarratorWeekDraft/>:<NarratorCalendar/>:section==='dossies'?<SpyNarratorDossiers/>:section==='eventos'?<GmEventos/>:section==='aventuras'?<GmAventuras/>:
        <NarratorCouncil records={data.records} members={data.members} houses={authorized} players={data.players} onOpenMail={id=>setUrlParams({secao:'missivas',filtroCasa:id},{reset:NESTED_URL_PARAMS})} onOpenSheet={manage}>{conselho}</NarratorCouncil>}</div>}</Suspense></div>:null;
    return <NarratorWorkspace menu={NARRATOR_MENU}
      extra={['acessos-firebase','Configurações e administração'] as const}
      section={section} onSection={goSection} sectionHref={id=>hrefWithParams({secao:id==='painel'?null:id},NESTED_URL_PARAMS)} unread={unread} openRound={openRound}
      represent={<RepresentAsPlayer players={data.players} houses={data.houses} selfUserId={data.user.id}
        onStart={async playerId=>{const r=await workspaceDb.rpc('start_campaign_representation',{p_player:playerId});if(r.error)setMessage(r.error.message);else {clearRepresentationQueryCache(qc);setRepresenting(true);}}}/>}
      account={<><ChangePasswordButton/><Button variant="outline" onClick={signout}>Sair</Button></>}
      message={message} onDismissMessage={()=>setMessage('')}>{narratorSection}</NarratorWorkspace>;
  }
  return <CampaignShell player heraldry={!data.admin&&current?heraldicHouseKey(current.name):null}><div className="campaign-heading"><div><p className="campaign-eyebrow">{t('workspace.player.council')}</p><h1>{me?.name??'Área dos jogadores'}</h1></div><div className="campaign-actions"><ChangePasswordButton/><Button variant="outline" onClick={signout}>{t('common.signOut')}</Button></div></div>
    {message&&<div className="campaign-status-banner" role="status" aria-live="polite">{message}</div>}
    {conselho}
  </CampaignShell>;
}
