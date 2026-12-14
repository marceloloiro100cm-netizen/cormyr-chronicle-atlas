import {useEffect,useMemo,useState,type FormEvent} from 'react';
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
  const dirty=()=>{setRequestKey(key());setMessage('');setIsError(false);};

  async function refresh(){
    setBusy(true);setMessage('');setIsError(false);
    try{
      const result=await firebaseAccountRequest<{items:Account[];readOnly:boolean}>('list');
      setItems(result.items);setReadOnly(result.readOnly!==false);setLoaded(true);
    }catch(e){
      setIsError(true);
      setMessage(e instanceof Error?e.message:'Não foi possível consultar as contas.');
    }finally{setBusy(false);}
  }

  useEffect(()=>{void refresh();},[]);

  useEffect(()=>{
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
    dirty();
  },[selected,items]);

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
      setIsError(true);setMessage('Selecione ao menos uma Casa ativa.');return;
    }
    if(!selected&&password.length<10){
      setIsError(true);setMessage('Defina uma senha inicial de pelo menos 10 caracteres.');return;
    }
    if(selected&&password.length>0&&password.length<10){
      setIsError(true);setMessage('A nova senha deve ter pelo menos 10 caracteres.');return;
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
      setMessage(result.duplicate?'Conta já atualizada.':'Conta salva com sucesso.');
      await refresh();
    }catch(e){
      setIsError(true);
      setMessage(e instanceof Error?e.message:'Não foi possível salvar a conta.');
    }finally{setBusy(false);}
  }

  const counts=useMemo(()=>({
    active:items.filter(a=>a.active).length,
    inactive:items.filter(a=>!a.active).length,
    players:items.filter(a=>a.profile==='jogador'&&a.active).length,
    editors:items.filter(a=>a.profile==='editor'&&a.active).length,
  }),[items]);

  const filtered=useMemo(()=>{
    const q=search.trim().toLowerCase();
    return items
      .filter(a=>statusFilter==='all'?true:statusFilter==='active'?a.active:!a.active)
      .filter(a=>{
        if(!q)return true;
        const houseNames=a.memberHouseIds.map(id=>houseNameById.get(id)??id).join(' ');
        return `${a.name??''} ${a.email??''} ${a.profile??''} ${houseNames}`.toLowerCase().includes(q);
      })
      .sort((a,b)=>Number(b.active)-Number(a.active)||(a.name??a.email??'').localeCompare(b.name??b.email??'',CAMPAIGN_LOCALE_TAG));
  },[items,search,statusFilter,houseNameById]);

  return <section className="firebase-account-manager" aria-label="Gerenciamento de contas" style={{display:'grid',gap:'16px'}}>
    <MissiveActionSettings/>
    <header style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:'12px',flexWrap:'wrap'}}>
      <div>
        <p className="nw-eyebrow">Administração · Acessos</p>
        <h1 className="nw-title" style={{margin:'2px 0 4px'}}>Configurações de acesso</h1>
        <p style={{margin:0,fontSize:'0.9rem',color:'#5c4c5d'}}>
          <b>{counts.active}</b> ativa{counts.active===1?'':'s'} ({counts.players} jogador{counts.players===1?'':'es'}
          {counts.editors>0?` · ${counts.editors} editor`:''})
          {counts.inactive>0?` · ${counts.inactive} inativa${counts.inactive===1?'':'s'}`:''}
        </p>
      </div>
      <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
        <button type="button" className="nw-btn nw-btn--sm" disabled={busy} onClick={()=>void refresh()}>
          Atualizar
        </button>
        {loaded&&!readOnly&&<button type="button" className="nw-btn nw-btn--primary nw-btn--sm" disabled={busy}
          onClick={()=>setSelected('')}>
          + Nova conta
        </button>}
      </div>
    </header>

    <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(100%, 300px),1fr))',gap:'16px',alignItems:'start'}}>
      {/* Coluna 1: lista pesquisável de contas */}
      <div style={{background:'#fdfaf3',border:'1px solid rgba(154,116,44,.28)',borderRadius:'12px',padding:'14px',display:'grid',gap:'10px'}}>
        <div style={{display:'flex',gap:'8px',flexWrap:'wrap',alignItems:'center'}}>
          <input type="search" value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Buscar jogador, e-mail ou Casa…" aria-label="Buscar conta"
            style={{flex:'1 1 180px',padding:'7px 10px',borderRadius:'7px',border:'1px solid #cfc4b0',background:'#fff',fontSize:'0.88rem'}}/>
          <div style={{display:'inline-flex',border:'1px solid #cfc4b0',borderRadius:'7px',overflow:'hidden',background:'#fff'}}>
            {([['all','Todas'],['active','Ativas'],['inactive','Inativas']] as const).map(([id,label])=>
              <button key={id} type="button" onClick={()=>setStatusFilter(id)}
                style={{padding:'6px 10px',fontSize:'0.8rem',fontWeight:statusFilter===id?700:500,border:0,cursor:'pointer',
                  background:statusFilter===id?'#311641':'transparent',color:statusFilter===id?'#fff':'#3a2c3d'}}>
                {label}
              </button>)}
          </div>
        </div>

        <div role="list" style={{display:'grid',gap:'6px',maxHeight:'540px',overflowY:'auto',paddingRight:'2px'}}>
          {!loaded&&<p style={{margin:'8px 0',fontSize:'0.88rem',color:'#6d5b6e'}}>Carregando contas…</p>}
          {loaded&&filtered.length===0&&<p style={{margin:'8px 0',fontSize:'0.88rem',color:'#6d5b6e'}}>Nenhuma conta encontrada.</p>}
          {filtered.map(a=>{
            const isSel=a.uid===selected;
            const houseNames=a.memberHouseIds.map(id=>houseNameById.get(id)??id);
            return <button key={a.uid} type="button" role="listitem" onClick={()=>setSelected(a.uid)}
              style={{textAlign:'left',padding:'10px 12px',borderRadius:'8px',cursor:'pointer',display:'grid',gap:'3px',
                border:isSel?'1.5px solid #311641':'1px solid rgba(154,116,44,.22)',
                background:isSel?'rgba(49,22,65,.07)':'#fff'}}>
              <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'8px'}}>
                <strong style={{fontSize:'0.92rem',color:'#241926'}}>{a.name||a.email||'Sem nome'}</strong>
                <span style={{fontSize:'0.74rem',fontWeight:600,padding:'2px 7px',borderRadius:'999px',
                  background:a.active?'rgba(27,94,54,.12)':'rgba(140,35,35,.12)',
                  color:a.active?'#1b5e36':'#8c2323'}}>
                  {a.active?'Ativa':'Inativa'}
                </span>
              </div>
              <span style={{fontSize:'0.8rem',color:'#5c4c5d'}}>{a.email??'Sem e-mail'}</span>
              <div style={{display:'flex',gap:'6px',flexWrap:'wrap',marginTop:'2px',alignItems:'center'}}>
                <span style={{fontSize:'0.74rem',padding:'1px 7px',borderRadius:'999px',background:'rgba(154,116,44,.15)',color:'#5a4010',fontWeight:600}}>
                  {a.profile==='editor'?'Editor-Chefe':'Jogador'}
                </span>
                {houseNames.map(hn=><span key={hn} style={{fontSize:'0.74rem',padding:'1px 7px',borderRadius:'999px',background:'#f2ece0',color:'#3c2d3f'}}>
                  Casa {hn}
                </span>)}
                {a.requirePasswordChange&&<span style={{fontSize:'0.72rem',color:'#8a5200'}}>· troca de senha pendente</span>}
              </div>
            </button>;
          })}
        </div>
      </div>

      {/* Coluna 2: formulário de criação/edição */}
      <div style={{background:'#fdfaf3',border:'1px solid rgba(154,116,44,.28)',borderRadius:'12px',padding:'18px 20px'}}>
        <h2 style={{margin:'0 0 12px',fontSize:'1.08rem',fontWeight:700,color:'#241926'}}>
          {selected?`Editar conta · ${record?.name||record?.email||''}`:'Cadastrar nova conta'}
        </h2>
        {loaded&&readOnly&&<p role="status" style={{fontSize:'0.88rem',color:'#6d5b6e'}}>
          Lista em modo somente leitura neste ambiente.
        </p>}
        {loaded&&!readOnly&&<form onSubmit={e=>void save(e)} style={{display:'grid',gap:'12px'}}>
          <div style={{display:'grid',gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)',gap:'10px'}}>
            <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
              Nome *
              <input required maxLength={160} value={name} disabled={busy}
                onChange={e=>{dirty();setName(e.target.value);}}
                placeholder="Nome do jogador ou editor"
                style={{padding:'8px 10px',borderRadius:'7px',border:'1px solid #cfc4b0',background:'#fff'}}/>
            </label>
            <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
              Perfil
              <select value={role} disabled={busy||Boolean(record?.profile)}
                onChange={e=>{dirty();setRole(e.target.value as 'jogador'|'editor');setMembers([]);setEdits([]);setAttrs([]);}}
                style={{padding:'8px 10px',borderRadius:'7px',border:'1px solid #cfc4b0',background:record?.profile?'#f2ece0':'#fff'}}>
                <option value="jogador">Jogador</option>
                <option value="editor">Editor-Chefe (sem Casa)</option>
              </select>
            </label>
          </div>

          <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
            E-mail *
            <input type="email" required value={email} disabled={busy||Boolean(selected)}
              onChange={e=>{dirty();setEmail(e.target.value);}}
              placeholder="jogador@email.com"
              style={{padding:'8px 10px',borderRadius:'7px',border:'1px solid #cfc4b0',background:selected?'#f2ece0':'#fff'}}/>
          </label>

          <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
            {selected?'Redefinir senha (opcional · mín. 10 caracteres)':'Senha inicial * (mín. 10 caracteres)'}
            <div style={{display:'flex',gap:'6px'}}>
              <input type={showPass?'text':'password'} autoComplete="new-password"
                minLength={selected?0:10} maxLength={128} required={!selected} value={password} disabled={busy}
                onChange={e=>{dirty();setPassword(e.target.value);}}
                placeholder={selected?'Deixe em branco para manter a senha atual':'Digite uma senha forte'}
                style={{flex:1,padding:'8px 10px',borderRadius:'7px',border:'1px solid #cfc4b0',background:'#fff'}}/>
              <button type="button" className="nw-btn nw-btn--sm" onClick={()=>setShowPass(v=>!v)}>
                {showPass?'Ocultar':'Mostrar'}
              </button>
            </div>
          </label>

          {role==='jogador'&&<fieldset className="account-house-permissions">
            <legend>Casas e permissões</legend>
            <div className="account-permission-summary">
              <span>Selecione as Casas e defina o que o jogador pode editar.</span>
              <strong>{members.length} {members.length===1?'Casa selecionada':'Casas selecionadas'}</strong>
            </div>
            {allowedHouses.length===0?<p className="account-permission-empty">Nenhuma Casa disponível nesta temporada.</p>:
              <table className="account-permission-table">
                <colgroup><col className="account-house-col"/><col/><col/><col/></colgroup>
                <thead><tr><th scope="col">Casa</th><th scope="col">Acesso</th><th scope="col">Editar ficha</th><th scope="col">Atributos</th></tr></thead>
                <tbody>{allowedHouses.map(h=>{
                  const isMember=members.includes(h.id);
                  const canEdit=edits.includes(h.id);
                  const canAttr=attrs.includes(h.id);
                  return <tr key={h.id} data-selected={isMember}>
                    <th scope="row">{h.name}</th>
                    <td><label className="account-permission-option">
                      <input type="checkbox" aria-label={`Acesso à Casa ${h.name}`} disabled={busy} checked={isMember}
                        onChange={e=>toggleHouse(h.id,e.target.checked)}/>
                    </label></td>
                    <td><label className="account-permission-option">
                      <input type="checkbox" aria-label={`Editar ficha da Casa ${h.name}`} disabled={busy||!isMember} checked={canEdit} onChange={e=>{
                        dirty();setEdits(v=>e.target.checked?sorted([...v,h.id]):v.filter(x=>x!==h.id));
                        if(!e.target.checked)setAttrs(v=>v.filter(x=>x!==h.id));
                      }}/>
                    </label></td>
                    <td><label className="account-permission-option">
                      <input type="checkbox" aria-label={`Editar atributos da Casa ${h.name}`} disabled={busy||!canEdit} checked={canAttr} onChange={e=>{
                        dirty();setAttrs(v=>e.target.checked?sorted([...v,h.id]):v.filter(x=>x!==h.id));
                      }}/>
                    </label></td>
                  </tr>;
                })}</tbody>
              </table>}
          </fieldset>}

          <div className="account-status-options">
            <label className="account-status-option">
              <input type="checkbox" checked={active} disabled={busy} onChange={e=>{dirty();setActive(e.target.checked);}}/>
              <span>Conta ativa</span>
            </label>
            <label className="account-status-option">
              <input type="checkbox" checked={requireChange} disabled={busy} onChange={e=>{dirty();setRequireChange(e.target.checked);}}/>
              <span>Exigir troca de senha no próximo login</span>
            </label>
          </div>

          {message&&<p role="status" style={{margin:0,padding:'8px 10px',borderRadius:'7px',fontSize:'0.86rem',fontWeight:600,
            background:isError?'#fdecea':'rgba(27,94,54,.12)',color:isError?'#8a1c1c':'#1b5e36'}}>
            {message}
          </p>}

          <div style={{display:'flex',justifyContent:'flex-end',gap:'8px'}}>
            {selected&&<button type="button" className="nw-btn nw-btn--sm" disabled={busy} onClick={()=>setSelected('')}>
              Nova conta
            </button>}
            <button type="submit" className="nw-btn nw-btn--primary" disabled={busy||!requestKey}>
              {busy?'Salvando…':selected?'Salvar alterações':'Criar conta'}
            </button>
          </div>
        </form>}
      </div>
    </div>
  </section>;
}

type ActionSettingsResponse={items:{key:string;approved:boolean}[];priorityLimits?:Record<string,number|null>};
function MissiveActionSettings(){
 const [loaded,setLoaded]=useState(false);
 const [enabled,setEnabled]=useState(false);
 const [values,setValues]=useState<Record<string,string>>({'1':'','2':''});
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 useEffect(()=>{
  let cancelled=false;
  workspaceRequest({kind:'rpc',name:'runtime_approvals',args:{}}).then(raw=>{
   if(cancelled)return;
   const data=raw as ActionSettingsResponse;
   setEnabled(data.items.some(i=>i.key===ACTION_ECONOMY_FLAG&&i.approved));
   setValues({'1':String(data.priorityLimits?.['1']??''),'2':String(data.priorityLimits?.['2']??'')});
   setLoaded(true);
  }).catch(()=>{if(!cancelled)setMessage('Não foi possível carregar a economia de ações.');});
  return ()=>{cancelled=true;};
 },[]);
 async function save(e:FormEvent){
  e.preventDefault();if(!loaded||busy)return;
  const limits=Object.fromEntries(NARRATION_GROUPS.map(g=>[g.id,values[g.id]?.trim()===''?null:Number(values[g.id])]));
  if(Object.values(limits).some(v=>v!==null&&(!Number.isSafeInteger(v)||v<0||v>100))){setMessage('Informe um número inteiro de 0 a 100 ou deixe em branco.');return;}
  setBusy(true);setMessage('');
  try{
   await workspaceRequest({kind:'rpc',name:'runtime_approvals_set',args:{p_changes:{[ACTION_ECONOMY_FLAG]:enabled,[PRIORITY_LIMITS_KEY]:limits}}});
   setMessage('Economia de ações salva.');
  }catch{setMessage('Não foi possível salvar a economia de ações.');}
  finally{setBusy(false);}
 }
 return <section className="campaign-add" aria-label="Economia de ações das missivas">
  <h2>Economia de ações das missivas</h2>
  <p>Limite individual de prioridades por semana e grupo. Cartas entre Casas e envios do Narrador não consomem ações.</p>
  <form onSubmit={save} className="campaign-form">
   <label><input type="checkbox" checked={enabled} disabled={!loaded||busy} onChange={e=>setEnabled(e.target.checked)}/> Ativar economia de ações</label>
   {NARRATION_GROUPS.map(g=><label key={g.id}>{g.label} — prioridades por jogador
    <input type="number" min={0} max={100} step={1} placeholder="Sem limite definido" value={values[g.id]??''} disabled={!loaded||busy} onChange={e=>setValues(old=>({...old,[g.id]:e.target.value}))}/>
   </label>)}
   <small>Em branco: sem limite definido. Zero: não permite novas ações ao Narrador; ainda é possível negligenciar missivas recebidas. A cota renova na abertura de cada semana.</small>
   <button type="submit" className="nw-btn nw-btn--primary" disabled={!loaded||busy}>{busy?'Salvando…':'Salvar economia de ações'}</button>
   <p role="status">{message}</p>
  </form>
 </section>;
}
