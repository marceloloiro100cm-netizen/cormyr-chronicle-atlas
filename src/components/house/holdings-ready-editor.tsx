import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {useTranslation} from '@/lib/i18n/context';
import type {HoldingPlacement} from '@/lib/house/preexisting-holdings';
import type {HouseState} from '@/lib/house/types';

const MIN_REASON=10;
/** Terreno, características e comunidade são o próprio domínio e não mudam de lugar. */
const DOMAIN_CATEGORIES=new Set(['terrain','feature','community']);

/** Decisão do Narrador para Casas novas: obras preexistentes prontas e onde ficam. */
export function HoldingsReadyEditor({state,busy,onSave}:{
 state:HouseState;busy:boolean;
 onSave:(items:HoldingPlacement[],reason:string)=>Promise<boolean>;
}){
 const {t}=useTranslation();
 const holdings=state.holdings.filter(h=>h.status==='building'||
  h.status==='active'&&!DOMAIN_CATEGORIES.has(h.category??''));
 const works=holdings.filter(h=>h.status==='building');
 const [finished,setFinished]=useState<readonly string[]>([]);
 const [places,setPlaces]=useState<Readonly<Record<string,string>>>({});
 const [reason,setReason]=useState('');
 if(!holdings.length)return null;
 const placeOf=(id:string,current:string)=>places[id]??current;
 // Mudar só o local de uma obra não a conclui: ela entra quando for marcada.
 const items=holdings.filter(h=>h.status==='building'?finished.includes(h.id):
  placeOf(h.id,h.domainId)!==h.domainId)
  .map(h=>({id:h.id,domainId:placeOf(h.id,h.domainId)}));
 const placed=items.every(item=>state.domains.some(d=>d.id===item.domainId));
 return <details className="house-ledger">
  <summary>{t('workspace.house.holdingsReady.title')}</summary>
  <form className="campaign-form" onSubmit={async e=>{e.preventDefault();
   if(await onSave(items,reason.trim()))setReason('');
  }}>
   <p>{t('workspace.house.holdingsReady.help')}</p>
   {!state.domains.length&&<p className="house-warning">{t('workspace.house.holdingsReady.noDomain')}</p>}
   {works.length>1&&<Button type="button" variant="outline" disabled={busy}
    onClick={()=>setFinished(works.map(h=>h.id))}>{t('workspace.house.holdingsReady.all')}</Button>}
   {holdings.map(h=><div className="house-input-grid" key={h.id}>
    <label>{t('workspace.house.holdingsReady.place',{name:h.name})}
     <select value={placeOf(h.id,h.domainId)} disabled={busy}
      onChange={e=>setPlaces(v=>({...v,[h.id]:e.target.value}))}>
      {!state.domains.some(d=>d.id===h.domainId)&&<option value={h.domainId}>—</option>}
      {state.domains.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
     </select></label>
    {h.status==='building'&&<label className="campaign-check">
     <input type="checkbox" checked={finished.includes(h.id)} disabled={busy}
      onChange={e=>{const on=e.target.checked;
       setFinished(v=>on?[...v,h.id]:v.filter(id=>id!==h.id));}}/>
     {t('workspace.house.holdingsReady.finish')}: {h.name} ({t('workspace.house.holdingsReady.building')})</label>}
   </div>)}
   <label>{t('workspace.house.holdingsReady.reason')}<textarea value={reason} required
    minLength={MIN_REASON} maxLength={2000} onChange={e=>setReason(e.target.value)}/></label>
   <Button disabled={busy||!items.length||!placed||reason.trim().length<MIN_REASON}>
    {t('workspace.house.holdingsReady.save')}</Button>
  </form>
 </details>;
}
