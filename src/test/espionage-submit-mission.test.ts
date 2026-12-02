import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const read=(path:string)=>readFileSync(path,'utf8');

describe('Espionagem · Iniciar missão registra ordem real, não simulação',()=>{
 it('mostra ação de execução somente após escolher espião, destino e Casa',()=>{
  const panel=read('src/components/house/espionage/spy-regional-turns-panel.tsx');
  const btn=read('src/components/house/espionage/spy-submit-house-mission.tsx');
  expect(panel).toContain('{allSelected&&selected&&selectedTargetHouse');
  expect(panel).toContain('{ready&&agentAvailable&&originRegion&&');
  expect(panel).toContain('<SpySubmitHouseMission');
  const previewEnd=panel.indexOf('<SpyMissionOddsCard');
  const mapEnd=panel.indexOf('<CormyrInteractiveMap');
  const button=panel.indexOf('<SpySubmitHouseMission');
  const dates=panel.indexOf('Datas previstas pelo Hub Temporal');
  expect(previewEnd).toBeGreaterThan(0);
  expect(mapEnd).toBeGreaterThan(previewEnd);
  expect(button).toBeGreaterThan(mapEnd);
  expect(dates).toBeGreaterThan(button);
  expect(panel).toContain('className="spy-planner-start-row"');
  const css=read('src/components/house/espionage/spy-mission-planner.css');
  expect(css).toContain('.spy-planner-start-row .spy-planner-execution-button');
  expect(css).toContain('width:100%');

  expect(btn).toContain('Iniciar missão');
  expect(btn).toContain('Confirmar início');
  expect(btn).toContain('onClick={()=>void send()}');
  expect(btn).toContain("regionId(agent.currentRegion??'')!==originRegion");
  expect(btn).toContain('readSpyHouseManagementBrowser(houseId)');
  expect(panel).toContain('setSubmitted');
 });
 it('usa o backend autenticado com idempotência e versão do agente e calendário',()=>{
  const frontend=read('src/lib/espionage/spy-browser-client.ts');
  const btn=read('src/components/house/espionage/spy-submit-house-mission.tsx');
  expect(frontend).toContain("houseRpc('spy_submit_house_mission',input.houseId");
  expect(frontend).toContain("p_expected_agent_version:input.expectedAgentVersion");
  expect(frontend).toContain("p_expected_calendar_version:input.expectedCalendarVersion");
  expect(frontend).toContain("p_request_key:input.requestKey");
  expect(btn).toContain("requestKey.current??crypto.randomUUID()");
  expect(btn).toContain("agentVersion.current===null");
  expect(btn).not.toContain("onClick={()=>{requestKey.current=null");
 });
 it('inicia viagem imediatamente, registra prazos e mantém o resultado sob julgamento',()=>{
  const btn=read('src/components/house/espionage/spy-submit-house-mission.tsx');
  expect(btn).toContain('Missão iniciada. O espião está em viagem');
  expect(btn).toContain('A missão começa após confirmar.');
  expect(btn).not.toContain('homologação da rota pelo Narrador');
 });
 it('após confirmação registra comprovante e recarrega elenco e rota',()=>{
  const panel=read('src/components/house/espionage/spy-regional-turns-panel.tsx');
  const btn=read('src/components/house/espionage/spy-submit-house-mission.tsx');
  expect(panel).toContain('Missão iniciada:');
  expect(panel).toContain("setAssetId('');setDestination('');setTargetHouseId('')");
  expect(btn).toContain("['spy-house-management',houseId]");
  expect(btn).toContain("['espionage-regional-strategy',houseId]");
  expect(btn).toContain('onSubmitted?.(result.operationId)');
 });
});
