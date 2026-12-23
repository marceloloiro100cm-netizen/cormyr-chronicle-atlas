import type {Holding,HouseState} from './types';

export type HoldingPlacement={id:string;domainId:string};

/** Dá por prontas as obras indicadas e registra em que domínio cada posse fica.
 * Serve a Casas cujas construções já existiam antes da campanha: custos, bônus
 * gravados e mês da ficha não mudam. Melhorias acompanham a posse principal. */
export function settlePreexistingHoldings(
 state:HouseState,items:readonly HoldingPlacement[],
):HouseState{
 const target=new Map(items.map(item=>[item.id,item.domainId]));
 if(target.size!==items.length)throw new Error('Posse repetida na decisão.');
 for(const [id,domainId] of target){
  const holding=state.holdings.find(h=>h.id===id);
  if(!holding||!['active','building'].includes(holding.status))
   throw new Error('Posse não encontrada ou já baixada.');
  if(!state.domains.some(d=>d.id===domainId))throw new Error('Domínio não encontrado.');
 }
 // Percorre a cadeia de posses principais; o conjunto evita laço em dado corrompido.
 const domainOf=(holding:Holding):string=>{
  const seen=new Set<string>();
  let current:Holding|undefined=holding;
  while(current&&!seen.has(current.id)){
   const chosen=target.get(current.id);
   if(chosen!==undefined)return chosen;
   seen.add(current.id);
   const parentId:string|undefined=current.parentId;
   current=state.holdings.find(h=>h.id===parentId);
  }
  return holding.domainId;
 };
 const holdings=state.holdings.map(h=>({...h,domainId:domainOf(h),
  status:target.has(h.id)?'active' as const:h.status}));
 for(const h of holdings){
  if(target.has(h.id)&&h.parentId&&
    !holdings.some(p=>p.id===h.parentId&&p.status==='active'))
   throw new Error('Conclua também a posse principal de '+h.name+'.');
 }
 const projects=state.projects.map(p=>
  p.status==='building'&&target.has(p.holdingId)?{...p,status:'completed' as const}:p);
 return structuredClone({...state,holdings,projects});
}
