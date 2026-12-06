import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {publicCampaignTimeProjection} from '@/lib/calendar/public-time';
const source=(path:string)=>readFileSync(path,'utf8');
describe('CORMYR produção: calendário de login e configurações públicas',()=>{
 it('somente a visualização pré-login usa a projeção pública e omite cookies',()=>{
  const shell=source('src/components/campaign-shell.tsx');
  const publicClock=shell.split('function PublicClock()')[1]!.split('export function CampaignShell')[0]!;
  expect(publicClock).toContain("fetch('/api/public/time'");
  expect(publicClock).toContain("credentials:'omit'");
  expect(publicClock).toContain('publicCampaignTimeProjection');
  expect(publicClock).not.toContain('get_campaign_calendar');
  expect(publicClock).not.toContain('useCampaignCalendarRealtime');
  expect(shell).toContain('publicTime?<PublicClock/>:<PrivateClock/>');
  expect(source('src/routes/auth.tsx')).toContain('<CampaignShell publicTime>');
  expect(source('src/routes/reset-password.tsx')).toContain('<CampaignShell publicTime>');
 });
 it('o painel autenticado preserva apenas o RPC e Realtime autorizados',()=>{
  const shell=source('src/components/campaign-shell.tsx');
  const privateClockShell=shell.split('function PrivateClock()')[1]!.split('function PublicClock()')[0]!;
  expect(privateClockShell).toContain('<PrivateClockBody/>');
  expect(shell).toContain("lazy(()=>import('./campaign-private-clock'))");
  expect(shell).not.toContain('@/lib/calendar/campaign-time');
  expect(shell).not.toContain('@/components/calendar/realtime');
  const privateClock=source('src/components/campaign-private-clock.tsx');
  expect(privateClock).toContain('useCampaignTime()');
  expect(privateClock).toContain('useCampaignCalendarRealtime()');
  expect(source('src/lib/calendar/campaign-time.ts')).toContain("workspaceDb.rpc('get_campaign_calendar')");
  expect(source('src/components/players/players-workspace.tsx')).toContain('<CampaignShell>');
 });
});