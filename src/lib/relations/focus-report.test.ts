import {describe,expect,it} from 'vitest';
import {focusReportSlug,formatDiplomaticFocusReport} from './focus-report';
import type {RelationsEntityRef} from './domain';

const a:RelationsEntityRef={kind:'house',id:'a'};
const b:RelationsEntityRef={kind:'house',id:'b'};
const c:RelationsEntityRef={kind:'house',id:'c'};
const entities=[
  {...a,name:'Casa Ashkar',region:'Deserto'},
  {...b,name:'Casa Goldfin',region:'Dragon Coast'},
  {...c,name:'Casa Fewmerry',region:'Dragon Coast'},
];

describe('Teia de Relações — relatório privado do Narrador',()=>{
  it('preserves directions, neutral opinion and archived commitments without inventing links',()=>{
    const report=formatDiplomaticFocusReport({focus:a,entities,
      attitudes:[
        {source:a,target:b,disposition:2,reason:'Aliança ratificada em corte'},
        {source:b,target:a,disposition:0,reason:'Neutralidade oficial declarada'},
        {source:b,target:c,disposition:-3,reason:'Conflito alheio à Casa Ashkar'},
      ],
      ties:[
        {source:a,target:b,title:'Pacto de rotas',tieType:'trade_contract',
          status:'broken',terms:'Estradas livres',endDate:'1522-10-21'},
        {source:b,target:c,title:'Pacto alheio',tieType:'truce',status:'active'},
      ],
      obligations:[{debtor:b,creditor:a,title:'Navio devido',
        obligationType:'debt',status:'open',details:'Entregar um navio',
        dueDate:'1522-11-30'}],
    });
    expect(report).toContain('Casa Ashkar → Casa Goldfin: +2 (Aliado)');
    expect(report).toContain('Casa Goldfin → Casa Ashkar: 0 (Neutro)');
    expect(report).toContain('Ausência de registro NÃO significa neutralidade');
    expect(report).toContain('Pacto de rotas · Contrato comercial · Rompido');
    expect(report).toContain('Navio devido · Dívida · Em aberto');
    expect(report).toContain('Prazo: 1522-11-30 (Harptos)');
    expect(report).not.toContain('Pacto alheio');
    expect(report).not.toContain('Conflito alheio');
    expect(report).toContain('DISPOSIÇÕES POLÍTICAS (2)');
  });
  it('reports empty categories explicitly and rejects a missing focus',()=>{
    const report=formatDiplomaticFocusReport({focus:a,entities,
      attitudes:[],ties:[],obligations:[]});
    expect(report).toContain('Nenhuma disposição registrada.');
    expect(report).toContain('Nenhum pacto registrado.');
    expect(report).toContain('Nenhuma obrigação registrada.');
    expect(()=>formatDiplomaticFocusReport({focus:{kind:'npc',id:'absent'},
      entities,attitudes:[],ties:[],obligations:[]}))
      .toThrow('focus_entity_unavailable');
  });
  it('produces a safe filename slug from Portuguese noble house names',()=>{
    expect(focusReportSlug('Casa São José / Norte')).toBe('casa-sao-jose-norte');
    expect(focusReportSlug('💠')).toBe('entidade');
  });
});
