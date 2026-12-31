import {useTranslation} from '@/lib/i18n/context';
import {accountCopy} from './account-copy';
import {GameInvites} from './GameInvites';
import {useEffect,useLayoutEffect,useMemo,useState,type FormEvent} from 'react';
import {workspaceRequest} from '@/lib/firebase-workspace/client';
import {ACTION_ECONOMY_FLAG,PRIORITY_LIMITS_KEY} from '@/server/firebase/mail-action-priority.mjs';
import {NARRATION_GROUPS} from '@/lib/mail-groups';
import {firebaseAccountRequest} from '@/lib/firebase-workspace/account-client';
import './firebase-account-manager.css';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

type House={id:string;name:string;season?:number|null};
type Account={
  uid:string;playerId:string|null;name:string|null;email:string|null;
  profile:'jogador'|'editor'|null;active:boolean;memberHouseIds:string[];
  editHouseIds:string[];attrHouseIds:string[];version:number;
  requirePasswordChange:boolean;
};
const key=()=>globalThis.crypto?.randomUUID?.()??'';
const sorted=(list:string[])=>[...list].sort();

export function FirebaseAccountManager({houses}:{houses:House[]}){
  const {locale}=useTranslation();
  const t=accountCopy[locale];
  const [panel,setPanel]=useState<'people'|'invites'|'limits'>('people');
  const [houseQuery,setHouseQuery]=useState('');
  const [changed,setChanged]=useState(false);
  const [reset,setReset]=useState(0);
  const [items,setItems]=useState<Account[]>([]);
  const [selected,setSelected]=useState<string>('');
  const [search,setSearch]=useState('');
  const [statusFilter,setStatusFilter]=useState<'all'|'active'|'inactive'>('all');
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [showPass,setShowPass]=useState(false);
  const [role,setRole]=useState<'jogador'|'editor'>('jogador');
  const [members,setMembers]=useState<string[]>([]);
  const [edits,setEdits]=useState<string[]>([]);
  const [attrs,setAttrs]=useState<string[]>([]);
  const [active,setActive]=useState(true);
  const [requireChange,setRequireChange]=useState(true);
  const [requestKey,setRequestKey]=useState(key);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [isError,setIsError]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [readOnly,setReadOnly]=useState(true);

  const allowedHouses=useMemo(
    ()=>houses.filter(h=>h.season===2).slice().sort((a,b)=>a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG)),
    [houses],
  );
  const houseNameById=useMemo(()=>new Map(houses.map(h=>[h.id,h.name])),[houses]);
  const record=items.find(a=>a.uid===selected);
  const dirty=()=>{setChanged(true);setRequestKey(key());setMessage('');setIsError(false);};

  async function refresh(success=""){
    setBusy(true);setMessage('');setIsError(false);
    try{
      const result=await firebaseAccountRequest<{items:Account[];readOnly:boolean}>('list');
      setItems(result.items);setReadOnly(result.readOnly!==false);setLoaded(true);setMessage(success);
    }catch{
      setIsError(true);
      setMessage(t.loadError);
    }finally{setBusy(false);}
  }

  useEffect(()=>{void refresh();},[]);

  // Inicialize o formulário antes de exibi-lo para que a primeira seleção não seja desfeita.
  useLayoutEffect(()=>{
    const a=items.find(x=>x.uid===selected);
    setName(a?.name??'');
    setEmail(a?.email??'');
    setRole(a?.profile==='editor'?'editor':'jogador');
    setMembers(a?.memberHouseIds??[]);
    setEdits(a?.editHouseIds??[]);
    setAttrs(a?.attrHouseIds??[]);
    setActive(a?.active??true);
    setRequireChange(a?.requirePasswordChange??true);
    setPassword('');
    setShowPass(false);
    setHouseQuery('');setChanged(false);setRequestKey(key());
  },[selected,items,reset]);

  function select(uid:string){
    if(changed&&!window.confirm(t.discard))return;
    setMessage('');setIsError(false);setSelected(uid);setReset(n=>n+1);
  }

  const toggleHouse=(id:string,checked:boolean)=>{
    dirty();
    setMembers(v=>checked?sorted([...v,id]):v.filter(x=>x!==id));
    if(checked){
      // Ao vincular uma Casa nova, já libera edição da ficha por padrão (prático para o Narrador).
      setEdits(v=>v.includes(id)?v:sorted([...v,id]));
    }else{
      setEdits(v=>v.filter(x=>x!==id));
      setAttrs(v=>v.filter(x=>x!==id));
    }
  };

  async function save(e:FormEvent){
    e.preventDefault();if(busy||!requestKey)return;
    if(role==='jogador'&&members.length===0){
      setIsError(true);setMessage(t.choose);return;
    }
    if(!selected&&password.length<10){
      setIsError(true);setMessage(t.minimum);return;
    }
    if(selected&&password.length>0&&password.length<10){
      setIsError(true);setMessage(t.minimum);return;
    }
    setBusy(true);setMessage('');setIsError(false);
    try{
      const result=await firebaseAccountRequest<{uid:string;duplicate:boolean}>('submit',{
        ...(selected?{targetUid:selected}:{}),
        expectedVersion:record?.version??0,
        requestKey,name:name.trim(),email:email.trim(),
        ...(password?{password}:{}),profile:role,active,requireChange,
        memberHouseIds:role==='editor'?[]:members,
        editHouseIds:role==='editor'?[]:edits,
        attrHouseIds:role==='editor'?[]:attrs,
      });
      setPassword('');setSelected(result.uid);setRequestKey(key());
      setIsError(false);
      setChanged(false);await refresh(result.duplicate?t.duplicate:t.saved);
    }catch{
      setIsError(true);
      setMessage(t.saveError);
    }finally{setBusy(false);}
  }

  const counts=useMemo(()=>({
    active:items.filter(a=>a.active).length,
    inactive:items.filter(a=>!a.active).length,
  }),[items]);

  const filtered=useMemo(()=>{
    const q=search.trim().toLowerCase();
    return items
      .filter(a=>statusFilter==='all'?true:statusFilter==='active'?a.active:!a.active)
      .filter(a=>{
        if(!q)return true;
        const houseNames=a.memberHouseIds.map(id=>houseNameById.get(id)??id).join(' ');
        return `${a.name??''} ${a.email??''} ${a.profile==='editor'?t.editor:t.player} ${houseNames}`.toLowerCase().includes(q);
      })
      .sort((a,b)=>Number(b.active)-Number(a.active)||(a.name??a.email??'').localeCompare(b.name??b.email??'',CAMPAIGN_LOCALE_TAG));
  },[items,search,statusFilter,houseNameById,t]);


  const visibleHouses=allowedHouses.filter(h=>h.name.toLowerCase().includes(houseQuery.trim().toLowerCase()));
  return <section className="firebase-account-manager" aria-label={t.title}>
    <header className="ac-bar">
      <h1 className="nw-title">{t.title}</h1>
      <div className="ac-switch">
        <button type="button" aria-pressed={panel==='people'} onClick={()=>setPanel('people')}>{t.people}</button>
        <button type="button" aria-pressed={panel==='invites'} onClick={()=>{setPanel('invites');setShowPass(false);}}>{t.invites}</button>
        <button type="button" aria-pressed={panel==='limits'} onClick={()=>{setPanel('limits');setShowPass(false);}}>{t.limits}</button>
      </div>
    </header>
    {panel==='invites'&&<GameInvites/>}
    <div hidden={panel!=='limits'}><MissiveActionSettings/></div>
    <div hidden={panel!=='people'}>
    <div className="ac-columns">
      <div className="ac-card">
        <div className="ac-bar">
          <button type="button" className="nw-btn" disabled={busy} onClick={()=>{if(!changed||window.confirm(t.discard))void refresh();}}>{t.refresh}</button>
          {loaded&&!readOnly&&<button type="button" className="nw-btn ac-primary" disabled={busy} onClick={()=>select('')}>+ {t.newAccount}</button>}
        </div>
        <input type="search" aria-label={t.search} placeholder={t.search} value={search} onChange={e=>setSearch(e.target.value)}/>
        <div className="ac-switch">
          {(['all','active','inactive'] as const).map(id=><button type="button" key={id} aria-pressed={statusFilter===id}
            onClick={()=>setStatusFilter(id)}>{t[id]} {id==='all'?items.length:counts[id]}</button>)}
        </div>
        <div className="ac-list">
          {!loaded&&!isError&&<p>{t.loading}</p>}
          {loaded&&!filtered.length&&<p>{t.empty}</p>}
          {filtered.map(a=><button type="button" key={a.uid} disabled={busy} aria-pressed={a.uid===selected}
            onClick={()=>{if(selected!==a.uid)select(a.uid);}}>
            <span className="ac-bar"><strong>{a.name||a.email||t.unnamed}</strong><small data-active={a.active}>{a.active?t.on:t.off}</small></span>
            {a.name&&a.email&&<span>{a.email}</span>}
            <span>{[a.profile==='editor'?t.editor:t.player,...a.memberHouseIds.map(id=>houseNameById.get(id)??id)].join(' · ')}</span>
            {a.requirePasswordChange&&<small>{t.pending}</small>}
          </button>)}
        </div>
      </div>
      <div className="ac-card">
        {!loaded&&isError&&<p role="alert">{message}</p>}
        {loaded&&readOnly&&<p role="status">{t.readOnly}</p>}
        {loaded&&!readOnly&&<form onSubmit={save}>
          <h2>{selected?t.edit:t.newAccount}</h2>
          <div className="ac-fields">
            <label>{t.name} *
              <input required maxLength={160} value={name} disabled={busy} onChange={e=>{dirty();setName(e.target.value);}}/>
            </label>
            <label>{t.profile}
              <select value={role} disabled={busy||Boolean(record?.profile)}
                onChange={e=>{dirty();setRole(e.target.value as 'jogador'|'editor');setMembers([]);setEdits([]);setAttrs([]);}}>
                <option value="jogador">{t.player}</option>
                <option value="editor">{t.editor}</option>
              </select>
            </label>
          </div>
          <label>{t.email} *
            <input type="email" required value={email} disabled={busy||Boolean(selected)} onChange={e=>{dirty();setEmail(e.target.value);}}/>
          </label>
          <div>
            <label htmlFor="ac-password">{selected?t.reset:t.password+' *'} · {t.minimum}</label>
            <div className="ac-password">
              <input id="ac-password" type={showPass?'text':'password'} autoComplete="new-password"
                minLength={10} maxLength={128} required={!selected} value={password} disabled={busy}
                onChange={e=>{dirty();setPassword(e.target.value);}} placeholder={selected?t.keep:undefined}/>
              <button type="button" className="nw-btn" onClick={()=>setShowPass(v=>!v)}>{showPass?t.hide:t.show}</button>
            </div>
          </div>
          {role==='jogador'&&<fieldset className="account-house-permissions">
            <legend>{t.houses}</legend>
            <div className="account-permission-summary">
              <span><input type="search" aria-label={t.filter} placeholder={t.filter} value={houseQuery} onChange={e=>setHouseQuery(e.target.value)}/></span>
              <strong>{members.length} {members.length===1?t.one:t.many}</strong>
            </div>
            {visibleHouses.length===0?<p className="account-permission-empty">{t.noHouse}</p>:
              <div className="ac-scroll"><table className="account-permission-table">
                <colgroup><col className="account-house-col"/><col/><col/><col/></colgroup>
                <thead><tr><th scope="col">{t.house}</th><th scope="col">{t.access}</th><th scope="col">{t.sheet}</th><th scope="col">{t.attributes}</th></tr></thead>
                <tbody>{visibleHouses.map(h=>{
                  const isMember=members.includes(h.id);
                  const canEdit=edits.includes(h.id);
                  const canAttr=attrs.includes(h.id);
                  return <tr key={h.id} data-selected={isMember}>
                    <th scope="row">{h.name}</th>
                    <td><label className="account-permission-option">
                      <input type="checkbox" aria-label={`${t.grant} ${h.name}`} disabled={busy} checked={isMember}
                        onChange={e=>toggleHouse(h.id,e.target.checked)}/>
                    </label></td>
                    <td><label className="account-permission-option">
                      <input type="checkbox" aria-label={`${t.editSheet} ${h.name}`} disabled={busy||!isMember} checked={canEdit} onChange={e=>{
                        dirty();setEdits(v=>e.target.checked?sorted([...v,h.id]):v.filter(x=>x!==h.id));
                        if(!e.target.checked)setAttrs(v=>v.filter(x=>x!==h.id));
                      }}/>
                    </label></td>
                    <td><label className="account-permission-option">
                      <input type="checkbox" aria-label={`${t.editAttr} ${h.name}`} disabled={busy||!canEdit} checked={canAttr} onChange={e=>{
                        dirty();setAttrs(v=>e.target.checked?sorted([...v,h.id]):v.filter(x=>x!==h.id));
                      }}/>
                    </label></td>
                  </tr>;
                })}</tbody>
              </table></div>}
          </fieldset>}

          <div className="account-status-options">
            <label className="account-status-option">
              <input type="checkbox" checked={active} disabled={busy} onChange={e=>{dirty();setActive(e.target.checked);}}/>
              <span>{t.enabled}</span>
            </label>
            <label className="account-status-option">
              <input type="checkbox" checked={requireChange} disabled={busy} onChange={e=>{dirty();setRequireChange(e.target.checked);}}/>
              <span>{t.change}</span>
            </label>
          </div>


          <footer className="ac-bar">
            <span role={isError?'alert':'status'}>{message}</span>
            <button type="submit" className="nw-btn ac-primary" disabled={busy||!requestKey}>
              {busy?t.saving:selected?t.save:t.create}
            </button>
          </footer>
        </form>}
      </div>
    </div>
    </div>
  </section>;
}

type ActionSettingsResponse={items:{key:string;approved:boolean}[];priorityLimits?:Record<string,number|null>};
function MissiveActionSettings(){
 const t=accountCopy[useTranslation().locale];
 const [retry,setRetry]=useState(0);
 const [loaded,setLoaded]=useState(false);
 const [enabled,setEnabled]=useState(false);
 const [values,setValues]=useState<Record<string,string>>({'1':'','2':''});
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState<''|'limitsError'|'range'|'limitsSaved'|'limitsFailed'>('');
 useEffect(()=>{
  let cancelled=false;
  workspaceRequest({kind:'rpc',name:'runtime_approvals',args:{}}).then(raw=>{
   if(cancelled)return;
   const data=raw as ActionSettingsResponse;
   setEnabled(data.items.some(i=>i.key===ACTION_ECONOMY_FLAG&&i.approved));
   setValues({'1':String(data.priorityLimits?.['1']??''),'2':String(data.priorityLimits?.['2']??'')});
   setLoaded(true);
  }).catch(()=>{if(!cancelled)setMessage('limitsError');});
  return ()=>{cancelled=true;};
 },[retry]);
 async function save(e:FormEvent){
  e.preventDefault();if(!loaded||busy)return;
  const limits=Object.fromEntries(NARRATION_GROUPS.map(g=>[g.id,values[g.id]?.trim()===''?null:Number(values[g.id])]));
  if(Object.values(limits).some(v=>v!==null&&(!Number.isSafeInteger(v)||v<0||v>100))){setMessage('range');return;}
  setBusy(true);setMessage('');
  try{
   await workspaceRequest({kind:'rpc',name:'runtime_approvals_set',args:{p_changes:{[ACTION_ECONOMY_FLAG]:enabled,[PRIORITY_LIMITS_KEY]:limits}}});
   setMessage('limitsSaved');
  }catch{setMessage('limitsFailed');}
  finally{setBusy(false);}
 }

 return <form className="ac-card ac-limits" onSubmit={save}>
   <div className="ac-bar">
     <h2>{t.weekly}</h2>
     <label className="account-status-option"><input type="checkbox" checked={enabled} disabled={!loaded||busy}
       onChange={e=>{setEnabled(e.target.checked);setMessage('');}}/>{t.enable}</label>
   </div>
   <p>{t.rule}</p>
   <div className="ac-groups">
     {NARRATION_GROUPS.map(g=><label key={g.id}>
       <span><small>{t.group} {g.id}</small><strong>{g.id==='1'?t.coast:'Horselands'}</strong></span>
       <span>{t.perPlayer}
         <input type="number" min={0} max={100} step={1} placeholder={t.unlimited} value={values[g.id]??''}
           disabled={!loaded||busy} onChange={e=>{const value=e.target.value;setMessage('');setValues(old=>({...old,[g.id]:value}));}}/>
       </span>
     </label>)}
   </div>
   <p>{t.hint}</p>
   <footer className="ac-bar">
     <span role={message&&message!=='limitsSaved'?'alert':'status'}>{message?t[message]:!loaded?t.loading:''}</span>
     {message==='limitsError'?<button className="nw-btn" type="button" onClick={()=>{setMessage('');setRetry(n=>n+1);}}>{t.refresh}</button>:
       <button type="submit" className="nw-btn ac-primary" disabled={!loaded||busy}>{busy?t.saving:t.saveLimits}</button>}
   </footer>
 </form>;
}
