import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const read=(p:string)=>readFileSync(p,'utf8');

describe('Dossiês de espionagem · lotes 4, 5 e 6',()=>{
 it('renderiza abas de Recursos, Exército e Posses dentro da ficha',()=>{
  const component=read('src/components/house/espionage/spy-dossier-panel.tsx');
  const hub=read('src/components/house/hub.tsx');
  expect(component).toContain("DossierView");
  expect(component).toContain('SPY_INTELLIGENCE_OBJECTIVES.map');
  expect(component).toContain("readSpyDossiersBrowser(houseId)");
  expect(component).toContain('Nenhuma informação desta categoria foi descoberta.');
  expect(hub).toContain("<SpyPlayerDossiers houseId={house.id}/>");
  expect(hub).toContain("urlLinkProps({espionagem:'dossies'})");
 });
 it('coloca o gerenciador do narrador abaixo do Hub Temporal com filtros e auditoria',()=>{
  const menu=read('src/components/players/narrator-missives-hub.tsx');
  const page=read('src/components/players/players-workspace.tsx');
  const panel=read('src/components/house/espionage/spy-dossier-panel.tsx');
  expect(menu.indexOf("['dossies','Dossiês de Espionagem']"))
   .toBeGreaterThan(menu.indexOf("['calendario','Hub Temporal']"));
  expect(page).toContain("section==='dossies'?<SpyNarratorDossiers/>");
  expect(panel).toContain('Casa investigadora');
  expect(panel).toContain('Casa-alvo');
  expect(panel).toContain('Região');
  expect(panel).toContain('Gerenciamento de segredos');
  expect(panel).toContain('Missões aguardando fonte oficial');
 });
});
