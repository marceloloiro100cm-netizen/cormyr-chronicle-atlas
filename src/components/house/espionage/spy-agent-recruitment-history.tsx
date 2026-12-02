import {useState} from 'react';
import {Archive} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {formatDate} from '@/lib/calendar/harptos';
import type {SpyManagement} from '@/lib/espionage/spy-management.functions';
import {buildSpyChronicle,filterSpyChronicle} from '@/lib/espionage/spy-agent-chronicle';
import './spy-agent-chronicle.css';

export function SpyAgentHistory({data}:{data:SpyManagement}){
 const [agentId,setAgentId]=useState('');
 const [kind,setKind]=useState<'all'|'history'|'travel'|'mission'>('all');
 const [search,setSearch]=useState('');
 const [limit,setLimit]=useState(20);
 const byId=new Map(data.agents.map(a=>[a.id,a.codename]));
 const chronicle=buildSpyChronicle(data);
 const visible=filterSpyChronicle(chronicle,agentId,kind,search);
 const page=visible.slice(0,limit);
 return <details className="house-ledger spy-agent-chronicle" style={{marginTop:16,padding:14}}>
  <summary><Archive size={16} style={{display:'inline-block',verticalAlign:'middle'}}/>
   {' '}Histórico cronológico ({chronicle.length})</summary>
  <p className="house-caption">Recrutamento, viagem, investigação, resolução, promoções e equipamento.
   Os eventos usam o calendário de Cormyr e nunca desaparecem ao trocar de agente.</p>
  <div className="spy-chronicle-filters">
   <label>Agente
    <select value={agentId} onChange={e=>{setAgentId(e.target.value);setLimit(20);}}>
     <option value="">Todos</option>
     {data.agents.map(a=><option value={a.id} key={a.id}>{a.codename}</option>)}
    </select>
   </label>
   <label>Tipo
    <select value={kind} onChange={e=>{setKind(e.target.value as typeof kind);setLimit(20);}}>
     <option value="all">Todos</option>
     <option value="history">Ocorrências</option>
     <option value="travel">Viagens</option>
     <option value="mission">Missões</option>
    </select>
   </label>
   <label>Pesquisar
    <input placeholder="Nome da missão ou ocorrência" value={search}
     onChange={e=>{setSearch(e.target.value);setLimit(20);}}/>
   </label>
  </div>
  <p role="status" className="house-caption">{visible.length} registro(s) neste filtro.</p>
  {visible.length?<ol className="spy-chronicle-list">
   {page.map(v=><li key={v.id}>
    <small>{formatDate(v.dateKey)} · {byId.get(v.agentId)??'Agente histórico'}</small>
    <strong>{v.label}</strong>
    <span>{v.detail}</span>
   </li>)}
  </ol>:<p className="house-caption">Nenhum evento encontrado.</p>}
  {visible.length>limit&&<Button type="button" variant="outline"
   onClick={()=>setLimit(n=>n+20)}>Ver mais registros</Button>}
 </details>;
}
