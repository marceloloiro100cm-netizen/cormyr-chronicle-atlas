import {readFileSync} from 'node:fs';
import {describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,within} from '@testing-library/react';
import {HoldingsReadyEditor} from '@/components/house/holdings-ready-editor';
import {HouseAssetCatalog} from '@/components/house/asset-catalog';
import {CORE_CATALOG} from '@/lib/house/catalog';
import {balances} from '@/lib/house/engine';
import {applyHouseCreationOperation,requireHouseOperationPhase} from '@/lib/house/operation-core';
import {newHouseState,type Holding,type HouseState} from '@/lib/house/types';

const REASON='Casa nova com construções preexistentes.';
const narrator={admin:true,mayBuyAttributes:true,explanation:REASON};
const work=(id:string,itemId:string,name:string,extra:Partial<Holding>={}):Holding=>({
 id,itemId,name,domainId:'sede',category:'fortification',costs:[{resource:'defense',amount:10,mode:'allocation'}],
 effects:[],ruleVersion:'1',source:'test',status:'building',...extra});
function house():HouseState{
 const s=newHouseState('susfridun','Dragon Coast',100);
 return {...s,phase:'active',base:{...s.base,defense:50},
  domains:['sede:Sede','busca:Busca Rocha','nascente:Nascente Sul'].map(x=>{
   const [id='',name='']=x.split(':');return {id,name,terrain:'hills',features:[],notes:''};}),
  holdings:[work('torre','tower','Torre'),work('salao','hall','Salão'),
   work('anexo','pros-annex','Anexo',{parentId:'torre'})],
  projects:['torre','salao','anexo'].map(id=>({id,holdingId:id,name:id,start:100,duration:36,
   dice:[],status:'building' as const,modifier:0}))};
}
const run=(state:HouseState,items:unknown,ctx=narrator)=>
 applyHouseCreationOperation(state,'holdings_ready',{items},ctx).state;

describe('Posses preexistentes',()=>{
 it('conclui as obras, localiza cada uma e conserva custos e mês',()=>{
  const before=house(),copy=structuredClone(before);
  const after=run(before,[{id:'torre',domainId:'busca'},{id:'salao',domainId:'nascente'},
   {id:'anexo'}]);
  expect(after.holdings.map(h=>[h.id,h.status,h.domainId])).toEqual([
   ['torre','active','busca'],['salao','active','nascente'],['anexo','active','busca']]);
  expect(after.projects.every(p=>p.status==='completed')).toBe(true);
  expect(after.month).toBe(before.month);
  expect(balances(after).available).toEqual(balances(before).available);
  expect(before).toEqual(copy);
 });
 it('leva a melhoria junto da posse principal sem concluí-la',()=>{
  const after=run(house(),[{id:'torre',domainId:'busca'}]);
  expect(after.holdings[2]).toMatchObject({domainId:'busca',status:'building'});
  expect(after.holdings[1]).toMatchObject({domainId:'sede',status:'building'});
 });
 it('recusa jogador, motivo curto, posse ou domínio inexistente e melhoria sem a principal',()=>{
  const torre=[{id:'torre',domainId:'busca'}];
  expect(()=>run(house(),torre,{...narrator,admin:false})).toThrow(/Narrador/);
  expect(()=>run(house(),torre,{...narrator,explanation:'curto'})).toThrow(/Justifique/);
  expect(()=>run(house(),[{id:'x',domainId:'busca'}])).toThrow(/Posse não encontrada/);
  expect(()=>run(house(),[{id:'torre',domainId:'x'}])).toThrow(/Domínio/);
  expect(()=>run(house(),[...torre,...torre])).toThrow(/repetida/);
  expect(()=>run(house(),[{id:'anexo'}])).toThrow(/posse principal/);
  expect(()=>run(house(),[...torre,{id:'anexo',domainId:'nascente'}])).toThrow(/acompanha/);
  expect(()=>run(house(),[])).toThrow();
 });
 it('assentamentos seguem o suporte e a mudança respeita as regras do domínio',()=>{
  const base=house();
  const vila=run({...base,holdings:[...base.holdings,
   work('vila','pros-guild','Guilda',{category:'settlement',supportId:'salao',status:'active'})]},
   [{id:'salao',domainId:'nascente'}]);
  expect(vila.holdings[3]?.domainId).toBe('nascente');
  const castelo={...base,holdings:[...base.holdings,work('castelo','castle','Castelo',{domainId:'nascente',status:'active'})]};
  expect(()=>run(castelo,[{id:'salao',domainId:'nascente'}])).toThrow(/fortificação principal/);
  const arma={...base,holdings:[work('arma','ram','Aríete',{category:'equipment',supportId:'unidade',status:'active'})]};
  expect(()=>run(arma,[{id:'arma',domainId:'busca'}])).toThrow(/operadores/);
  const ligada={...base,holdings:[work('inn','pros-trading-inn','Estalagem',{category:'settlement',militaryUnitId:'u',status:'active'})]};
  expect(()=>run(ligada,[{id:'inn',domainId:'busca'}])).toThrow(/unidade vinculada/);
 });
 it('vale também para Casa em revisão',()=>{
  expect(()=>requireHouseOperationPhase({...house(),phase:'review'},'holdings_ready')).not.toThrow();
 });
 it('formulário envia as obras marcadas com o domínio escolhido',()=>{
  const onSave=vi.fn().mockResolvedValue(true);
  const state=house();
  render(<HoldingsReadyEditor state={state} busy={false} onSave={onSave}/>);
  expect(screen.queryByLabelText('Local de Anexo')).toBeNull();
  expect(screen.getByLabelText('Local de Torre')).toBeDisabled();
  const save=screen.getByRole('button',{name:'Registrar posses',hidden:true});
  expect(save).toBeDisabled();
  fireEvent.click(screen.getByRole('button',{name:'Marcar todas as obras',hidden:true}));
  fireEvent.change(screen.getByLabelText('Local de Torre'),{target:{value:'busca'}});
  fireEvent.change(screen.getByLabelText('Local de Salão'),{target:{value:'nascente'}});
  fireEvent.change(screen.getByLabelText('Motivo da decisão'),{target:{value:REASON}});
  fireEvent.click(save);
  expect(onSave).toHaveBeenCalledWith([{id:'torre',domainId:'busca'},{id:'salao',domainId:'nascente'},{id:'anexo'}],REASON);
 });
 it('o cartão pronto mostra a região e deixa de dizer que está em construção',()=>{
  const state=run(house(),[{id:'torre',domainId:'busca'}]);
  render(<HouseAssetCatalog section="fortifications" state={state} catalog={CORE_CATALOG}
   canEdit busy={false} onBuy={vi.fn()} onCondition={vi.fn()}/>);
  const card=screen.getByTestId('house-catalog-asset-tower');
  expect(within(card).getByText('Busca Rocha')).toBeInTheDocument();
  expect(within(card).queryByText(/em construção/i)).not.toBeInTheDocument();
 });
 it('o tema escuro da Casa devolve tinta escura aos cartões claros',()=>{
  const css=readFileSync('src/components/house/heraldic-themes.css','utf8');
  const dark=css.indexOf('.house-hub[data-heraldry] .house-content h5 {color: #f3e4ca}');
  const card=css.indexOf('.house-content .military-asset-card :is(h3, h4, h5) {color: #503e56}');
  expect(dark).toBeGreaterThan(-1);
  expect(card).toBeGreaterThan(dark);
 });
});
