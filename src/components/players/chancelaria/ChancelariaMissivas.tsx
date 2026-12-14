import {useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {CampaignContent,ImagePicker,uploadImages,uploadAttachments,type PendingImage} from '@/components/campaign-content';
import {DesdiaDateBar} from '@/components/calendar/desdia-date-bar';
import {MailComposer,replaceMailDraft} from '@/components/players/mail-compose';
import {ChancelariaReplyComposer,type ReplySubmitPayload} from './ChancelariaReplyComposer';
import {copyTextToClipboard,formatConversationForAI} from './copy-thread';
import {resolveLinkNames,useMailLinkCatalog,useMailPriorityBalance,type PriorityBalances,type MailLinkOptionHouse} from '@/lib/mail/link-labels';
import {NarratorMailNotes} from '@/components/players/narrator-mail-notes';
import {LetterConsequences,type LetterConsequenceRow} from '@/components/players/letter-consequences';
import {useCampaignTime} from '@/lib/calendar/campaign-time';
import {dateKey,formatDate,formatCampaignPeriod,isSameCampaignPeriod} from '@/lib/calendar/harptos';
import {datedMail} from '@/lib/calendar/mail';
import {replyMutationKey,clearReplyMutationKey,rememberUploadedReply,recoveredUploadedReply,clearUploadedReply} from '@/lib/mail/reply-draft-recovery';
import {mailWeekTimeline} from '@/lib/weekly-delivery';
import type {Panel} from '@/components/players/panel-data';
import {readUrlParam,setUrlParams,urlLinkProps,useUrlParam,useUrlSearch} from '@/lib/navigation/url-state';
import {HouseMark,Icon,NARRATOR_NARROW,useMedia} from '@/components/players/narrator/narrator-ui';
import {HouseQuickDrawer} from './HouseQuickDrawer';
import {MailDownloadMenu} from './MailDownloadMenu';
import {buildMailFile,collectMailArchive,saveMailFile,type MailDownloadFormat} from '@/lib/mail/mail-download';
import {
  buildConversations,conversationNoAction,conversationUnread,isActionableTurn,lastAuthor,queueMembers,weeklyActionDecisions,matchesPlayerDecision,playerDecisionWeeks,consecutiveNeglectedWeeks,type PlayerDecisionFilter,
  type MailRow,type ReplyRow,type Conversation,type QueueId,type QueueContext,
} from './chancelaria-model';
import {narrationGroupIdForRegion} from '@/lib/mail-groups';
import {countsAsPriority} from '../../../server/firebase/mail-action-priority.mjs';
import './chancelaria-narrador.css';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

/**
 * Chancelaria de Missivas do Jogador (layout v5): pastas à esquerda com
 * seletor compacto no celular, lista com brasões e prévia, leitura em
 * pergaminho, escrita ampla no lugar do leitor, atalhos de teclado e gaveta
 * rápida "Minha Casa" (saldos, Corte, Exército e projetos).
 */
const loose=(name:string,args:Record<string,unknown>)=>
  (workspaceDb.rpc as unknown as (this:unknown,n:string,a:Record<string,unknown>)=>
    PromiseLike<{data:unknown;error:{message:string}|null}>).call(workspaceDb,name,args);
type MailPage={total:number;letters:MailRow[];replies:ReplyRow[];revision?:string};
async function allMail(trash:boolean,previous?:MailPage):Promise<MailPage>{
  const snapshot=await loose('mail_player_snapshot',{p_trash:trash,...(previous?.revision?{p_revision:previous.revision}:{})});
  if(!snapshot.error){
    const data=snapshot.data as MailPage&{unchanged?:boolean};
    if(data?.unchanged&&previous)return previous;
    if(Array.isArray(data?.letters)&&Array.isArray(data?.replies))return data;
  }else if(!/not_implemented|not_supported|unknown|404|501/i.test(snapshot.error.message))throw Error(snapshot.error.message);
  // Compatibility for older previews; bound the concurrent requests.

  const page=async(n:number)=>{
    const r=await loose(trash?'mail_trash_page':'mail_page',{p_filters:{},p_page:n,p_size:50});
    if(r.error)throw Error(r.error.message);
    return r.data as MailPage;
  };
  const first=await page(0);
  const count=Math.min(Math.ceil(first.total/50),200);
  const rest:MailPage[]=[];
  for(let start=1;start<count;start+=4)rest.push(...await Promise.all(Array.from({length:Math.min(4,count-start)},(_,i)=>page(start+i))));
  const pages=[first,...rest];
  return {total:first.total,letters:pages.flatMap(p=>p.letters),replies:pages.flatMap(p=>p.replies)};
}

const PLAYER_QUEUES:QueueId[]=['attention','yourturn','waiting','scheduled','drafts','trash','all'];
const QUEUE_TEXT:Record<QueueId,[string,string,string]>={
  attention:['Precisa de atenção','Cartas ou respostas novas para você','alert'],
  yourturn:['Sua vez','A última palavra não é sua','reply'],
  waiting:['Aguardando outros','Você escreveu por último','wait'],
  mediation:['Mediação','Cartas entre Casas (acompanhamento)','scale'],
  scheduled:['Programadas','Saem quando a semana delas abrir','hour'],
  drafts:['Rascunhos','Ainda não enviadas','file'],
  trash:['Lixeira','Canceladas ou excluídas, com restauração','trash'],
  all:['Todas','Tudo o que você pode ler','inbox'],
};
const plain=(text:string)=>text.replace(/!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/[#*_>`]/g,'').replace(/\s+/g,' ').trim();
const str=(value:unknown)=>typeof value==='string'&&value?value:null;
type Compose={subject:string;content:string}|null|false;

function readLocalReplyDraft(key:string):string{
  try{return localStorage.getItem(key)??sessionStorage.getItem(key)??'';}catch{return '';}
}
function writeLocalReplyDraft(key:string,value:string){
  try{
    if(value)localStorage.setItem(key,value);
    else{localStorage.removeItem(key);sessionStorage.removeItem(key);}
  }catch{/* armazenamento indisponível */}
}

export function ChancelariaMissivas({data,me,onSave,onError,onManage}:{
  data:Panel;me:Panel['players'][number]|undefined;onSave:()=>void;onError:(m:string)=>void;
  onManage?:((house:string)=>void)|undefined;onClassic?:(()=>void)|undefined;
}){
  const qc=useQueryClient();
  const admin=data.admin,uid=data.user.id;
  const narrow=useMedia(NARRATOR_NARROW);
  const [queueParam]=useUrlParam('pasta','attention');
  const queue:QueueId=queueParam in QUEUE_TEXT?queueParam as QueueId:'attention';
  const [selectedParam]=useUrlParam('carta','');
  const selected=selectedParam||null;
  const [composeParam]=useUrlParam('compor','');
  const setSelected=(id:string|null,replace=false)=>setUrlParams({carta:id,compor:null},{replace});
  useUrlSearch();
  const [pane,setPane]=useState<'list'|'reader'|'compose'>(()=>readUrlParam('compor')==='1'?'compose':readUrlParam('carta')?'reader':'list');
  const [search,setSearch]=useState('');
  const [week,setWeek]=useState('');
  const [decision,setDecision]=useState<PlayerDecisionFilter>('todos');
  const [decisionWeek,setDecisionWeek]=useState('current');
  const [longNeglect,setLongNeglect]=useState(false);
  const [visibleCount,setVisibleCount]=useState(50);
  const [showSummary,setShowSummary]=useState(false);
  const [timeline,setTimeline]=useState(false);
  const [compose,setCompose]=useState<Compose>(()=>readUrlParam('compor')==='1'?null:false);
  const [houseDrawerOpen,setHouseDrawerOpen]=useState(false);
  const [filtersOpen,setFiltersOpen]=useState(false);
  const [message,setMessage]=useState('');
  const [exporting,setExporting]=useState(false);
  const exportLock=useRef(false);
  const {data:clock}=useCampaignTime();
  const {data:linkCatalog}=useMailLinkCatalog(true);
  const {data:priorityData,error:priorityError,isFetching:priorityFetching,dataUpdatedAt:priorityUpdatedAt}=useMailPriorityBalance(true);
  const actionEconomy=(priorityData?.actionEconomy??linkCatalog?.actionEconomy)===true;
  const priorityBalances=priorityError?undefined:priorityData?.priorityBalances;
  const priorQuota=useRef<{round:number|null;signature:string}|null>(null);
  const today=clock?dateKey(clock):'';
  const openRound=priorityData?.priorityRound??linkCatalog?.priorityRound??data.rounds.filter(r=>r.status==='open').map(r=>r.number).sort((a,b)=>b-a)[0]??null;
  useEffect(()=>{if(!priorityData)return;const signature=JSON.stringify(Object.entries(priorityData.priorityBalances).map(([g,b])=>[g,b.limit]));const previous=priorQuota.current;if(previous&&previous.round===priorityData.priorityRound&&previous.signature!==signature)setMessage('O Narrador atualizou o limite de ações do grupo.');priorQuota.current={round:priorityData.priorityRound,signature};},[priorityData]);
  const mail=useQuery({queryKey:['chancelaria-mail',uid],queryFn:()=>allMail(false,qc.getQueryData<MailPage>(['chancelaria-mail',uid])),refetchInterval:60000});
  const trash=useQuery({queryKey:['chancelaria-trash',uid],queryFn:()=>allMail(true,qc.getQueryData<MailPage>(['chancelaria-trash',uid])),enabled:queue==='trash'});

  const myHouseIds=useMemo(()=>new Set(data.members.filter(m=>m.player_id===me?.id).map(m=>m.house_id)),[data.members,me?.id]);
  const editHouses=useMemo(()=>new Set(data.members.filter(m=>m.player_id===me?.id&&m.can_edit).map(m=>m.house_id)),[data.members,me?.id]);
  const myPrimaryHouse=useMemo(()=>{
    const roster=me?.roster_house_id?data.houses.find(h=>h.id===me.roster_house_id):null;
    if(roster)return roster;
    for(const id of myHouseIds){const found=data.houses.find(h=>h.id===id);if(found)return found;}
    return null;
  },[data.houses,me?.roster_house_id,myHouseIds]);
  const houseOf=(id:string|null|undefined)=>id?data.houses.find(h=>h.id===id)??null:null;
  const houseName=(id:string|null|undefined)=>id?houseOf(id)?.name??'Casa':'Narrador';

  // Download das missivas que esta conta pode ler (o servidor recorta o acervo).
  const downloadMail=async(format:MailDownloadFormat)=>{
    if(exportLock.current)return;
    exportLock.current=true;setExporting(true);setMessage('');
    try{
      const houses=[...data.catalog,...data.houses];
      const label=myPrimaryHouse?'Casa '+myPrimaryHouse.name:me?.name??'Jogador';
      const archive=await collectMailArchive({rpc:loose,viewer:{role:'jogador',label,uid,houseIds:[...myHouseIds]},
        houses,players:data.players,campaignDate:today||null});
      const file=await buildMailFile(archive,format,houses,setMessage);
      saveMailFile(file);
      setMessage((format==='pdf'?'PDF':'Markdown')+' pronto: '+archive.totals.conversations+' conversas e '+archive.totals.messages+' mensagens.');
    }catch(err){
      const msg=err instanceof Error?err.message:'Não foi possível baixar as missivas.';
      setMessage(msg);onError(msg);
    }finally{exportLock.current=false;setExporting(false);}
  };

  const conversations=useMemo(()=>buildConversations(mail.data?.letters??[],mail.data?.replies??[]),[mail.data]);
  const trashConversations=useMemo(()=>buildConversations(trash.data?.letters??[],trash.data?.replies??[]),[trash.data]);
  const ctx:QueueContext={uid,admin,receipts:data.receipts,openRound,editHouses,
    viewerPlayerId:me?.id??null,viewerRosterHouseId:me?.roster_house_id??null};

  // Resumo da atividade do jogador na semana aberta.
  const weekStats=useMemo(()=>{
    if(openRound===null)return {sent:0,drafts:0,marked:0};
    let sent=0,drafts=0,marked=0;
    for(const l of mail.data?.letters??[]){
      if(l.deleted_at||l.sender_user_id!==uid)continue;
      if(l.publication_state==='draft'&&l.creation_week===openRound)drafts++;
      else if((l.creation_week===openRound||l.delivery_week===openRound)&&l.publication_state!=='draft'){
        sent++;
        // Economia de ações: missivas desta semana já marcadas pelo jogador.
        if(l.creation_week===openRound&&!l.recipient_house_id&&!l.recipient_player_id&&countsAsPriority(l['action_priority']))marked++;
      }
    }
    return {sent,drafts,marked};
  },[mail.data?.letters,openRound,uid]);

  const selectedDecisionRound=decisionWeek==='current'?openRound:decisionWeek==='all'?null:Number(decisionWeek);
  const inScope=(c:Conversation)=>{
    if(actionEconomy&&longNeglect&&(selectedDecisionRound===null?!playerDecisionWeeks(c,uid).some(w=>consecutiveNeglectedWeeks(c,w)>=2):consecutiveNeglectedWeeks(c,selectedDecisionRound)<2))return false;
    if(actionEconomy&&decision!=='todos'&&!matchesPlayerDecision(c,ctx,decision,selectedDecisionRound))return false;
    if(week&&String(c.root.delivery_week??'')!==week)return false;
    if(search.trim()){
      const q=search.trim().toLowerCase();
      const hay=[c.root.subject,c.root.content,c.root.sender_name,houseName(c.root.origin_house_id),houseName(c.root.recipient_house_id),...c.items.map(i=>i.content+' '+(i.author??''))].join(' ').toLowerCase();
      if(!hay.includes(q))return false;
    }
    return true;
  };
  const base=conversations.filter(inScope);
  const members=(q:QueueId)=>q==='trash'?trashConversations.filter(inScope):queueMembers(q,base,ctx);
  const list=members(queue).slice().sort((a,b)=>
    timeline?(b.root.delivery_week??0)-(a.root.delivery_week??0)||b.lastAt.localeCompare(a.lastAt)
      :Number(conversationUnread(b,ctx))-Number(conversationUnread(a,ctx))||b.lastAt.localeCompare(a.lastAt));
  const current=(queue==='trash'?trashConversations:conversations).find(c=>c.root.id===selected)??null;
  useEffect(()=>setVisibleCount(50),[queue,search,week,decision,decisionWeek,longNeglect]);
  const summary=useMemo(()=>({prioritized:conversations.filter(c=>matchesPlayerDecision(c,ctx,'prioritaria',openRound)),neglected:conversations.filter(c=>matchesPlayerDecision(c,ctx,'negligenciada',openRound)),pending:conversations.filter(c=>matchesPlayerDecision(c,ctx,'pendente',openRound)),diplomatic:conversations.flatMap(c=>c.letters).filter(m=>!m.deleted_at&&m.sender_user_id===uid&&m.origin_house_id&&m.recipient_house_id&&m.publication_state==='delivered'&&m.delivery_week===openRound).length}),[conversations,openRound,uid,data.receipts,editHouses]);

  useEffect(()=>{
    if(composeParam==='1'&&compose===false){setCompose(null);setPane('compose');}
  },[composeParam]);// eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    if(!current&&list[0]&&!narrow&&compose===false)setSelected(list[0].root.id,true);
  },[queue,list.length,narrow]);// eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),4500);return()=>clearTimeout(t);},[message]);

  const refresh=()=>{
    void qc.invalidateQueries({queryKey:['chancelaria-mail']});
    void qc.invalidateQueries({queryKey:['mail-options']});
    void qc.invalidateQueries({queryKey:['mail-priority-balance']});
    void qc.invalidateQueries({queryKey:['chancelaria-trash']});
    void qc.invalidateQueries({queryKey:['letter-consequences']});
    onSave();
  };
  const run=async(label:string,work:()=>PromiseLike<{error:{message:string}|null}>)=>{
    setMessage('');
    let r;try{r=await work();}catch(e){r={error:{message:e instanceof Error?e.message:'Falha de comunicação.'}};}
    if(r.error){onError(r.error.message);setMessage(r.error.message);}
    else{setMessage(label);refresh();}
  };
  const markReadSilent=async(c:Conversation)=>{
    for(const id of c.unreadLetterIds(ctx)){
      const historical=c.historical.filter(x=>x.letter_id===id&&x.author_user_id!==uid&&x.recipient_user_id===uid&&x.publication_state==='delivered'&&!x.deleted_at).at(-1);
      const r=await loose('mark_letter_read',{p_id:id,...(historical&&c.letters.find(m=>m.id===id)?.source==='imported'?{p_reply:historical.id}:{})});
      if(r.error&&!/23505/.test(r.error.message))return r;
    }
    return {error:null};
  };
  const markRead=(c:Conversation)=>run('Marcada como lida.',()=>markReadSilent(c));
  const markUnread=(c:Conversation)=>run('Marcada como não lida.',()=>{const historical=c.historical.filter(x=>x.author_user_id!==uid&&x.recipient_user_id===uid&&x.publication_state==='delivered'&&!x.deleted_at).at(-1);const incoming=c.letters.filter(m=>m.sender_user_id!==uid&&!m.deleted_at&&m.publication_state==='delivered').at(-1);return historical&&(!incoming||(historical.delivered_at??historical.created_at??'')>(incoming.delivered_at??incoming.created_at??''))?loose('mark_letter_unread',{p_id:historical.letter_id,p_reply:historical.id}):incoming?loose('mark_letter_unread',{p_id:incoming.id}):Promise.resolve({error:{message:'Nenhuma mensagem recebida para marcar.'}});});
  const toggleRead=(c:Conversation)=>void(conversationUnread(c,ctx)?markRead(c):markUnread(c));
  const setNoAction=(c:Conversation,noAction:boolean,prioritize=false)=>run(
    prioritize?'Missiva marcada como prioritária.':noAction?(actionEconomy&&c.kind!=='entre'?'Missiva negligenciada.':'Marcada como Sem ação (saiu de Sua vez).'):'Retornou para Sua vez.',
    async()=>{
      const decide=actionEconomy&&c.kind!=='entre'&&(prioritize||noAction);
      const target=decide?c.replyTarget(uid,admin,editHouses,me?.id,me?.roster_house_id):null;
      const historical=decide?c.replyToHistoricalId(uid,admin,editHouses):null;
      if(decide&&!target)return {error:{message:'Não há uma missiva recebida para priorizar.'}};
      const result=await loose('set_letter_no_action',{p_id:c.root.id,p_no_action:noAction,...(target?{p_priority_target:historical?c.root.id:target}:{}),...(historical?{p_priority_reply:historical}:{})});
      if(!result.error&&(noAction||prioritize)){const read=await markReadSilent(c);if(read.error){refresh();return {error:{message:'Decisão registrada; não foi possível confirmar toda a leitura. '+read.error.message}};}}
      return result;
    },
  );

  const openCompose=(initial:{subject:string;content:string}|null=null)=>{
    if(!replaceMailDraft(uid))return;
    setCompose(initial);setPane('compose');setFiltersOpen(false);
  };
  const closeCompose=()=>{
    setCompose(false);
    setUrlParams({compor:null},{replace:true});
    setPane(narrow?'list':'reader');
  };
  const pickQueue=(q:QueueId)=>{setUrlParams({pasta:q==='attention'?null:q,carta:null,compor:null});setPane('list');setCompose(false);};
  const activeFilters=Number(Boolean(week))+Number(Boolean(search.trim()))+Number(actionEconomy&&decision!=='todos')+Number(longNeglect);
  const resetFilters=()=>{setWeek('');setSearch('');setDecision('todos');setDecisionWeek('current');setLongNeglect(false);};
  const selectDecision=(value:PlayerDecisionFilter)=>{setDecision(value);if(value!=='negligenciada')setLongNeglect(false);if(value==='pendente')setDecisionWeek('current');if(value!=='todos'){setWeek('');pickQueue('all');}};

  // Atalhos de teclado (mesmo padrão da Chancelaria v5).
  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      const t=e.target as HTMLElement|null;
      const typing=Boolean(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable));
      if(e.key==='Escape'){
        if(houseDrawerOpen){setHouseDrawerOpen(false);return;}
        if(filtersOpen){setFiltersOpen(false);return;}
        if(compose!==false&&!typing){closeCompose();return;}
        return;
      }
      if(typing)return;
      if(e.key==='j'||e.key==='k'){
        if(!list.length)return;
        const i=list.findIndex(c=>c.root.id===selected);
        const next=list[e.key==='j'?Math.min(i+1,list.length-1):Math.max(i-1,0)];
        if(next){e.preventDefault();setCompose(false);setSelected(next.root.id);setPane('reader');}
      }else if(e.key==='e'&&current&&queue!=='trash'){e.preventDefault();toggleRead(current);}
      else if(e.key==='r'&&current&&compose===false){e.preventDefault();document.getElementById('ch-responder-'+current.root.id)?.focus();}
      else if(e.key==='n'){e.preventDefault();openCompose();}
      else if(e.key==='/'){e.preventDefault();document.getElementById('chp-search')?.focus();}
    };
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[list,selected,current,queue,compose,houseDrawerOpen,filtersOpen]);// eslint-disable-line react-hooks/exhaustive-deps

  const weeks=[...new Set(conversations.map(c=>c.root.delivery_week).filter((n):n is number=>typeof n==='number'))].sort((a,b)=>b-a);
  const decisionWeeks=[...new Set(conversations.flatMap(c=>playerDecisionWeeks(c,uid)))].sort((a,b)=>b-a);
  const queueCount=(q:QueueId)=>q==='trash'&&trash.isPending?'…':String(members(q).length);

  if(mail.isPending)return <section className="chn chn--status"><p role="status">Carregando a Chancelaria…</p></section>;
  if(mail.error)return <section className="chn chn--status"><p role="alert">Não foi possível carregar as missivas. {mail.error.message}</p>
    <button type="button" className="chn-btn" onClick={()=>void mail.refetch()}>Tentar novamente</button></section>;

  let lastWeek:number|null|undefined;
  const items=list.slice(0,visibleCount).map(c=>{
    const unread=conversationUnread(c,ctx);
    const viewedRound=decision==='todos'?openRound:selectedDecisionRound;
    const history=weeklyActionDecisions(c).filter(d=>viewedRound===null||d.round===viewedRound);
    const neglected=viewedRound===null?Math.max(0,...playerDecisionWeeks(c,uid).map(w=>consecutiveNeglectedWeeks(c,w))):consecutiveNeglectedWeeks(c,viewedRound);
    const charged=c.letters.filter(m=>m.sender_user_id===uid&&!m.deleted_at&&typeof m['priority_charge_round']==='number'&&(viewedRound===null||m['priority_charge_round']===viewedRound)).length;
    const otherHouseId=c.root.origin_house_id&&!myHouseIds.has(c.root.origin_house_id)
      ?c.root.origin_house_id
      :c.root.recipient_house_id&&!myHouseIds.has(c.root.recipient_house_id)
        ?c.root.recipient_house_id
        :c.root.origin_house_id??c.root.recipient_house_id;
    const markHouse=houseOf(otherHouseId);
    const lastDelivered=c.items.filter(i=>i.letter?i.letter.publication_state==='delivered'&&!i.letter.deleted_at:i.reply?.publication_state==='delivered'&&!i.reply.deleted_at).at(-1);
    const latestWeek=Math.max(c.root.delivery_week??0,...c.letters.filter(m=>m.publication_state==='delivered'&&!m.deleted_at).map(m=>m.delivery_week??0),...c.historical.filter(m=>m.publication_state==='delivered'&&!m.deleted_at).map(m=>m.delivery_week??0));
    const lastBody=lastDelivered?.content??c.root.content;
    const preview=plain(lastBody).slice(0,140);
    const lastUid=lastAuthor(c);
    const lastWho=lastUid===uid?'você':lastDelivered?.author??c.root.sender_name;
    const sep=timeline&&c.root.delivery_week!==lastWeek
      ?<div className="chn-wsep">{c.root.delivery_week?`Semana ${c.root.delivery_week}`:'Sem semana definida'}</div>:null;
    lastWeek=c.root.delivery_week;
    return <div key={c.root.id}>{sep}
      <div role="listitem" className={'chn-it'+(unread?' chn-it--unread':'')} aria-current={c.root.id===selected&&compose===false?'true':undefined}>
        <a className="chn-it-open" {...urlLinkProps({carta:c.root.id,compor:null},{onNavigate:()=>{setCompose(false);setPane('reader');}})}>
          <HouseMark house={markHouse} size="sm"/>
          <span className="chn-tags">
            {unread&&<span className="chn-udot" aria-hidden="true"/>}
            <span className={'chn-kind chn-kind--'+c.kind}>{c.kindLabel}</span>
            <span>Origem S{c.root.delivery_week??'?'}</span>{latestWeek>0&&latestWeek!==c.root.delivery_week&&<span>Atualizada S{latestWeek}</span>}
            {c.root.publication_state==='scheduled'&&<span className="chn-chip chn-chip--sched">Programada</span>}
            {c.root.publication_state==='draft'&&<span className="chn-chip chn-chip--draft">Rascunho</span>}
            {unread&&<span className="chn-chip chn-chip--new">Nova</span>}
            {(decision==='todos'||decisionWeek==='current')&&conversationNoAction(c,ctx)&&<span className="chn-chip chn-chip--noaction">{actionEconomy&&c.kind!=='entre'?'Negligenciada':'Sem ação'}</span>}
            {(decision==='todos'||decisionWeek==='current')&&actionEconomy&&!conversationNoAction(c,ctx)&&weeklyActionDecisions(c).some(d=>d.round===openRound&&d.state==='prioritaria'&&d.target===(c.replyToHistoricalId(uid,admin,editHouses)??c.replyTarget(uid,admin,editHouses,me?.id,me?.roster_house_id)))&&<span className="chn-chip chn-priority-tag">Prioritária</span>}
            {c.kind==='entre'&&<span className="chn-chip">Diplomacia · 0 ações</span>}
            {c.kind!=='entre'&&actionEconomy&&history.map(d=><span key={`${d.round}-${d.target}`} className={'chn-chip '+(d.state==='prioritaria'?'chn-priority-tag':'chn-chip--noaction')}>S{d.round} · {d.state==='prioritaria'?(d.reply_id?'Executada':'Reservada'):d.state==='negligenciada'?'Negligenciada':'Pendente'}</span>)}
            {charged>0&&actionEconomy&&<span className="chn-chip chn-priority-tag">{charged} ação{charged===1?'':'ões'} executada{charged===1?'':'s'}</span>}
            {neglected>1&&<span className="chn-chip chn-chip--noaction">{viewedRound===null?'Histórico: ':''}{neglected} semanas consecutivas de negligência</span>}
            {lastDelivered&&<span className="chn-chip">Continuidade</span>}
            {c.items.length>0&&<span>{c.items.length} resp.</span>}
          </span>
          <span className="chn-it-title">{c.root.subject}</span>
          <span className="chn-it-who">{houseName(c.root.origin_house_id)} → {houseName(c.root.recipient_house_id)}{lastWho?` · última: ${lastWho}`:''}</span>
          <span className="chn-it-pv">{preview}</span>
        </a>
        {queue!=='trash'&&<button type="button" className="chn-it-read" aria-label={unread?'Marcar como lida':'Marcar como não lida'}
          title={unread?'Marcar como lida':'Marcar como não lida'} onClick={()=>toggleRead(c)}><Icon name={unread?'missivas':'mailopen'} size={16}/></button>}
      </div>
    </div>;
  });

  return <section className={'chn chn--player'+(houseDrawerOpen?' chn--with-drawer':'')} data-pane={pane} aria-label="Chancelaria de Missivas">
    <aside className="chn-queues" aria-label="Pastas da Chancelaria">
      <section className="chn-panel">
        <div className="chn-ph"><span className="chn-ph-t">Pastas</span></div>
        <nav className="chn-qlist" aria-label="Pastas">
          {PLAYER_QUEUES.map(q=>{const n=queueCount(q);return <a key={q} className="chn-q"
            aria-current={queue===q?'true':undefined} title={QUEUE_TEXT[q][1]}
            {...urlLinkProps({pasta:q==='attention'?null:q,carta:null,compor:null},{onNavigate:()=>{setPane('list');setCompose(false);}})}>
            <Icon name={QUEUE_TEXT[q][2]}/><span className="chn-q-label">{QUEUE_TEXT[q][0]}<small>{QUEUE_TEXT[q][1]}</small></span>
            <span className={'chn-cnt'+(q==='attention'&&n!=='0'?' chn-cnt--hot':'')}>{n}</span></a>;})}
        </nav>
      </section>
    </aside>

    <section className="chn-panel chn-toolbar" aria-label="Ferramentas da Chancelaria">
      <div className="chn-tbrow">
        <div className="chn-titles">
          <p className="chn-eyebrow">
            {openRound?`Semana ${openRound} aberta`:'Sem semana aberta'}
            {clock?' · '+formatCampaignPeriod(clock):''}
            {openRound!==null?` · ${weekStats.sent} enviada${weekStats.sent===1?'':'s'} esta semana`:''}
            {weekStats.drafts>0?` · ${weekStats.drafts} rascunho${weekStats.drafts===1?'':'s'}`:''}

          </p>
          <h2>Chancelaria de Missivas</h2>
        </div>
        {actionEconomy&&openRound!==null&&<PriorityBalance balances={priorityBalances} round={openRound} fetching={priorityFetching} updatedAt={priorityUpdatedAt} failed={Boolean(priorityError)}/>}
        <span className="chn-spacer"/>
        <div className="chn-seg chn-viewseg" role="group" aria-label="Visualização">
          <button type="button" aria-pressed={!timeline} onClick={()=>setTimeline(false)}>Caixa</button>
          <button type="button" aria-pressed={timeline} onClick={()=>setTimeline(true)}>Linha do tempo</button>
        </div>
        {myPrimaryHouse&&<button type="button" className="chn-btn" aria-pressed={houseDrawerOpen} onClick={()=>setHouseDrawerOpen(v=>!v)}>
          <Icon name="castle" size={16}/>Minha Casa</button>}
        {!admin&&<MailDownloadMenu busy={exporting}
          title="Baixa todas as missivas que você pode ler, sem os filtros da tela: PDF para ler e imprimir, MD para a sua IA."
          onDownload={format=>void downloadMail(format)}/>}
        <button type="button" className="chn-btn chn-filters-btn" aria-expanded={filtersOpen} onClick={()=>setFiltersOpen(v=>!v)}>
          <Icon name="filter" size={16}/>{activeFilters?`Filtros (${activeFilters})`:'Filtros'}</button>
        <button type="button" className="chn-btn chn-btn--primary chn-new" onClick={()=>openCompose()}>
          <Icon name="feather" size={16}/>Nova missiva</button>
      </div>
      {actionEconomy&&priorityError&&<p role="alert">Não foi possível atualizar o saldo. Ações novas ficam bloqueadas até a consulta retornar.</p>}
      {actionEconomy&&<div className="chn-decision-filters" role="group" aria-label="Filtrar assuntos por decisão">
        <div className="chn-seg" role="group" aria-label="Classificação dos assuntos">
          {([['todos','Todos'],['prioritaria','Priorizados'],['negligenciada','Negligenciados'],['pendente','Pendentes']] as const).map(([key,label])=><button key={key} type="button" aria-pressed={decision===key} onClick={()=>selectDecision(key)}>{label} ({conversations.filter(c=>matchesPlayerDecision(c,ctx,key,key==='pendente'?openRound:selectedDecisionRound)).length})</button>)}
        </div>
        {decision==='negligenciada'&&<label className="chn-inline"><input type="checkbox" checked={longNeglect} onChange={e=>setLongNeglect(e.target.checked)}/> 2 ou mais semanas consecutivas</label>}
        <button type="button" className="chn-btn" aria-expanded={showSummary} onClick={()=>setShowSummary(v=>!v)}>{showSummary?'Ocultar balanço':'Balanço semanal'}</button>
        {decision!=='todos'&&<label className="chn-inline">Semana da decisão<select value={decisionWeek} onChange={e=>{setDecisionWeek(e.target.value);if(decision==='pendente'&&e.target.value!=='current')setDecision('todos');}}>
          <option value="current">Semana atual{openRound!==null?' ('+openRound+')':''}</option>
          {decision!=='pendente'&&<><option value="all">Todas as semanas</option>{decisionWeeks.filter(w=>w!==openRound).map(w=><option key={w} value={String(w)}>Semana {w}</option>)}</>}
        </select></label>}
      </div>}
      {actionEconomy&&showSummary&&<section className="chn-week-summary" aria-label="Balanço da semana">
        <h3>Balanço da Semana {openRound??'—'}</h3>
        <p>{summary.prioritized.length} assuntos priorizados · {summary.neglected.length} negligenciados · {summary.pending.length} pendentes · {summary.diplomatic} envios diplomáticos</p>
        {([['Priorizados',summary.prioritized],['Negligenciados',summary.neglected],['Sem decisão',summary.pending]] as const).map(([label,rows])=><details key={label}><summary>{label} ({rows.length})</summary>{rows.length?rows.map(c=><button key={c.root.id} type="button" className="chn-link" onClick={()=>{setSelected(c.root.id);setPane('reader');setCompose(false);}}>{c.root.subject}</button>):<p>Nenhum assunto.</p>}</details>)}
      </section>}
      <div className={'chn-filters'+(filtersOpen?' chn-filters--open':'')} role="group" aria-label="Filtros">
        <div className="chn-sheet-h"><span>Filtros</span>
          <button type="button" className="chn-btn chn-btn--ghost" aria-label="Fechar filtros" onClick={()=>setFiltersOpen(false)}><Icon name="close" size={16}/></button></div>
        <div className="chn-search"><Icon name="search" size={15}/>
          <input id="chp-search" type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar em cartas, casas e respostas" aria-label="Buscar"/></div>
        <label className="chn-inline">Semana<select value={week} onChange={e=>setWeek(e.target.value)}>
          <option value="">Todas</option>{weeks.map(w=><option key={w} value={String(w)}>Semana {w}</option>)}</select></label>
        {activeFilters>0&&<span className="chn-factive">{activeFilters} filtro(s) ativo(s) · <button type="button" className="chn-link" onClick={resetFilters}>Limpar</button></span>}
      </div>
    </section>

    <section className="chn-panel chn-list" aria-label="Conversas">
      <div className="chn-ph"><span className="chn-ph-t chn-qname">{QUEUE_TEXT[queue][0]}</span>
        <select className="chn-qsel" aria-label="Pasta" value={queue} onChange={e=>pickQueue(e.target.value as QueueId)}>
          {PLAYER_QUEUES.map(q=><option key={q} value={q}>{QUEUE_TEXT[q][0]} ({queueCount(q)})</option>)}</select>
        <span className="chn-spacer"/><span>{list.length} conversa{list.length===1?'':'s'}</span></div>
      <div className="chn-items" role="list">
        {list.length===0?<div className="chn-empty"><Icon name="inbox" size={28}/>
          <p>Nada nesta pasta{activeFilters?' com os filtros atuais':''}.</p>
          {activeFilters>0&&<button type="button" className="chn-btn" onClick={resetFilters}>Limpar filtros</button>}</div>:items}
        {visibleCount<list.length&&<button className="chn-btn" type="button" onClick={()=>setVisibleCount(n=>n+50)}>Mostrar mais ({list.length-visibleCount} restantes)</button>}
      </div>
      <div className="chn-lfoot"><span>Responder marca como lida automaticamente.</span>
        <span className="chn-keys"><kbd>j</kbd>/<kbd>k</kbd> navegar · <kbd>e</kbd> lida · <kbd>r</kbd> responder · <kbd>n</kbd> nova</span></div>
    </section>

    <section className="chn-panel chn-reader" aria-label="Leitura">
      {actionEconomy&&openRound!==null&&(compose!==false||current)&&<div className="chn-reader-balance"><PriorityBalance balances={priorityBalances} round={openRound} fetching={priorityFetching} updatedAt={priorityUpdatedAt} failed={Boolean(priorityError)}/></div>}
      {compose!==false?<>
        <div className="chn-rh">
          <button type="button" className="chn-btn chn-btn--sm chn-back" onClick={closeCompose}><Icon name="back" size={15}/>Voltar</button>
          <b className="chn-rh-title"><Icon name="feather" size={16}/>Nova missiva</b>
          <span className="chn-spacer"/>
          {myPrimaryHouse&&<button type="button" className="chn-btn chn-btn--sm" onClick={()=>setHouseDrawerOpen(v=>!v)}>
            <Icon name="castle" size={14}/>Minha Casa</button>}
          <button type="button" className="chn-btn chn-btn--sm" onClick={closeCompose}><Icon name="close" size={15}/>Fechar</button>
        </div>
        <div className="chn-rbody"><div className="chn-compose-wrap">
          <MailComposer key={compose?compose.subject:'nova'} data={data} me={me} initial={compose}
            onSave={()=>{closeCompose();setMessage('Missiva registrada.');refresh();}} onManage={onManage}/>
        </div></div></>
      :current?<PlayerReader key={current.root.id} c={current} data={data} uid={uid} admin={admin} today={today} openRound={openRound}
          editHouses={editHouses} houseName={houseName} houseOf={houseOf} trashMode={queue==='trash'} ctx={ctx}
          mailOptions={linkCatalog?.houses} actionEconomy={actionEconomy} balances={priorityBalances}
          onBack={()=>setPane('list')}
          onRead={()=>void markRead(current)}
          onUnread={()=>void markUnread(current)}
          onNoAction={()=>void setNoAction(current,true)}
          onReopenAction={()=>void setNoAction(current,false)}
          onPrioritize={()=>void setNoAction(current,false,true)}
          onReleaseReservation={target=>void run('Reserva liberada. Uma ação retornou ao saldo.',()=>loose('set_letter_no_action',{p_id:current.root.id,p_no_action:false,p_release_reservation:target}))}
          onAutoRead={async()=>{if(conversationUnread(current,ctx)){const r=await markReadSilent(current);if(r.error)setMessage('Envio registrado, mas a leitura não foi confirmada.');}}}
          onForward={()=>{openCompose({subject:'Enc.: '+current.root.subject,
            content:`\n\n--- Missiva encaminhada ---\nDe: ${current.root.sender_name}\nAssunto: ${current.root.subject}\n\n${current.root.content}`});}}
          onDone={refresh}
          onError={(m)=>{onError(m);setMessage(m);}}/>
      :<div className="chn-rbody"><div className="chn-empty"><Icon name="missivas" size={28}/><p>Selecione uma missiva para ler ou clique em Nova missiva.</p></div></div>}
    </section>

    {houseDrawerOpen&&myPrimaryHouse&&<HouseQuickDrawer house={myPrimaryHouse} onClose={()=>setHouseDrawerOpen(false)} onOpenSheet={onManage}/>}
    {(houseDrawerOpen||filtersOpen)&&<div className={'chn-scrim'+(filtersOpen&&!houseDrawerOpen?' chn-scrim--filters':'')} aria-hidden="true"
      onClick={()=>{setHouseDrawerOpen(false);setFiltersOpen(false);}}/>}
    {pane==='list'&&compose===false&&<button type="button" className="chn-fab" aria-label="Escrever nova missiva" onClick={()=>openCompose()}><Icon name="feather" size={22}/></button>}
    {message&&<div className="chn-toast" role="status" aria-live="polite">{message}</div>}
  </section>;
}

type HouseRow=Panel['houses'][number];

function PlayerReader({c,data,uid,admin,today,openRound,editHouses,houseName,houseOf,trashMode,ctx,mailOptions,actionEconomy,balances,onBack,onRead,onUnread,onNoAction,onReopenAction,onPrioritize,onReleaseReservation,onAutoRead,onForward,onDone,onError}:{
  c:Conversation;data:Panel;uid:string;admin:boolean;today:string;openRound:number|null;editHouses:Set<string>;
  houseName:(id:string|null|undefined)=>string;houseOf:(id:string|null|undefined)=>HouseRow|null;
  trashMode:boolean;ctx:QueueContext;mailOptions:MailLinkOptionHouse[]|undefined;actionEconomy:boolean;balances:PriorityBalances|undefined;
  onBack:()=>void;onRead:()=>void;onUnread:()=>void;onNoAction:()=>void;onReopenAction:()=>void;onPrioritize:()=>void;onReleaseReservation:(target:string)=>void;onAutoRead:()=>Promise<void>;onForward:()=>void;onDone:()=>void;onError:(m:string)=>void;
}){
  const unread=conversationUnread(c,ctx);
  const noAction=conversationNoAction(c,ctx);
  const actionable=isActionableTurn(c,ctx);
  const draftKey=`chancelaria:resposta:${uid}:${c.root.id}`;
  const [busy,setBusy]=useState(false);
  const [uploading,setUploading]=useState(false);const [uploadStatus,setUploadStatus]=useState('');
  const [key,setKey]=useState(()=>replyMutationKey(draftKey));
  const [editing,setEditing]=useState<MailRow|null>(null);
  const [editText,setEditText]=useState('');
  const [editSubject,setEditSubject]=useState('');
  const [editDate,setEditDate]=useState('');
  const [editImages,setEditImages]=useState<PendingImage[]>([]);
  const [confirmCancel,setConfirmCancel]=useState<string|null>(null);

  const consequences=useQuery({queryKey:['letter-consequences',uid,c.root.id],enabled:!trashMode,queryFn:async()=>{
    const r=await workspaceDb.from('campaign_letter_consequences').select('*').eq('letter_id',c.root.id);
    if(r.error)throw r.error;return (r.data??[]) as unknown as LetterConsequenceRow[];
  }});

  const currentPlayer=data.players.find(p=>p.user_id===uid);
  const target=c.replyTarget(uid,admin,editHouses,currentPlayer?.id,currentPlayer?.roster_house_id);
  const historicalReplyId=c.replyToHistoricalId(uid,admin,editHouses);
  const parent=c.letters.find(m=>m.id===target);
  const replyRequiresPriority=actionEconomy&&!admin&&(historicalReplyId?c.kind!=='entre':Boolean(parent&&!parent.origin_house_id));
  const decisions=weeklyActionDecisions(c);
  const prioritized=replyRequiresPriority&&!noAction&&decisions.some(d=>d.round===openRound&&d.state==='prioritaria'&&d.target===(historicalReplyId??target));
  const staleReservations=decisions.filter(d=>d.round===openRound&&d.state==='prioritaria'&&!d.reply_id&&d.target!==(historicalReplyId??target));
  const existingDraft=c.letters.filter(m=>m.id!==c.root.id&&m.sender_user_id===uid&&!m.deleted_at&&m.publication_state==='draft').at(-1);
  const reserved=prioritized&&decisions.some(d=>d.round===openRound&&d.target===(historicalReplyId??target)&&d.state==='prioritaria'&&!d.reply_id);
  const group=narrationGroupIdForRegion(houseOf(parent?.recipient_house_id??currentPlayer?.roster_house_id)?.region??null);
  const quota=group?balances?.[group]:undefined;
  const noBalance=replyRequiresPriority&&!reserved&&(!quota||quota.limit!==null&&quota.used>=quota.limit);
  const canSend=Boolean(target&&!trashMode&&openRound!==null&&today);
  const blockedReason=trashMode?'Restaure a missiva na Lixeira antes de responder.':
    openRound===null?'O Narrador ainda não abriu uma semana para novas respostas.':
    !today?'Data oficial da campanha indisponível.':
    c.root.publication_state!=='delivered'?'A carta ainda não foi entregue.':
    !admin&&editHouses.size===0?'Sua conta não possui permissão para escrever por esta Casa.':
    'Aguarde uma resposta recebida ou confira o vínculo atual da Casa.';
  const own=(m:MailRow)=>m.sender_user_id===uid&&m['source']==='firebase-cloud';
  const pending=(m:MailRow)=>m.publication_state==='draft'||m.publication_state==='scheduled';
  const editable=(m:MailRow)=>own(m)&&!m.deleted_at&&
    editHouses.has(m.origin_house_id??'')&&openRound!==null&&(m.publication_state==='draft'||(pending(m)?m.creation_week===openRound:m.delivery_week===openRound));

  const act=async(work:()=>PromiseLike<{error:{message:string}|null}>):Promise<boolean>=>{
    setBusy(true);let r;try{r=await work();}catch(e){r={error:{message:e instanceof Error?e.message:'Falha de comunicação.'}};}finally{setBusy(false);}
    if(r.error){onError(r.error.message);return false;}
    onDone();return true;
  };
  const sendReply=async(payload:ReplySubmitPayload):Promise<boolean>=>{
    if(!canSend||!target||(!payload.draft&&noBalance)||(!payload.text.trim()&&!payload.media.length&&!payload.images.length&&!recoveredUploadedReply(draftKey,payload.text)))return false;
    if(!payload.draft&&replyRequiresPriority&&!reserved&&lastAuthor(c)===uid&&!window.confirm('Você já respondeu a este assunto. Este novo envio consumirá mais 1 ação. Continuar?'))return false;
    const chosenDate=payload.campaignDate||today;
    if(!chosenDate){onError('Data oficial da campanha indisponível.');return false;}
    const letterId=historicalReplyId?c.root.id:target;
    setBusy(true);
    try{
    let richContent=payload.text;
    if(payload.images.length>0||payload.media.length>0){
      setUploading(true);setUploadStatus('');
      try{richContent=await uploadAttachments(payload.text,payload.images,payload.media,key,setUploadStatus);rememberUploadedReply(draftKey,payload.text,richContent);}
      catch(err){setUploading(false);setBusy(false);onError(err instanceof Error?err.message:'Não foi possível enviar o anexo.');return false;}
      setUploading(false);setUploadStatus('');
    }else richContent=recoveredUploadedReply(draftKey,payload.text)??payload.text;
    const r=await (payload.draft
      ?datedMail('save_weekly_reply_draft',{p_id:key,p_letter:letterId,p_reply:historicalReplyId,p_content:richContent,p_signed_by:null},chosenDate)
      :datedMail('reply_weekly_message',{p_letter:letterId,p_reply:historicalReplyId,p_content:richContent,p_key:key,p_draft:false,p_signed_by:null,p_action_priority:payload.actionPriority},chosenDate));
    if(r.error){setBusy(false);onError(r.error.message);return false;}
    if(!payload.draft){try{await onAutoRead();}catch{onError('Resposta enviada; não foi possível confirmar a leitura.');}}
    setBusy(false);
    clearReplyMutationKey(draftKey);
    clearUploadedReply(draftKey);
    setKey(replyMutationKey(draftKey));
    onDone();
    return true;
    }catch(err){onError(err instanceof Error?err.message:'Falha ao confirmar envio. O rascunho foi preservado.');return false;}finally{setBusy(false);setUploading(false);setUploadStatus('');}
  };

  const {courtLabel,unitLabel}=resolveLinkNames(mailOptions,c.root.court_member_id,c.root.military_unit_id);

  const statusBar=(m:MailRow)=>{
    if(trashMode)return m.deleted_at?<div className="chn-status chn-status--trash"><Icon name="trash" size={15}/>
      <span>{m['removal_kind']==='cancelada'?'Envio cancelado':'Excluída'} em {new Date(m.deleted_at).toLocaleString(CAMPAIGN_LOCALE_TAG)}.</span>
      {typeof m['priority_charge_round']==='number'&&<span>Ação S{String(m['priority_charge_round'])} · {m['priority_refunded']===true?'Devolvida':m['priority_reservation_used']===true?'Reserva executada':'Executada (sem estorno)'}</span>}
      {own(m)&&m['removal_kind']==='cancelada'&&editHouses.has(m.origin_house_id??'')&&(m.publication_state==='draft'||m.delivery_week===openRound||m.publication_state==='scheduled'&&m.creation_week===openRound)&&<button type="button" className="chn-btn chn-btn--sm chn-btn--primary" disabled={busy}
        onClick={()=>void act(()=>loose('restore_campaign_letter',{p_id:m.id}))}><Icon name="undo" size={14}/>Restaurar</button>}</div>:null;
    const parts:ReactNode[]=[];
    if(own(m)&&typeof m['priority_charge_round']==='number')parts.push(<span key="charged" className="chn-chip chn-priority-tag">Ação executada · S{String(m['priority_charge_round'])} · {m['priority_reservation_used']===true?'reserva utilizada':'1 ação'}</span>);
    if(m.publication_state==='scheduled')parts.push(<span key="s"><Icon name="hour" size={14}/> Programada para a <b>Semana {m.delivery_week}</b>.</span>);
    if(m.publication_state==='draft')parts.push(<span key="d"><Icon name="file" size={14}/> Rascunho: ninguém recebeu ainda.</span>);
    if(editable(m)){
      parts.push(<button key="e" type="button" className="chn-btn chn-btn--sm" onClick={()=>{setEditing(m);setEditText(m.content);setEditSubject(m.subject);setEditDate((m['campaign_date'] as string|null|undefined)??today);setEditImages([]);}}><Icon name="edit" size={14}/>Editar envio</button>);
      if(m.publication_state==='draft'){
        const required=actionEconomy&&!admin&&!m.recipient_house_id&&!m.recipient_player_id;
        const draftGroup=narrationGroupIdForRegion(houseOf(m.origin_house_id)?.region??null);
        const draftQuota=draftGroup?balances?.[draftGroup]:undefined;
        const draftReserved=decisions.some(d=>d.round===openRound&&d.target===m['reply_to_id']&&d.state==='prioritaria'&&!d.reply_id);
        const draftBlocked=required&&!draftReserved&&(!draftQuota||draftQuota.limit!==null&&draftQuota.used>=draftQuota.limit);
        const outdated=typeof m['campaign_date']==='string'&&Boolean(today)&&!isSameCampaignPeriod(m['campaign_date'],today);
        if(outdated)parts.push(<span key="date" role="status">Atualize a data do rascunho em Editar envio.</span>);
        if(required)parts.push(<span key="priority">Ao enviar, será prioritária.</span>);
        parts.push(<button key="p" type="button" className="chn-btn chn-btn--sm chn-btn--primary" disabled={busy||draftBlocked||outdated}
         onClick={()=>void act(()=>loose('schedule_letter_draft',{p_id:m.id,p_week:openRound}))}><Icon name="send" size={14}/>Enviar agora</button>);
      }
      parts.push(confirmCancel===m.id?<span key="c" className="chn-confirm"><b>Cancelar este envio para todos? {m['priority_charge_round']===openRound?'Uma ação será devolvida ao saldo.':''}</b>
        <button type="button" className="chn-btn chn-btn--sm chn-btn--wax" disabled={busy} onClick={()=>void act(()=>loose('delete_campaign_letter',{p_id:m.id}))}>Sim, cancelar</button>
        <button type="button" className="chn-btn chn-btn--sm" onClick={()=>setConfirmCancel(null)}>Não</button></span>
        :<button key="c" type="button" className="chn-btn chn-btn--sm chn-btn--wax" onClick={()=>setConfirmCancel(m.id)}><Icon name="close" size={14}/>Cancelar envio</button>);
      parts.push(<span key="m" className="chn-muted">{pending(m)?'Editável até a entrega.':`Editável enquanto a Semana ${openRound} estiver aberta.`}</span>);
    }
    if(own(m)&&m.publication_state==='delivered'&&!m.deleted_at)
      parts.push(<span key="r" className={'chn-pill'+(m['recipient_read']?' chn-pill--ok':'')}>{m['recipient_read']?'✓✓ lida pelo destinatário':'✓ entregue'}</span>);
    return parts.length?<div className="chn-status">{parts}</div>:null;
  };

  const editForm=(m:MailRow)=><form className="chn-form" onSubmit={async e=>{e.preventDefault();
    if(busy)return;
    setBusy(true);
    try{
    let richContent=editText;
    if(editImages.length>0){
      try{richContent=await uploadImages(editText,editImages,crypto.randomUUID());}
      catch(err){setBusy(false);onError(err instanceof Error?err.message:'Não foi possível enviar a imagem.');return;}
    }
    const r=await datedMail('edit_campaign_letter',{p_id:m.id,p_version:(m['version'] as number)??1,p_subject:editSubject,p_content:richContent},editDate||((m['campaign_date'] as string|null|undefined)??''));
    setBusy(false);
    if(r.error){onError(r.error.message);return;}
    setEditing(null);setEditImages([]);onDone();}catch(err){onError(err instanceof Error?err.message:'Falha ao salvar a edição.');}finally{setBusy(false);}}}>
    <b>Editando o envio</b><span className="chn-muted">Quem já leu verá "Editada"; a versão anterior fica preservada.</span>
    <DesdiaDateBar value={editDate} officialDate={today||undefined} allowFullCalendar={admin} disabled={busy} label="Data do envio editado" onChange={setEditDate}/>
    {!m['conversation_id']||m['conversation_id']===m.id?<label>Assunto<input value={editSubject} onChange={e=>setEditSubject(e.target.value)} required/></label>:null}
    <label>Texto<textarea rows={8} value={editText} onChange={e=>setEditText(e.target.value)} required/></label>
    <ImagePicker images={editImages} onChange={setEditImages} disabled={busy}/>
    <div className="chn-row"><button type="button" className="chn-btn" onClick={()=>{setEditing(null);setEditImages([]);}}>Descartar</button>
      <button type="submit" className="chn-btn chn-btn--primary" disabled={busy}>Salvar nova versão</button></div>
  </form>;

  const rootDate=str(c.root['campaign_date']);
  const copyWholeThread=async():Promise<boolean>=>{
    const text=formatConversationForAI({
      conversation:c,houseName,courtLabel,unitLabel,
    });
    const ok=await copyTextToClipboard(text);
    if(!ok)onError('Não foi possível copiar o fio para a área de transferência.');
    return ok;
  };
  const itemHouse=(i:Conversation['items'][number])=>{
    const id=i.letter?.origin_house_id??str((i.reply as unknown as Record<string,unknown>|null)?.['house_id']);
    return houseOf(id);
  };
  const itemDate=(i:Conversation['items'][number])=>{
    const d=str(i.letter?.['campaign_date'])??str((i.reply as unknown as Record<string,unknown>|null)?.['campaign_date']);
    return d?formatDate(d):i.at?new Date(i.at).toLocaleString(CAMPAIGN_LOCALE_TAG):'';
  };
  const activeConsequences=(consequences.data??[]).filter(x=>x.active);

  return <>
    <div className="chn-rh">
      <button type="button" className="chn-btn chn-btn--sm chn-back" onClick={onBack}><Icon name="back" size={15}/>Voltar</button>
      <span className={'chn-kind chn-kind--'+c.kind}>{c.kindLabel}</span>
      <span className="chn-rh-tl">{mailWeekTimeline(c.root.creation_week,c.root.delivery_week,c.root.publication_state)}</span>
      {!trashMode&&(unread?<button type="button" className="chn-btn chn-btn--sm chn-btn--primary" aria-label="Marcar como lida" onClick={onRead}><Icon name="check" size={15}/><span className="chn-bl">Marcar como lida</span></button>
        :<button type="button" className="chn-btn chn-btn--sm" aria-label="Marcar como não lida" onClick={onUnread}><Icon name="mailopen" size={15}/><span className="chn-bl">Não lida</span></button>)}
      {!trashMode&&staleReservations.map(d=><button key={d.target} type="button" className="chn-btn chn-btn--sm" disabled={busy} onClick={()=>onReleaseReservation(d.target)}>Liberar reserva anterior (+1)</button>)}
      {!trashMode&&reserved&&target&&<button type="button" className="chn-btn chn-btn--sm" disabled={busy} onClick={()=>onReleaseReservation(historicalReplyId??target)}>Liberar reserva (+1)</button>}
      {!trashMode&&replyRequiresPriority&&(actionable||noAction)&&<>
        <button type="button" className="chn-btn chn-btn--sm chn-btn--primary" aria-pressed={prioritized} disabled={prioritized||busy||openRound===null||noBalance} title="Reserva 1 prioridade; responder à mesma missiva usa a reserva" onClick={onPrioritize}>{prioritized?'Prioritária':'Marcar como prioritária'}</button>
        <button type="button" className="chn-btn chn-btn--sm" aria-pressed={noAction} disabled={noAction||busy} onClick={onNoAction}>{noAction?'Negligenciada':'Marcar como negligenciada'}</button>
      </>}
      {!trashMode&&!replyRequiresPriority&&(actionable||noAction)&&(noAction
        ?<button type="button" className="chn-btn chn-btn--sm chn-btn--noaction-on" aria-pressed="true" aria-label="Reabrir ação" title="Retorna esta conversa para a fila Sua vez" onClick={onReopenAction}><Icon name="reply" size={14}/><span className="chn-bl">Reabrir ação</span></button>
        :<button type="button" className="chn-btn chn-btn--sm" aria-pressed="false" aria-label="Marcar como Sem ação" title="Dispensa resposta: tira de Sua vez e mantém em Todas" onClick={onNoAction}><Icon name="check" size={14}/><span className="chn-bl">Sem ação</span></button>)}
      {!trashMode&&c.root.publication_state==='delivered'&&<button type="button" className="chn-btn chn-btn--sm" onClick={onForward}><span className="chn-bl">↪ Encaminhar</span></button>}
    </div>

    <div className="chn-rbody">
      <article className="chn-sheet" aria-labelledby="ch-reader-title">
        <img className="chn-wm" src="/cormyr/brand/cormyr-brasao.svg" alt=""/>
        {editing?.id===c.root.id?editForm(c.root):<>
          <div className="chn-lh">
            <p className="chn-lh-eyebrow">Chancelaria Real de Cormyr{rootDate?' · '+formatDate(rootDate):''}{c.root['edited_at']?' · Editada':''}</p>
            <h3 id="ch-reader-title">{c.root.subject}</h3>
            <div className="chn-who">
              <span><b>De:</b> <HouseMark house={houseOf(c.root.origin_house_id)} size="xs"/>{c.root.sender_name==='Narrador'&&c.root.origin_house_id===null?'Narrador':`${c.root.sender_name}${c.root.origin_house_id?` (${houseName(c.root.origin_house_id)})`:''}`}</span>
              <span><b>Para:</b> <HouseMark house={houseOf(c.root.recipient_house_id)} size="xs"/>{houseName(c.root.recipient_house_id)}</span>
              {unread&&<span className="chn-chip chn-chip--new">Nova</span>}
              {noAction&&<span className="chn-chip chn-chip--noaction">{actionEconomy&&c.kind!=='entre'?'Negligenciada':'Sem ação'}</span>}
              {c.root['historical_source']?<span className="chn-muted">Arquivo histórico</span>:null}
            </div>
            {(c.root.court_member_id||c.root.military_unit_id)&&<div className="chn-links">
              {c.root.court_member_id&&<span className="chn-pill">👤 {courtLabel??'Membro da Corte vinculado'}</span>}
              {c.root.military_unit_id&&<span className="chn-pill">⚔️ {unitLabel??'Unidade militar vinculada'}</span>}
            </div>}
          </div>
          {decisions.length>0&&<div className="chn-decision-history" aria-label="Histórico de decisões">{decisions.map(d=><span key={`${d.round}-${d.house_id}-${d.target}`} className="chn-chip">Semana {d.round}: {d.state==='prioritaria'?'Prioritária':d.state==='negligenciada'?'Negligenciada':'Pendente'}</span>)}</div>}
          <div className="chn-body"><CampaignContent content={c.root.content}/></div></>}
        {statusBar(c.root)}
      </article>

      {activeConsequences.length>0&&<div className="chn-thread">
        <LetterConsequences letterId={c.root.id} admin={false} houses={[]} suggestedHouse="" items={activeConsequences} onSaved={onDone} onError={onError}/>
      </div>}

      <section className="chn-thread" aria-label="Fio de respostas">
        <h4>Fio de respostas ({c.items.length})</h4>
        {c.items.length===0&&<p className="chn-muted">Nenhuma resposta ainda.</p>}
        {c.items.map(i=>{const isNew=i.isNewFor(ctx);return <article key={i.id} className={'chn-msg'+(i.mine(uid)?' chn-msg--mine':'')+(isNew?' chn-msg--new':'')+(i.letter?.deleted_at?' chn-msg--cancelled':'')}>
          <div className="chn-mh"><HouseMark house={itemHouse(i)} size="xs"/><b>{i.author}</b>{isNew&&<span className="chn-chip chn-chip--new">Nova</span>}
            {i.letter?.publication_state==='scheduled'&&<span className="chn-chip chn-chip--sched">Programada</span>}
            <span className="chn-spacer"/><span className="chn-muted">{itemDate(i)}</span></div>
          {i.letter&&editing?.id===i.letter.id?editForm(i.letter):<div className="chn-body chn-body--small"><CampaignContent content={i.content}/></div>}
          {i.letter&&!editing&&statusBar(i.letter)}
        </article>;})}
      </section>

      {admin&&!trashMode&&<div className="chn-thread"><NarratorMailNotes letterId={c.root.id} userId={uid}/></div>}
    </div>

    {trashMode?<div className="chn-readonly"><Icon name="trash" size={15}/>Conversa na Lixeira. Restaure para continuar o fio.</div>
    :existingDraft?<div className="chn-readonly"><Icon name="file" size={15}/><span>Já existe um rascunho neste assunto. Edite ou envie o rascunho no fio antes de escrever outra resposta.</span><button type="button" className="chn-btn" onClick={()=>{setEditing(existingDraft);setEditText(existingDraft.content);setEditSubject(existingDraft.subject);setEditDate(typeof existingDraft['campaign_date']==='string'?existingDraft['campaign_date']:today);setEditImages([]);}}>Retomar rascunho</button></div>
    :canSend?<ChancelariaReplyComposer
      textareaId={'ch-responder-'+c.root.id}
      placeholder="Escreva sua resposta ou ordem… (Ctrl+Enter envia)"
      draftKey={draftKey}
      today={today}
      admin={false}
      busy={busy}
      uploading={uploading}
      uploadStatus={uploadStatus}
      note={<>Rascunho salvo automaticamente neste navegador · <kbd>Ctrl+Enter</kbd> envia</>}
      onCopyThread={copyWholeThread}
      actionEconomy={replyRequiresPriority}
      sendBlocked={noBalance}
      actionCost={reserved?0:1}
      onSubmit={sendReply}/>
    :<div className="chn-readonly"><Icon name="lock" size={15}/><span>{blockedReason}</span>
      <span className="chn-spacer"/>
      <button type="button" className="chn-tool-chip" onClick={()=>{void copyWholeThread();}}>Copiar Fio</button>
    </div>}
  </>;
}

function PriorityBalance({balances,round,fetching,updatedAt,failed}:{balances?:PriorityBalances|undefined;round:number;fetching:boolean;updatedAt:number;failed:boolean}){
 const entries=Object.entries(balances??{});
 return <div className="chn-action-balance" role="status" aria-live="polite" aria-label="Saldo de prioridades">
  <span className="chn-balance-label">Ações disponíveis · Semana {round}<small className="chn-sync">{failed?'Falha na sincronização':fetching?'Sincronizando…':updatedAt?'Sincronizado às '+new Date(updatedAt).toLocaleTimeString(CAMPAIGN_LOCALE_TAG,{hour:'2-digit',minute:'2-digit'}):'Consultando saldo…'}</small></span>
  {entries.length===0?<span>Consultando saldo…</span>:entries.map(([group,b])=><div key={group} className="chn-balance-value" data-empty={b.limit!==null&&b.used>=b.limit?'true':undefined}>
   {entries.length>1&&<small>Grupo {group}</small>}
   <strong>{b.limit===null?`${b.used} usadas`:`${Math.max(0,b.limit-b.used)} de ${b.limit}`}</strong>
   <small>{Math.max(0,b.used-(b.reserved??0))} executadas · {b.reserved??0} reservadas</small>
   {b.limit!==null&&<progress aria-label={`Prioridades disponíveis grupo ${group}`} value={Math.max(0,b.limit-b.used)} max={Math.max(1,b.limit)}/>}
  </div>)}
 </div>;
}
