import {useEffect,useRef,type ReactNode} from 'react';

export function MailSummary({title,close,children}:{title:string;close:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const el=ref.current!;
    el.showModal();
    return ()=>el.close();
  },[]);
  return <dialog ref={ref} className="chn-summary-dialog" aria-label={title}
    onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div><header><h3>{title}</h3><button type="button" className="chn-btn" onClick={close}>Fechar</button></header>
      <div className="chn-summary-body">{children}</div>
    </div>
  </dialog>;
}
