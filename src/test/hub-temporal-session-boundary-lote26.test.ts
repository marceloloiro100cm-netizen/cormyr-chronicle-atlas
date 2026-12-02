import {describe,it,expect} from 'vitest';
import {QueryClient} from '@tanstack/react-query';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {clearRepresentationQueryCache} from '@/lib/auth/session-boundary';

const A='30000000-0000-0000-0000-000000002601';
const B='30000000-0000-0000-0000-000000002602';
function clientWithPrivateCache(){
 const qc=new QueryClient({defaultOptions:{queries:{retry:false}}});
 qc.setQueryData(['campaign-calendar'],{year:1522,month:0,day:1,version:10});
 qc.setQueryData(['campaign-panel'],{user:{id:A},admin:true,records:['segredo A']});
 qc.setQueryData(['mail-page',A,'drafts',0],{letters:['carta confidencial de A']});
 qc.setQueryData(['campaign-chronology',1522,0],{events:['carta de A']});
 qc.setQueryData(['noble-house','evenhand'],{state:{treasury:100}});
 qc.setQueryData(['temporal-consumer-dashboard'],{private:'avisos do Narrador A'});
 qc.setQueryData(['mail-overview-grouped'],{total:9});
 return qc;
}

describe('Lote 26 · isolamento de cache na troca de identidade',()=>{
 it('representação administrativa preserva o painel-base e descarta cache de outras Casas',()=>{
  const qc=clientWithPrivateCache();
  clearRepresentationQueryCache(qc);
  expect(qc.getQueryData(['campaign-panel'])).toMatchObject({admin:true});
  expect(qc.getQueryData(['noble-house','evenhand'])).toBeUndefined();
  expect(qc.getQueryData(['mail-page',A,'drafts',0])).toBeUndefined();
  expect(qc.getQueryData(['campaign-calendar'])).toBeUndefined();
  qc.setQueryData(['mail-page',B],{letters:['correspondência da representação B']});
  clearRepresentationQueryCache(qc);
  expect(qc.getQueryData(['mail-page',B])).toBeUndefined();
  const players=readFileSync(resolve(process.cwd(),'src/components/players/players-workspace.tsx'),'utf8');
  expect(players).toContain('clearRepresentationQueryCache(qc);setRepresenting(true)');
  expect(players).toContain('clearRepresentationQueryCache(qc);setRepresentedTheme(null);setRepresenting(false)');
 });
 it('o cabeçalho só mostra o relógio quando a leitura é válida',()=>{
  const header=readFileSync(resolve(process.cwd(),'src/components/campaign-shell.tsx'),'utf8');
  expect(header).toContain('clock.data&&!clock.isError');
 });
});
