import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {FirebaseAccountManager} from '@/components/firebase/FirebaseAccountManager';
import {workspaceRequest} from '@/lib/firebase-workspace/client';
import {ACTION_ECONOMY_FLAG,PRIORITY_LIMITS_KEY} from '@/server/firebase/mail-action-priority.mjs';
import {accountCopy} from '@/components/firebase/account-copy';
import {SUPPORTED_LOCALES} from '@/lib/i18n/locale';
vi.mock('@/lib/firebase-workspace/client',()=>({workspaceRequest:vi.fn(async()=>({items:[],priorityLimits:{1:2,2:3}}))}));
import {firebaseAccountRequest} from '@/lib/firebase-workspace/account-client';
vi.mock('@/lib/firebase-workspace/account-client',()=>({firebaseAccountRequest:vi.fn()}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
describe('Cadastro de contas: lista de Casas e permissões',()=>{
 it('exibe todas as Casas elegíveis e preserva dependências entre permissões',async()=>{
  vi.mocked(firebaseAccountRequest).mockResolvedValue({items:[],readOnly:false});
  render(<FirebaseAccountManager houses={[{id:'ashkar',name:'Ashkar',season:2},{id:'fewmerry',name:'Fewmerry',season:2},{id:'old',name:'Antiga',season:1}]}/>);
  const table=await screen.findByRole('table');
  expect(within(table).getAllByRole('row')).toHaveLength(3);
  expect(within(table).queryByText('Antiga')).toBeNull();
  const access=within(table).getByRole('checkbox',{name:'Acesso à Casa Ashkar'});
  const edit=within(table).getByRole('checkbox',{name:'Editar ficha da Casa Ashkar'});
  const attr=within(table).getByRole('checkbox',{name:'Editar atributos da Casa Ashkar'});
  expect(edit).toBeDisabled();expect(attr).toBeDisabled();
  fireEvent.click(access);
  expect(access).toBeChecked();expect(edit).toBeChecked();expect(attr).toBeEnabled();
  expect(screen.getByText('1 Casa selecionada')).toBeTruthy();
  fireEvent.click(attr);expect(attr).toBeChecked();
  fireEvent.click(edit);expect(attr).not.toBeChecked();expect(attr).toBeDisabled();
  fireEvent.click(access);expect(access).not.toBeChecked();expect(edit).toBeDisabled();
  expect(screen.getByRole('checkbox',{name:'Conta ativa'})).toBeChecked();
  expect(screen.getByRole('checkbox',{name:'Exigir troca de senha no próximo login'})).toBeChecked();
 });
});

it('mantém o cadastro ao trocar de painel e distingue zero de cota em branco',async()=>{
 vi.mocked(firebaseAccountRequest).mockResolvedValue({items:[],readOnly:false});
 render(<FirebaseAccountManager houses={[]}/>);
 fireEvent.change(await screen.findByLabelText('Nome *'),{target:{value:'Teste'}});
 expect(screen.queryByRole('spinbutton')).toBeNull();
 fireEvent.click(screen.getByText('Ações por grupo'));
 const first=screen.getByRole('spinbutton',{name:/Grupo 1/});
 const second=screen.getByRole('spinbutton',{name:/Grupo 2/});
 expect(first).toHaveValue(2);
 expect(second).toHaveValue(3);
 fireEvent.click(screen.getByLabelText('Ativar limites semanais'));
 fireEvent.change(first,{target:{value:'0'}});
 fireEvent.change(second,{target:{value:''}});
 fireEvent.click(screen.getByText('Salvar limites'));
 expect(await screen.findByText('Limites salvos.')).toBeTruthy();
 expect(workspaceRequest).toHaveBeenLastCalledWith({kind:'rpc',name:'runtime_approvals_set',
  args:{p_changes:{[ACTION_ECONOMY_FLAG]:true,[PRIORITY_LIMITS_KEY]:{1:0,2:null}}}});
 fireEvent.click(screen.getByText('Jogadores e editores'));
 expect(screen.getByLabelText('Nome *')).toHaveValue('Teste');
});
it('exige os mesmos textos de contas em todos os idiomas',()=>{
 for(const locale of SUPPORTED_LOCALES){
  expect(Object.keys(accountCopy[locale]).sort()).toEqual(Object.keys(accountCopy.pt).sort());
  expect(Object.values(accountCopy[locale]).every(value=>value.trim())).toBe(true);
 }
});
