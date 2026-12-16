import {useTranslation} from '@/lib/i18n/context';
import {useEffect,useRef,useState} from 'react';
import {Icon} from '@/components/players/narrator/narrator-ui';
import type {MailDownloadFormat} from '@/lib/mail/mail-download';

/**
 * Botão "Baixar missivas" com duas opções: PDF (carta ilustrada da
 * Chancelaria, para ler e imprimir) e MD (texto por Casa e conversa).
 */
export function MailDownloadMenu({busy,title,onDownload}:{
 busy:boolean;title:string;onDownload:(format:MailDownloadFormat)=>void;
}){
 const {t}=useTranslation();
 const [open,setOpen]=useState(false);
 const box=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  if(!open)return;
  const close=(e:MouseEvent|KeyboardEvent)=>{
   if(e instanceof KeyboardEvent?e.key==='Escape':!box.current?.contains(e.target as Node))setOpen(false);
  };
  document.addEventListener('mousedown',close);document.addEventListener('keydown',close);
  return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',close);};
 },[open]);
 const pick=(format:MailDownloadFormat)=>{setOpen(false);onDownload(format);};
 return <div className="chn-download" ref={box}>
  <button type="button" className="chn-btn" disabled={busy} aria-busy={busy} aria-haspopup="menu" aria-expanded={open}
   title={title} onClick={()=>setOpen(v=>!v)}>
   <Icon name="file" size={16}/>{busy?'Preparando…':'Baixar missivas'}
  </button>
  {open&&<div className="chn-download-menu" role="menu" aria-label="Formato do download">
   <button type="button" role="menuitem" onClick={()=>pick('pdf')}>
    <strong>PDF</strong><span>{t('workspace.mail.pdf')}</span>
   </button>
   <button type="button" role="menuitem" onClick={()=>pick('md')}>
    <strong>MD</strong><span>{t('workspace.mail.markdown')}</span>
   </button>
  </div>}
 </div>;
}
