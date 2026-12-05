import {useEffect,useState,type ReactNode} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {NARRATION_GROUPS,narrationHouseIds} from '@/lib/mail-groups';
import {HouseMark,Icon} from './narrator-ui';
import {CreateHouseModal} from './CreateHouseModal';
import {RegionalMailSyncModal} from './RegionalMailSyncModal';

type CouncilHouse={id:string;name:string;crest:string|null;lord_name:string|null;castle:string|null;region:string|null;operational?:boolean};
type CouncilPlayer={id:string;name:string;active:boolean;roster_house_id:string|null};

/**
 * Conselho das casas do Narrador: as Casas jogadoras pelos grupos de narração,
 * com atalhos para as missivas e a ficha de cada uma, seguidas da
 * administração da Casa selecionada (conteúdo original do Conselho).
 */
export function NarratorCouncil({houses,players,onOpenMail,onOpenSheet,children}:{
 houses:CouncilHouse[];players:CouncilPlayer[];
 onOpenMail:(houseId:string)=>void;onOpenSheet:(houseId:string)=>void;
 children:ReactNode;
}){
 const qc=useQueryClient();
 const [createOpen,setCreateOpen]=useState(false);
 const [editHouseId,setEditHouseId]=useState<string|null>(null);
 const [syncOpen,setSyncOpen]=useState(false);
 const [createdNotice,setCreatedNotice]=useState('');
 // O aviso de Casa criada/atualizada/apagada some depois de alguns segundos.
 useEffect(()=>{
  if(!createdNotice)return;
  const t=setTimeout(()=>setCreatedNotice(''),8000);
  return()=>clearTimeout(t);
 },[createdNotice]);
 const ids=houses.map(h=>h.id);
 const regionsByHouse=new Map(houses.map(h=>[h.id,h.region]));
 const grouped=new Set<string>();
 const groups:{id:string;label:string;houses:CouncilHouse[]}[]=NARRATION_GROUPS.map(g=>{
  const members=narrationHouseIds(g.id,ids,regionsByHouse);members.forEach(id=>grouped.add(id));
  return {id:g.id,label:g.label,houses:members.map(id=>houses.find(h=>h.id===id)!).filter(Boolean)};
 });
 const others=houses.filter(h=>!grouped.has(h.id));
 if(others.length)groups.push({id:'outras',label:'Outras Casas da temporada',houses:others});
 const playerOf=(houseId:string)=>players.filter(p=>p.active&&p.roster_house_id===houseId).map(p=>p.name).join(', ');
 return <div className="nw-council">
  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:'12px',flexWrap:'wrap'}}>
   <div>
    <p className="nw-eyebrow">Segunda Temporada · Conselho</p>
    <h1 className="nw-title">Conselho do mestre</h1>
   </div>
   <div style={{display:'flex',gap:'8px',flexWrap:'wrap'}}>
    <button type="button" className="nw-btn" onClick={()=>setSyncOpen(true)}>
     <Icon name="missivas" size={15}/>Missivas gerais da região
    </button>
    <button type="button" className="nw-btn nw-btn--primary" onClick={()=>{setEditHouseId(null);setCreateOpen(true);}}>
     + Nova Casa Nobre
    </button>
   </div>
  </div>
  {createdNotice&&<p role="status" style={{margin:'8px 0 0',padding:'8px 12px',borderRadius:'8px',background:'rgba(34,120,66,.12)',color:'#1b5e36',fontWeight:600}}>{createdNotice}</p>}
  <RegionalMailSyncModal open={syncOpen} houses={houses}
   onClose={()=>setSyncOpen(false)}
   onDelivered={res=>{
    setCreatedNotice(`${res.deliveredCount} missiva(s) geral(is) entregue(s) para Casa ${res.houseName}. Atualizando a Chancelaria…`);
    void qc.invalidateQueries();
   }}/>
  <CreateHouseModal open={createOpen} editHouseId={editHouseId}
   onClose={()=>{setCreateOpen(false);setEditHouseId(null);}}
   onCreated={res=>{
    setCreatedNotice(res.updated
      ?`Casa ${res.name} atualizada. Recarregando o Conselho…`
      :`Casa ${res.name} criada${res.playerEmail?` com conta ${res.playerEmail}`:''}. Atualizando o Conselho…`);
    void qc.invalidateQueries();
   }}
   onDeleted={res=>{
    setCreatedNotice(`Casa ${res.name} apagada. Atualizando o Conselho…`);
    void qc.invalidateQueries();
   }}/>
  <p className="nw-lead">As Casas jogadoras pelos grupos de narração. Abra as missivas ou a ficha de uma Casa direto daqui.</p>
  {groups.filter(g=>g.houses.length>0).map(g=><section key={g.id} aria-label={g.label}>
   <h2 className="nw-group-title">{g.label}</h2>
   <div className="nw-house-grid">
    {g.houses.map(h=>{const player=playerOf(h.id);return <article key={h.id} className="nw-house-card">
     <div className="nw-house-head"><HouseMark house={h} size="lg"/>
      <div><h3>Casa {h.name}</h3><p>{player?'Jogador: '+player:'Sem jogador vinculado'}</p></div></div>
     <dl className="nw-facts">
      {h.lord_name&&<><dt>Lorde</dt><dd>{h.lord_name}</dd></>}
      {h.castle&&<><dt>Sede</dt><dd>{h.castle}</dd></>}
      {h.region&&<><dt>Região</dt><dd>{h.region}</dd></>}
     </dl>
     <div className="nw-house-actions">
      <button type="button" className="nw-btn nw-btn--sm" aria-label={'Abrir missivas da Casa '+h.name} onClick={()=>onOpenMail(h.id)}>
       <Icon name="missivas" size={15}/>Missivas</button>
      <button type="button" className="nw-btn nw-btn--sm" aria-label={'Abrir ficha da Casa '+h.name} onClick={()=>onOpenSheet(h.id)}>
       <Icon name="file" size={15}/>Ficha</button>
      <button type="button" className="nw-btn nw-btn--sm" aria-label={'Editar Casa '+h.name}
        onClick={()=>{setEditHouseId(h.id);setCreateOpen(true);}}>
       <Icon name="edit" size={15}/>Editar</button>
     </div>
    </article>;})}
   </div>
  </section>)}
  <h2 className="nw-group-title" id="nw-house-admin">Administração da Casa</h2>
  <div className="nw-council-admin">{children}</div>
 </div>;
}
