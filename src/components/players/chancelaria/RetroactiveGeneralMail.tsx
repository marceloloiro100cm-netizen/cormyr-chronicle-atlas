import {useState} from 'react';
import {NARRATION_GROUPS} from '@/lib/mail-groups';
import {parseDate,formatDate} from '@/lib/calendar/harptos';

type Candidate={id:string;subject:string;week:number;date:string|null;already:boolean;conflict:boolean;regional:boolean};
type Props={
 houses:{id:string;name:string;active:boolean}[];
 rpc:(name:string,args:Record<string,unknown>)=>PromiseLike<{data:unknown;error:{message:string}|null}>;
 onDone:(message:string)=>void;onError:(message:string)=>void;onClose:()=>void;
};

/** Preview and explicitly confirm independent historical deliveries. */
export function RetroactiveGeneralMail({houses,rpc,onDone,onError,onClose}:Props){
 const [house,setHouse]=useState('');
 const [rows,setRows]=useState<Candidate[]|null>(null);
 const [selected,setSelected]=useState<Set<string>>(new Set());
 const [dates,setDates]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false);
 const eligible=houses.filter(h=>h.active&&NARRATION_GROUPS.some(g=>g.houseIds.some(id=>id===h.id)));
 const active=rows?.filter(r=>selected.has(r.id)&&!r.already&&!r.conflict)??[];
 const invalid=active.some(r=>!parseDate(r.date??dates[r.id]??''));
 async function preview(){
  if(!house||busy)return;
  setBusy(true);setRows(null);setSelected(new Set());setDates({});
  try{
   const result=await rpc('retroactive_general_preview',{p_house:house});
   if(result.error)throw Error(result.error.message);
   if(!Array.isArray(result.data))throw Error('Prévia indisponível.');
   const list=result.data as Candidate[];
   setRows(list);
   setSelected(new Set(list.filter(r=>r.regional&&!r.already&&!r.conflict).map(r=>r.id)));
  }catch(e){onError(e instanceof Error?e.message:'Não foi possível consultar o histórico.');}
  finally{setBusy(false);}
 }
 async function send(){
  if(busy||!active.length||invalid)return;
  if(!window.confirm('Entregar '+active.length+' missivas gerais a '+(eligible.find(h=>h.id===house)?.name??house)+' mantendo as semanas originais? As respostas das outras Casas não serão copiadas.'))return;
  setBusy(true);
  try{
   const result=await rpc('retroactive_general_send',{p_house:house,p_items:active.map(r=>({id:r.id,date:r.date??dates[r.id]}))});
   if(result.error)throw Error(result.error.message);
   const summary=result.data as {sent:number;already:number};
   if(!summary||!Number.isInteger(summary.sent)||!Number.isInteger(summary.already))throw Error('Confirmação indisponível. Consulte novamente antes de repetir.');
   onDone(summary.sent+' missiva(s) entregue(s); '+summary.already+' já existente(s).');
   onClose();
  }catch(e){onError(e instanceof Error?e.message:'Não foi possível entregar o histórico.');}
  finally{setBusy(false);}
 }
 return <section className="chn-form" aria-label="Enviar histórico geral a uma Casa">
  <div className="chn-row"><b>Enviar histórico geral a uma Casa</b><span className="chn-spacer"/>
   <button type="button" className="chn-btn chn-btn--sm" onClick={onClose} disabled={busy}>Fechar</button></div>
  <p className="chn-muted">Apenas comunicados gerais já entregues. Preserva as semanas e datas originais, não copia respostas de outras Casas e não altera o HUB. Comunicados sem destinatário regional confirmado exigem seleção manual.</p>
  <div className="chn-row"><label className="chn-inline">Casa
   <select value={house} disabled={busy} onChange={e=>{setHouse(e.target.value);setRows(null);setDates({});setSelected(new Set());}}>
    <option value="">Selecione a Casa</option>{eligible.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
   </select></label>
   <button type="button" className="chn-btn" disabled={!house||busy} onClick={()=>void preview()}>{busy?'Processando…':'Consultar histórico'}</button></div>
  {rows&&<div style={{maxHeight:'40vh',overflowY:'auto'}}>
   {rows.length===0&&<p>Nenhuma missiva geral encontrada.</p>}
   {rows.map(r=><div key={r.id} className="chn-row" style={{flexWrap:'wrap',padding:'6px 0',borderBottom:'1px solid currentColor'}}>
    <label style={{display:'flex',alignItems:'center',gap:8,flex:1}}>
     <input type="checkbox" checked={selected.has(r.id)} disabled={busy||r.already||r.conflict}
      onChange={e=>setSelected(prev=>{const next=new Set(prev);if(e.target.checked)next.add(r.id);else next.delete(r.id);return next;})}/>
     <span><b>{r.subject}</b> · Semana {r.week}{r.already?' · Já recebida':r.conflict?' · Originais divergentes':!r.regional?' · Destino regional não confirmado':''}</span>
    </label>
    {r.date?<span>{formatDate(r.date)}</span>:!r.already&&!r.conflict?<label className="chn-inline">Data de Cormyr
     <input type="text" placeholder="AAAA-MM-DD" value={dates[r.id]??''} disabled={busy||!selected.has(r.id)}
      onChange={e=>setDates(prev=>({...prev,[r.id]:e.target.value}))}/></label>:null}
   </div>)}
  </div>}
  {rows&&<div className="chn-row">
   <span className="chn-muted">{active.length} selecionada(s){invalid?' · Preencha as datas ausentes.':''}</span>
   <span className="chn-spacer"/><button type="button" className="chn-btn chn-btn--primary" disabled={busy||!active.length||invalid}
    onClick={()=>void send()}>Entregar histórico</button>
  </div>}
 </section>;
}
