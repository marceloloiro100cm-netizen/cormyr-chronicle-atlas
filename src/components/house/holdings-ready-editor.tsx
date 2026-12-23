import {useState} from 'react';
import {Button} from '@/components/ui/button';
import {useTranslation} from '@/lib/i18n/context';
import {holdingCanMove,type HoldingPlacement} from '@/lib/house/preexisting-holdings';
import type {Holding,HouseState} from '@/lib/house/types';

const MIN_REASON=10;

/** Decisão do Narrador para Casas novas: obras preexistentes prontas e onde ficam. */
export function HoldingsReadyEditor({state,busy,onSave}:{
 state:HouseState;busy:boolean;
 onSave:(items:HoldingPlacement[],reason:string)=>Promise<boolean>;
}){
 const {t}=useTranslation();
 const movable=(h:Holding)=>holdingCanMove(state.holdings,h);
 const holdings=state.holdings.filter(h=>h.status==='building'||h.status==='active'&&movable(h));
 const works=holdings.filter(h=>h.status==='building');
 const [finished,setFinished]=useState<readonly string[]>([]);
 const [places,setPlaces]=useState<Readonly<Record<string,string>>>({});
 const [reason,setReason]=useState('');
 if(!holdings.length)return null;
 const placeOf=(id:string,current:string)=>places[id]??current;
 // Dependentes vão sem local: o servidor os mantém junto da construção principal.
 const items=holdings.filter(h=>h.status==='building'?finished.includes(h.id):
  placeOf(h.id,h.domainId)!==h.domainId)
  .map((h):HoldingPlacement=>movable(h)?{id:h.id,domainId:placeOf(h.id,h.domainId)}:{id:h.id});
 const placed=items.every(item=>item.domainId===undefined||state.domains.some(d=>d.id===item.domainId));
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
    {movable(h)&&<label>{t('workspace.house.holdingsReady.place',{name:h.name})}
     <select value={placeOf(h.id,h.domainId)} disabled={busy||h.status==='building'&&!finished.includes(h.id)}
      onChange={e=>setPlaces(v=>({...v,[h.id]:e.target.value}))}>
      {!state.domains.some(d=>d.id===h.domainId)&&<option value={h.domainId}>—</option>}
      {state.domains.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}
     </select></label>}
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
