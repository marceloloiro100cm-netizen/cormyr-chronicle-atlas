import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {FirebaseAccountManager} from '@/components/firebase/FirebaseAccountManager';
import {firebaseAccountRequest} from '@/lib/firebase-workspace/account-client';
import {firebaseAccountActionEnabled} from '@/lib/firebase-workspace/account-feature-gates';
vi.mock('@/lib/firebase-workspace/client',()=>({workspaceRequest:vi.fn(async()=>({items:[]}))}));
vi.mock('@/lib/firebase-workspace/account-client',()=>({firebaseAccountRequest:vi.fn()}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('convida pelo e-mail, sem Casa nem senha, e bloqueia depois',async()=>{
 let invites:{email:string;name:string;active:boolean;version:number}[]=[];
 vi.mocked(firebaseAccountRequest).mockImplementation(async(action,input={})=>{
  if(action==='listGameInvites')return {items:invites,readOnly:false} as never;
  if(action==='setGameInvite'){const i=input as {email:string;name:string;active:boolean;expectedVersion:number};
   invites=[{email:i.email,name:i.name,active:i.active,version:i.expectedVersion+1}];return invites[0] as never;}
  return {items:[],readOnly:false} as never;});
 render(<FirebaseAccountManager houses={[]}/>);
 fireEvent.click(await screen.findByText('Convites do jogo'));
 fireEvent.change(await screen.findByLabelText('Nome no Hall *'),{target:{value:'Amiga'}});
 const email=screen.getAllByLabelText('E-mail *').find(e=>!e.closest('[hidden]'))!;
 fireEvent.change(email,{target:{value:'Amiga@Example.test'}});
 fireEvent.click(screen.getByText('Convidar'));
 await screen.findByText(/Convite salvo/);
 expect(firebaseAccountRequest).toHaveBeenCalledWith('setGameInvite',expect.objectContaining({email:'amiga@example.test',name:'Amiga',active:true,expectedVersion:0}));
 fireEvent.click(await screen.findByText('Bloquear'));
 await waitFor(()=>expect(firebaseAccountRequest).toHaveBeenCalledWith('setGameInvite',expect.objectContaining({active:false,expectedVersion:1})));
 expect(await screen.findByText('Liberar')).toBeTruthy();
});
it('com a escrita desligada, só lista',()=>{
 const env={CORMYR_FIREBASE_CLOUD_READ_ENABLED:'true',CORMYR_FIREBASE_ACCOUNTS_READ_ENABLED:'true'};
 expect(firebaseAccountActionEnabled('listGameInvites',env)).toBe(true);
 expect(firebaseAccountActionEnabled('setGameInvite',env)).toBe(false);
});
