import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {dateKey} from '@/lib/calendar/harptos';
import {advanceHarptosDesdia} from '@/lib/calendar/temporal-engine';
import {projectSpyHarptosSchedule} from '@/lib/espionage/round-calendar';
import {planSpyRegionalMission} from '@/lib/espionage/region-turns';
import {cormyrPreviewLinks} from '@/lib/espionage/cormyr-map';

const read=(path:string)=>readFileSync(path,'utf8');
const agent={id:'11111111-1111-4111-8111-111111111111',
 codename:'Teste isolado',status:'available' as const,currentRegion:'dragoncoast'};

describe('Espionagem P0 · integridade e segurança',()=>{
 it('mostra corretamente a divergência entre resolução e atualização do dossiê',()=>{
  const ui=read('src/components/house/espionage/spy-narrator-resolution.tsx');
  expect(ui).toContain('response.intelligenceStatus');
  expect(ui).toContain("status==='waiting_catalog'");
  expect(ui).toContain("status==='retry_required'");
  expect(ui).toContain('role="alert" className="house-warning"');
  expect(ui).toContain("queryKey:['spy-dossiers']");
 });
 it('preserva a mesma chave em tentativa repetida de homologação',()=>{
  const ui=read('src/components/house/espionage/spy-narrator-resolution.tsx');
  expect(ui).toContain('requestKey.current??crypto.randomUUID()');
  expect(ui).toContain('requestKey.current=key');
  expect(ui).toContain('requestKey:key');
 });
});
describe('Espionagem P0 · Hub Temporal / Harptos',()=>{
 it('conta Midwinter sem consumir dia ordinário da missão',()=>{
  const plan=planSpyRegionalMission({agent,
   destinationRegion:'dragoncoast',links:[],seaAllowed:true});
  expect(plan.status).toBe('ready');
  if(plan.status!=='ready')return;
  const schedule=projectSpyHarptosSchedule({
   plan,officialDate:'1522-01-21',calendarVersion:10});
  expect(schedule.travelRounds).toBe(0);
  expect(schedule.investigationEndsDateKey).toBe('1522-02-01');
  expect(schedule.crossedFestivalsUntilConclusion.map(f=>f.festivalId)).toContain('midwinter');
  expect(schedule.ordinaryDaysToConclusion).toBe(10);
 });
 it('inclui Midsummer e Shieldmeet, sem criar dias extras de investigação',()=>{
  const plan=planSpyRegionalMission({agent,
   destinationRegion:'dragoncoast',links:[],seaAllowed:true});
  if(plan.status!=='ready')throw new Error('Plano de teste não preparado');
  const schedule=projectSpyHarptosSchedule({
   plan,officialDate:'1524-07-21',calendarVersion:11});
  expect(schedule.investigationEndsDateKey).toBe('1524-08-01');
  expect(schedule.crossedFestivalsUntilConclusion.map(f=>f.festivalId))
   .toEqual(['midsummer','shieldmeet']);
  expect(schedule.ordinaryDaysToConclusion).toBe(10);
 });
 it('um salto grande contabiliza viagem e missão uma única vez',()=>{
  const plan=planSpyRegionalMission({agent,
   destinationRegion:'elfhold',links:cormyrPreviewLinks([]),seaAllowed:true});
  expect(plan.status).toBe('ready');
  if(plan.status!=='ready')return;
  expect(plan.travelRounds).toBe(2);
  const input={plan,officialDate:'1522-12-11',calendarVersion:12};
  const a=projectSpyHarptosSchedule(input);
  const b=projectSpyHarptosSchedule(input);
  expect(a).toEqual(b);
  expect(a.totalRounds).toBe(3);
  expect(a.ordinaryDaysToConclusion).toBe(30);
  expect(a.investigationEndsDateKey).toBe('1523-01-11');
  expect(dateKey(advanceHarptosDesdia('1522-12-11',3)))
   .toBe(a.investigationEndsDateKey);
 });
});
