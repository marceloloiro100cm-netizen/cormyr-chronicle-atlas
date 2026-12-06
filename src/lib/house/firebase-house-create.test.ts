import {describe,expect,it,vi} from 'vitest';
import {createFirebaseHouseCreator,slugifyHouseId} from './firebase-house-create';
import {houseDocKey} from '../../../scripts/firebase/operational-houses.mjs';

const SNAP='a'.repeat(64);

function makeFixture(){
  const docs=new Map<string,Record<string,unknown>>();
  docs.set(`migrationDomainStage/${SNAP}`,{status:'complete',private:true});
  docs.set(`migrationAuthStage/${SNAP}`,{status:'complete',private:true});
  docs.set(`migrationTimeEngineStage/${SNAP}`,{status:'complete',private:true});
  docs.set(`migrationNobleHouseStage/${SNAP}`,{status:'complete',private:true});
  docs.set(`migrationDomainStage/${SNAP}/access/gm-uid`,{
    userId:'gm-uid',profile:'narrador',admin:true,active:true,
    requirePasswordChange:false,memberHouseIds:[],editHouseIds:[],
  });
  docs.set(`migrationDomainStage/${SNAP}/access/player-uid`,{
    userId:'player-uid',profile:'jogador',admin:false,active:true,
    requirePasswordChange:false,playerId:'p1',memberHouseIds:['ashkar'],editHouseIds:['ashkar'],
  });
  docs.set(`migrationTimeEngineStage/${SNAP}/calendar/current`,{
    year:1522,month:9,day:21,festival:null,version:1,
  });
  docs.set(`campaignCloudRuntime/${SNAP}`,{
    status:'active',private:true,applicationEnabled:true,
    sourceSnapshotId:SNAP,sourceSnapshotReconciled:true,
    calendarVersion:1,openRound:3,
  });

  const makeRef=(path:string)=>({
    _path:path,
    get:async()=>({exists:docs.has(path),data:()=>docs.get(path)}),
    collection:(sub:string)=>makeCol(`${path}/${sub}`),
  });
  const makeCol=(prefix:string)=>({
    doc:(id:string)=>makeRef(`${prefix}/${id}`),
    limit:()=>({
      get:async()=>({
        docs:[...docs.entries()]
          .filter(([k])=>k.startsWith(prefix+'/')&&!k.slice(prefix.length+1).includes('/'))
          .map(([k,v])=>({id:k.split('/').at(-1)!,ref:makeRef(k),data:()=>v})),
      }),
    }),
  });
  const db:any={
    collection:(name:string)=>makeCol(name),
    runTransaction:async(work:any)=>{
      const staged=new Map<string,Record<string,unknown>|null>();
      const tx={
        get:async(ref:any)=>ref.get(),
        create:(ref:any,v:any)=>{
          if(docs.has(ref._path)||staged.has(ref._path))throw Error('already_exists');
          staged.set(ref._path,v);
        },
        set:(ref:any,v:any)=>{staged.set(ref._path,v);},
        delete:(ref:any)=>{staged.set(ref._path,null);},
      };
      const out=await work(tx);
      for(const [k,v] of staged){
        if(v===null)docs.delete(k);
        else docs.set(k,v);
      }
      return out;
    },
  };
  const createdUsers:string[]=[];
  const deletedUsers:string[]=[];
  const auth:any={
    verifyIdToken:vi.fn(async(t:string)=>({uid:t==='gm-valid-token'?'gm-uid':'player-uid'})),
    getUser:vi.fn(async(uid:string)=>({uid,disabled:false})),
    getUserByEmail:vi.fn(async()=>{throw Error('not-found');}),
    createUser:vi.fn(async()=>{const uid='new-player-uid';createdUsers.push(uid);return {uid};}),
    deleteUser:vi.fn(async(uid:string)=>{deletedUsers.push(uid);}),
  };
  const creator=createFirebaseHouseCreator({
    db,auth,snapshotId:SNAP,projectId:'cormyr',enabled:true,
    now:()=>'2026-11-30T21:30:00Z',
  });
  return {docs,db,auth,creator,createdUsers,deletedUsers};
}

describe('createFirebaseHouseCreator',()=>{
  it('slugifica nomes de casas corretamente',()=>{
    expect(slugifyHouseId('Casa Susfridun')).toBe('susfridun');
    expect(slugifyHouseId('Dragão da Costa')).toBe('dragao-da-costa');
  });

  it('cria Casa Susfridun com atributos, economia, tesouro e conta de jogador atomicamente',async()=>{
    const f=makeFixture();
    const res=await f.creator.create('gm-valid-token',{
      name:'Susfridun',
      region:'Dragon Coast',
      lordName:'Lorde Davi',
      motto:'Our Fist Is Your Instrument',
      crest:'data:image/png;base64,iVBORw0KGgo=',
      attributes:{defense:35,influence:30,lands:42,law:40,population:30,power:42,wealth:31},
      treasury:0,
      player:{name:'Davi Vieira',email:'daviaragaov@gmail.com',password:'cormyr',requirePasswordChange:false},
    });
    expect(res).toEqual({
      houseId:'susfridun',
      name:'Susfridun',
      region:'Dragon Coast',
      playerUid:'new-player-uid',
      playerEmail:'daviaragaov@gmail.com',
    });
    const key=houseDocKey('susfridun');
    const opHouse=f.docs.get(`campaignCloudRuntime/${SNAP}/operationalHouses/${key}`);
    expect(opHouse).toMatchObject({
      sourceId:'susfridun',name:'Susfridun',region:'Dragon Coast',narrationGroup:'1',
      active:true,season:2,publicReviewed:true,motto:'Our Fist Is Your Instrument',
    });
    const econ=f.docs.get(`campaignCloudRuntime/${SNAP}/houseEconomies/${key}`) as any;
    expect(econ.operationalOrigin).toBe(true);
    expect(econ.version).toBe(1);
    expect(econ.state.phase).toBe('active');
    expect(econ.state.holdings).toEqual([]);
    expect(econ.state.base).toEqual({defense:35,influence:30,lands:42,law:40,population:30,power:42,wealth:31});
    const treas=f.docs.get(`campaignCloudRuntime/${SNAP}/houseTreasuries/${key}`) as any;
    expect(treas).toMatchObject({houseId:'susfridun',operationalOrigin:true,balance:0,version:0});
    const acc=f.docs.get(`campaignCloudRuntime/${SNAP}/accountAccess/new-player-uid`) as any;
    expect(acc).toMatchObject({
      userId:'new-player-uid',email:'daviaragaov@gmail.com',profile:'jogador',
      active:true,memberHouseIds:['susfridun'],editHouseIds:['susfridun'],
      rosterHouseId:'susfridun',requirePasswordChange:false,
    });
  });

  it('nega criação para jogadores não-narradores e bloqueia duplicidade',async()=>{
    const f=makeFixture();
    await expect(f.creator.create('player-valid-token',{name:'Teste',region:'Dragon Coast'}))
      .rejects.toThrow('narrator_required');
    await f.creator.create('gm-valid-token',{name:'Susfridun',region:'Dragon Coast'});
    await expect(f.creator.create('gm-valid-token',{name:'Susfridun',region:'Dragon Coast'}))
      .rejects.toThrow('house_already_exists');
  });

  it('permite consultar, editar atributos/tesouro e apagar Casa operacional (protegendo Casas importadas)',async()=>{
    const f=makeFixture();
    await f.creator.create('gm-valid-token',{
      name:'Susfridun',region:'Dragon Coast',
      attributes:{defense:10,influence:10,lands:10,law:10,population:10,power:10,wealth:10},
      treasury:0,
      player:{name:'Davi Vieira',email:'daviaragaov@gmail.com',password:'cormyr',requirePasswordChange:false},
    });
    const loaded=await f.creator.get('gm-valid-token','susfridun');
    expect(loaded.attributes.defense).toBe(10);

    await f.creator.update('gm-valid-token',{
      houseId:'susfridun',name:'Susfridun',region:'Dragon Coast',
      lordName:'Lorde Davi',motto:'Our Fist Is Your Instrument',
      attributes:{defense:35,influence:30,lands:42,law:40,population:30,power:42,wealth:31},
      treasury:5,expectedVersion:loaded.version,
      expectedEconomyVersion:loaded.economyVersion,expectedTreasuryVersion:loaded.treasuryVersion,
      requestKey:'edit-susfridun-1',
    });
    const after=await f.creator.get('gm-valid-token','susfridun');
    expect(after.attributes).toEqual({defense:35,influence:30,lands:42,law:40,population:30,power:42,wealth:31});
    expect(after.treasury).toBe(5);
    expect(after.lordName).toBe('Lorde Davi');

    const del=await f.creator.remove('gm-valid-token',{houseId:'susfridun',deletePlayerAccounts:true});
    expect(del).toEqual({houseId:'susfridun',deleted:true,deletedPlayerUids:['new-player-uid']});
    expect(f.deletedUsers).toEqual(['new-player-uid']);
    await expect(f.creator.get('gm-valid-token','susfridun')).rejects.toThrow('house_not_found');

    // Casa importada no migrationDomainStage pode ser editada via overlay, mas nunca apagada.
    f.docs.set(`migrationDomainStage/${SNAP}/houses/${houseDocKey('ashkar')}`,{sourceId:'ashkar',name:'Ashkar',region:'Dragon Coast',active:true,season:2});
    const impLoaded=await f.creator.get('gm-valid-token','ashkar');
    expect(impLoaded.canDelete).toBe(false);
    expect(impLoaded.name).toBe('Ashkar');
    // Sem economia ativa, atributos e Tesouro são recusados (nunca ignorados em silêncio).
    await expect(f.creator.update('gm-valid-token',{
      houseId:'ashkar',name:'Ashkar',region:'Dragon Coast',lordName:'Lorde Kael',
      attributes:{defense:30,influence:25,lands:35,law:28,population:32,power:30,wealth:29},
      treasury:10,expectedVersion:impLoaded.version,expectedEconomyVersion:0,
    })).rejects.toThrow('house_economy_not_active');
    await f.creator.update('gm-valid-token',{
      houseId:'ashkar',name:'Ashkar',region:'Dragon Coast',lordName:'Lorde Kael',
      expectedVersion:impLoaded.version,
    });
    const impAfter=await f.creator.get('gm-valid-token','ashkar');
    expect(impAfter.lordName).toBe('Lorde Kael');
    expect(impAfter.canDelete).toBe(false);
    await expect(f.creator.remove('gm-valid-token',{houseId:'ashkar'}))
      .rejects.toThrow('imported_house_cannot_be_deleted');
  });
  it('edição da Casa recusa versões antigas e audita Tesouro e atributos',async()=>{
    const f=makeFixture();
    await f.creator.create('gm-valid-token',{
      name:'Susfridun',region:'Dragon Coast',
      attributes:{defense:10,influence:10,lands:10,law:10,population:10,power:10,wealth:10},
      treasury:3,
    });
    const loaded=await f.creator.get('gm-valid-token','susfridun');
    expect(loaded).toMatchObject({economyActive:true,economyVersion:1,treasuryVersion:0,treasury:3});
    // Atributos ou Tesouro sem a versão lida são recusados.
    await expect(f.creator.update('gm-valid-token',{
      houseId:'susfridun',name:'Susfridun',region:'Dragon Coast',treasury:8,
    })).rejects.toThrow('house_version_required');
    // Um gasto do jogador depois da abertura do modal (versão mudou) bloqueia a gravação.
    const econKey=`campaignCloudRuntime/${SNAP}/houseEconomies/${houseDocKey('susfridun')}`;
    const econ=f.docs.get(econKey)!;
    f.docs.set(econKey,{...econ,version:2});
    await expect(f.creator.update('gm-valid-token',{
      houseId:'susfridun',name:'Susfridun',region:'Dragon Coast',treasury:8,
      expectedVersion:loaded.version,expectedEconomyVersion:loaded.economyVersion,
      expectedTreasuryVersion:loaded.treasuryVersion,
    })).rejects.toThrow('house_changed_since_loaded');
    f.docs.set(econKey,econ);
    // Só o lema muda: Tesouro e atributos ficam como estão, sem lançamento.
    await f.creator.update('gm-valid-token',{
      houseId:'susfridun',name:'Susfridun',region:'Dragon Coast',motto:'Sempre de pé',
      expectedVersion:loaded.version,
    });
    const ledgerKeys=()=>[...f.docs.keys()].filter(k=>k.includes('/houseOperationLedger/'));
    const auditKeys=()=>[...f.docs.keys()].filter(k=>k.includes('/houseTreasuryAudits/'));
    expect(ledgerKeys().length).toBe(0);
    const again=await f.creator.get('gm-valid-token','susfridun');
    expect(again.treasury).toBe(3);
    // Tesouro 3 -> 8 e Defesa 10 -> 12: um lançamento no livro-razão e um elo auditado do Tesouro.
    await f.creator.update('gm-valid-token',{
      houseId:'susfridun',name:'Susfridun',region:'Dragon Coast',
      attributes:{defense:12,influence:10,lands:10,law:10,population:10,power:10,wealth:10},
      treasury:8,expectedVersion:again.version,expectedEconomyVersion:again.economyVersion,
      expectedTreasuryVersion:again.treasuryVersion,requestKey:'edit-susfridun-2',
    });
    const after=await f.creator.get('gm-valid-token','susfridun');
    expect(after).toMatchObject({treasury:8,treasuryVersion:1,economyVersion:3});
    expect(after.attributes.defense).toBe(12);
    expect(ledgerKeys().length).toBe(1);
    const ledger=f.docs.get(ledgerKeys()[0]!)!;
    expect(ledger).toMatchObject({action:'narrator_adjust',houseId:'susfridun',version:3,actorUid:'gm-uid'});
    expect(String(ledger['explanation'])).toContain('Defesa 10→12');
    expect(String(ledger['explanation'])).toContain('Tesouro 3→8');
    expect(auditKeys().length).toBe(1);
    expect(f.docs.get(auditKeys()[0]!)).toMatchObject({action:'adjust',before:3,after:8,delta:5,
      expectedVersion:0,version:1,campaignDate:'1522-10-21'});
    // Campo de atributo vazio é recusado (não vira 0).
    await expect(f.creator.update('gm-valid-token',{
      houseId:'susfridun',name:'Susfridun',region:'Dragon Coast',
      attributes:{defense:'',influence:10,lands:10,law:10,population:10,power:10,wealth:10},
      expectedVersion:after.version,expectedEconomyVersion:after.economyVersion,
    })).rejects.toThrow('invalid_attributes');
  });

  it('apagar Casa sem remover a conta deixa o jogador inativo e visível',async()=>{
    const f=makeFixture();
    (f.auth as any).updateUser=vi.fn(async()=>undefined);
    (f.auth as any).revokeRefreshTokens=vi.fn(async()=>undefined);
    await f.creator.create('gm-valid-token',{
      name:'Susfridun',region:'Dragon Coast',
      player:{name:'Davi Vieira',email:'davi@example.com',password:'cormyr',requirePasswordChange:true},
    });
    const res=await f.creator.remove('gm-valid-token',{houseId:'susfridun',deletePlayerAccounts:false});
    expect(res.deletedPlayerUids).toEqual([]);
    expect(f.deletedUsers).toEqual([]);
    const kept=f.docs.get(`campaignCloudRuntime/${SNAP}/accountAccess/new-player-uid`)!;
    expect(kept).toMatchObject({active:false,memberHouseIds:[],editHouseIds:[],attrHouseIds:[],rosterHouseId:null,version:2});
    expect((f.auth as any).updateUser.mock.calls).toEqual([['new-player-uid',{disabled:true}]]);
  });
});
