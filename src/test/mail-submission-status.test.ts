import {describe,it,expect} from 'vitest';
import {mailSubmissionStatus} from '@/components/players/mail-compose';
const msg=(state:string,week:number|null=4,duplicate=false)=>mailSubmissionStatus({state,week,duplicate,ids:['a','b']});
describe('lote 6: confirmações de envio e agendamento',()=>{
 it('distingue rascunhos das mensagens programadas',()=>{
  expect(msg('draft')).toContain('Rascunho salvo para 2');
  expect(msg('draft')).not.toContain('programad');
 });
 it('distingue entrega na semana aberta de programação futura',()=>{
  expect(msg('delivered',3)).toBe('Missiva entregue · Semana 3 · 2 destinatários');
  expect(msg('scheduled',4)).toBe('Missiva programada · Semana 4 · 2 destinatários');
 });
 it('usa o singular e omite a semana se não estiver definida',()=>{
  expect(mailSubmissionStatus({state:'draft',week:null,duplicate:false,ids:['a']})).toBe('Rascunho salvo para 1 destinatário.');
  expect(msg('scheduled',null)).toBe('Missiva programada · 2 destinatários');
 });
 it('retentativas idempotentes não afirmam novo envio',()=>{
  expect(msg('delivered',3,true)).toContain('Nenhuma nova cópia foi enviada');
 });
});
