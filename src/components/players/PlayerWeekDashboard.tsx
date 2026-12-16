import {useTranslation} from '@/lib/i18n/context';
import {weeklyOutbox} from './chancelaria/weekly-outbox';
import {useMemo} from 'react';
import {useQuery} from '@tanstack/react-query';
import {AlertTriangle,CalendarDays,Feather,Mail,Newspaper,Sparkles,Swords} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useServerFn} from '@/lib/visual-preview/server-fn';
import {loadHouseHub} from '@/lib/house/house.functions';
import {balances} from '@/lib/house/engine';
import {RESOURCE_KEYS} from '@/lib/house/types';
import {useCampaignTime} from '@/lib/calendar/campaign-time';
import {formatCampaignPeriod,formatDate,dateKey} from '@/lib/calendar/harptos';
import type {Panel} from './panel-data';
import type {WeekFestival} from '@/components/calendar/hub-temporal/week-festivals';

type Props={
 mailStatus?:'loading'|'error'|'ready';
 house:Panel['houses'][number];
 data:Panel;
 unreadMail:number;
 newspaperUnread:number;
 weekFestivals:WeekFestival[];
 onOpenTab:(tab:string,extra?:Record<string,string|null>)=>void;
};

/**
 * Painel "Minha Semana": resumo acionável no topo da aba Casa do jogador,
 * reunindo Semana/Data oficial, Chancelaria, recursos disponíveis e Jornal.
 */
export function PlayerWeekDashboard({house,data,mailStatus='ready',unreadMail,newspaperUnread,weekFestivals,onOpenTab}:Props){
 const {t}=useTranslation();
 const {data:clock}=useCampaignTime();
 const load=useServerFn(loadHouseHub);
 const hubQuery=useQuery({
  queryKey:['noble-house',house.id],
  queryFn:()=>load({data:{houseId:house.id}}),
  staleTime:60_000,
  retry:false,
 });

 const openRound=useMemo(()=>data.rounds.filter(r=>r.status==='open').map(r=>r.number).sort((a,b)=>b-a)[0]??null,[data.rounds]);
 const weekMail=useMemo(()=>weeklyOutbox(data.letters,data.user.id,openRound),[data.letters,data.user.id,openRound]);

 const state=hubQuery.data?.state??null;
 const bal=state?balances(state):null;
 const deficits=bal?RESOURCE_KEYS.filter(k=>bal.available[k]<0):[];
 const building=state?state.projects.filter(p=>p.status==='building').length:0;
 const units=state?state.units.filter(unit=>!unit.destroyed).length:0;
 const court=state?state.court.length:0;

 return <section className="player-week-dash" aria-label={t('workspace.house.summary')}>
  <div className="pwd-head">
   <div>
    <h2>{t('workspace.house.summary')}</h2>
   </div>
   <div className="pwd-head-actions">
    <Button onClick={()=>onOpenTab('missivas',{compor:'1'})}><Feather size={16}/>{t('workspace.player.write')}</Button>
   </div>
  </div>

  <div className="pwd-grid">
   <article className="pwd-card">
    <div className="pwd-card-top">
     <span className="pwd-ic"><CalendarDays size={18}/></span>
     <h3>{t('ficha.calendar')}</h3>
    </div>
    <p className="pwd-big">{openRound!==null?t('workspace.player.open',{week:openRound}):t('workspace.player.closed')}</p>
    <p className="pwd-sub">{clock?`${formatDate(dateKey(clock))} · ${formatCampaignPeriod(clock)}`:t('workspace.player.loading')}</p>
    {weekFestivals.length>0&&<p className="pwd-pill pwd-pill--gold"><Sparkles size={13} aria-hidden="true"/>{weekFestivals.map(f=>f.name).join(', ')}</p>}
    <div className="pwd-card-foot">
     <Button size="sm" variant="outline" onClick={()=>onOpenTab('calendario')}>{t('workspace.player.calendar')}</Button>
    </div>
   </article>

   <article className="pwd-card">
    <div className="pwd-card-top">
     <span className="pwd-ic"><Mail size={18}/></span>
     <h3>{t('nav.missives')}</h3>
    </div>
    <p className="pwd-big">{mailStatus==='loading'?t('workspace.house.checking'):
     mailStatus==='error'?t('workspace.house.unavailable'):
     unreadMail>0?t('workspace.house.yourTurn')+' · '+unreadMail:t('workspace.house.noneDue')}</p>
    {mailStatus==='ready'&&openRound!==null&&<p className="pwd-sub">
     {t('workspace.mail.delivered')} · {weekMail.sent}
     {weekMail.drafts>0&&<><br/>{t('workspace.mail.drafts')} · {weekMail.drafts}</>}
    </p>}
    <div className="pwd-card-foot">
     <Button size="sm" variant={mailStatus==='ready'&&unreadMail>0?'default':'outline'} onClick={()=>onOpenTab('missivas')}>{t('workspace.player.read')}</Button>
    </div>
   </article>

   <article className="pwd-card pwd-news">
    <div className="pwd-card-top">
     <span className="pwd-ic"><Newspaper size={18}/></span>
     <h3>{t('workspace.house.news')}</h3>
    </div>
    <p className="pwd-big">{newspaperUnread>0?t('workspace.player.updates',{count:newspaperUnread}):'A Folha Sem Selo'}</p>
    <div className="pwd-card-foot">
     <Button size="sm" variant={newspaperUnread>0?'default':'outline'} onClick={()=>onOpenTab('jornal')}>{t('workspace.player.news')}</Button>
     <Button size="sm" variant="outline" onClick={()=>onOpenTab('galeria')}>{t('workspace.player.gallery')}</Button>
     <Button size="sm" variant="outline" onClick={()=>onOpenTab('documentos')}>{t('nav.documents')}</Button>
    </div>
   </article>

   <article className="pwd-card pwd-resources">
    <div className="pwd-card-top">
     <span className="pwd-ic"><Swords size={18}/></span>
     <h3>{t('workspace.house.free')}</h3>
    </div>
    {state&&bal?<>
     <div className="pwd-res-mini">
      {RESOURCE_KEYS.map(k=><span key={k} className={'pwd-res-chip'+(bal.available[k]<0?' pwd-res-chip--neg':'')}>
       {bal.available[k]<0&&<AlertTriangle size={12} aria-hidden="true"/>}
       {t('resources.'+k)} <b>{bal.available[k]}</b>
       {bal.available[k]<0&&<span className="sr-only"> ({t('workspace.house.deficit')})</span>}
      </span>)}
     </div>
     <ul className="pwd-counts">
      <li>{t('workspace.house.units')} <b>{units}</b></li>
      <li>{t('ficha.court')} <b>{court}</b></li>
      <li>{t('workspace.house.builds')} <b>{building}</b></li>
     </ul>
     {deficits.length>0&&<p className="pwd-pill pwd-pill--warn">{t('workspace.house.deficit')} · {deficits.map(k=>t('resources.'+k)).join(', ')}</p>}
    </>:<p className="pwd-sub">{hubQuery.isPending?t('workspace.player.loading'):t('workspace.player.unavailable')}</p>}
    <div className="pwd-card-foot">
     <Button size="sm" variant="outline" onClick={()=>onOpenTab('ficha')}>{t('ficha.houseSheet')}</Button>
     <Button size="sm" variant="outline" onClick={()=>onOpenTab('ficha',{parte:'spy'})}>{t('workspace.player.spy')}</Button>
    </div>
   </article>
  </div>
 </section>;
}
