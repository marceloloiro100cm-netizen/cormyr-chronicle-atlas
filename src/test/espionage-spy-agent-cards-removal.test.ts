import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {spyManagementSchema} from '@/lib/espionage/spy-management.functions';
const file=(name:string)=>readFileSync(resolve(name),'utf8');

describe('Agentes: cartas, retrato ampliado e baixa auditável',()=>{
 it('mostra fichas individuais sem tabela horizontal',()=>{
  const src=file('src/components/house/espionage/spy-house-management.tsx');
  expect(src).toContain('className="spy-agent-grid"');
  expect(src).toContain('className="house-card spy-agent-card"');
  expect(src).toContain('className="spy-agent-stat-grid"');
  expect(src).toContain('SpyAgentUpgrades');
  expect(src).toContain('SpyRemoveAgentButton');
  expect(src).not.toContain('<table><thead><tr><th scope="col">Agente');
  expect(src).toContain("agent.status!=='retired'");
 });
 it('permite clicar para ampliar e mantém o controle de seleção da foto',()=>{
  const src=file('src/components/house/espionage/spy-agent-portrait-control.tsx');
  expect(src).toContain('Ampliar retrato de ');
  expect(src).toContain('setPreviewOpen(true)');
  expect(src).toContain('Retrato ampliado de ');
  expect(src).toContain('<SpyPortraitPicker');
  expect(src).toContain('assignSpyPortrait');
 });
 it('a confirmação restringe baixa a agentes sem missão e refresca vagas, saldo e retratos',()=>{
  const src=file('src/components/house/espionage/spy-remove-agent-button.tsx');
  expect(src).toContain("agent.status==='available'&&!hasActiveMission");
  expect(src).toContain('removeSpyAgentBrowser');
  expect(src).toContain('Confirmar exclusão');
  expect(src).toContain('refundedWealth');
  expect(src).toContain("['spy-recruitment-options',houseId]");
  expect(src).toContain("['spy-house-management',houseId]");
  expect(src).toContain("['noble-house']");
 });
 it('preserva as ocorrências arquivadas no painel de histórico',()=>{
  const s=file('src/lib/espionage/spy-agent-chronicle.ts');
  const panel=file('src/components/house/espionage/spy-agent-recruitment-history.tsx');
  expect(s).toContain("retired:'Baixa do agente'");
  expect(panel).toContain('buildSpyChronicle(data)');
  const schema=spyManagementSchema.parse({
   houseId:'ashkar',houseVersion:3,agents:[],operations:[],recruitment:[],
   portraits:[],history:[{
    id:'e40ff0a5-a744-4ee0-a4a4-4ef77fe86a38',
    agentId:'c2cd5b52-caba-41a2-a05d-115377c5b84a',
    eventType:'retired',dateKey:'1522-08-11',targetName:'O Corvo',
    targetRegion:null,detail:'Agente excluído do elenco ativo.',
    rank:'Verde',cunning:3,totalSuccesses:0,failureDegrees:null,operationId:null,
   }],
  });
  expect(schema.history[0]?.eventType).toBe('retired');
 });
});
