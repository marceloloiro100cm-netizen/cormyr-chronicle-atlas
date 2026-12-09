import {useEffect,useRef,useState,type ReactNode} from 'react';
import {CalendarDays,Check,Copy,ImagePlus,Maximize2,Minimize2,Mic} from 'lucide-react';
import {ImagePicker,type PendingImage} from '@/components/campaign-content';
import {AudioVideoPicker,type PendingMedia} from '@/components/campaign-av';
import {DesdiaDateBar} from '@/components/calendar/desdia-date-bar';
import {formatDate} from '@/lib/calendar/harptos';
import {handleTextareaTab} from '@/lib/text/textarea-indent';
import {Icon} from '@/components/players/narrator/narrator-ui';
import {clearUploadedReply,recoveredUploadedReply} from '@/lib/mail/reply-draft-recovery';
import {ActionPriorityChoice} from './ActionPriorityChoice';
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
 actionEconomy=false,
}:{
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
 actionEconomy?:boolean;
}){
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
 const [images,setImages]=useState<PendingImage[]>([]);
 const [media,setMedia]=useState<PendingMedia[]>([]);
 const [showMedia,setShowMedia]=useState(false);
 const [weekInput,setWeekInput]=useState(()=>readOptions().week);
 const [weekError,setWeekError]=useState('');
 const [priority,setPriority]=useState<ActionPriority|null>(null);
 const [priorityError,setPriorityError]=useState('');
 const [recoveredDiscarded,setRecoveredDiscarded]=useState(false);
 const [showDate,setShowDate]=useState(false);
 const [showImages,setShowImages]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [focused,setFocused]=useState(false);
 const [copied,setCopied]=useState(false);
 const copiedTimer=useRef<number|null>(null);
 const submittingRef=useRef(false);
 const replyRef=useRef<HTMLTextAreaElement>(null);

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
  setImages([]);
  setMedia([]);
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

 useEffect(()=>{
  const t=replyRef.current;
  if(!t)return;
  if(expanded){t.style.height='auto';return;}
  t.style.height='auto';
  t.style.height=Math.min(t.scrollHeight+2,Math.round(window.innerHeight*.38))+'px';
 },[reply,expanded]);

 const effectiveDate=replyDate||today;
 const customDate=Boolean(today&&effectiveDate&&effectiveDate!==today);
 const parsedWeek=admin&&weekInput.trim()&&Number.isSafeInteger(Number(weekInput))&&Number(weekInput)>=1
  ?Number(weekInput):null;
 const effectiveDeliveryWeek=parsedWeek??defaultDeliveryWeek;
 const resolvedNote=typeof note==='function'?note(effectiveDeliveryWeek):note;
 const recoveredImage=!recoveredDiscarded&&!images.length&&Boolean(recoveredUploadedReply(draftKey,reply));
 const hasContent=Boolean(reply.trim())||media.length>0;
 const active=focused||hasContent||showDate||showImages||showMedia||expanded||images.length>0||customDate||parsedWeek!==null;

 const triggerSubmit=async(draft:boolean)=>{
  if(busy||submittingRef.current||!hasContent)return;
  if(admin&&weekInput.trim()&&parsedWeek===null){
   setWeekError('Informe uma semana de entrega válida.');
   return;
  }
  // Economia de ações: o envio (não o rascunho) exige uma marcação.
  if(actionEconomy&&!draft&&priority===null){
   setPriorityError('Escolha Prioridade Alta, Prioridade Baixa ou Ignorado antes de enviar.');
   return;
  }
  setWeekError('');
  setPriorityError('');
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
    actionPriority:actionEconomy&&!draft?priority:null,
   });
  }catch{
   setWeekError('Não foi possível confirmar o envio. Seu rascunho foi preservado.');
   return;
  }finally{submittingRef.current=false;}
  if(!ok)return;
  setReply('');
  setImages([]);
  setMedia([]);
  setShowMedia(false);
  setPriority(null);
  setSigned('');
  setWeekInput('');
  setReplyDate(today);
  setShowDate(false);
  setShowImages(false);
  setExpanded(false);
 };

 return <form className={'chn-reply'+(active?' chn-reply--active':'')+(expanded?' chn-reply--expanded':'')}
  onSubmit={e=>{e.preventDefault();void triggerSubmit(false);}}
  onFocus={()=>setFocused(true)}
  onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node|null))setFocused(false);}}>

  <div className="chn-reply-tools" role="toolbar" aria-label="Opções da resposta">
   <button type="button"
    className={'chn-tool-chip'+(showDate||customDate?' chn-tool-chip--on':'')}
    aria-expanded={showDate}
    onClick={()=>setShowDate(v=>!v)}>
    <CalendarDays size={14} aria-hidden="true"/>
    <span>{effectiveDate?formatDate(effectiveDate):'Data da campanha'}</span>
   </button>

   <button type="button"
    className={'chn-tool-chip'+(showImages||images.length>0?' chn-tool-chip--on':'')}
    aria-expanded={showImages}
    onClick={()=>setShowImages(v=>!v)}>
    <ImagePlus size={14} aria-hidden="true"/>
    <span>{images.length>0?`${images.length} ${images.length===1?'imagem':'imagens'}`:'Anexar imagem'}</span>
   </button>

   <button type="button"
    className={'chn-tool-chip'+(showMedia||media.length>0?' chn-tool-chip--on':'')}
    aria-expanded={showMedia}
    onClick={()=>setShowMedia(v=>!v)}>
    <Mic size={14} aria-hidden="true"/>
    <span>{media.length>0?`${media.length} ${media.length===1?'áudio/vídeo':'áudios/vídeos'}`:'Áudio ou vídeo'}</span>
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
    title="Copia todo o fio desta conversa em texto estruturado para colar em uma IA"
    onClick={()=>{void handleCopyThread();}}>
    {copied?<><Check size={14} aria-hidden="true"/><span>Fio copiado!</span></>:<><Copy size={14} aria-hidden="true"/><span>Copiar Fio</span></>}
   </button>}

   <span className="chn-spacer"/>
   <button type="button" className="chn-tool-chip"
    aria-pressed={expanded}
    onClick={()=>setExpanded(v=>!v)}>
    {expanded?<><Minimize2 size={14} aria-hidden="true"/><span>Compactar</span></>:<><Maximize2 size={14} aria-hidden="true"/><span>Expandir</span></>}
   </button>
  </div>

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
   <textarea id={textareaId} ref={replyRef} rows={expanded?7:2} value={reply}
    onChange={e=>setReply(e.target.value)}
    onKeyDown={e=>{
     if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&hasContent&&!busy){e.preventDefault();void triggerSubmit(false);return;}
     handleTextareaTab(e,setReply);
    }}
    placeholder={placeholder} aria-label="Texto da resposta"/>
   <button type="submit" className="chn-btn chn-btn--primary" disabled={busy||!hasContent}>
    <Icon name="send" size={15}/>{uploading?'Enviando anexos…':'Enviar'}
   </button>
  </div>

  {uploading&&uploadStatus&&<p role="status" className="chn-note">{uploadStatus}</p>}

  {actionEconomy&&<div className="chn-priority-row">
   <ActionPriorityChoice name={'ch-priority-'+textareaId} value={priority} disabled={busy}
    onChange={v=>{setPriority(v);setPriorityError('');}}/>
   {priorityError&&<p role="alert" className="chn-note">{priorityError}</p>}
  </div>}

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
    Salvar rascunho
   </button>
  </div>
 </form>;
}
