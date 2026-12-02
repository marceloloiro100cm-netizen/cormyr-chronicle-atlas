import {describe,expect,it} from 'vitest';
import {auditVassalageTies,reconcileFocusVassalage,type VassalageHouse,type VassalageTie} from './vassalage-sources';

const houses:VassalageHouse[]=[
  {id:'phelles',name:'Phelles',parentHouseId:null,hierarchyKind:'crown'},
  {id:'vaylan',name:'Vaylan',parentHouseId:'phelles',hierarchyKind:'regional'},
  {id:'arcantlet',name:'Arcantlet',parentHouseId:'vaylan',formerParentHouseId:'drauthglas',hierarchyKind:'documented'},
  {id:'drauthglas',name:'Drauthglas',parentHouseId:'vaylan',hierarchyKind:'documented'},
  {id:'tathcrown',name:'Tathcrown',parentHouseId:'vaylan',hierarchyKind:'documented'},
  {id:'velho',name:'Velho',parentHouseId:'vaylan',hierarchyKind:'historical'},
  {id:'marliir',name:'Marliir',extinct:true,hierarchyKind:'regional'},
];
const tie=(id:string,a:string,b:string,status='active'):VassalageTie=>({id,
  source:{kind:'house',id:a},target:{kind:'house',id:b},tieType:'vassalage',status,title:id});

describe('vassalagem: acervo como fonte única',()=>{
  it('sem fichas consultadas, mostra o acervo sem presumir divergência',()=>{
    const r=reconcileFocusVassalage({focusId:'vaylan',houses,sheetVassals:null,sheetSuzerains:null,ties:[]});
    expect(r.suzerain?.suzerainId).toBe('phelles');
    expect(r.vassals.map(v=>v.vassalId)).toEqual(['arcantlet','drauthglas','tathcrown']);
    expect(r.vassals.every(v=>v.sheet==='nao_consultada')).toBe(true);
    expect(r.divergences).toBe(0);
  });
  it('vínculo histórico não conta como vassalagem atual',()=>{
    const r=reconcileFocusVassalage({focusId:'velho',houses,sheetVassals:null,sheetSuzerains:null,ties:[]});
    expect(r.suzerain).toBeNull();
  });
  it('confere, ausente e proposta na ficha do suserano',()=>{
    const r=reconcileFocusVassalage({focusId:'vaylan',houses,sheetSuzerains:null,ties:[],sheetVassals:[
      {id:'v1',name:'Arcantlet',status:'approved',loyalty:'loyal',linkedHouseId:'arcantlet'},
      {id:'v2',name:'Tathcrown',status:'proposed',loyalty:null,linkedHouseId:'tathcrown'},
      {id:'v3',name:'Cavaleiro sem Casa',status:'approved',loyalty:null,linkedHouseId:null},
    ]});
    const by=Object.fromEntries(r.vassals.map(v=>[v.vassalId,v.sheet]));
    expect(by).toEqual({arcantlet:'confere',drauthglas:'ausente',tathcrown:'proposta'});
    expect(r.vassals.find(v=>v.vassalId==='arcantlet')?.loyalty).toBe('loyal');
    expect(r.minorVassals.map(v=>v.name)).toEqual(['Cavaleiro sem Casa']);
    expect(r.divergences).toBe(2);
  });
  it('ficha que aponta outro suserano é divergência, sem corrigir nada',()=>{
    const r=reconcileFocusVassalage({focusId:'drauthglas',houses,sheetVassals:[
      {id:'v1',name:'Arcantlet',status:'approved',loyalty:null,linkedHouseId:'arcantlet'},
    ],sheetSuzerains:[{ownerHouseId:'phelles',ownerName:'Phelles',status:'approved',loyalty:null}],ties:[]});
    expect(r.suzerain).toMatchObject({suzerainId:'vaylan',sheet:'ausente'});
    expect(r.outside.map(o=>[o.vassalId,o.suzerainId])).toEqual([['drauthglas','phelles'],['arcantlet','drauthglas']]);
    expect(r.outside[1]?.note).toContain('Arcantlet é vassala de Vaylan');
  });
  it('pactos antigos da Teia: confere com o acervo ou vira divergência',()=>{
    const ties=[tie('ok','vaylan','arcantlet'),tie('errado','phelles','arcantlet'),
      tie('encerrado','phelles','tathcrown','broken')];
    const r=reconcileFocusVassalage({focusId:'arcantlet',houses,sheetVassals:null,sheetSuzerains:null,ties});
    expect(r.suzerain?.teia).toBe('confere');
    expect(r.outside).toHaveLength(1);
    expect(r.outside[0]).toMatchObject({vassalId:'arcantlet',suzerainId:'phelles',teia:'diverge'});
    expect(auditVassalageTies(houses,ties).map(a=>[a.tie.id,a.matches])).toEqual([['ok',true],['errado',false]]);
  });
  it('Casa extinta não é suserana atual',()=>{
    const r=reconcileFocusVassalage({focusId:'x',houses:[...houses,
      {id:'x',name:'X',parentHouseId:'marliir',hierarchyKind:'documented'}],
      sheetVassals:null,sheetSuzerains:null,ties:[]});
    expect(r.suzerain).toBeNull();
  });
});
