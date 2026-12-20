import {useEffect, useRef, useState, type ReactNode} from 'react';
import {ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Filter, Maximize2, Minimize2} from 'lucide-react';
import {useTranslation} from '@/lib/i18n/context';

export function MailColumnToggle({column}:{column:'folders'|'conversations'}){
  const {t}=useTranslation();
  const [open,setOpen]=useState(true);
  const label=column==='folders'
    ?t(open?'workspace.mail.hideFolders':'workspace.mail.showFolders')
    :t(open?'workspace.mail.hideConversations':'workspace.mail.showConversations');
  const Arrow=open?ChevronLeft:ChevronRight;
  return <button type="button" className="chn-column-toggle" aria-expanded={open}
    title={label} aria-label={label} onClick={()=>setOpen(v=>!v)}>
    <Arrow size={18} aria-hidden="true"/>
  </button>;
}

export function MailFiltersToggle({open,count,toggle}:{open:boolean;count:number;toggle:()=>void}){
  const {t}=useTranslation();
  const Arrow=open?ChevronUp:ChevronDown;
  return <button type="button" className="chn-btn chn-filters-btn" aria-expanded={open} onClick={toggle}>
    <Filter size={16} aria-hidden="true"/>{t('workspace.mail.filterButton')}{count>0?' ('+count+')':''}
    <Arrow size={15} aria-hidden="true"/>
  </button>;
}

export function MailActions({children}:{children:ReactNode}){
  const {t}=useTranslation();
  const [open,setOpen]=useState(false);
  return <>
    <button type="button" className="chn-btn chn-btn--sm chn-actions-toggle"
      aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
      {t('workspace.mail.actions')}{open?<ChevronUp size={16}/>:<ChevronDown size={16}/>}
    </button>
    <div className="chn-reader-actions">{children}</div>
  </>;
}

// A mesma carta permanece montada, inclusive ao escrever, gravar ou consultar anexos.
export function MailScreenToggle(){
  const {t}=useTranslation();
  const [full,setFull]=useState(false);
  const button=useRef<HTMLButtonElement>(null);
  const label=t(full?'workspace.mail.exitScreen':'workspace.mail.fullScreen');
  const ScreenIcon=full?Minimize2:Maximize2;

  useEffect(()=>{
    if(!full)return;
    const control=button.current;
    const reader=control?.closest<HTMLElement>('.chn-reader, .folha-intel-item');
    if(!reader||!control)return;
    // Retira a navegação de fundo da ordem de tabulação, preservando avisos e portais.
    const background:HTMLElement[]=[];
    for(let node:HTMLElement|null=reader;node&&node!==document.body;node=node.parentElement){
      for(const sibling of node.parentElement?.children??[]){
        if(sibling!==node&&sibling instanceof HTMLElement&&!sibling.inert&&!sibling.matches('[role="status"],[role="alert"],script,style,link')){
          sibling.inert=true;
          background.push(sibling);
        }
      }
    }
    control.focus({preventScroll:true});
    const escape=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('dialog[open],[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return;
      e.preventDefault();
      e.stopPropagation();
      setFull(false);
      control.focus({preventScroll:true});
    };
    document.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('keydown',escape);
      for(const sibling of background)sibling.inert=false;
    };
  },[full]);

  return <button ref={button} type="button" className="mail-screen-toggle"
    title={label} aria-label={label} aria-pressed={full} onClick={()=>setFull(v=>!v)}>
    <ScreenIcon size={19} aria-hidden="true"/>
  </button>;
}
