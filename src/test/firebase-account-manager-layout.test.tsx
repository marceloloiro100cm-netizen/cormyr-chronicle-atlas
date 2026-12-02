import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {FirebaseAccountManager} from '@/components/firebase/FirebaseAccountManager';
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
