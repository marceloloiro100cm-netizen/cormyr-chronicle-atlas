import {afterEach,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {ChancelariaReplyComposer} from '@/components/players/chancelaria/ChancelariaReplyComposer';
import {MailDownloadMenu} from '@/components/players/chancelaria/MailDownloadMenu';
import {weeklyOutbox} from '@/components/players/chancelaria/weekly-outbox';
import {ResourceSummary,ResourceSnapshotBar,ResourceChart} from '@/components/house/resource-summary';
import {newHouseState} from '@/lib/house/types';
import {SUPPORTED_LOCALES} from '@/lib/i18n/locale';
import {dictionaryKeys,translate} from '@/lib/i18n/translate';

afterEach(cleanup);

it('conta uma entrega apenas na semana em que chegou e mantém rascunhos separados',()=>{
 const sent={sender_user_id:'eu',creation_week:3,delivery_week:4,publication_state:'delivered'};
 const letters=[sent,{...sent,publication_state:'draft'},{...sent,publication_state:'scheduled'},
  {...sent,deleted_at:'2026-01-01'},{...sent,sender_user_id:'outro'}];
 expect(weeklyOutbox(letters,'eu',3)).toEqual({sent:0,drafts:1});
 expect(weeklyOutbox(letters,'eu',4)).toEqual({sent:1,drafts:0});
 expect(weeklyOutbox(letters,'eu',null)).toEqual({sent:0,drafts:0});
});

it('distingue diplomacia, reserva, saldo esgotado e falha de consulta',()=>{
 const props={textareaId:'reply',draftKey:'review',today:'1522-10-21',placeholder:'Resposta',
  admin:false,busy:false,note:'',onSubmit:async()=>true};
 const {rerender}=render(<ChancelariaReplyComposer {...props}/>);
 expect(screen.queryByText(/Entre Casas/)).toBeNull();
 rerender(<ChancelariaReplyComposer {...props} betweenHouses/>);
 expect(screen.getByText(/Entre Casas · 0 ações/)).toBeInTheDocument();
 rerender(<ChancelariaReplyComposer {...props} actionEconomy actionCost={0}/>);
 expect(screen.getByText(/ação já reservada/)).toBeInTheDocument();
 rerender(<ChancelariaReplyComposer {...props} actionEconomy sendBlocked/>);
 expect(screen.getByText(/Sem ações disponíveis/)).toBeInTheDocument();
 rerender(<ChancelariaReplyComposer {...props} actionEconomy sendBlocked balanceKnown={false}/>);
 expect(screen.getByText(/Saldo indisponível/)).toBeInTheDocument();
 expect(screen.queryByText(/Sem ações disponíveis/)).toBeNull();
});

it('oferece os dois formatos de download e mantém as ações',()=>{
 const download=vi.fn();
 render(<MailDownloadMenu busy={false} title="Acervo" onDownload={download}/>);
 for(const format of ['pdf','md']){
  fireEvent.click(screen.getByRole('button',{name:'Baixar missivas'}));
  expect(screen.queryByText(/\bIA\b/)).toBeNull();
  fireEvent.click(screen.getByRole('menuitem',{name:new RegExp('^'+format,'i')}));
  expect(download).toHaveBeenLastCalledWith(format);
 }
});

it('não apresenta o total de um vassalo como saldo se faltam os dados',()=>{
 const {container}=render(<ResourceSnapshotBar total={{defense:38}}/>);
 expect(container.querySelector('summary')).toHaveTextContent('Disponível —');
 expect(container.querySelector('dd')).toHaveTextContent('—');
});

it('expõe o déficit nos saldos e nos detalhes do gráfico sem alterar a ficha',()=>{
 const state=newHouseState('teste');
 state.base.defense=10;
 state.holdings.push({id:'a',itemId:'castle',name:'Castelo',domainId:'d',costs:[{resource:'defense',amount:14,mode:'allocation'}],effects:[],ruleVersion:'1',source:'Livro',status:'active'});
 const before=JSON.stringify(state);
 const {container,rerender}=render(<ResourceSummary state={state}/>);
 expect(container.querySelector('summary[data-deficit=true]')).toHaveTextContent('Déficit 4');
 rerender(<ResourceChart state={state}/>);
 expect(container.querySelector('[data-deficit=true] dd')).toHaveTextContent('4');
 expect(JSON.stringify(state)).toBe(before);
});

it('mantém os parâmetros das legendas nos quatro idiomas',()=>{
 const params=(v:string)=>v.match(/{{\w+}}/g)?.sort()??[];
 for(const key of dictionaryKeys('pt').filter(key=>key.startsWith('workspace.'))){
  for(const locale of SUPPORTED_LOCALES){
   expect(translate(locale,key),key).not.toBe(key);
   expect(params(translate(locale,key)),key).toEqual(params(translate('pt',key)));
  }
 }
});
