import {ACTION_PRIORITIES,ACTION_PRIORITY_LABELS,isActionPriority,type ActionPriority} from '../../../../scripts/firebase/mail-action-priority.mjs';

/**
 * Caixa obrigatória da economia de ações (4/12/2026). Só aparece quando o
 * Narrador liga a regra em Configurações; a escolha é gravada na missiva.
 */
export function ActionPriorityChoice({name,value,onChange,disabled=false}:{
 name:string;value:ActionPriority|null;onChange:(v:ActionPriority)=>void;disabled?:boolean;
}){
 return <div className="chn-priority" role="radiogroup" aria-label="Marcação obrigatória da ação">
  {ACTION_PRIORITIES.map(p=><label key={p} className={'chn-priority-opt'+(value===p?' chn-priority-opt--on':'')}>
   <input type="radio" name={name} value={p} checked={value===p} disabled={disabled}
    onChange={()=>{if(isActionPriority(p))onChange(p);}}/>
   <span>{ACTION_PRIORITY_LABELS[p]}</span>
  </label>)}
 </div>;
}
