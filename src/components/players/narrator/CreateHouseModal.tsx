import {useEffect,useState,type ChangeEvent,type FormEvent} from 'react';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';

import {CORMYR_REGIONS} from '../../../../scripts/firebase/cloud-relations-catalog.mjs';
import {narrationGroupIdForRegion} from '@/lib/mail-groups';

// Regiões vêm do acervo; aqui só a tradução do nome. O grupo vem da regra única.
const REGION_NAMES:Record<string,string>={'Dragon Coast':'Costa do Dragão',
  Crownlands:'Terras da Coroa (Crownlands)'};
const regionLabel=(r:string)=>{const g=narrationGroupIdForRegion(r);
  return (REGION_NAMES[r]??r)+(g?` (Grupo ${g})`:'');};

const ERROR_MESSAGES:Record<string,string>={
  house_already_exists:'Já existe uma Casa cadastrada com este nome/ID.',
  house_not_found:'Casa operacional não encontrada.',
  imported_house_cannot_be_deleted:'Casas do acervo histórico importado não podem ser apagadas.',
  player_email_already_exists:'Este e-mail já está cadastrado no Atlas.',
  invalid_player_email:'Informe um e-mail válido para o jogador.',
  invalid_player_password:'A senha inicial deve ter pelo menos 6 caracteres.',
  house_name_required:'Informe o nome da Casa.',
  invalid_region:'Selecione uma região válida de Cormyr.',
  invalid_crest_image:'A imagem do brasão é inválida ou grande demais.',
  narrator_required:'Apenas o Narrador pode cadastrar ou editar Casas.',
  house_changed_since_loaded:'A Casa mudou depois que você abriu esta tela (por exemplo, um gasto do jogador). Feche e abra de novo para ver os valores atuais.',
  house_economy_not_active:'Esta Casa ainda não tem a ficha e o tesouro ativados no Firebase. Ative a ficha antes de ajustar atributos ou Tesouro.',
  treasury_adjust_too_large:'O ajuste de Tesouro passa de 10.000 de uma vez. Faça em etapas menores.',
  house_version_required:'Recarregue a Casa antes de ajustar atributos ou Tesouro.',
  invalid_attributes:'Preencha todos os atributos com números de 0 a 200.',
  invalid_treasury:'O Tesouro deve ser um número inteiro entre 0 e 1.000.000.000.',
  calendar_unavailable:'O calendário da campanha não respondeu. Tente de novo em instantes.',
};

const ATTRIBUTE_KEYS=['defense','influence','lands','law','population','power','wealth'] as const;
type AttributeKey=typeof ATTRIBUTE_KEYS[number];
type Attributes=Record<AttributeKey,number>;
/** Valores e versões lidos ao abrir a edição: base para enviar só o que mudou. */
type LoadedHouse={version:number;economyVersion:number|null;treasuryVersion:number|null;
  economyActive:boolean;attributes:Attributes;treasury:number};
const requestKey=()=>globalThis.crypto?.randomUUID?.().replace(/-/g,'')??
  (Date.now().toString(36)+Math.random().toString(36).slice(2)).padEnd(16,'0');
/** Número inteiro do campo; vazio ou inválido vira null (nunca 0 em silêncio). */
const wholeNumber=(v:string,max:number)=>{
  if(!/^\d+$/.test(v.trim()))return null;
  const n=Number(v);
  return Number.isSafeInteger(n)&&n>=0&&n<=max?n:null;
};

async function compressCrestFile(file:File):Promise<string>{
  if(!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type))
    throw new Error('Use uma imagem PNG, JPG ou WebP.');
  const url=URL.createObjectURL(file);
  try{
    const img=await new Promise<HTMLImageElement>((resolve,reject)=>{
      const el=new Image();
      el.onload=()=>resolve(el);
      el.onerror=()=>reject(new Error('Não foi possível ler a imagem selecionada.'));
      el.src=url;
    });
    const maxDim=512;
    const scale=Math.min(1,maxDim/Math.max(img.width||1,img.height||1));
    const w=Math.max(1,Math.round(img.width*scale));
    const h=Math.max(1,Math.round(img.height*scale));
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    if(!ctx)throw new Error('Navegador sem suporte a conversão de imagem.');
    ctx.drawImage(img,0,0,w,h);
    let dataUrl=canvas.toDataURL('image/webp',0.86);
    if(!dataUrl.startsWith('data:image/webp')||dataUrl.length>320_000){
      dataUrl=canvas.toDataURL('image/jpeg',0.84);
    }
    if(dataUrl.length>380_000){
      dataUrl=canvas.toDataURL('image/jpeg',0.7);
    }
    return dataUrl;
  }finally{
    URL.revokeObjectURL(url);
  }
}

export function CreateHouseModal({
  open,editHouseId=null,onClose,onCreated,onDeleted,
}:{
  open:boolean;
  editHouseId?:string|null;
  onClose:()=>void;
  onCreated:(result:{houseId:string;name:string;region:string;playerEmail?:string|null;updated?:boolean})=>void;
  onDeleted?:(result:{houseId:string;name:string})=>void;
}){
  const isEdit=Boolean(editHouseId);
  const [name,setName]=useState('');
  const [region,setRegion]=useState<string>('Dragon Coast');
  const [lordName,setLordName]=useState('');
  const [castle,setCastle]=useState('');
  const [motto,setMotto]=useState('');
  const [narrativeText,setNarrativeText]=useState('');
  const [crest,setCrest]=useState<string|null>(null);
  const [defense,setDefense]=useState('20');
  const [influence,setInfluence]=useState('20');
  const [lands,setLands]=useState('20');
  const [law,setLaw]=useState('20');
  const [population,setPopulation]=useState('20');
  const [power,setPower]=useState('20');
  const [wealth,setWealth]=useState('20');
  const [treasury,setTreasury]=useState('0');
  const [withPlayer,setWithPlayer]=useState(true);
  const [playerName,setPlayerName]=useState('');
  const [playerEmail,setPlayerEmail]=useState('');
  const [playerPassword,setPlayerPassword]=useState('');
  const [requireChange,setRequireChange]=useState(true);
  const [showPassword,setShowPassword]=useState(false);
  const [loadedHouse,setLoadedHouse]=useState<LoadedHouse|null>(null);
  const [loadError,setLoadError]=useState('');
  const [reloadToken,setReloadToken]=useState(0);
  const [jsonText,setJsonText]=useState('');
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [deletePlayerAccounts,setDeletePlayerAccounts]=useState(true);
  const [canDelete,setCanDelete]=useState(false);
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    if(!open)return;
    // Sempre começa limpo: nada da Casa aberta antes pode ir para esta.
    setError('');setLoadError('');setLoadedHouse(null);setCanDelete(false);
    setConfirmDelete(false);
    setDeletePlayerAccounts(true);
    setName('');setRegion('Dragon Coast');setLordName('');setCastle('');
    setMotto('');setNarrativeText('');setCrest(null);
    setDefense('20');setInfluence('20');setLands('20');setLaw('20');
    setPopulation('20');setPower('20');setWealth('20');setTreasury('0');
    setWithPlayer(true);setPlayerName('');setPlayerEmail('');setPlayerPassword('');
    setRequireChange(true);setShowPassword(false);setJsonText('');
    if(!editHouseId)return;
    let cancelled=false;
    setLoading(true);
    (async()=>{
      try{
        const token=await firebasePilotAuth()?.getToken();
        if(!token)throw new Error('Sessão indisponível. Entre novamente.');
        const res=await fetch('/api/firebase-house-create',{
          method:'POST',credentials:'omit',cache:'no-store',
          headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
          body:JSON.stringify({action:'get',houseId:editHouseId}),
        });
        const data=await res.json().catch(()=>({})) as {result?:Record<string,unknown>;error?:string};
        if(cancelled)return;
        if(!res.ok||!data.result){
          setLoadError(ERROR_MESSAGES[data.error??'']??`Não foi possível carregar a Casa (${data.error??res.status}).`);
          return;
        }
        const r=data.result;
        setName(String(r['name']??''));
        setRegion(String(r['region']??'Dragon Coast'));
        setLordName(String(r['lordName']??''));
        setCastle(String(r['castle']??''));
        setMotto(String(r['motto']??''));
        setNarrativeText(String(r['narrativeText']??''));
        setCrest(typeof r['crest']==='string'?r['crest']:null);
        const a=(r['attributes'] as Record<string,unknown>|undefined)??{};
        setDefense(String(a['defense']??0));
        setInfluence(String(a['influence']??0));
        setLands(String(a['lands']??0));
        setLaw(String(a['law']??0));
        setPopulation(String(a['population']??0));
        setPower(String(a['power']??0));
        setWealth(String(a['wealth']??0));
        setTreasury(String(r['treasury']??0));
        setCanDelete(r['canDelete']===true);
        const int=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)?v:null;
        setLoadedHouse({
          version:int(r['version'])??0,
          economyVersion:int(r['economyVersion']),
          treasuryVersion:int(r['treasuryVersion']),
          economyActive:r['economyActive']===true,
          attributes:Object.fromEntries(ATTRIBUTE_KEYS.map(k=>[k,int(a[k])??0])) as Attributes,
          treasury:int(r['treasury'])??0,
        });
      }catch(err){
        if(!cancelled)setLoadError(err instanceof Error?err.message:'Erro ao carregar dados da Casa.');
      }finally{
        if(!cancelled)setLoading(false);
      }
    })();
    return()=>{cancelled=true;};
  },[open,editHouseId,reloadToken]);

  // Esc fecha o modal (exceto durante uma gravação).
  useEffect(()=>{
    if(!open)return;
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)onClose();};
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[open,busy,onClose]);

  if(!open)return null;
  const economyLocked=isEdit&&loadedHouse!==null&&!loadedHouse.economyActive;

  const onFile=async(e:ChangeEvent<HTMLInputElement>)=>{
    const file=e.target.files?.[0];
    if(!file)return;
    setError('');
    try{
      const encoded=await compressCrestFile(file);
      setCrest(encoded);
    }catch(err){
      setError(err instanceof Error?err.message:'Erro ao processar imagem.');
    }
  };

  const applyJson=()=>{
    setError('');
    try{
      const parsed=JSON.parse(jsonText) as Record<string,unknown>;
      if(typeof parsed['name']==='string')setName(parsed['name']);
      if(typeof parsed['region']==='string')setRegion(parsed['region']);
      if(typeof parsed['lordName']==='string')setLordName(parsed['lordName']);
      if(typeof parsed['castle']==='string')setCastle(parsed['castle']);
      if(typeof parsed['motto']==='string')setMotto(parsed['motto']);
      if(typeof parsed['narrativeText']==='string')setNarrativeText(parsed['narrativeText']);
      if(typeof parsed['crest']==='string')setCrest(parsed['crest']);
      if(parsed['treasury']!==undefined)setTreasury(String(parsed['treasury']));
      const a=parsed['attributes'] as Record<string,unknown>|undefined;
      if(a&&typeof a==='object'){
        if(a['defense']!==undefined)setDefense(String(a['defense']));
        if(a['influence']!==undefined)setInfluence(String(a['influence']));
        if(a['lands']!==undefined)setLands(String(a['lands']));
        if(a['law']!==undefined)setLaw(String(a['law']));
        if(a['population']!==undefined)setPopulation(String(a['population']));
        if(a['power']!==undefined)setPower(String(a['power']));
        if(a['wealth']!==undefined)setWealth(String(a['wealth']));
      }
      const p=parsed['player'] as Record<string,unknown>|undefined;
      if(p&&typeof p==='object'){
        setWithPlayer(true);
        if(typeof p['name']==='string')setPlayerName(p['name']);
        if(typeof p['email']==='string')setPlayerEmail(p['email']);
        if(typeof p['password']==='string')setPlayerPassword(p['password']);
        if(typeof p['requirePasswordChange']==='boolean')setRequireChange(p['requirePasswordChange']);
      }
    }catch{
      setError('JSON inválido. Confira o formato antes de aplicar.');
    }
  };

  const submit=async(e:FormEvent)=>{
    e.preventDefault();
    if(busy||loading)return;
    setError('');
    const token=await firebasePilotAuth()?.getToken();
    if(!token){
      setError('Sessão indisponível. Entre novamente.');
      return;
    }
    if(isEdit&&!loadedHouse){
      setError('Os dados da Casa não foram carregados. Feche e abra de novo.');
      return;
    }
    const values:Record<AttributeKey,string>={defense,influence,lands,law,population,power,wealth};
    const attributes={} as Attributes;
    for(const k of ATTRIBUTE_KEYS){
      const n=wholeNumber(values[k],200);
      if(n===null){setError(ERROR_MESSAGES['invalid_attributes']!);return;}
      attributes[k]=n;
    }
    const treasuryValue=wholeNumber(treasury,1_000_000_000);
    if(treasuryValue===null){setError(ERROR_MESSAGES['invalid_treasury']!);return;}
    if(!isEdit&&withPlayer&&playerPassword.length<6){
      setError(ERROR_MESSAGES['invalid_player_password']!);return;
    }
    setBusy(true);
    try{
      const baseBody={
        name:name.trim(),
        region,
        lordName:lordName.trim()||null,
        castle:castle.trim()||null,
        motto:motto.trim()||null,
        narrativeText:narrativeText.trim()||null,
        crest,
      };
      // Na edição, atributos e Tesouro só vão quando mudaram, com as versões lidas.
      const attributesChanged=Boolean(loadedHouse)&&ATTRIBUTE_KEYS.some(k=>attributes[k]!==loadedHouse!.attributes[k]);
      const treasuryChanged=Boolean(loadedHouse)&&treasuryValue!==loadedHouse!.treasury;
      const editBody=loadedHouse?{
        expectedVersion:loadedHouse.version,
        requestKey:requestKey(),
        ...(attributesChanged||treasuryChanged?{
          expectedEconomyVersion:loadedHouse.economyVersion,
          ...(loadedHouse.treasuryVersion!==null?{expectedTreasuryVersion:loadedHouse.treasuryVersion}:{}),
        }:{}),
        ...(attributesChanged?{attributes}:{}),
        ...(treasuryChanged?{treasury:treasuryValue}:{}),
      }:{};
      const body=isEdit
        ?{action:'update',houseId:editHouseId,...baseBody,...editBody}
        :{
          action:'create',
          ...baseBody,
          attributes,
          treasury:treasuryValue,
          player:withPlayer?{
            name:playerName.trim()||name.trim(),
            email:playerEmail.trim(),
            password:playerPassword,
            requirePasswordChange:requireChange,
          }:null,
        };
      const res=await fetch('/api/firebase-house-create',{
        method:'POST',
        credentials:'omit',
        cache:'no-store',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${token}`,
        },
        body:JSON.stringify(body),
      });
      const data=await res.json().catch(()=>({})) as {result?:{houseId:string;name:string;region:string;playerEmail?:string|null};error?:string};
      if(!res.ok||!data.result){
        const code=data.error??'house_create_unavailable';
        setError(ERROR_MESSAGES[code]??`Não foi possível salvar a Casa (${code}).`);
        return;
      }
      onCreated({...data.result,updated:isEdit});
      onClose();
    }catch(err){
      setError(err instanceof Error?err.message:'Erro de rede ao salvar a Casa.');
    }finally{
      setBusy(false);
    }
  };

  const handleDelete=async()=>{
    if(!editHouseId||busy||loading)return;
    setError('');
    const token=await firebasePilotAuth()?.getToken();
    if(!token){
      setError('Sessão indisponível. Entre novamente.');
      return;
    }
    setBusy(true);
    try{
      const res=await fetch('/api/firebase-house-create',{
        method:'POST',
        credentials:'omit',
        cache:'no-store',
        headers:{
          'Content-Type':'application/json',
          Authorization:`Bearer ${token}`,
        },
        body:JSON.stringify({action:'delete',houseId:editHouseId,deletePlayerAccounts}),
      });
      const data=await res.json().catch(()=>({})) as {result?:{houseId:string;deleted:boolean};error?:string};
      if(!res.ok||!data.result?.deleted){
        const code=data.error??'house_delete_failed';
        setError(ERROR_MESSAGES[code]??`Não foi possível apagar a Casa (${code}).`);
        return;
      }
      onDeleted?.({houseId:editHouseId,name:name||editHouseId});
      onClose();
    }catch(err){
      setError(err instanceof Error?err.message:'Erro de rede ao apagar a Casa.');
    }finally{
      setBusy(false);
    }
  };

  return <div role="dialog" aria-modal="true" aria-label={isEdit?'Editar Casa Nobre':'Cadastrar nova Casa Nobre'}
    style={{position:'fixed',inset:0,zIndex:100,background:'rgba(14,8,18,.68)',display:'grid',placeItems:'center',padding:'16px',overflowY:'auto'}}>
    <div style={{background:'#fdfaf3',color:'#241926',border:'1px solid rgba(154,116,44,.42)',borderRadius:'12px',width:'min(680px,100%)',maxHeight:'92vh',overflowY:'auto',padding:'20px 24px',boxShadow:'0 20px 50px rgba(0,0,0,.35)'}}>
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'12px',marginBottom:'12px'}}>
        <h2 style={{margin:0,fontSize:'1.25rem',fontWeight:700}}>{isEdit?`Editar Casa ${name||editHouseId}`:'Cadastrar nova Casa Nobre'}</h2>
        <button type="button" className="nw-btn nw-btn--sm" onClick={onClose} disabled={busy}>Fechar</button>
      </div>
      {!isEdit&&<p style={{margin:'0 0 14px',fontSize:'0.9rem',color:'#5c4c5d'}}>
        A Casa criada aparece automaticamente em <b>Nobreza</b>, na <b>Região</b>, no <b>Conselho</b>, em <b>Missivas</b>, na <b>Ficha</b> (para o jogador comprar suas posses) e em <b>Configurações</b>.
      </p>}

      {!isEdit&&<details style={{marginBottom:'14px',border:'1px dashed rgba(154,116,44,.45)',borderRadius:'8px',padding:'8px 12px',background:'rgba(154,116,44,.06)'}}>
        <summary style={{cursor:'pointer',fontWeight:600,fontSize:'0.88rem'}}>Importar via JSON (colar comando gerado no chat)</summary>
        <textarea rows={4} value={jsonText} onChange={e=>setJsonText(e.target.value)}
          placeholder='{"name":"Susfridun","region":"Dragon Coast","attributes":{"defense":35,...},"player":{"name":"Davi Vieira","email":"...","password":"..."}}'
          style={{width:'100%',marginTop:'8px',padding:'8px',borderRadius:'6px',border:'1px solid #c7bca8',fontFamily:'monospace',fontSize:'0.8rem'}}/>
        <button type="button" className="nw-btn nw-btn--sm" style={{marginTop:'6px'}} onClick={applyJson} disabled={busy||!jsonText.trim()}>
          Preencher formulário com JSON
        </button>
      </details>}

      {loading?<p role="status" style={{padding:'16px 0'}}>Carregando dados da Casa…</p>:loadError?<div role="alert" style={{display:'grid',gap:'10px',padding:'8px 0'}}>
        <p style={{margin:0,padding:'8px 10px',borderRadius:'6px',background:'#fdecea',color:'#8a1c1c',fontSize:'0.88rem'}}>{loadError}</p>
        <p style={{margin:0,fontSize:'0.86rem',color:'#5c4c5d'}}>Nada foi alterado. O formulário só abre com os dados atuais da Casa.</p>
        <div style={{display:'flex',gap:'8px',justifyContent:'flex-end'}}>
          <button type="button" className="nw-btn" onClick={onClose}>Fechar</button>
          <button type="button" className="nw-btn nw-btn--primary" onClick={()=>setReloadToken(v=>v+1)}>Tentar novamente</button>
        </div>
      </div>:<form onSubmit={e=>void submit(e)} style={{display:'grid',gap:'12px'}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px'}}>
          <label style={{display:'grid',gap:'4px',fontSize:'0.86rem',fontWeight:600}}>
            Nome da Casa *
            <input required maxLength={120} value={name} onChange={e=>setName(e.target.value)} placeholder="Ex.: Susfridun"
              style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
          </label>
          <label style={{display:'grid',gap:'4px',fontSize:'0.86rem',fontWeight:600}}>
            Região *
            <select value={region} onChange={e=>setRegion(e.target.value)}
              style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}>
              {CORMYR_REGIONS.map(r=><option key={r} value={r}>{regionLabel(r)}</option>)}
            </select>
          </label>
          <label style={{display:'grid',gap:'4px',fontSize:'0.86rem',fontWeight:600}}>
            Lorde (opcional)
            <input maxLength={160} value={lordName} onChange={e=>setLordName(e.target.value)} placeholder="Nome do Lorde ou Lady"
              style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
          </label>
          <label style={{display:'grid',gap:'4px',fontSize:'0.86rem',fontWeight:600}}>
            Sede / Castelo (opcional)
            <input maxLength={160} value={castle} onChange={e=>setCastle(e.target.value)} placeholder="Nome da fortaleza"
              style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
          </label>
        </div>

        <label style={{display:'grid',gap:'4px',fontSize:'0.86rem',fontWeight:600}}>
          Lema (opcional)
          <input maxLength={240} value={motto} onChange={e=>setMotto(e.target.value)} placeholder="Ex.: Our Fist Is Your Instrument"
            style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
        </label>

        <div style={{display:'flex',alignItems:'center',gap:'14px',flexWrap:'wrap'}}>
          <label style={{display:'grid',gap:'4px',fontSize:'0.86rem',fontWeight:600,flex:'1 1 240px'}}>
            Imagem / Brasão da Casa (PNG, JPG ou WebP)
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void onFile(e)} disabled={busy}/>
          </label>
          {crest&&<div style={{display:'flex',alignItems:'center',gap:'8px'}}>
            <img src={crest} alt="Prévia do brasão" style={{width:'56px',height:'56px',objectFit:'cover',borderRadius:'8px',border:'1px solid #c7bca8'}}/>
            <button type="button" className="nw-btn nw-btn--sm" onClick={()=>setCrest(null)}>Remover</button>
          </div>}
        </div>

        <fieldset style={{border:'1px solid #d9ceb8',borderRadius:'8px',padding:'10px 12px'}}>
          <legend style={{fontSize:'0.86rem',fontWeight:700,padding:'0 6px'}}>
            {isEdit?'Atributos base e Tesouro':'Atributos iniciais (posses ficam livres para o jogador comprar)'}
          </legend>
          {isEdit&&<p style={{margin:'0 0 8px',fontSize:'0.8rem',color:'#5c4c5d'}}>
            {economyLocked
              ?'Esta Casa ainda não tem a economia ativa: atributos e Tesouro ficam só para consulta.'
              :'Só os valores que você mudar são gravados, com registro no livro-razão da Casa.'}
          </p>}
          <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',gap:'8px'}}>
            {[
              ['Defesa',defense,setDefense],
              ['Influência',influence,setInfluence],
              ['Terras',lands,setLands],
              ['Lei',law,setLaw],
              ['População',population,setPopulation],
              ['Poder',power,setPower],
              ['Riqueza',wealth,setWealth],
              ['Tesouro',treasury,setTreasury],
            ].map(([label,val,setter])=><label key={label as string} style={{display:'grid',gap:'3px',fontSize:'0.8rem',fontWeight:600}}>
              {label as string}
              <input type="number" min={0} max={label==='Tesouro'?1000000000:200} step={1} required value={val as string}
                disabled={busy||economyLocked}
                onChange={e=>(setter as (v:string)=>void)(e.target.value)}
                style={{padding:'6px 8px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
            </label>)}
          </div>
        </fieldset>

        {!isEdit&&<fieldset style={{border:'1px solid #d9ceb8',borderRadius:'8px',padding:'10px 12px'}}>
          <legend style={{fontSize:'0.86rem',fontWeight:700,padding:'0 6px'}}>
            <label style={{display:'inline-flex',alignItems:'center',gap:'6px',cursor:'pointer'}}>
              <input type="checkbox" checked={withPlayer} onChange={e=>setWithPlayer(e.target.checked)}/>
              Criar conta do jogador junto com a Casa
            </label>
          </legend>
          {withPlayer&&<div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'10px',marginTop:'6px'}}>
            <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
              Nome do jogador *
              <input required maxLength={160} value={playerName} onChange={e=>setPlayerName(e.target.value)} placeholder="Ex.: Davi Vieira"
                style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
            </label>
            <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
              E-mail *
              <input type="email" required value={playerEmail} onChange={e=>setPlayerEmail(e.target.value)} placeholder="jogador@email.com"
                style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
            </label>
            <label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600}}>
              Senha inicial (mín. 6 caracteres) *
              <span style={{display:'flex',gap:'6px'}}>
                <input type={showPassword?'text':'password'} autoComplete="new-password" required minLength={6} maxLength={128}
                  value={playerPassword} onChange={e=>setPlayerPassword(e.target.value)} placeholder="Mínimo de 6 caracteres"
                  style={{flex:1,minWidth:0,padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
                <button type="button" className="nw-btn nw-btn--sm" onClick={()=>setShowPassword(v=>!v)}>{showPassword?'Ocultar':'Mostrar'}</button>
              </span>
            </label>
            <label style={{display:'flex',alignItems:'center',gap:'6px',fontSize:'0.84rem',alignSelf:'end',paddingBottom:'8px'}}>
              <input type="checkbox" checked={requireChange} onChange={e=>setRequireChange(e.target.checked)}/>
              Exigir troca de senha no 1º acesso
            </label>
          </div>}
        </fieldset>}

        {error&&<p role="alert" style={{margin:0,padding:'8px 10px',borderRadius:'6px',background:'#fdecea',color:'#8a1c1c',fontSize:'0.88rem'}}>{error}</p>}

        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:'8px',marginTop:'4px',flexWrap:'wrap'}}>
          {isEdit&&canDelete?<div style={{display:'flex',alignItems:'center',gap:'8px',flexWrap:'wrap'}}>
            {!confirmDelete
              ?<button type="button" className="nw-btn nw-btn--sm" style={{color:'#9b1c1c',borderColor:'rgba(155,28,28,.45)'}}
                  onClick={()=>setConfirmDelete(true)} disabled={busy}>Apagar Casa…</button>
              :<div style={{display:'grid',gap:'6px',padding:'8px 10px',borderRadius:'8px',background:'#fdecea',border:'1px solid rgba(155,28,28,.35)'}}>
                <label style={{display:'inline-flex',alignItems:'center',gap:'6px',fontSize:'0.82rem',color:'#6b1111'}}>
                  <input type="checkbox" checked={deletePlayerAccounts} onChange={e=>setDeletePlayerAccounts(e.target.checked)}/>
                  Também remover conta de jogador exclusiva desta Casa
                </label>
                {!deletePlayerAccounts&&<span style={{fontSize:'0.78rem',color:'#6b1111'}}>
                  A conta fica inativa e sem Casa em Configurações, pronta para ser vinculada a outra Casa.
                </span>}
                <div style={{display:'flex',gap:'6px'}}>
                  <button type="button" className="nw-btn nw-btn--sm" style={{background:'#9b1c1c',color:'#fff',borderColor:'#9b1c1c'}}
                    onClick={()=>void handleDelete()} disabled={busy}>{busy?'Apagando…':'Sim, apagar Casa'}</button>
                  <button type="button" className="nw-btn nw-btn--sm" onClick={()=>setConfirmDelete(false)} disabled={busy}>Cancelar</button>
                </div>
              </div>}
          </div>:isEdit?<span style={{fontSize:'0.8rem',color:'#6d5b6e'}}>Casa histórica protegida contra exclusão.</span>:<span/>}
          <div style={{display:'flex',gap:'8px'}}>
            <button type="button" className="nw-btn" onClick={onClose} disabled={busy}>Cancelar</button>
            <button type="submit" className="nw-btn nw-btn--primary" disabled={busy}>
              {busy?(isEdit?'Salvando…':'Criando Casa…'):(isEdit?'Salvar alterações':'Criar Casa Nobre')}
            </button>
          </div>
        </div>
      </form>}
    </div>
  </div>;
}
