import {CORE_CATALOG} from './catalog';
import {settlementCapacity} from './engine';
import type {Holding,HouseState} from './types';

/** Sem domainId, a posse é só concluída e segue a construção de que depende. */
export type HoldingPlacement={id:string;domainId?:string|undefined};
const PRIMARY_FORTIFICATIONS=new Set(['hall','small-castle','castle','superior-castle']);
const OWN_SPACE_SETTLEMENTS=new Set(['pros-abbey','pros-tolls','pros-trading-inn']);
/** Terreno, características e comunidade são o próprio domínio e não mudam de lugar. */
const DOMAIN_CATEGORIES=new Set(['terrain','feature','community']);
const standing=(h:Holding)=>h.status==='active'||h.status==='building';

/** Posse da qual esta depende: principal da melhoria ou suporte do assentamento.
 * Em armas de cerco, supportId aponta para uma unidade e não é encontrado aqui. */
export function holdingAnchor(holdings:readonly Holding[],holding:Holding):Holding|undefined{
 const id=holding.parentId||holding.supportId;
 return id?holdings.find(h=>h.id===id&&h.id!==holding.id):undefined;
}

/** Armas de cerco mudam de lugar com seus operadores, na tela do Exército. */
export function holdingCanMove(holdings:readonly Holding[],holding:Holding):boolean{
 return holding.category!=='equipment'&&!DOMAIN_CATEGORIES.has(holding.category??'')&&
  !holdingAnchor(holdings,holding);
}

function assertDomainRules(state:HouseState,moved:Holding):void{
 const others=state.holdings.filter(h=>h.id!==moved.id&&h.domainId===moved.domainId&&standing(h));
 const reject=(why:string)=>{throw new Error(moved.name+': '+why);};
 if(PRIMARY_FORTIFICATIONS.has(moved.itemId)&&others.some(h=>PRIMARY_FORTIFICATIONS.has(h.itemId)))
  reject('o domínio já tem uma fortificação principal.');
 if(moved.category==='estate'&&others.some(h=>h.category==='estate'))
  reject('o domínio permite somente uma exploração.');
 if(moved.category!=='improvement'&&others.some(h=>h.itemId===moved.itemId)&&
   CORE_CATALOG.find(item=>item.id===moved.itemId)?.repeatable===false)
  reject('esta posse já existe no domínio.');
 if(moved.category==='settlement'&&!OWN_SPACE_SETTLEMENTS.has(moved.itemId)&&
   !holdingAnchor(state.holdings,moved)){
  const {capacity,used}=settlementCapacity(state,moved.domainId);
  if(used>capacity)reject('sem espaço na comunidade do domínio.');
 }
 if(moved.militaryUnitId&&state.units.find(u=>u.id===moved.militaryUnitId)?.domainId!==moved.domainId)
  reject('a unidade vinculada está em outro domínio.');
}

/** Dá por prontas as obras indicadas e registra em que domínio cada posse fica.
 * Serve a Casas cujas construções já existiam antes da campanha: custos, bônus
 * gravados e mês da ficha não mudam. Dependentes acompanham a construção movida. */
export function settlePreexistingHoldings(
 state:HouseState,items:readonly HoldingPlacement[],
):HouseState{
 const target=new Map(items.map(item=>[item.id,item.domainId]));
 if(target.size!==items.length)throw new Error('Posse repetida na decisão.');
 for(const [id,domainId] of target){
  const holding=state.holdings.find(h=>h.id===id);
  if(!holding||!standing(holding))throw new Error('Posse não encontrada ou já baixada.');
  if(domainId===undefined)continue;
  if(!state.domains.some(d=>d.id===domainId))throw new Error('Domínio não encontrado.');
  if(domainId!==holding.domainId&&!holdingCanMove(state.holdings,holding))
   throw new Error(holding.name+' não muda de domínio sozinha: acompanha o domínio, a construção ou os operadores a que pertence.');
 }
 // Só acompanha quem depende de algo que mudou; o conjunto evita laço em dado corrompido.
 const domainOf=(holding:Holding):string=>{
  const seen=new Set<string>();
  let current:Holding|undefined=holding;
  while(current&&!seen.has(current.id)){
   const chosen=target.get(current.id);
   if(chosen!==undefined&&chosen!==current.domainId)return chosen;
   seen.add(current.id);
   current=holdingAnchor(state.holdings,current);
  }
  return holding.domainId;
 };
 const holdings=state.holdings.map(h=>({...h,domainId:standing(h)?domainOf(h):h.domainId,
  status:target.has(h.id)?'active' as const:h.status}));
 for(const h of holdings){
  if(target.has(h.id)&&h.parentId&&
    !holdings.some(p=>p.id===h.parentId&&p.status==='active'))
   throw new Error('Conclua também a posse principal de '+h.name+'.');
 }
 const projects=state.projects.map(p=>
  p.status==='building'&&target.has(p.holdingId)?{...p,status:'completed' as const}:p);
 const next=structuredClone({...state,holdings,projects});
 next.holdings.filter((h,i)=>h.domainId!==state.holdings[i]?.domainId)
  .forEach(h=>assertDomainRules(next,h));
 return next;
}
