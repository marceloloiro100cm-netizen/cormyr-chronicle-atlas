import {useEffect,useMemo,useState} from 'react';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {formatDate} from '@/lib/calendar/harptos';
import {CampaignContent} from '@/components/campaign-content';

type CouncilHouseOption={id:string;name:string;region:string|null;operational?:boolean};

type RegionalMailImage={path:string;caption:string;kind:'cloud'|'legacy'};
type RegionalMailItem={
  key:string;
  sourceLetterId:string;
  source:'imported'|'firebase-cloud';
  kind:'global_general'|'regional_general'|'identical_all_peers_reserved';
  status:'pending'|'already_received'|'already_visible_global';
  defaultSelected:boolean;
  subject:string;
  content:string;
  senderName:string;
  signedBy:string|null;
  campaignDate:string|null;
  creationWeek:number;
  deliveryWeek:number;
  createdAt:string;
  deliveredAt:string;
  batchKey:string|null;
  peerHouseIds:string[];
  peerHouseNames:string[];
  totalRecipientHouses:number;
  images:RegionalMailImage[];
  mediaCount:number;
  tooLarge:boolean;
};
type RegionalMailAnalysis={
  targetHouse:{id:string;name:string;region:string|null;groupId:'1'|'2'|null;groupLabel:string|null};
  peerHouses:{id:string;name:string}[];
  openRound:number;
  summary:{
    totalGeneral:number;
    pendingGeneral:number;
    alreadyReceived:number;
    alreadyVisibleGlobal:number;
    optionalReservedMatches:number;
    pendingImages:number;
  };
  items:RegionalMailItem[];
};
type DeliverResult={
  houseId:string;
  houseName:string;
  region:string|null;
  deliveredCount:number;
  skippedCount:number;
  deliveredIds:string[];
  totalImagesPreserved:number;
};

const ERROR_MESSAGES:Record<string,string>={
  authentication_required:'Sessão expirada. Entre novamente como Narrador.',
  access_denied:'Apenas o Narrador pode analisar e sincronizar missivas gerais.',
  regional_mail_sync_unavailable:'O serviço de missivas gerais não respondeu. Tente de novo em instantes.',
  house_not_found:'Casa não encontrada na temporada ativa.',
  house_unavailable:'Casa inativa ou indisponível para receber missivas.',
  mail_runtime_not_approved:'O serviço de missivas operacionais não está pronto.',
  cloud_mailbox_limit_exceeded:'Limite de missivas operacionais atingido.',
  regional_mail_sync_disabled:'Sincronização regional indisponível neste ambiente.',
};

async function callSyncApi<T>(payload:Record<string,unknown>):Promise<T>{
  const token=await firebasePilotAuth()?.getToken();
  if(!token)throw new Error(ERROR_MESSAGES['authentication_required']);
  // Como as demais chamadas privadas: sem cookies (a rota recusa qualquer cookie).
  const res=await fetch('/api/firebase-regional-mail-sync',{
    method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
    body:JSON.stringify(payload),
  });
  const data=await res.json().catch(()=>({})) as {result?:T;error?:string};
  if(!res.ok||!data.result){
    const code=data.error??'';
    throw new Error(ERROR_MESSAGES[code]??`Falha ao sincronizar missivas (${code||res.status}).`);
  }
  return data.result;
}

const fmtIso=(iso:string)=>{
  const ms=Date.parse(iso);
  if(!Number.isFinite(ms))return iso;
  return new Date(ms).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'});
};

export function RegionalMailSyncModal({
  open,
  houses,
  initialHouseId,
  onClose,
  onDelivered,
}:{
  open:boolean;
  houses:CouncilHouseOption[];
  initialHouseId?:string|null;
  onClose:()=>void;
  onDelivered:(result:DeliverResult)=>void;
}){
  const defaultHouseId=useMemo(()=>{
    if(initialHouseId&&houses.some(h=>h.id===initialHouseId))return initialHouseId;
    const operational=houses.find(h=>h.operational);
    return operational?.id??houses[0]?.id??'';
  },[houses,initialHouseId]);

  const [houseId,setHouseId]=useState(defaultHouseId);
  const [analysis,setAnalysis]=useState<RegionalMailAnalysis|null>(null);
  const [selected,setSelected]=useState<Set<string>>(new Set());
  const [expanded,setExpanded]=useState<Set<string>>(new Set());
  const [loading,setLoading]=useState(false);
  const [delivering,setDelivering]=useState(false);
  const [error,setError]=useState('');
  const [success,setSuccess]=useState('');

  useEffect(()=>{
    if(open){
      setHouseId(defaultHouseId);
      setError('');
      setSuccess('');
      setExpanded(new Set());
    }
  },[open,defaultHouseId]);

  useEffect(()=>{
    if(!open||!houseId)return;
    let cancelled=false;
    setLoading(true);
    setError('');
    setSuccess('');
    callSyncApi<RegionalMailAnalysis>({action:'analyze',houseId})
      .then(result=>{
        if(cancelled)return;
        setAnalysis(result);
        setSelected(new Set(result.items.filter(i=>i.defaultSelected).map(i=>i.key)));
      })
      .catch(e=>{
        if(cancelled)return;
        setAnalysis(null);
        setError(e instanceof Error?e.message:'Não foi possível analisar as missivas da região.');
      })
      .finally(()=>{if(!cancelled)setLoading(false);});
    return ()=>{cancelled=true;};
  },[open,houseId]);

  // Esc fecha (exceto durante a entrega).
  useEffect(()=>{
    if(!open)return;
    const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!delivering)onClose();};
    window.addEventListener('keydown',onKey);
    return()=>window.removeEventListener('keydown',onKey);
  },[open,delivering,onClose]);

  if(!open)return null;

  const generalItems=analysis?.items.filter(i=>i.kind!=='identical_all_peers_reserved')??[];
  const reservedMatches=analysis?.items.filter(i=>i.kind==='identical_all_peers_reserved')??[];
  const pendingGeneralKeys=generalItems.filter(i=>i.status==='pending'&&!i.tooLarge).map(i=>i.key);

  const toggleKey=(key:string)=>{
    setSelected(prev=>{
      const next=new Set(prev);
      if(next.has(key))next.delete(key);
      else next.add(key);
      return next;
    });
  };
  const toggleExpand=(key:string)=>{
    setExpanded(prev=>{
      const next=new Set(prev);
      if(next.has(key))next.delete(key);
      else next.add(key);
      return next;
    });
  };

  async function handleDeliver(){
    if(!analysis||selected.size===0||delivering)return;
    setDelivering(true);
    setError('');
    setSuccess('');
    try{
      const result=await callSyncApi<DeliverResult>({
        action:'deliver',
        houseId:analysis.targetHouse.id,
        keys:[...selected],
      });
      setSuccess(
        `${result.deliveredCount} missiva(s) geral(is) entregue(s) para Casa ${result.houseName}`+
        (result.totalImagesPreserved>0?` (${result.totalImagesPreserved} imagem(ns) preservada(s))`:'')+
        (result.skippedCount>0?` · ${result.skippedCount} já existente(s) ignorada(s).`:'.'),
      );
      onDelivered(result);
      // Reload analysis so statuses immediately turn to "Já recebida"
      const refreshed=await callSyncApi<RegionalMailAnalysis>({action:'analyze',houseId:analysis.targetHouse.id});
      setAnalysis(refreshed);
      setSelected(new Set(refreshed.items.filter(i=>i.defaultSelected).map(i=>i.key)));
    }catch(e){
      setError(e instanceof Error?e.message:'Falha ao entregar missivas.');
    }finally{
      setDelivering(false);
    }
  }

  const renderItem=(item:RegionalMailItem)=>{
    const canSelect=item.status==='pending'&&!item.tooLarge;
    const isChecked=selected.has(item.key);
    const isExpanded=expanded.has(item.key);
    const dateLabel=item.campaignDate?formatDate(item.campaignDate):fmtIso(item.createdAt);
    return <article key={item.key} style={{
      border:'1px solid '+(isChecked?'rgba(122,82,18,.42)':'rgba(90,72,50,.18)'),
      borderRadius:'10px',
      padding:'11px 13px',
      background:isChecked?'#fffcf3':item.status==='pending'?'#fff':'#f8f6f0',
    }}>
      <div style={{display:'flex',alignItems:'flex-start',gap:'10px'}}>
        <input
          type="checkbox"
          checked={isChecked}
          disabled={!canSelect||delivering}
          onChange={()=>toggleKey(item.key)}
          aria-label={'Selecionar missiva '+item.subject}
          style={{marginTop:'4px',width:'16px',height:'16px',flexShrink:0}}
        />
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'6px',marginBottom:'4px'}}>
            <strong style={{fontSize:'.95rem',color:'#23170d'}}>{item.subject}</strong>
            <span style={pillStyle('#efe5cd','#5a3b08')}>Semana {item.deliveryWeek}</span>
            <span style={pillStyle('#edf2f7','#2b3b4e')}>{dateLabel}</span>
            <span style={pillStyle(item.kind==='identical_all_peers_reserved'?'#f7e8e8':'#e6f4ea',
              item.kind==='identical_all_peers_reserved'?'#7c2222':'#1b5e36')}>
              {item.kind==='global_general'?'Aviso global':item.kind==='regional_general'?'Geral da região':'4/4 (marcada Reservada)'}
            </span>
            <span style={pillStyle('#f1eee6','#554839')}>
              {item.source==='imported'?'Acervo histórico':'Nuvem'}
            </span>
            {item.images.length>0&&<span style={pillStyle('#e8eefc','#1c4180')}>
              🖼 {item.images.length} imagem(ns)
            </span>}
            {item.mediaCount>0&&<span style={pillStyle('#efe8fc','#4c2685')}>
              🎬 {item.mediaCount} mídia(s)
            </span>}
            {item.status==='already_received'&&<span style={pillStyle('#d9f2e1','#14572c')}>✓ Já recebida</span>}
            {item.status==='already_visible_global'&&<span style={pillStyle('#d9f2e1','#14572c')}>✓ Já visível automaticamente</span>}
            {item.tooLarge&&<span style={pillStyle('#fde8e8','#9b1c1c')}>Texto acima do limite (20k)</span>}
          </div>
          <div style={{fontSize:'.8rem',color:'#655644',display:'flex',flexWrap:'wrap',gap:'10px',alignItems:'center'}}>
            <span>Remetente: <strong>{item.senderName}</strong></span>
            <span>Enviada às {item.peerHouseNames.length} Casas da região ({item.peerHouseNames.join(', ')})</span>
            <button type="button" onClick={()=>toggleExpand(item.key)} style={{
              background:'none',border:'none',padding:0,color:'#6d4c14',cursor:'pointer',
              textDecoration:'underline',fontSize:'.8rem',fontWeight:600,
            }}>
              {isExpanded?'Ocultar texto completo':'Ver texto completo e imagens'}
            </button>
          </div>
          {isExpanded&&<div style={{
            marginTop:'10px',padding:'10px 12px',borderRadius:'8px',
            border:'1px solid rgba(90,72,50,.18)',background:'#fffdf8',
            fontSize:'.86rem',maxHeight:'360px',overflowY:'auto',
          }}>
            <CampaignContent content={item.content}/>
          </div>}
        </div>
      </div>
    </article>;
  };

  return <div role="dialog" aria-modal="true" aria-label="Sincronizar missivas gerais da região"
    style={{position:'fixed',inset:0,zIndex:1200,background:'rgba(14,10,8,.66)',display:'flex',alignItems:'center',justifyContent:'center',padding:'16px'}}>
    <div style={{
      background:'#fbf8f1',color:'#23170d',borderRadius:'14px',border:'1px solid rgba(114,88,46,.35)',
      width:'min(880px, 100%)',maxHeight:'90vh',display:'flex',flexDirection:'column',
      boxShadow:'0 24px 60px rgba(0,0,0,.38)',overflow:'hidden',
    }}>
      <header style={{padding:'16px 20px',borderBottom:'1px solid rgba(90,72,50,.16)',display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:'12px'}}>
        <div>
          <p style={{margin:0,fontSize:'.74rem',letterSpacing:'.08em',textTransform:'uppercase',color:'#7a5a24',fontWeight:700}}>
            Chancelaria · Acervo Regional
          </p>
          <h2 style={{margin:'2px 0 4px',fontSize:'1.25rem',fontFamily:'Georgia, serif'}}>
            Análise e entrega de missivas gerais da região
          </h2>
          <p style={{margin:0,fontSize:'.84rem',color:'#615241'}}>
            Encontra somente missivas <strong>Gerais</strong> do Narrador enviadas a <strong>todas</strong> as Casas jogadoras da região — preservando datas, texto completo, assinaturas e imagens.
          </p>
        </div>
        <button type="button" className="nw-btn nw-btn--sm" onClick={onClose} disabled={delivering}>Fechar</button>
      </header>

      <div style={{padding:'14px 20px',overflowY:'auto',flex:1,display:'grid',gap:'12px'}}>
        <div style={{display:'flex',flexWrap:'wrap',alignItems:'center',gap:'10px',justifyContent:'space-between'}}>
          <label style={{display:'flex',alignItems:'center',gap:'8px',fontSize:'.88rem',fontWeight:600}}>
            <span>Casa destinatária:</span>
            <select value={houseId} onChange={e=>setHouseId(e.target.value)} disabled={loading||delivering}
              style={{padding:'6px 10px',borderRadius:'8px',border:'1px solid rgba(90,72,50,.3)',background:'#fff',fontSize:'.88rem'}}>
              {houses.map(h=><option key={h.id} value={h.id}>
                Casa {h.name}{h.region?` (${h.region})`:''}
              </option>)}
            </select>
          </label>
          {analysis&&pendingGeneralKeys.length>0&&<div style={{display:'flex',gap:'6px'}}>
            <button type="button" className="nw-btn nw-btn--sm" disabled={delivering}
              onClick={()=>setSelected(new Set(pendingGeneralKeys))}>
              Marcar todas pendentes ({pendingGeneralKeys.length})
            </button>
            <button type="button" className="nw-btn nw-btn--sm" disabled={delivering}
              onClick={()=>setSelected(new Set())}>
              Limpar seleção
            </button>
          </div>}
        </div>

        {error&&<p role="alert" style={{margin:0,padding:'10px 12px',borderRadius:'8px',background:'#fde8e8',color:'#9b1c1c',fontWeight:600,fontSize:'.88rem'}}>{error}</p>}
        {success&&<p role="status" style={{margin:0,padding:'10px 12px',borderRadius:'8px',background:'#dff5e6',color:'#14572c',fontWeight:600,fontSize:'.88rem'}}>{success}</p>}

        {loading&&<p style={{margin:'12px 0',color:'#615241',fontSize:'.9rem'}}>Analisando todo o acervo histórico e as missivas da nuvem…</p>}

        {!loading&&analysis&&<>
          <div style={{
            display:'grid',gridTemplateColumns:'repeat(auto-fit, minmax(150px, 1fr))',gap:'8px',
            padding:'10px 12px',borderRadius:'10px',background:'#f3ede0',border:'1px solid rgba(114,88,46,.22)',
          }}>
            <div>
              <div style={{fontSize:'.72rem',textTransform:'uppercase',color:'#6b5a44',fontWeight:700}}>Região / Grupo</div>
              <div style={{fontSize:'.92rem',fontWeight:700}}>{analysis.targetHouse.groupLabel??analysis.targetHouse.region??'—'}</div>
            </div>
            <div>
              <div style={{fontSize:'.72rem',textTransform:'uppercase',color:'#6b5a44',fontWeight:700}}>Casas-base ({analysis.peerHouses.length})</div>
              <div style={{fontSize:'.84rem',fontWeight:600}}>{analysis.peerHouses.map(p=>p.name).join(', ')||'Nenhuma'}</div>
            </div>
            <div>
              <div style={{fontSize:'.72rem',textTransform:'uppercase',color:'#6b5a44',fontWeight:700}}>Missivas gerais</div>
              <div style={{fontSize:'.92rem',fontWeight:700}}>
                {analysis.summary.totalGeneral} encontrada(s) · <span style={{color:'#8a4b08'}}>{analysis.summary.pendingGeneral} pendente(s)</span>
              </div>
            </div>
            <div>
              <div style={{fontSize:'.72rem',textTransform:'uppercase',color:'#6b5a44',fontWeight:700}}>Imagens nas pendentes</div>
              <div style={{fontSize:'.92rem',fontWeight:700}}>{analysis.summary.pendingImages} anexo(s)</div>
            </div>
          </div>

          {generalItems.length===0
            ?<p style={{margin:'6px 0',color:'#615241',fontSize:'.9rem'}}>
              Nenhuma missiva Geral enviada a todas as {analysis.peerHouses.length} Casas da região foi encontrada no acervo.
            </p>
            :<div style={{display:'grid',gap:'8px'}}>
              {generalItems.map(renderItem)}
            </div>}

          {reservedMatches.length>0&&<details style={{
            marginTop:'4px',padding:'10px 12px',borderRadius:'10px',
            border:'1px dashed rgba(124,34,34,.35)',background:'#fdf6f6',
          }}>
            <summary style={{cursor:'pointer',fontWeight:700,fontSize:'.86rem',color:'#7c2222'}}>
              Outras {reservedMatches.length} missiva(s) com texto idêntico enviadas às {analysis.peerHouses.length} Casas, mas marcadas como &ldquo;Reservada&rdquo; (desmarcadas por padrão)
            </summary>
            <p style={{margin:'6px 0 8px',fontSize:'.8rem',color:'#6b4b4b'}}>
              Revise o texto antes de marcar: elas foram enviadas com o mesmo conteúdo a todas as Casas da região, porém sem a etiqueta &ldquo;Geral&rdquo;.
            </p>
            <div style={{display:'grid',gap:'8px'}}>
              {reservedMatches.map(renderItem)}
            </div>
          </details>}
        </>}
      </div>

      <footer style={{
        padding:'12px 20px',borderTop:'1px solid rgba(90,72,50,.16)',background:'#f6f1e6',
        display:'flex',justifyContent:'space-between',alignItems:'center',gap:'12px',flexWrap:'wrap',
      }}>
        <span style={{fontSize:'.82rem',color:'#5c4e3d'}}>
          {selected.size>0
            ?`${selected.size} missiva(s) selecionada(s) para entrega fiel (datas originais, texto integral e imagens).`
            :'Nenhuma missiva pendente selecionada.'}
        </span>
        <div style={{display:'flex',gap:'8px'}}>
          <button type="button" className="nw-btn" onClick={onClose} disabled={delivering}>Cancelar</button>
          <button type="button" className="nw-btn nw-btn--primary"
            disabled={loading||delivering||selected.size===0||!analysis}
            onClick={()=>void handleDeliver()}>
            {delivering
              ?'Entregando missivas…'
              :`Entregar ${selected.size} missiva(s) para Casa ${analysis?.targetHouse.name??''}`}
          </button>
        </div>
      </footer>
    </div>
  </div>;
}

function pillStyle(bg:string,color:string){
  return {
    display:'inline-flex',
    alignItems:'center',
    padding:'2px 7px',
    borderRadius:'999px',
    fontSize:'.73rem',
    fontWeight:700,
    background:bg,
    color,
    whiteSpace:'nowrap' as const,
  };
}
