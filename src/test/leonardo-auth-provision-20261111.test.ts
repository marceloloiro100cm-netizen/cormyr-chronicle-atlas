import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
const source=(path:string)=>readFileSync(path,'utf8');

describe('Cormyr: Jogador, Editor-Chefe e Narrador',()=>{
 it('o login Firebase não concede perfil ou Casa escolhidos pelo navegador',()=>{
  const auth=source('src/routes/auth.tsx');
  const pilot=source('src/routes/firebase-access.tsx');
  expect(auth).toContain('firebasePilotAuth');
  expect(auth).toContain("navigate({to:'/firebase-access'})");
  expect(auth).not.toContain('<option value="jogador">');
  expect(auth).not.toContain('<option value="editor">');
  expect(auth).not.toContain('<option value="narrador">');
  expect(auth).not.toContain('campaign-selected-house');
  expect(pilot).toContain("view.profile==='editor'");
  expect(pilot).toContain("view.profile==='narrador'");
  expect(auth).not.toContain('<option value="espiao">Leonardo</option>');
 });
 it('a identidade editorial não carrega o painel ou as fichas de Casas',()=>{
  const route=source('src/components/players/players-workspace.tsx');
  expect(route).toContain("scope.data.profile==='editor'");
  expect(route).toContain('<EditorialWorkspace key={approved}');
  expect(route).not.toContain('showLeonardoEditorial');
  expect(route).not.toContain('specialMailReadOnly');
  expect(route).not.toContain('<BattleLeonardoSandbox');
  expect(route.indexOf("if(scope.data.profile==='editor')")).toBeLessThan(route.indexOf('return <PlayersWorkspace key={approved}'));
  expect(route).toContain('(!scope.data.active||scope.data.passwordChangeRequired)');
 });
 it('a senha deve ser alterada antes de consultas privadas',()=>{
  const route=source('src/components/players/players-workspace.tsx');
  const change=source('src/components/change-password.tsx');
  expect(route.indexOf('(!scope.data.active||scope.data.passwordChangeRequired)'))
   .toBeLessThan(route.indexOf("scope.data.profile==='editor'"));
  expect(change).toContain('invalidateQueries({queryKey:CAMPAIGN_ACCESS_SCOPE_KEY})');
 });
});
