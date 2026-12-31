import {useEffect,useState,type FormEvent} from 'react';
import {useTranslation} from '@/lib/i18n/context';
import {firebaseAccountRequest} from '@/lib/firebase-workspace/account-client';
import {accountCopy} from './account-copy';

type Invite={email:string;name:string|null;active:boolean;version:number};
const key=()=>globalThis.crypto?.randomUUID?.()??'';

/** Convites só para as Guerras Cormyrianas: a pessoa entra com o Google e não vê a campanha. */
export function GameInvites(){
  const t=accountCopy[useTranslation().locale];
  const [items,setItems]=useState<Invite[]>([]);
  const [loaded,setLoaded]=useState(false);
  const [readOnly,setReadOnly]=useState(true);
  const [email,setEmail]=useState('');
  const [name,setName]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [isError,setIsError]=useState(false);
  const say=(text:string,error=false)=>{setMessage(text);setIsError(error);};

  async function refresh(){
    const r=await firebaseAccountRequest<{items:Invite[];readOnly:boolean}>('listGameInvites');
    setItems(r.items.slice().sort((a,b)=>Number(b.active)-Number(a.active)||a.email.localeCompare(b.email)));
    setReadOnly(r.readOnly!==false);setLoaded(true);
  }
  async function reload(){
    setBusy(true);say('');
    try{await refresh();}catch{say(t.loadError,true);}finally{setBusy(false);}
  }
  useEffect(()=>{void reload();},[]);

  async function save(input:{email:string;name:string;active:boolean}){
    const address=input.email.trim().toLowerCase();
    setBusy(true);say('');
    try{
      await firebaseAccountRequest('setGameInvite',{email:address,name:input.name.trim(),active:input.active,
        requestKey:key(),expectedVersion:items.find(i=>i.email===address)?.version??0});
      await refresh();
      if(input.active)say(t.inviteSaved);
      return true;
    }catch{say(t.inviteFailed,true);return false;}
    finally{setBusy(false);}
  }
  async function submit(e:FormEvent){
    e.preventDefault();if(busy)return;
    if(await save({email,name,active:true})){setEmail('');setName('');}
  }
  async function copy(){
    try{await navigator.clipboard.writeText(window.location.origin+'/guerras-cormyrianas');say(t.inviteCopied);}
    catch{say(window.location.origin+'/guerras-cormyrianas');}
  }

  return <div className="ac-columns">
    <div className="ac-card">
      <h2>{t.inviteTitle}</h2>
      <p>{t.inviteHint}</p>
      {loaded&&readOnly&&<p role="status">{t.readOnly}</p>}
      {loaded&&!readOnly&&<form onSubmit={submit}>
        <label>{t.email} *
          <input type="email" required maxLength={254} value={email} disabled={busy} onChange={e=>setEmail(e.target.value)}/>
        </label>
        <label>{t.inviteName} *
          <input required minLength={2} maxLength={60} value={name} disabled={busy} onChange={e=>setName(e.target.value)}/>
        </label>
        <footer className="ac-bar">
          <button type="button" className="nw-btn" onClick={()=>void copy()}>{t.inviteLink}</button>
          <button type="submit" className="nw-btn ac-primary" disabled={busy}>{busy?t.saving:t.inviteAdd}</button>
        </footer>
      </form>}
      <p role={isError?'alert':'status'}>{message}</p>
    </div>
    <div className="ac-card">
      <div className="ac-bar"><h2>{t.invites}</h2>
        <button type="button" className="nw-btn" disabled={busy} onClick={()=>void reload()}>{t.refresh}</button></div>
      {!loaded&&!isError&&<p>{t.loading}</p>}
      {loaded&&!items.length&&<p>{t.inviteEmpty}</p>}
      <div className="ac-invites">{items.map(i=><div key={i.email} className="ac-bar">
        <span><strong>{i.name??t.unnamed}</strong><small>{i.email} · {i.active?t.inviteOn:t.inviteOff}</small></span>
        {!readOnly&&<button type="button" className="nw-btn" disabled={busy} aria-label={(i.active?t.inviteBlock:t.inviteAllow)+' '+i.email}
          onClick={()=>void save({email:i.email,name:i.name??i.email.split('@')[0]!.padEnd(2,'.').slice(0,60),active:!i.active})}>{i.active?t.inviteBlock:t.inviteAllow}</button>}
      </div>)}</div>
    </div>
  </div>;
}
