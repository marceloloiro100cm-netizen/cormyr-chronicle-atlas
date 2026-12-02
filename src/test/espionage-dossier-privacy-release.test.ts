import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';

const source=(path:string)=>readFileSync(path,'utf8');

describe('Dossiês · lotes 10–12 · privacidade e desempenho',()=>{
 it('o cliente mantém um limite de leitura por Casa sem serializar inventários vivos',()=>{
  const client=source('src/lib/espionage/spy-dossier.functions.ts');
  expect(client).toContain("browserRead('spy_intelligence_read',{p_house:houseId})");
  expect(client).toContain("parsed.data.some(d=>d.ownerHouseId!==houseId)");
  const panel=source('src/components/house/espionage/spy-dossier-panel.tsx');
  expect(panel).toContain('A quantidade real de');
  expect(panel).toContain('Nenhuma informação desta categoria foi descoberta.');
 });
});
