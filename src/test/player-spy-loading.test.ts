import {expect,it,vi} from 'vitest';
import {readSpyHouseManagementBrowser} from '@/lib/espionage/spy-browser-client';

const mock=vi.hoisted(()=>({rpc:vi.fn(),balance:vi.fn()}));
vi.mock('@/lib/firebase-workspace/db',()=>({workspaceDb:{
 auth:{getSession:async()=>({data:{session:{access_token:'fixture'}}})},
 rpc:mock.rpc,from:()=>({select:()=>({eq:()=>({maybeSingle:mock.balance})})}),
}}));

it('consulta o cronograma sem aguardar o saldo e mantém os agentes se o saldo falhar',async()=>{
 const roster={houseId:'house',agents:[],operations:[],history:[],recruitment:[],houseVersion:1,portraits:[]};
 mock.rpc.mockResolvedValueOnce({data:roster}).mockResolvedValueOnce({data:[]});
 let finish!:()=>void;
 mock.balance.mockReturnValue(new Promise(resolve=>{finish=()=>resolve({error:true});}));
 const pending=readSpyHouseManagementBrowser('house');
 await vi.waitFor(()=>expect(mock.rpc).toHaveBeenCalledWith('spy_house_mission_timeline',{p_house:'house'}));
 expect(mock.balance).toHaveBeenCalledOnce();
 finish();
 expect(await pending).toEqual({...roster,availableWealth:null});
});
