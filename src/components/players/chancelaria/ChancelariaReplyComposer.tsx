import {useTranslation} from '@/lib/i18n/context';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {CalendarDays,Check,ChevronDown,Copy,ImagePlus,Maximize2,Minimize2,Mic,Reply} from 'lucide-react';
import {ImagePicker,type PendingImage} from '@/components/campaign-content';
import {AudioVideoPicker,type PendingMedia} from '@/components/campaign-av';
import {DesdiaDateBar} from '@/components/calendar/desdia-date-bar';
import {formatDate,isSameCampaignPeriod} from '@/lib/calendar/harptos';
import {handleTextareaTab} from '@/lib/text/textarea-indent';
import {Icon} from '@/components/players/narrator/narrator-ui';
import {readMailAttachments,writeMailAttachments,discardMailAttachments} from '@/lib/mail/draft-cache';
import {clearUploadedReply,recoveredUploadedReply} from '@/lib/mail/reply-draft-recovery';
import type {ActionPriority} from '../../../server/firebase/mail-action-priority.mjs';

export type ReplySubmitPayload={
 text:string;
 images:PendingImage[];
 /** Áudios ou vídeos anexados (a missiva pode ser só a gravação). */
 media:PendingMedia[];
 campaignDate:string;
 signedBy:string|null;
 deliveryWeek:number|null;
 draft:boolean;
 /** Marcação da economia de ações; null quando a regra está desligada ou é rascunho. */
 actionPriority:ActionPriority|null;
};

export function ChancelariaReplyComposer({
 startCollapsed=false,
 textareaId,
 placeholder,
 draftKey,
 today,
 admin,
 busy,
 uploading=false,
 uploadStatus='',
 defaultDeliveryWeek=null,
 note,
 recentSigs=[],
 onCopyThread,
 onSubmit,
 betweenHouses=false,
 balanceKnown=true,
 actionEconomy=false,
 sendBlocked=false,
 actionCost=1,
}:{
 startCollapsed?:boolean;
 textareaId:string;
 placeholder:string;
 draftKey:string;
 today:string;
 admin:boolean;
 busy:boolean;
 uploading?:boolean;
 /** Progresso do envio de áudio/vídeo (pode levar alguns minutos). */
 uploadStatus?:string;
 defaultDeliveryWeek?:number|null;
 note:ReactNode|((effectiveDeliveryWeek:number|null)=>ReactNode);
 recentSigs?:string[];
 onCopyThread?:()=>Promise<boolean>|boolean;
 onSubmit:(payload:ReplySubmitPayload)=>Promise<boolean>;
 betweenHouses?:boolean;
 balanceKnown?:boolean;
 actionEconomy?:boolean;
 sendBlocked?:boolean;
 actionCost?:number;
}){
 const {t}=useTranslation();
 const readDraft=()=>{try{return localStorage.getItem(draftKey)??sessionStorage.getItem(draftKey)??'';}catch{return '';}};
 const optionsKey=draftKey+':options';
 const readOptions=()=>{
  try {
   const raw=localStorage.getItem(optionsKey);
   if(!raw)return {signed:'',date:'',week:''};
   const x:unknown=JSON.parse(raw);
   if(!x||typeof x!=='object')return {signed:'',date:'',week:''};
   const v=x as Record<string,unknown>;
   return {signed:typeof v['signed']==='string'?v['signed']:'',date:typeof v['date']==='string'?v['date']:'',
    week:typeof v['week']==='string'?v['week']:''};
  }catch{return {signed:'',date:'',week:''};}
 };
 const [reply,setReplyState]=useState(readDraft);
 const [signed,setSigned]=useState(()=>readOptions().signed);
 const [replyDate,setReplyDate]=useState(()=>readOptions().date||today);
 const [images,setImagesState]=useState<PendingImage[]>(()=>readMailAttachments(draftKey).images);
 const [media,setMediaState]=useState<PendingMedia[]>(()=>readMailAttachments(draftKey).media);
 const setImages=(next:PendingImage[])=>{setImagesState(next);writeMailAttachments(draftKey,{images:next});};
 const setMedia=(next:PendingMedia[])=>{setMediaState(next);writeMailAttachments(draftKey,{media:next});};
 const [showMedia,setShowMedia]=useState(false);
 const [weekInput,setWeekInput]=useState(()=>readOptions().week);
 const [weekError,setWeekError]=useState('');
 const [recoveredDiscarded,setRecoveredDiscarded]=useState(false);
 const [showDate,setShowDate]=useState(false);
 const [showImages,setShowImages]=useState(false);
 const [collapsed,setCollapsed]=useState(startCollapsed);
 const [expanded,setExpanded]=useState(false);
 const [focused,setFocused]=useState(false);
 const [copied,setCopied]=useState(false);
 const copiedTimer=useRef<number|null>(null);
 const submittingRef=useRef(false);
 const replyRef=useRef<HTMLTextAreaElement>(null);
 const contentRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(contentRef.current&&(showDate||showImages||showMedia))contentRef.current.scrollTop=0;
 },[showDate,showImages,showMedia]);

 useEffect(()=>()=>{if(copiedTimer.current!==null)window.clearTimeout(copiedTimer.current);},[]);

 const handleCopyThread=async()=>{
  if(!onCopyThread)return;
  const ok=await onCopyThread();
  if(!ok)return;
  setCopied(true);
  if(copiedTimer.current!==null)window.clearTimeout(copiedTimer.current);
  copiedTimer.current=window.setTimeout(()=>setCopied(false),2200);
 };

 // Atualiza a data padrão quando o relógio oficial termina de carregar ou muda de conversa.
 useEffect(()=>{if(today&&!replyDate)setReplyDate(today);},[today,replyDate]);
 useEffect(()=>{
  const saved=readOptions();
  setReplyState(readDraft());
  setSigned(saved.signed);
  setReplyDate(saved.date||today);
  setImagesState(readMailAttachments(draftKey).images);
  setMediaState(readMailAttachments(draftKey).media);
  setShowMedia(false);
  setWeekInput(saved.week);
  setWeekError('');
  setRecoveredDiscarded(false);
  setShowDate(false);
  setShowImages(false);
 },[draftKey]);// eslint-disable-line react-hooks/exhaustive-deps

 // Date, signing and scheduling are part of the same recoverable draft.
 useEffect(()=>{
  try {
   if(reply.trim())localStorage.setItem(optionsKey,JSON.stringify({signed,date:replyDate,week:weekInput}));
   else localStorage.removeItem(optionsKey);
  }catch{/* private browsing: retain in memory */}
 },[optionsKey,reply,replyDate,signed,weekInput]);

 const setReply=(value:string)=>{
  setReplyState(value);
  try{
   if(value)localStorage.setItem(draftKey,value);
   else{localStorage.removeItem(draftKey);sessionStorage.removeItem(draftKey);}
  }catch{/* só em memória */}
 };

 // A resposta permanece montada ao recolher, inclusive os anexos e a seleção.
 const openReply=()=>{
  setCollapsed(false);
  requestAnimationFrame(()=>{
   const field=replyRef.current;
   const reader=field?.closest('.chn-reader');
   if(reader&&reader.clientHeight<=window.innerHeight)reader.scrollIntoView?.({block:'nearest'});
   field?.focus();
  });
 };
 const hideReply=()=>{
  setExpanded(false);
  setCollapsed(true);
  requestAnimationFrame(()=>document.getElementById(textareaId+'-open')?.focus({preventScroll:true}));
 };

 const effectiveDate=replyDate||today;
 const dateLabel=effectiveDate?formatDate(effectiveDate):'Data da campanha';
 const imageLabel=images.length>0?`${images.length} ${images.length===1?'imagem':'imagens'}`:'Anexar imagem';
 const mediaLabel=media.length>0?`${media.length} ${media.length===1?'áudio/vídeo':'áudios/vídeos'}`:'Áudio ou vídeo';
 const expandLabel=t(expanded?'workspace.mail.shrinkReply':'workspace.mail.expandReply');
 const customDate=Boolean(today&&effectiveDate&&effectiveDate!==today);
 const parsedWeek=admin&&weekInput.trim()&&Number.isSafeInteger(Number(weekInput))&&Number(weekInput)>=1
  ?Number(weekInput):null;
 const effectiveDeliveryWeek=parsedWeek??defaultDeliveryWeek;
 const resolvedNote=typeof note==='function'?note(effectiveDeliveryWeek):note;
 const recoveredImage=!recoveredDiscarded&&!images.length&&Boolean(recoveredUploadedReply(draftKey,reply));
 const hasContent=Boolean(reply.trim())||media.length>0||images.length>0||recoveredImage;
 const dateExpired=!admin&&Boolean(today)&&!isSameCampaignPeriod(effectiveDate,today);
 useEffect(()=>{if(!media.length&&!images.length)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[media.length,images.length]);
 const active=focused||hasContent||showDate||showImages||showMedia||expanded||images.length>0||customDate||parsedWeek!==null;

 const triggerSubmit=async(draft:boolean)=>{
  if(busy||submittingRef.current||!hasContent||(!draft&&sendBlocked))return;
  if(dateExpired){setWeekError('Atualize a data para a désdia atual.');return;}
  if(admin&&weekInput.trim()&&parsedWeek===null){
   setWeekError('Informe uma semana de entrega válida.');
   return;
  }
  // Economia de ações: o envio (não o rascunho) exige uma marcação.
  
  setWeekError('');
  submittingRef.current=true;
  let ok=false;
  try {
   ok=await onSubmit({
    text:reply,
    images,
    media,
    campaignDate:effectiveDate,
    signedBy:admin?(signed.trim()||null):null,
    deliveryWeek:admin?effectiveDeliveryWeek:null,
    draft,
    actionPriority:actionEconomy&&!draft?'alta':null,
   });
  }catch{
   setWeekError('Não foi possível confirmar o envio. Seu rascunho foi preservado.');
   return;
  }finally{submittingRef.current=false;}
  if(!ok)return;
  setReply('');
  discardMailAttachments(draftKey);
  setImages([]);
  setMedia([]);
  setShowMedia(false);
  setSigned('');
  setWeekInput('');
  setReplyDate(today);
  setShowDate(false);
  setShowImages(false);
  setExpanded(false);
  setCollapsed(startCollapsed);
 };

 return <form className={'chn-reply'+(active?' chn-reply--active':'')+(expanded?' chn-reply--expanded':'')+(collapsed?' chn-reply--collapsed':'')}
  onSubmit={e=>{e.preventDefault();void triggerSubmit(false);}}
  onFocus={()=>setFocused(true)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}>

  {collapsed&&<button type="button" id={textareaId+'-open'} className="chn-btn chn-reply-open"
   onClick={openReply} aria-expanded="false" aria-controls={textareaId}>
    <Reply size={16} aria-hidden="true"/>{t(hasContent?'workspace.mail.resumeReply':'workspace.mail.openReply')}
  </button>}
  <div className="chn-reply-tools" hidden={collapsed} role="toolbar" aria-label="Opções da resposta">
   <button type="button"
    className={'chn-tool-chip'+(showDate||customDate?' chn-tool-chip--on':'')}
    title={dateLabel}
    aria-expanded={showDate}
    onClick={()=>setShowDate(v=>!v)}>
    <CalendarDays size={14} aria-hidden="true"/>
    <span>{dateLabel}</span>
   </button>

   <button type="button"
    className={'chn-tool-chip'+(showImages||images.length>0?' chn-tool-chip--on':'')}
    title={imageLabel}
    aria-expanded={showImages}
    onClick={()=>setShowImages(v=>!v)}>
    <ImagePlus size={14} aria-hidden="true"/>
    <span>{imageLabel}</span>
   </button>

   <button type="button"
    className={'chn-tool-chip'+(showMedia||media.length>0?' chn-tool-chip--on':'')}
    title={mediaLabel}
    aria-expanded={showMedia}
    onClick={()=>setShowMedia(v=>!v)}>
    <Mic size={14} aria-hidden="true"/>
    <span>{mediaLabel}</span>
   </button>

   {admin&&<label className="chn-week-chip" title="Opcional: defina em qual semana esta resposta será entregue">
    <span>Entrega:</span>
    <input type="number" min={1} inputMode="numeric" value={weekInput}
     placeholder={defaultDeliveryWeek!==null?`Sem. ${defaultDeliveryWeek}`:'Auto'}
     aria-label="Semana de entrega da resposta"
     onChange={e=>{setWeekError('');setWeekInput(e.target.value);}}/>
   </label>}

   {onCopyThread&&<button type="button"
    className={'chn-tool-chip'+(copied?' chn-tool-chip--copied':'')}
    title={t('workspace.mail.copy')}
    onClick={()=>{void handleCopyThread();}}>
    {copied?<><Check size={14} aria-hidden="true"/><span>{t('workspace.player.copied')}</span></>:<><Copy size={14} aria-hidden="true"/><span>{t('workspace.player.copy')}</span></>}
   </button>}

   <span className="chn-spacer"/>
   <button type="button" className={expanded?'chn-tool-chip chn-view-letter':'chn-tool-chip'}
    aria-label={expanded?t('workspace.mail.viewLetter'):expandLabel}
    title={expandLabel}
    aria-pressed={expanded}
    onClick={()=>setExpanded(v=>!v)}>
    {expanded?<Minimize2 size={16} aria-hidden="true"/>:<Maximize2 size={16} aria-hidden="true"/>}
    {expanded&&<span>{t('workspace.mail.viewLetter')}</span>}
   </button>
   <button type="button" className="chn-tool-chip" aria-expanded="true" aria-controls={textareaId}
    disabled={busy} aria-label={t('workspace.mail.hideReply')} title={t('workspace.mail.hideReply')} onClick={hideReply}>
    <ChevronDown size={18} aria-hidden="true"/>
   </button>
  </div>

  <div className="chn-reply-content" ref={contentRef} hidden={collapsed}>
  {weekError&&<p role="alert" className="chn-note">{weekError}</p>}
  {showDate&&<div className="chn-reply-drawer">
   <DesdiaDateBar value={effectiveDate} officialDate={today||undefined}
    allowFullCalendar={admin} disabled={busy}
    label="Data da resposta"
    onChange={setReplyDate}/>
  </div>}

  {showImages&&<div className="chn-reply-drawer">
   <ImagePicker images={images} onChange={next=>{setImages(next);if(!next.length)clearUploadedReply(draftKey);}} disabled={busy}/>
  </div>}

  {showMedia&&<div className="chn-reply-drawer">
   <AudioVideoPicker media={media} onChange={setMedia} disabled={busy}/>
  </div>}

  {recoveredImage&&<div role="status" className="chn-note">Imagem do envio anterior recuperada para esta resposta.
   <button type="button" className="chn-btn chn-btn--sm" onClick={()=>{clearUploadedReply(draftKey);setRecoveredDiscarded(true);}}>Remover imagem recuperada</button>
  </div>}
  <div className="chn-reply-main">
   <textarea id={textareaId} ref={replyRef} rows={expanded?8:3} value={reply}
    onChange={e=>setReply(e.target.value)}
    onKeyDown={e=>{
     if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&hasContent&&!busy){e.preventDefault();void triggerSubmit(false);return;}
     handleTextareaTab(e,setReply);
    }}
    placeholder={placeholder} aria-label="Texto da resposta"/>
   <button type="submit" className="chn-btn chn-btn--primary" disabled={busy||!hasContent||sendBlocked||dateExpired}>
    <Icon name="send" size={15}/>{uploading?'Enviando anexos…':'Enviar'}
   </button>
  </div>

  {uploading&&uploadStatus&&<p role="status" className="chn-note">{uploadStatus}</p>}

  {dateExpired&&<p role="alert" className="chn-note">Data de outra désdia. <button type="button" className="chn-tool-chip" onClick={()=>setReplyDate(today)}>Usar data atual</button></p>}
  {actionEconomy&&<p className="chn-note">{sendBlocked?
   t(balanceKnown?'workspace.mail.blocked':'workspace.mail.unknown'):
   t(actionCost===0?'workspace.mail.reserved':'workspace.mail.cost')}</p>}
  {!admin&&betweenHouses&&!actionEconomy&&<p className="chn-note">{t('workspace.mail.free')}</p>}
  {media.length>0&&<p className="chn-note">{t('workspace.player.attachments')}</p>}

  <div className="chn-reply-extra">
   {admin&&<div className="chn-sign-row">
    <input className="chn-sign" list="chn-npc-sigs" maxLength={120} value={signed} onChange={e=>setSigned(e.target.value)}
     placeholder="Assinado por (NPC ou cargo), opcional" aria-label="Assinado por (NPC ou cargo)"/>
    <datalist id="chn-npc-sigs">{recentSigs.map(s=><option key={s} value={s}/>)}</datalist>
    {recentSigs.length>0&&<div className="chn-sign-chips" aria-label="Assinaturas recentes">
     {recentSigs.slice(0,4).map(s=><button key={s} type="button" className="chn-sign-chip" onClick={()=>setSigned(s)}>{s}</button>)}
    </div>}
   </div>}
   <span className="chn-note">{resolvedNote}</span>
   <button type="button" className="chn-btn chn-btn--sm" disabled={busy||!hasContent} onClick={()=>void triggerSubmit(true)}>
    {t('workspace.player.draft')}
   </button>
  </div>
  </div>
 </form>;
}
