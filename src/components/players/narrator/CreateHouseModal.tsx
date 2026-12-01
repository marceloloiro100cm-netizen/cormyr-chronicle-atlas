import {useEffect,useState,type ChangeEvent,type FormEvent} from 'react';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';

const CORMYR_REGIONS=[
  'Dragon Coast','Horselands','Crownlands','Ferlin','Helmlands',
  'Elfhold','Shieldmark','Stonelands','Swordmark','Veilstone','Volkumburgh',
] as const;

const REGION_LABELS:Record<string,string>={
  'Dragon Coast':'Costa do Dragão (Grupo 1)',
  Horselands:'Horselands (Grupo 2)',
  Crownlands:'Terras da Coroa (Crownlands)',
  Ferlin:'Ferlin',
  Helmlands:'Helmlands',
  Elfhold:'Elfhold',
  Shieldmark:'Shieldmark',
  Stonelands:'Stonelands',
  Swordmark:'Swordmark',
  Veilstone:'Veilstone',
  Volkumburgh:'Volkumburgh',
};

const ERROR_MESSAGES:Record<string,string>={
  house_already_exists:'Já existe uma Casa cadastrada com este nome/ID.',
  house_not_found:'Casa operacional não encontrada.',
  imported_house_cannot_be_deleted:'Casas do acervo histórico importado não podem ser apagadas.',
  player_email_already_exists:'Este e-mail já está cadastrado no Firebase.',
  invalid_player_email:'Informe um e-mail válido para o jogador.',
  invalid_player_password:'A senha inicial deve ter pelo menos 6 caracteres.',
  house_name_required:'Informe o nome da Casa.',
  invalid_region:'Selecione uma região válida de Cormyr.',
  invalid_crest_image:'A imagem do brasão é inválida ou grande demais.',
  narrator_required:'Apenas o Narrador pode cadastrar ou editar Casas.',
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
  const [requireChange,setRequireChange]=useState(false);
  const [jsonText,setJsonText]=useState('');
  const [confirmDelete,setConfirmDelete]=useState(false);
  const [deletePlayerAccounts,setDeletePlayerAccounts]=useState(true);
  const [canDelete,setCanDelete]=useState(false);
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

  useEffect(()=>{
    if(!open)return;
    setError('');
    setConfirmDelete(false);
    setDeletePlayerAccounts(true);
    if(!editHouseId){
      setName('');setRegion('Dragon Coast');setLordName('');setCastle('');
      setMotto('');setNarrativeText('');setCrest(null);
      setDefense('20');setInfluence('20');setLands('20');setLaw('20');
      setPopulation('20');setPower('20');setWealth('20');setTreasury('0');
      setWithPlayer(true);setPlayerName('');setPlayerEmail('');setPlayerPassword('');
      setRequireChange(false);setJsonText('');
      return;
    }
    let cancelled=false;
    (async()=>{
      setLoading(true);
      try{
        const token=await firebasePilotAuth()?.getToken();
        if(!token)throw new Error('Sessão Firebase indisponível. Entre novamente.');
        const res=await fetch('/api/firebase-house-create',{
          method:'POST',credentials:'omit',cache:'no-store',
          headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},
          body:JSON.stringify({action:'get',houseId:editHouseId}),
        });
        const data=await res.json().catch(()=>({})) as {result?:Record<string,unknown>;error?:string};
        if(cancelled)return;
        if(!res.ok||!data.result){
          setError(ERROR_MESSAGES[data.error??'']??`Não foi possível carregar a Casa (${data.error??res.status}).`);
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
      }catch(err){
        if(!cancelled)setError(err instanceof Error?err.message:'Erro ao carregar dados da Casa.');
      }finally{
        if(!cancelled)setLoading(false);
      }
    })();
    return()=>{cancelled=true;};
  },[open,editHouseId]);

  if(!open)return null;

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
      setError('Sessão Firebase indisponível. Entre novamente.');
      return;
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
        attributes:{
          defense:Number(defense)||0,
          influence:Number(influence)||0,
          lands:Number(lands)||0,
          law:Number(law)||0,
          population:Number(population)||0,
          power:Number(power)||0,
          wealth:Number(wealth)||0,
        },
        treasury:Number(treasury)||0,
      };
      const body=isEdit
        ?{action:'update',houseId:editHouseId,...baseBody}
        :{
          action:'create',
          ...baseBody,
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
      setError('Sessão Firebase indisponível. Entre novamente.');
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
        A Casa criada aparece automaticamente em <b>Nobreza</b>, na <b>Região</b>, no <b>Conselho</b>, em <b>Missivas</b>, na <b>Ficha</b> (para o jogador comprar suas posses) e em <b>Contas</b>.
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

      {loading?<p role="status" style={{padding:'16px 0'}}>Carregando dados da Casa…</p>:<form onSubmit={e=>void submit(e)} style={{display:'grid',gap:'12px'}}>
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
              {CORMYR_REGIONS.map(r=><option key={r} value={r}>{REGION_LABELS[r]??r}</option>)}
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
              <input type="number" min={0} max={label==='Tesouro'?1000000000:200} value={val as string}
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
              <input type="text" required minLength={6} maxLength={128} value={playerPassword} onChange={e=>setPlayerPassword(e.target.value)} placeholder="Ex.: cormyr"
                style={{padding:'8px 10px',borderRadius:'6px',border:'1px solid #c7bca8',background:'#fff'}}/>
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
