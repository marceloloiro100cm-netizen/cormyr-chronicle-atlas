import {useTranslation} from '@/lib/i18n/context';
import { Shield, Crown, Mountain, Scale, Users, Swords, Coins } from 'lucide-react';
import { balances, maxHouseStatus } from '@/lib/house/engine';
import { RESOURCE_KEYS, type HouseState } from '@/lib/house/types';
import { HOUSE_CHART_MAX, houseResourceChart } from '@/lib/house/resource-chart';
import { fortuneLawModifier, fortunePopulationModifier } from '@/lib/house/fortune';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
const ICONS={defense:Shield,influence:Crown,lands:Mountain,law:Scale,population:Users,power:Swords,wealth:Coins};
function scoreBand(value:number){
 if(value<0)return '< 0';
 if(value<=10)return '0–10';
 if(value<=20)return '11–20';
 if(value<=30)return '21–30';
 if(value<=40)return '31–40';
 if(value<=50)return '41–50';
 if(value<=60)return '51–60';
 if(value<=70)return '61–70';
 return '71+';
}
const signed=(n:number)=>n>0?'+'+n:String(n);
export function ResourceSummary({state,compact=false}:{state:HouseState;compact?:boolean}) {
 const {t}=useTranslation();
 const b=balances(state);
 const effects=Object.fromEntries(RESOURCE_KEYS.map(resource=>[resource,{
   allocated:(state.mailConsequences??[]).filter(event=>event.active).reduce((sum,event)=>sum+Math.max(0,-(event.changes[resource]??0)),0),
   bonus:(state.mailConsequences??[]).filter(event=>event.active).reduce((sum,event)=>sum+Math.max(0,event.changes[resource]??0),0),
 }])) as Record<typeof RESOURCE_KEYS[number],{allocated:number;bonus:number}>;
 return <div className={"house-resource-bar"+(compact?" house-resource-bar--vassal":"")} aria-label={t('workspace.house.resourceSummary')}>{RESOURCE_KEYS.map(r=>{const Icon=ICONS[r];return <div key={r} className="house-resource"><div><Icon size={16}/><span>{t('resources.'+r)}</span></div><strong>{b.total[r].toLocaleString(CAMPAIGN_LOCALE_TAG)}<small>{t('resources.total')}</small></strong><details><summary data-deficit={b.available[r]<0}>
 {t(b.available[r]<0?'workspace.house.deficit':'resources.available')} <b>{Math.abs(b.available[r])}</b>
 </summary><dl><dt>{t('resources.allocated')}</dt><dd>{b.allocated[r]}</dd><dt>{t('resources.committed')}</dt><dd>{b.committed[r]}</dd><dt>{t('workspace.house.changes')}</dt><dd>{b.permanent[r]}</dd>
{(effects[r].allocated>0||effects[r].bonus>0)&&<>
 <dt>{t('workspace.house.events')}</dt>
 <dd>{effects[r].allocated>0?`${t('resources.allocated')} ${effects[r].allocated}`:''}{effects[r].allocated>0&&effects[r].bonus>0?' · ':''}{effects[r].bonus>0?`${t('workspace.house.bonusValue')} +${effects[r].bonus}`:''}</dd>
</>}</dl>
<p className="house-caption">{t('workspace.house.band',{range:scoreBand(b.total[r])})} · {t('workspace.house.resourceHint.'+r)}</p>
{r==='law'&&<p className="house-caption">{t('workspace.house.fortuneModifier',{resource:t('resources.law')})} <strong>{signed(fortuneLawModifier(b.total.law))}</strong></p>}
{r==='population'&&<p className="house-caption">{t('workspace.house.fortuneModifier',{resource:t('resources.population')})} <strong>{signed(fortunePopulationModifier(b.total.population))}</strong></p>}
{r==='influence'&&<p className="house-caption">{t('workspace.house.maxStatus')} · <strong>{maxHouseStatus(b.total.influence)}</strong></p>}
</details></div>;})}</div>;}
/** Visualização de fichas importadas ou históricas: reutiliza o mesmo padrão
 * de ícones, tipografia e detalhamento da ficha principal, sem calcular valores ausentes. */
export function ResourceSnapshotBar({total,available,allocated}:{
 total?:Partial<Record<(typeof RESOURCE_KEYS)[number],number>>;
 available?:Partial<Record<(typeof RESOURCE_KEYS)[number],number>>;
 allocated?:Partial<Record<(typeof RESOURCE_KEYS)[number],number>>;
}){
 const {t}=useTranslation();
 return <div className="house-resource-bar house-resource-bar--vassal" aria-label={t('workspace.house.vassalSummary')}>
  {RESOURCE_KEYS.map(r=>{
   const Icon=ICONS[r],score=total?.[r];
   return <div className="house-resource" key={r}>
    <div><Icon size={16}/><span>{t('resources.'+r)}</span></div>
    <strong>{score===undefined?'—':score.toLocaleString(CAMPAIGN_LOCALE_TAG)}
     <small>{t(score===undefined?'workspace.house.missing':'resources.total')}</small>
    </strong>
    {score!==undefined&&<details>
     <summary>{t('resources.available')} <b>{available?.[r]??'—'}</b></summary>
     <dl><dt>{t('resources.allocated')}</dt><dd>{allocated?.[r]??'—'}</dd></dl>
    </details>}
   </div>;
  })}
 </div>;
}
export function ResourceChart({state}:{state:HouseState}) {
 const {t}=useTranslation();
 const chart=houseResourceChart(state),scale=chart[0]?.scale??HOUSE_CHART_MAX;
 return <section className="house-resource-chart" aria-label={t('workspace.house.attributes')}>
   <div className="house-section-heading"><h3>{t('workspace.house.attributes')}</h3><span className="house-caption">{t('workspace.house.scale',{max:scale})}</span></div>
   <div className="house-chart-legend" aria-label={t('workspace.house.legend')}>
     <span><i className="house-segment-swatch house-segment-allocated"/> {t('resources.allocated')}</span>
     <span><i className="house-segment-swatch house-segment-building"/> {t('resources.committed')}</span>
     <span><i className="house-segment-swatch house-segment-free"/> {t('resources.available')}</span>
   </div>
   <div className="house-chart-grid">{chart.map(({resource,total,allocated,committed,available,deficit})=>{
    const Icon=ICONS[resource];
    return <div className="house-chart-item" key={resource}>
      <div><span><Icon size={16}/>{t('resources.'+resource)}</span><strong>{total.toLocaleString(CAMPAIGN_LOCALE_TAG)}</strong></div>
      <div role="img" className="house-stacked-bar" aria-label={t('resources.'+resource)+' · '+t('resources.total')+' '+total}>
        <span className="house-segment house-segment-allocated" style={{width:`${allocated/scale*100}%`}}/>
        <span className="house-segment house-segment-building" style={{width:`${committed/scale*100}%`}}/>
        <span className="house-segment house-segment-free" style={{width:`${available/scale*100}%`}}/>
      </div>
      <div className="house-chart-scale"><span>0</span><span>{scale}</span></div>
      <dl className="house-chart-details">
       <div><dt>{t('resources.allocated')}</dt><dd>{allocated}</dd></div>
       <div><dt>{t('resources.committed')}</dt><dd>{committed}</dd></div>
       <div><dt>{t('resources.available')}</dt><dd>{available}</dd></div>
       {deficit>0&&<div data-deficit="true"><dt>{t('workspace.house.deficit')}</dt><dd>{deficit}</dd></div>}
      </dl>
    </div>;
   })}</div>
   {state.identity.history.length>0&&<details><summary>{t('workspace.house.assetsHistory')}</summary><ul className="house-chart-events">{state.identity.history.map((event,i)=><li key={i}>{event}</li>)}</ul></details>}
 </section>;
}
