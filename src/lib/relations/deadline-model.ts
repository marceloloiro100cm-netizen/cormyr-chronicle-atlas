import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
/**
 * Agenda informativa da Teia, usando o calendário de Harptos.
 * Nenhuma operação de escrita ou transição de estado é realizada aqui.
 * Os cinco festivais normais e o Shieldmeet dos anos divisíveis por 4
 * são dias distintos, intercalados aos 12 meses de 30 dias.
 */
const FESTIVALS=[
  {key:'midwinter',month:0},
  {key:'greengrass',month:3},
  {key:'midsummer',month:6},
  {key:'shieldmeet',month:6},
  {key:'highharvestide',month:8},
  {key:'feast-moon',month:10},
] as const;

export function harptosOrdinal(key:string):number|null{
  if(typeof key!=='string')return null;
  const date=/^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  const festival=/^(\d{4})-F-([a-z-]+)$/.exec(key);
  if(!date&&!festival)return null;
  const year=Number((date??festival)![1]);
  if(!Number.isInteger(year)||year<1||year>9999)return null;
  const leap=year%4===0;
  const yearStart=(year-1)*365+Math.floor((year-1)/4);
  if(date){
    const month=Number(date[2])-1,day=Number(date[3]);
    if(month<0||month>11||day<1||day>30)return null;
    const prior=FESTIVALS.filter(f=>f.month<month&&(f.key!=='shieldmeet'||leap)).length;
    return yearStart+month*30+day-1+prior;
  }
  const name=festival![2];
  const current=FESTIVALS.find(f=>f.key===name);
  if(!current||(name==='shieldmeet'&&!leap))return null;
  const prior=FESTIVALS.filter(f=>f.month<current.month&&(f.key!=='shieldmeet'||leap)).length;
  return yearStart+(current.month+1)*30+prior+(name==='shieldmeet'?1:0);
}

export type DeadlineStatus='overdue'|'today'|'soon'|'future';
export type DeadlineRecord={
  id:string;kind:'tie'|'obligation';title:string;dueDate:string;
  daysRemaining:number;state:DeadlineStatus;
};
type Tie={id:string;title:string;status:string;endDate?:string|null};
type Obligation={id:string;title:string;status:string;dueDate?:string|null};

/** The agenda covers the *complete focal reply*, not the paged overview. */
export function buildDiplomaticDeadlineAgenda({
  campaignDate,ties,obligations,
}:{
  campaignDate:string;
  ties:readonly Tie[];
  obligations:readonly Obligation[];
}):DeadlineRecord[]{
  const now=harptosOrdinal(campaignDate);
  if(now===null)throw Error('invalid_campaign_date');
  const entries=[
    ...ties.filter(t=>t.status==='active'&&Boolean(t.endDate))
      .map(t=>({id:t.id,kind:'tie' as const,title:t.title,dueDate:t.endDate!})),
    ...obligations.filter(o=>o.status==='open'&&Boolean(o.dueDate))
      .map(o=>({id:o.id,kind:'obligation' as const,title:o.title,dueDate:o.dueDate!})),
  ];
  return entries.map(item=>{
    const due=harptosOrdinal(item.dueDate);
    if(due===null)throw Error('invalid_registered_deadline');
    const daysRemaining=due-now;
    const state:DeadlineStatus=daysRemaining<0?'overdue':
      daysRemaining===0?'today':daysRemaining<=10?'soon':'future';
    return {...item,daysRemaining,state};
  }).sort((a,b)=>a.daysRemaining-b.daysRemaining||
    a.title.localeCompare(b.title,CAMPAIGN_LOCALE_TAG)||a.id.localeCompare(b.id));
}
