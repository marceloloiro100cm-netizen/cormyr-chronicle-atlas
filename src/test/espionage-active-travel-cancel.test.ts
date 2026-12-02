import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {cormyrPreviewLinks,CORMYR_CARTOGRAPHIC_BORDERS,
 CORMYR_NARRATOR_APPROVED_SEA_LINKS} from '@/lib/espionage/cormyr-map';
import {planSpyRegionalMission} from '@/lib/espionage/region-turns';
import {projectSpyHarptosSchedule} from '@/lib/espionage/round-calendar';
import {spyManagementSchema} from '@/lib/espionage/spy-management.functions';
const read=(f:string)=>readFileSync(f,'utf8');

describe('Espionagem operacional · deslocar, contar, cancelar',()=>{
 it('usa a malha confirmada de 19 fronteiras e 3 passagens, sem abreviar caminhos',()=>{
  expect(CORMYR_CARTOGRAPHIC_BORDERS.length).toBe(19);
  expect(CORMYR_NARRATOR_APPROVED_SEA_LINKS.length).toBe(3);
 });
 it('da Dragon Coast até Elfhold são 2 désdias de viagem; conclusão após mais 1',()=>{
  const agent={id:'eecf43ec-f405-4f17-a086-70443c8e551b',
   codename:'Teste',status:'available' as const,currentRegion:'dragoncoast'};
  const plan=planSpyRegionalMission({
   agent,destinationRegion:'elfhold',
   links:cormyrPreviewLinks([]),seaAllowed:true,
  });
  expect(plan.status).toBe('ready');
  if(plan.status!=='ready')return;
  expect(plan.travelRounds).toBe(2);
  expect(plan.totalRounds).toBe(3);
  const schedule=projectSpyHarptosSchedule({
   plan,officialDate:'1522-10-11',calendarVersion:2,
  });
  expect(schedule.arrivesAtTargetDateKey).toBe('1522-11-01');
  expect(schedule.investigationEndsDateKey).toBe('1522-11-11');
 });
 it('inclui opção Cancelar missão na ficha, confirmação e atualização das consultas',()=>{
  const card=read('src/components/house/espionage/spy-house-management.tsx');
  const btn=read('src/components/house/espionage/spy-cancel-mission-button.tsx');
  const client=read('src/lib/espionage/spy-browser-client.ts');
  expect(card).toContain('<SpyCancelMissionButton');
  expect(card).toContain('Em viagem · ');
  expect(card).toContain('dias ordinários restantes');
  expect(card).toContain('Chegada prevista');
  expect(btn).toContain('Cancelar missão');
  expect(btn).toContain('Confirmar cancelamento');
  expect(btn).toContain('onClick={()=>void cancel()}');
  expect(btn).toContain('cancelSpyMissionBrowser');
  expect(btn).toContain("qc.setQueryData<SpyManagement>(['spy-house-management',houseId]");
  expect(btn).toContain("status:'available' as const");
  expect(btn).toContain("status:'cancelled' as const");
  expect(btn).not.toContain('spy-agent-cancelled');
  expect(btn).not.toContain('Missão cancelada</span>');
  expect(client).toContain("houseRpc('spy_cancel_house_mission',input.houseId");
  expect(client).toContain("houseRpc('spy_house_mission_timeline',houseId)");
  expect(client).not.toContain('service_role');
 });
 it('aceita novos prazos e estados da RPC sem vazar ficha de outra Casa',()=>{
  const row={
   id:'11111111-1111-4111-8111-111111111111',
   assetId:'22222222-2222-4222-8222-222222222222',
   targetId:'dagohnlar',targetType:'house',missionKind:'house_recon',
   status:'traveling',createdAt:'2026-11-04T16:41:00+00:00',
   travelDays:20,arrivalKey:'1522-11-01',
   departureKey:'1522-10-11',investigationEndKey:'1522-11-11',
   originRegion:'dragoncoast',destinationRegion:'elfhold',
   targetHouseName:'Dagohnlar',version:2,
  };
  expect(spyManagementSchema.safeParse({
   houseId:'ashkar',agents:[],operations:[row],history:[],
   recruitment:[],portraits:[],houseVersion:1,
  }).success).toBe(true);
 });
});
