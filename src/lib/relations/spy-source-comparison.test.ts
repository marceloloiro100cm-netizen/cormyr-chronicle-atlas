import {describe,expect,it} from 'vitest';
import {compareSpySignalSources} from './spy-source-comparison';

const current=(id:string,status:string)=>({
  id,role:'origin' as const,ownerHouseId:'house-a',targetHouseId:'house-b',
  missionKind:'house_recon',status,
});
const historical=(id:string,statusAtImport:string)=>({
  id,role:'origin' as const,ownerHouseId:'house-a',targetHouseId:'house-b',
  missionKind:'house_recon',statusAtImport,
});
describe('Teia — conciliação consultiva da Espionagem',()=>{
  it('compares only identical operation IDs and never interprets import as current state',()=>{
    const operational=[current('same','operating'),current('changed','completed'),
      current('new','planned')];
    const archive=[historical('same','operating'),
      historical('changed','traveling'),historical('historical','completed')];
    const input=structuredClone({operational,archive});
    const result=compareSpySignalSources({operational,archive});
    expect(result).toEqual({
      matched:[
        {id:'changed',statusAtImport:'traveling',operationalStatus:'completed',changed:true},
        {id:'same',statusAtImport:'operating',operationalStatus:'operating',changed:false},
      ],
      archivedOnly:1,operationalOnly:1,
      changedCount:1,unchangedCount:1,totalHistorical:3,totalOperational:3,
    });
    expect({operational,archive}).toEqual(input);
  });
  it('handles empty collections without inventing current or historical evidence',()=>{
    expect(compareSpySignalSources({operational:[],archive:[]})).toEqual({
      matched:[],archivedOnly:0,operationalOnly:0,
      changedCount:0,unchangedCount:0,totalHistorical:0,totalOperational:0,
    });
  });
  it('rejects same ID with mismatching owners, targets, roles or mission kinds',()=>{
    const base=current('op-1','completed'),old=historical('op-1','operating');
    const mismatches=[
      {...base,ownerHouseId:'forged-house'},
      {...base,targetHouseId:'other-target'},
      {...base,role:'target' as const},
      {...base,missionKind:'other_mission'},
    ];
    for(const changed of mismatches){
      expect(()=>compareSpySignalSources({
        archive:[old],operational:[changed],
      })).toThrow('spy_source_identity_conflict');
    }
  });
  it('rejects malformed and duplicate records rather than silently overwriting one',()=>{
    expect(()=>compareSpySignalSources({
      operational:[current('duplicate','operating'),current('duplicate','completed')],
      archive:[],
    })).toThrow('spy_source_duplicate');
    expect(()=>compareSpySignalSources({
      archive:[historical('duplicate','traveling'),historical('duplicate','operating')],
      operational:[],
    })).toThrow('spy_source_duplicate');
    expect(()=>compareSpySignalSources({
      operational:[{...current('x','operating'),ownerHouseId:''}],
      archive:[],
    })).toThrow('spy_source_comparison_invalid');
  });
});
