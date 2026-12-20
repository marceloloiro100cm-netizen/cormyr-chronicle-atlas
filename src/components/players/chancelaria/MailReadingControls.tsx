import {useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Filter, Maximize2, Minimize2} from 'lucide-react';
import {useTranslation} from '@/lib/i18n/context';
import './mail-reading-controls.css';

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

// A quebra de linhas muda ao ampliar. Guarde a passagem que o jogador
// está lendo e mantenha o fim da carta à vista se ele já chegou lá.
function rememberPassage(control:HTMLElement){
  const body=control.closest('.chn-reader')?.querySelector<HTMLElement>('.chn-rbody');
  if(!body?.clientHeight||!body.scrollTop)return;
  const {scrollHeight,clientHeight,scrollTop}=body;
  if(scrollHeight-clientHeight-scrollTop<=2)return ()=>{body.scrollTop=body.scrollHeight;};
  const rect=body.getBoundingClientRect();
  const point=document.caretPositionFromPoint?.(rect.left+rect.width/3,rect.top+Math.min(40,rect.height/2));
  const proportional=()=>{body.scrollTop=scrollTop*body.scrollHeight/scrollHeight;};
  if(point&&point.offsetNode.nodeType===Node.TEXT_NODE&&body.contains(point.offsetNode)){
    // Uma quebra de linha sozinha pode devolver um retângulo vazio (0,0).
    const text=point.offsetNode.textContent??'';
    const next=text.slice(point.offset).search(/\S/);
    if(next<0)return proportional;
    const index=point.offset+next;
    const range=document.createRange();
    range.setStart(point.offsetNode,index);
    range.setEnd(point.offsetNode,index+1);
    const before=range.getBoundingClientRect();
    if(!before.height||before.top>rect.bottom)return proportional;
    return ()=>{
      const after=range.getBoundingClientRect();
      if(!after.height)return proportional();
      body.scrollTop+=after.top-body.getBoundingClientRect().top-(before.top-rect.top);
    };
  }
  return proportional;
}

// A mesma carta permanece montada, inclusive ao escrever, gravar ou consultar anexos.
export function MailScreenToggle(){
  const {t}=useTranslation();
  const [full,setFull]=useState(false);
  const button=useRef<HTMLButtonElement>(null);
  const restore=useRef<(()=>void)|undefined>(undefined);
  const label=t(full?'workspace.mail.exitScreen':'workspace.mail.fullScreen');
  const ScreenIcon=full?Minimize2:Maximize2;

  function toggle(){
    const control=button.current;
    if(control){
      restore.current=rememberPassage(control);
      const header=control.closest('.chn-rh');
      if(header)header.scrollTop=0;
    }
    setFull(v=>!v);
  }

  useLayoutEffect(()=>{
    restore.current?.();
    restore.current=undefined;
    if(!full)return;
    const control=button.current;
    const reader=control?.closest<HTMLElement>('.chn-reader, .folha-intel-item');
    if(!reader||!control)return;
    // inert impede o clique, mas barras fixas ainda são desenhadas por cima
    // da Casa isolada. Ocultá-las sem retirar espaço evita saltos ao voltar.
    const background:HTMLElement[]=[];
    for(let node:HTMLElement|null=reader;node&&node!==document.body;node=node.parentElement){
      for(const sibling of node.parentElement?.children??[]){
        if(sibling!==node&&sibling instanceof HTMLElement&&!sibling.inert&&!sibling.matches('[role="status"],[role="alert"],script,style,link')){
          sibling.inert=true;
          sibling.setAttribute('data-mail-background','');
          background.push(sibling);
        }
      }
    }
    control.focus({preventScroll:true});
    const escape=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('.chn-house-drawer,dialog[open],[role="dialog"][data-state="open"],[role="alertdialog"][data-state="open"]'))return;
      e.preventDefault();
      e.stopPropagation();
      toggle();
      control.focus({preventScroll:true});
    };
    document.addEventListener('keydown',escape);
    return ()=>{
      document.removeEventListener('keydown',escape);
      for(const sibling of background){
        sibling.inert=false;
        sibling.removeAttribute('data-mail-background');
      }
    };
  },[full]);

  return <button ref={button} type="button" className="mail-screen-toggle"
    title={full?label+' (Esc)':label} aria-label={full?t('workspace.mail.reduceScreen'):label} aria-pressed={full} onClick={toggle}>
    <ScreenIcon size={19} aria-hidden="true"/>
    {full&&<span>{t('workspace.mail.reduceScreen')}</span>}
  </button>;
}
