import {stackingDiceCount} from "./stacking";
import { maxHouseStatus, balances, activeHoldings } from './engine';
import { RESOURCE_KEYS, type FortuneDetail, type HouseState, type Resource, type Resources } from './types';
import {houseEffectLedger,resolveHouseNumericBonus} from './house-effect-ledger';
import { purchasedFortuneDice } from './resource-transactions';
export const FORTUNE_TABLE:[number,number,string][]=[[-Infinity,2,'Desastre'],[3,3,'Maldição'],[4,4,'Declínio'],[5,5,'Desastre'],[6,6,'Crescimento'],[7,7,'Declínio'],[8,8,'Crescimento'],[9,9,'Maldição'],[10,10,'Declínio'],[11,11,'Crescimento'],[12,12,'Dádiva'],[13,13,'Declínio'],[14,14,'Bênção'],[15,15,'Crescimento'],[16,16,'Maldição'],[17,17,'Declínio'],[18,18,'Bênção'],[19,19,'Maldição'],[20,20,'Bênção'],[21,22,'Crescimento'],[23,23,'Maldição'],[24,25,'Crescimento'],[26,27,'Bênção'],[28,28,'Dádiva'],[29,29,'Maldição'],[30,30,'Bênção'],[31,34,'Crescimento'],[35,35,'Bênção'],[36,36,'Dádiva'],[37,41,'Crescimento'],[42,Infinity,'Dádiva']];
const LAW:[number,number][]=[[0,-20],[10,-10],[20,-5],[30,-2],[40,-1],[50,0],[60,1],[70,2],[Infinity,5]];
const POP:[number,number][]=[[0,-10],[10,-5],[20,0],[30,1],[40,3],[50,1],[60,0],[70,-5],[Infinity,-10]];
export function fortuneLawModifier(law:number) {return LAW.find(([max])=>law<=max)?.[1]??0;}
export function fortunePopulationModifier(population:number) {return POP.find(([max])=>population<=max)?.[1]??0;}
export function fortuneModifier(law:number,population:number) {return fortuneLawModifier(law)+fortunePopulationModifier(population);}
export function fortuneOutcome(total:number){return FORTUNE_TABLE.find(([min,max])=>total>=min&&total<=max)?.[2]??'Resultado pendente';}
export function fortuneFactors(state:HouseState){
  const vassalDice=(state.vassals??[]).filter(v=>v.status==='approved').length;
  const influenceDice=purchasedFortuneDice(state);
  const ledger=houseEffectLedger(state);
  const b=balances(state),active=activeHoldings(state);
  const owns=(id:string)=>active.some(h=>h.itemId===id);
  const sewers=b.total.population>60&&owns('pros-sewer');
  const syndicate=owns('pros-criminal-syndicate');
  const excess=syndicate?Math.max(0,b.total.law-31):0;
  const temporaryLaw=state.actions.reduce((sum,a)=>sum+(a.month<=state.month?Math.max(0,(a.temporaryLaw??0)-(state.month-a.month)):0),0);
  const baseLaw=fortuneLawModifier(b.total.law+temporaryLaw+(syndicate&&!excess?10:0));
  const law=baseLaw<0?Math.min(0,baseLaw+Number(owns('pros-bailiffs'))+Number(owns('pros-magistrate--trail-judge'))):
   baseLaw+2*Number(owns('pros-barrister'));
  // Some legacy snapshots describe these numeric effects as actions only.
  const actions=state.actions.filter(a=>a.month===state.month);
  const fixed=actions.reduce((n,a)=>n-(a.fortunePenalty??0),0)+
   (owns('pros-tournament-field--market-days')&&actions.some(a=>a.type==='Torneio')?3:0);
  const sources=new Set<string>();
  for(const h of active){
   const has=(kind:string)=>h.effects.some(e=>e.kind===kind);
   if(h.itemId==='pros-scholar--school'&&has('action')&&!has('fortune'))ledger.raw.fortune++;
   if(h.itemId==='pros-timber--lumber-mill'&&has('action')&&!has('gain'))ledger.raw.gain.wealth++;
   if(h.itemId==='pros-criminal-syndicate'&&excess)
    for(const e of h.effects)if(e.kind==='mitigation'&&e.resource==='wealth')ledger.raw.mitigation.wealth-=e.amount??0;
   if(has('fortune')||has('gain')||has('mitigation')||h.effects.some(e=>e.kind==='action'&&/sorte|\bSF\b/i.test(e.description)))sources.add(h.name);
  }
  const flat=fixed+Math.min(0,ledger.raw.fortune);
  ledger.raw.fortune=Math.max(0,ledger.raw.fortune);
  const secretPolice=active.some(h=>h.itemId==='pros-secret-police');
  const populationPenalty=fortunePopulationModifier(b.total.population);
  // Both holdings mitigate only a NEGATIVE Population modifier. They must
  // never convert a penalty into a positive bonus or modify House Population.
  const populationMitigation=(sewers?2:0)+(secretPolice?1:0);
  const effectivePopulationModifier=populationPenalty<0
   ?Math.min(0,populationPenalty+populationMitigation):populationPenalty;
  return {vassalDice,influenceDice,ledger,law,flat,owns,syndicate,excess,sources:[...sources],
   population:populationPenalty,relief:effectivePopulationModifier-populationPenalty,
   cap:maxHouseStatus(b.total.influence)};
}
export function rollPreview(state:HouseState,args:{math?:number;status:number;testDice:number[];bonusDice:number[];modifier:number;fortuneStackDice?:number[]|undefined}) {
  if(!Number.isInteger(args.status)||args.status<1||args.status>10)throw new Error('Status inválido.');
  const {vassalDice,influenceDice,ledger,law,population,relief,flat,sources}=fortuneFactors(state);
  const expected=args.status+vassalDice+influenceDice;
  if(args.testDice.length!==expected||[...args.testDice,...args.bonusDice].some(d=>!Number.isInteger(d)||d<1||d>6))throw new Error(`Registre ${expected} dados de teste (Status + ${vassalDice} brasões vassalos + ${influenceDice} comprados por Influência).`);
  const kept=[...args.testDice,...args.bonusDice].sort((a,b)=>b-a).slice(0,args.testDice.length);
  const holdingBonus=flat+resolveHouseNumericBonus(ledger,'fortune',undefined,args.fortuneStackDice??[]);
  const modifier=law+population+relief+(args.math??0)+args.modifier+holdingBonus;
  const total=kept.reduce((n,d)=>n+d,0)+modifier;
  const detail:FortuneDetail={status:args.status,vassalDice,influenceDice,kept,law,population,relief,
   sources,math:args.math??0,temporary:args.modifier,holdings:holdingBonus,stack:args.fortuneStackDice??[],effects:[]};
  return {kept,total,modifier,outcome:fortuneOutcome(total),detail};
}
export function confirmFortune(state:HouseState,args:{math?:number;effectDice?:Partial<Resources>;status:number;testDice:number[];bonusDice:number[];modifier:number;resource:Resource;changes:Partial<Resources>;justification:string;fortuneStackDice?:number[]|undefined;resourceStackDice?:Partial<Record<Resource,number[]>>|undefined}) {
  if(state.fortunes.some(f=>f.month===state.month))throw new Error('Sorte já resolvida neste mês.');
  const p=rollPreview(state,args),changes=Object.entries(args.changes).filter(([,v])=>v!==0),positive=['Crescimento','Bênção','Dádiva'].includes(p.outcome),max=p.outcome==='Crescimento'||p.outcome==='Declínio'?1:p.outcome==='Bênção'||p.outcome==='Maldição'?3:6;
  if(!changes.length||changes.length>(max===1?1:2))throw new Error('Escolha um ou dois recursos conforme o resultado.');
  for(const [r,v]of changes)if(!RESOURCE_KEYS.includes(r as Resource)||typeof v!=='number'||!Number.isInteger(v)||(positive?v<=0:v>=0)||Math.abs(v)>max||(changes.length===2&&Math.abs(v)>(max===6?3:1)))throw new Error('Consequências fora da faixa da tabela 6-18.');
  if(!args.justification.trim())throw new Error('Registre a decisão narrativa.');
  const {ledger,owns,syndicate,excess}=fortuneFactors(state);
  const next=structuredClone(state),finalChanges:Partial<Resources>={};
  for(const [key,value]of changes){
   const r=key as Resource,v=value??0;
   const adjustment=(r==='wealth'&&v>0&&args.math?1:0)+resolveHouseNumericBonus(ledger,v>0?'gain':'mitigation',r,args.resourceStackDice?.[r]??[]);
   const penalty=v>=0?0:r==='law'?ledger.specialRules.extraLawLossOnFortune+Number(owns('pros-gambling-dens')):
    r==='influence'?Number(owns('pros-brothels')):r==='wealth'?Number(owns('pros-minstrel-s-seat')):0;
   finalChanges[r]=v>0?v+adjustment:Math.min(0,v+adjustment-penalty);
   p.detail.effects.push({resource:r,base:v,die:args.effectDice?.[r]??0,adjustment,penalty,stack:args.resourceStackDice?.[r]??[]});
  }
  const add=(r:Resource,n:number)=>{if(n)finalChanges[r]=(finalChanges[r]??0)+n};
  if(positive){
   const gains=Object.values(finalChanges).reduce((sum,n)=>sum+n,0);
   if(owns('pros-minstrel-s-seat'))add('influence',Math.floor(gains/3));
   if(owns('pros-slave-market--penal-slavery')&&(finalChanges.wealth??0)>0)add('law',1);
  }else if(syndicate){
   if(excess){
    let remaining=Math.max(0,excess+(finalChanges.law??0));
    for(const effect of p.detail.effects){
     if(effect.resource==='law')continue;
     const redirected=Math.min(remaining,-(finalChanges[effect.resource]??0));
     add(effect.resource,redirected);add('law',-redirected);remaining-=redirected;
    }
   }else if(args.changes.wealth&&ledger.sources.some(s=>s.itemId==='pros-criminal-syndicate'&&s.effect.kind==='mitigation'&&s.effect.resource==='wealth'))add('law',-1);
  }
  for(const key of RESOURCE_KEYS)next.permanent[key]+=finalChanges[key]??0;
  next.fortunes.push({month:state.month,mode:'roll',dice:args.testDice,bonusDice:args.bonusDice,modifier:p.modifier,result:p.total,outcome:p.outcome,resource:args.resource,changes:finalChanges,detail:p.detail,source:'Tabela 6-18 · '+args.justification+' · dados de efeitos: '+JSON.stringify({fortune:args.fortuneStackDice??[],resources:args.resourceStackDice??{}})});return next;
}

export type FortunePlan={math?:number;month:number;status:number;administration:number;modifier:number;resource:Resource|'random';secondary?:Resource|undefined};
export function autoFortune(state:HouseState,plan:FortunePlan,dice:number[],randomResource?:Resource){
 if(state.phase!=='active'||plan.month!==state.month)throw Error('Confira o mês e a ativação da Casa.');
 if(state.fortunes.some(f=>f.month===state.month))throw Error('Sorte já resolvida neste mês.');
 const {cap,vassalDice,influenceDice,ledger}=fortuneFactors(state);
 if(plan.status>cap||plan.administration>plan.status)throw Error('Confira o Status e a especialidade Administração.');
 const first=plan.resource==='random'?randomResource:plan.resource;
 if(!first||first===plan.secondary||(plan.resource==='random'&&plan.secondary))throw Error('Confira os recursos da Sorte.');
 let index=0;
 function take(n:number){
  const values=dice.slice(index,index+n);
  if(values.length!==n||values.some(v=>!Number.isInteger(v)||v<1||v>6))throw Error('Dados de Sorte indisponíveis.');
  index+=n;
  return values;
 }
 if(plan.math&&(plan.status<3||plan.administration<1))throw Error('Mente Matemática exige Status 3 e Administração 1B.');
 const roll={math:plan.math??0,status:plan.status,modifier:plan.modifier,testDice:take(plan.status+vassalDice+influenceDice),
  bonusDice:take(plan.administration),fortuneStackDice:take(stackingDiceCount(ledger.raw.fortune))};
 const {outcome}=rollPreview(state,roll);
 const positive=['Crescimento','Bênção','Dádiva'].includes(outcome);
 const small=['Crescimento','Declínio'].includes(outcome);
 const large=['Dádiva','Desastre'].includes(outcome);
 const targets=plan.secondary&&!small?[first,plan.secondary]:[first];
 const limit=large?(targets.length===2?3:6):small||targets.length===2?1:3;
 const changes:Partial<Resources>={},effectDice:Partial<Resources>={},resourceStackDice:Partial<Record<Resource,number[]>>={};
 for(const r of targets){
  const die=limit===1?0:take(1)[0]!;
  effectDice[r]=die;
  changes[r]=(positive?1:-1)*(limit===1?1:limit===3?Math.ceil(die/2):die);
  resourceStackDice[r]=take(stackingDiceCount(ledger.raw[positive?'gain':'mitigation'][r]));
 }
 return confirmFortune(state,{...roll,changes,effectDice,resourceStackDice,resource:first,
  justification:plan.resource==='random'?'Recurso sorteado':'Recurso indicado pelo Narrador'});
}
export const CONVERSIONS:Partial<Record<Resource,Resource[]>>={influence:['law'],lands:['defense'],population:['power'],power:['influence','law','population'],wealth:[...RESOURCE_KEYS].filter(r=>r!=='wealth')};
/** Routes and costs are derived exclusively from active Prosperity investments. */
export function availableConversions(state:HouseState):Partial<Record<Resource,Resource[]>> {
 const routes:Partial<Record<Resource,Resource[]>>=Object.fromEntries(Object.entries(CONVERSIONS).map(([from,targets])=>[from,[...(targets??[])]]));
 const own=(id:string)=>activeHoldings(state).some(h=>h.itemId===id);
 const add=(from:Resource,to:Resource)=>{const list=routes[from]??=[];if(!list.includes(to))list.push(to);routes[from]=list;};
 if(own('pros-black-market'))add('law','wealth');
 if(own('pros-secret-police--reign-of-terror'))add('population','law');
 if(own('pros-gaol'))add('population','law');
 if(own('pros-slave-market')){add('wealth','population');add('population','wealth');add('wealth','power');add('power','wealth');}
 return routes;
}
export function conversionRate(state:HouseState,from:Resource,to:Resource,rushed:boolean):number {
 if(!availableConversions(state)[from]?.includes(to))throw new Error('Conversão não permitida para esta Casa.');
 const own=(id:string)=>activeHoldings(state).some(h=>h.itemId===id);
 if(from==='wealth'&&to==='power'&&own('pros-military-academy'))return rushed?2:1;
 if(from==='law'&&to==='wealth'&&own('pros-black-market'))return 1;
 if(from==='population'&&to==='law'&&own('pros-secret-police--reign-of-terror'))return 1;
 if(from==='population'&&to==='law'&&own('pros-gaol'))return rushed?2:1;
 if(own('pros-slave-market')&&((from==='wealth'&&(to==='population'||to==='power'))||((from==='population'||from==='power')&&to==='wealth')))return rushed?2:1;
 return from==='wealth'?(rushed?3:2):(rushed?2:1);
}
export function convertResources(state:HouseState,from:Resource,to:Resource,amount:number,rushed:boolean,rate?:number):HouseState {
 const ratio=conversionRate(state,from,to,rushed);
 if(rate!==undefined&&rate!==ratio)throw new Error('Taxa de conversão divergente da regra da Casa.');
 if(!Number.isInteger(amount)||amount<=0)throw new Error('Quantidade de pontos inválida.');
 const actions=state.actions.filter(a=>a.month===state.month);
 if(actions.some(a=>!a.type.startsWith('convert:')))throw new Error('A Casa já realizou outra ação mensal.');
 if(actions.length>=2)throw new Error('Limite máximo de duas conversões por mês.');
 if((actions.length===0&&rushed)||(actions.length===1&&(!rushed||actions[0]?.notes.includes('apressada'))))throw new Error('Faça primeiro uma conversão normal e, depois, uma apressada.');
 const cost=amount*ratio;
 if(balances(state).available[from]<cost)throw new Error('Saldo insuficiente para conversão.');
 const next=structuredClone(state);next.permanent[from]-=cost;next.permanent[to]+=amount;
 const own=(id:string)=>activeHoldings(state).some(h=>h.itemId===id);
 const temporaryLaw=from==='power'&&to==='law'&&own('pros-bailiffs')?amount:0;
 const fortunePenalty=from==='population'&&to==='law'&&own('pros-secret-police--reign-of-terror')?amount:0;
 next.actions.push({...(temporaryLaw?{temporaryLaw}:{}),...(fortunePenalty?{fortunePenalty}:{}),month:state.month,type:`convert:${from}:${to}`,notes:`Tabela 6-19 · ${cost}:${amount}${rushed?' · apressada':''}`});return next;
}
/** The Narrator records an auditable tournament with a server-rolled prize. */
export function runTournament(state:HouseState,scale:'local'|'regional'|'grand',competitions:number,roll:number,notes:string):HouseState {
 if(state.phase!=='active'||state.actions.some(a=>a.month===state.month))throw new Error('Ação mensal indisponível.');
 if(!Number.isInteger(competitions)||competitions<1||competitions>30||!notes.trim())throw new Error('Número de competições ou relato inválido.');
 const sides=scale==='local'?1:scale==='regional'?3:6;
 if(!Number.isInteger(roll)||roll<1||roll>sides)throw new Error('Dado de Influência inválido.');
 const base=scale==='local'?2:scale==='regional'?5:10,each=scale==='local'?1:scale==='regional'?2:5;
 const own=(id:string)=>activeHoldings(state).some(h=>h.itemId===id);
 const rebate=Number(own('pros-tournament-field'))+Number(own('pros-tournament-master'));
 const wealth=Math.max(0,base+each*competitions-rebate);
 const influence=roll+(own('pros-tournament-master')?2:0)+(own('pros-tournament-field--competition-culture')?3:0);
 if(balances(state).available.wealth<wealth)throw new Error('Riqueza insuficiente para realizar o torneio.');
 const next=structuredClone(state);next.permanent.wealth-=wealth;next.permanent.influence+=influence;
 next.actions.push({month:state.month,type:'Torneio',notes:`${notes.trim()} · ${scale}; ${competitions} competições; −${wealth} Riqueza; +${influence} Influência (d${sides}=${roll}; descontos ${rebate}).`});
 return next;
}
