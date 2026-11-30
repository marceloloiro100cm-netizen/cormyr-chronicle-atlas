import {describe,expect,it} from 'vitest';
import {buildDiplomaticDeadlineAgenda,harptosOrdinal} from './deadline-model';

describe('Teia de Relações — prazos no calendário de Harptos',()=>{
  it('orders ordinary months, festivals, leap day, and next year correctly',()=>{
    const diff=(a:string,b:string)=>harptosOrdinal(b)!-harptosOrdinal(a)!;
    expect(diff('1522-01-30','1522-F-midwinter')).toBe(1);
    expect(diff('1522-F-midwinter','1522-02-01')).toBe(1);
    expect(diff('1522-04-30','1522-F-greengrass')).toBe(1);
    expect(diff('1522-07-30','1522-F-midsummer')).toBe(1);
    expect(diff('1522-F-midsummer','1522-08-01')).toBe(1);
    expect(diff('1524-F-midsummer','1524-F-shieldmeet')).toBe(1);
    expect(diff('1524-F-shieldmeet','1524-08-01')).toBe(1);
    expect(diff('1522-09-30','1522-F-highharvestide')).toBe(1);
    expect(diff('1522-11-30','1522-F-feast-moon')).toBe(1);
    expect(diff('1523-12-30','1524-01-01')).toBe(1);
    expect(diff('1524-12-30','1525-01-01')).toBe(1);
    expect(diff('1523-01-01','1524-01-01')).toBe(365);
    expect(diff('1524-01-01','1525-01-01')).toBe(366);
  });
  it('rejects invalid festivals and malformed dates',()=>{
    for(const day of ['1522-F-shieldmeet','1522-13-01','1522-02-31',
      '1522-00-20','0000-01-01','1522-F-unknown','2026-1-1']){
      expect(harptosOrdinal(day)).toBeNull();
    }
  });
  it('labels only unresolved or active commitments, without mutating input',()=>{
    const ties=[
      {id:'t1',title:'Pacto atrasado',status:'active',endDate:'1522-10-20'},
      {id:'t2',title:'Pacto em aberto',status:'active',endDate:'1522-10-21'},
      {id:'t3',title:'Rompido',status:'broken',endDate:'1522-10-18'},
      {id:'t4',title:'Sem prazo',status:'active',endDate:null},
    ];
    const obligations=[
      {id:'o1',title:'Favor próximo',status:'open',dueDate:'1522-10-30'},
      {id:'o2',title:'Promessa futura',status:'open',dueDate:'1522-12-01'},
      {id:'o3',title:'Já quitada',status:'fulfilled',dueDate:'1522-10-01'},
    ];
    const original=structuredClone({ties,obligations});
    const agenda=buildDiplomaticDeadlineAgenda({
      campaignDate:'1522-10-21',ties,obligations,
    });
    expect(agenda.map(x=>[x.id,x.state,x.daysRemaining])).toEqual([
      ['t1','overdue',-1],['t2','today',0],['o1','soon',9],['o2','future',41],
    ]);
    expect({ties,obligations}).toEqual(original);
  });
  it('fails closed on invalid official date or invalid active deadline',()=>{
    expect(()=>buildDiplomaticDeadlineAgenda({
      campaignDate:'1522-13-41',ties:[],obligations:[],
    })).toThrow('invalid_campaign_date');
    expect(()=>buildDiplomaticDeadlineAgenda({
      campaignDate:'1522-10-21',ties:[{id:'t',title:'Inválido',status:'active',
        endDate:'1522-F-shieldmeet'}],obligations:[],
    })).toThrow('invalid_registered_deadline');
  });
});
