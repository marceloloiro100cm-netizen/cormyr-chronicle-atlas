import { lazy, Suspense, type ReactNode } from 'react';
import type { HeraldicHouse } from '@/lib/house/heraldry';
import {useQuery} from '@tanstack/react-query';
import { LanguageSwitcher } from './language-switcher';
import { CormyrSignature } from './cormyr-signature';
import { useTranslation } from '@/lib/i18n/context';
import {publicCampaignTimeProjection} from '@/lib/calendar/public-time';

// Carregado sob demanda: mantém o cliente Supabase fora do bundle público.
const PrivateClockBody=lazy(()=>import('./campaign-private-clock'));
/** O relógio completo só é consultado após a autenticação. */
function PrivateClock(){
 return <Suspense fallback={<small aria-live="polite">Consultando data oficial…</small>}>
  <PrivateClockBody/>
 </Suspense>;
}
/** A página de login nunca chama RPC privado ou assina Realtime do calendário. */
function PublicClock(){
 const clock=useQuery({
  queryKey:['campaign-calendar-public-projection'],
  queryFn:async()=>{
   const response=await fetch('/api/public/time',{method:'GET',
    credentials:'omit',cache:'no-store',headers:{Accept:'application/json'}});
   if(!response.ok)throw new Error('Calendário público indisponível.');
   return publicCampaignTimeProjection(await response.json());
  },retry:false,refetchInterval:30000,
 });
 return <small aria-live="polite">{clock.data&&!clock.isError?
  clock.data.period:
  clock.isError?'Data oficial indisponível':'Consultando data oficial…'}</small>;
}
export function CampaignShell({ children,publicTime=false,heraldry=null,player=false }: {
 children:ReactNode;publicTime?:boolean;player?:boolean;heraldry?:HeraldicHouse|null;
}) {
 const {t}=useTranslation();

  return <div className="campaign-theme min-h-screen bg-background text-foreground" data-house-theme={heraldry??undefined} data-player={player||undefined}>
    <header className="campaign-top">
      <a href="/cormyr/index.html" className="campaign-brand" aria-label="Atlas de Cormyr: voltar ao reino"><CormyrSignature>{publicTime?<PublicClock/>:<PrivateClock/>}</CormyrSignature></a>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginLeft: 'auto' }}>
        <nav style={{display:'flex',gap:'0.8rem',alignItems:'center'}}>
          <a href="/cormyr/index.html">{t('nav.kingdomAndRegions')}</a>
        </nav>
        <LanguageSwitcher />
      </div>
    </header>
    <main className="campaign-main">{children}</main>
  </div>;
}