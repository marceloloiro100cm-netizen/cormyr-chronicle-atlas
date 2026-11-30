import {describe,expect,it} from 'vitest';
import {buildRelationFocusGraph,mapEntityKey} from './map-model';

const ref=(id:string)=>({kind:'house',id});
const house=(id:string,name=id)=>({...ref(id),name});
const focus=mapEntityKey(ref('ashkar'));
const att=(id:string,target:string,disposition=0,source='ashkar')=>
  ({id,source:ref(source),target:ref(target),disposition});

describe('Teia de Relações — mapa focal e escalabilidade',()=>{
  it('separa neutralidade registrada de inexistência e não cria vínculos recíprocos',()=>{
    const g=buildRelationFocusGraph({
      focus,entities:[house('ashkar'),house('grantass'),house('goldfin')],
      attitudes:[att('one','grantass',0)],ties:[],obligations:[],
    });
    expect(g.neighborKeys).toEqual([mapEntityKey(ref('grantass'))]);
    expect(g.attitudes).toHaveLength(1);
    expect(g.attitudes[0]?.disposition).toBe(0);
    expect(g.attitudes.some(x=>x.source.id==='grantass')).toBe(false);
  });
  it('mostra pactos vigentes e favores abertos ainda sem disposição cadastrada',()=>{
    const g=buildRelationFocusGraph({
      focus,entities:[house('ashkar'),house('grantass'),house('goldfin')],
      attitudes:[],
      ties:[
        {id:'active',source:ref('ashkar'),target:ref('grantass'),
          status:'active',title:'Acordo de paz'},
        {id:'proposal',source:ref('ashkar'),target:ref('goldfin'),
          status:'proposed',title:'Proposta ainda não ratificada'},
      ],
      obligations:[{id:'debt',debtor:ref('goldfin'),creditor:ref('ashkar'),
        status:'open',title:'Favor naval'}],
    });
    expect(g.ties.map(x=>x.id)).toEqual(['active']);
    expect(g.obligations.map(x=>x.id)).toEqual(['debt']);
    expect(g.attitudes).toHaveLength(0);
    expect(g.neighborKeys).toHaveLength(2);
    expect(buildRelationFocusGraph({focus,entities:[house('ashkar'),house('grantass'),house('goldfin')],
      attitudes:[],ties:[{id:'t',source:ref('ashkar'),target:ref('grantass'),
        status:'active',title:'Vínculo'}],obligations:[],includeFormal:false}).neighborKeys).toEqual([]);
  });
  it('esconde vínculos para entidades arquivadas, registros encerrados e pontas inexistentes',()=>{
    const g=buildRelationFocusGraph({
      focus,entities:[house('ashkar'),{...house('old'),archived:true},house('grantass')],
      attitudes:[att('old','old',3),att('foreign','missing',-3)],
      ties:[{id:'over',source:ref('ashkar'),target:ref('grantass'),
        status:'broken',title:'Acordo rompido'}],
      obligations:[{id:'done',debtor:ref('ashkar'),creditor:ref('grantass'),
        status:'fulfilled',title:'Quitado'}],
    });
    expect(g.totalNeighbors).toBe(0);
    expect(g.attitudes).toHaveLength(0);
    expect(g.ties).toHaveLength(0);
    expect(g.obligations).toHaveLength(0);
  });
  it('limita exatamente a 30 de 172 Casas sem perder a contagem dos demais vínculos',()=>{
    const houses=Array.from({length:172},(_,i)=>house('h'+i,'Casa '+String(i).padStart(3,'0')));
    const a=houses.map((h,i)=>att('att'+i,h.id,i%7-3));
    const g=buildRelationFocusGraph({
      focus,entities:[house('ashkar'),...houses],attitudes:a,ties:[],obligations:[],
    });
    expect(g.neighborKeys).toHaveLength(30);
    expect(g.attitudes).toHaveLength(30);
    expect(g.totalNeighbors).toBe(172);
    expect(g.hidden).toBe(142);
    expect(g.neighborKeys[0]).toBe(mapEntityKey(ref('h0')));
    expect(g.neighborKeys[29]).toBe(mapEntityKey(ref('h29')));
  });
  it('preserva IDs com dois pontos e não representa auto-relações',()=>{
    const special={kind:'npc',id:'a:b'};
    const other={kind:'npc',id:'a'};
    const g=buildRelationFocusGraph({
      focus:mapEntityKey(special),
      entities:[{...special,name:'NPC A:B'},{...other,name:'NPC A'}],
      attitudes:[
        {id:'self',source:special,target:special,disposition:1},
        {id:'valid',source:special,target:other,disposition:-1},
      ],ties:[],obligations:[],
    });
    expect(g.neighborKeys).toEqual([mapEntityKey(other)]);
    expect(g.attitudes.map(x=>x.id)).toEqual(['valid']);
  });
});
