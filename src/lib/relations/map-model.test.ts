import {describe,expect,it} from 'vitest';
import {buildRelationFocusGraph,mapEntityKey,type RelationMapRef} from './map-model';

const ref=(id:string):RelationMapRef=>({kind:'house',id});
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
    const data={focus,entities:[house('ashkar'),...houses],attitudes:a,ties:[],obligations:[]};
    const first=buildRelationFocusGraph(data);
    expect(first.neighborKeys).toHaveLength(12);
    expect(first.attitudes).toHaveLength(12);
    expect(first.totalNeighbors).toBe(172);
    expect(first.hidden).toBe(160);
    expect(first.shownFrom).toBe(1);
    expect(first.shownTo).toBe(12);
    expect(first.neighborKeys[0]).toBe(mapEntityKey(ref('h0')));
    expect(first.neighborKeys[11]).toBe(mapEntityKey(ref('h11')));
    const second=buildRelationFocusGraph({...data,offset:12});
    expect(second.neighborKeys[0]).toBe(mapEntityKey(ref('h12')));
    expect(second.shownFrom).toBe(13);
    expect(second.shownTo).toBe(24);
    const final=buildRelationFocusGraph({...data,offset:168});
    expect(final.neighborKeys).toHaveLength(4);
    expect(final.hidden).toBe(168);
    expect(final.shownFrom).toBe(169);
    expect(final.shownTo).toBe(172);
    const bounded=buildRelationFocusGraph({...data,offset:100000});
    expect(bounded.neighborKeys).toEqual(final.neighborKeys);
  });
  it('preserva IDs com dois pontos e não representa auto-relações',()=>{
    const special:RelationMapRef={kind:'npc',id:'a:b'};
    const other:RelationMapRef={kind:'npc',id:'a'};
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
  it('projeta vassalagens documentais sem criar pacto nem disposição',()=>{
    const data={focus:mapEntityKey(ref('ashkar')),
      entities:[
        {...house('ashkar','Ashkar'),parentHouseId:'grandragon',hierarchyKind:'documented',
          hierarchyNote:'Vassalo documental da Casa Grandragon.'},
        house('grandragon','Grandragon'),
        {...house('dependent','Dependent'),parentHouseId:'ashkar',hierarchyKind:'historical'},
      ],attitudes:[],ties:[],obligations:[]};
    const ashkar=buildRelationFocusGraph(data);
    expect(ashkar.neighborKeys).toEqual(['house:dependent','house:grandragon']);
    expect(ashkar.vassalages.map(v=>[v.vassal.id,v.suzerain.id,v.hierarchyKind])).toEqual([
      ['ashkar','grandragon','documented'],['dependent','ashkar','historical'],
    ]);
    expect(ashkar.attitudes).toEqual([]);
    expect(ashkar.ties).toEqual([]);
    const senior=buildRelationFocusGraph({...data,focus:'house:grandragon'});
    expect(senior.vassalages.map(v=>v.vassal.id)).toEqual(['ashkar']);
    const off=buildRelationFocusGraph({...data,includeVassalage:false});
    expect(off.neighborKeys).toEqual([]);
  });
  it('paginação da hierarquia conserva todas as Casas e bloqueia ciclos e entidades faltantes',()=>{
    const rows=Array.from({length:42},(_,i)=>({...house('child-'+i,'Vassalo '+String(i).padStart(2,'0')),
      parentHouseId:'suzerain',hierarchyKind:'documented'}));
    const data={focus:'house:suzerain',entities:[house('suzerain','Suserano'),...rows],
      attitudes:[],ties:[],obligations:[]};
    const totals=[];
    for(let offset=0;offset<42;offset+=12){
      const page=buildRelationFocusGraph({...data,offset});
      expect(page.vassalages.every(v=>v.suzerain.id==='suzerain')).toBe(true);
      totals.push(...page.vassalages.map(v=>v.vassal.id));
    }
    expect(totals).toHaveLength(42);
    expect(new Set(totals).size).toBe(42);
    const invalid=buildRelationFocusGraph({
      ...data,entities:[house('suzerain','Suserano'),
        {...house('self'),parentHouseId:'self'},
        {...house('missing'),parentHouseId:'not-real'}],
      focus:'house:self',
    });
    expect(invalid.vassalages).toEqual([]);
  });

  it('mantém a antiga Marliir exclusivamente no histórico após transferência para Evenhand',()=>{
    const data={
      entities:[
        {...house('marliir','Marliir'),archived:true,hierarchyKind:'historical'},
        house('evenhand','Evenhand'),
        {...house('aunkspear','Aunkspear'),parentHouseId:'evenhand',
          formerParentHouseId:'marliir',hierarchyKind:'documented'},
      ],
      attitudes:[],ties:[],obligations:[],
    };
    const current=buildRelationFocusGraph({...data,focus:'house:evenhand'});
    expect(current.vassalages).toHaveLength(1);
    expect(current.vassalages[0]?.vassal.id).toBe('aunkspear');
    expect(current.vassalages[0]?.suzerain.id).toBe('evenhand');
    expect(current.vassalages[0]?.formerParentHouseId).toBe('marliir');
    const extinct=buildRelationFocusGraph({...data,focus:'house:marliir'});
    expect(extinct.neighborKeys).toEqual([]);
    expect(extinct.vassalages).toEqual([]);
  });

});
