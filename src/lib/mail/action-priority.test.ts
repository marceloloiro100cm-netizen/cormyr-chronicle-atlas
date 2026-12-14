import {describe,expect,it} from 'vitest';
import {originalMailSend,originalMailReply,OriginalMailBridgeError} from './firebase-original-send';
import {actionEconomyEnabled,isActionPriority,ACTION_ECONOMY_FLAG,ACTION_PRIORITIES,ACTION_PRIORITY_CHOICES,ACTION_PRIORITY_LABELS,priorityLimits,needsActionPriority,countsAsPriority} from '../../server/firebase/mail-action-priority.mjs';
import {deliveryOptions} from '../../server/firebase/cloud-mail-delivery-core.mjs';
import {RUNTIME_APPROVALS} from '../firebase-workspace/runtime-approvals';

const dt='1522-01-01';
const send=(changes:Record<string,unknown>={})=>({
 p_action:'send_linked_mail',p_date:dt,p_args:{
  p_key:'valid_mail_123',p_origin:'house-a',p_targets:['h:house-b'],
  p_subject:'Mensagem',p_content:'Texto real',p_draft:false,
  p_court:null,p_unit:null,p_role:null,p_week:null,p_signed_by:null,
  ...changes,
 },
});
const reply=(changes:Record<string,unknown>={})=>({
 p_action:'reply_weekly_message',p_date:dt,p_args:{
  p_letter:'letter-1',p_reply:null,p_content:'Resposta real',p_key:'reply_key_123',
  p_draft:false,p_signed_by:null,
  ...changes,
 },
});

describe('economia de ações: regra e marcação',()=>{
 it('só o interruptor explícito liga a regra',()=>{
  expect(ACTION_ECONOMY_FLAG).toBe('missiveActionEconomyEnabled');
  expect(actionEconomyEnabled({[ACTION_ECONOMY_FLAG]:true})).toBe(true);
  expect(actionEconomyEnabled({})).toBe(false);
  expect(actionEconomyEnabled({[ACTION_ECONOMY_FLAG]:'true'})).toBe(false);
  expect(actionEconomyEnabled(null)).toBe(false);
  expect(actionEconomyEnabled([])).toBe(false);
 });

 it('mostra duas opções e preserva as três chaves legadas',()=>{
  expect([...ACTION_PRIORITY_CHOICES]).toEqual(['alta','ignorado']);
  expect(ACTION_PRIORITY_LABELS.alta).toBe('Prioridade');
  expect(ACTION_PRIORITY_LABELS.ignorado).toBe('Negligenciado');
  expect([...ACTION_PRIORITIES]).toEqual(['alta','baixa','ignorado']);
  for(const ok of ['alta','baixa','ignorado'])expect(isActionPriority(ok)).toBe(true);
  for(const bad of ['media',null,undefined,'',1,'ALTA'])expect(isActionPriority(bad)).toBe(false);
 });

 it('distingue os grupos e isenta diplomacia, Narrador e rascunhos',()=>{
  expect(priorityLimits({missivePriorityLimits:{'1':0,'2':4}})).toEqual({'1':0,'2':4});
  expect(priorityLimits({})).toEqual({'1':null,'2':null});
  expect(needsActionPriority(true,'jogador','narrator')).toBe(true);
  expect(needsActionPriority(true,'jogador','house')).toBe(false);
  expect(needsActionPriority(true,'narrador','house')).toBe(false);
  expect(needsActionPriority(true,'jogador','narrator',true)).toBe(false);
  expect(countsAsPriority('ignorado')).toBe(false);
 });

 it('o envio carrega a marcação quando ela existe e não muda o envio antigo',()=>{
  expect(originalMailSend(send({p_action_priority:'alta'}),dt)).toMatchObject({actionPriority:'alta'});
  expect(originalMailSend(send({p_action_priority:null}),dt)).not.toHaveProperty('actionPriority');
  expect(originalMailSend(send(),dt)).not.toHaveProperty('actionPriority');
  expect(() => originalMailSend(send({p_action_priority:'media'}),dt))
   .toThrow(OriginalMailBridgeError);
 });

 it('a resposta carrega a marcação e rejeita valor fora da lista',()=>{
  expect(originalMailReply(reply({p_action_priority:'baixa'}),dt)).toMatchObject({actionPriority:'baixa'});
  expect(originalMailReply(reply({p_action_priority:null}),dt)).not.toHaveProperty('actionPriority');
  expect(() => originalMailReply(reply({p_action_priority:'urgente'}),dt))
   .toThrow(OriginalMailBridgeError);
 });

 it('o servidor normaliza a marcação e recusa valor desconhecido',()=>{
  const deny=():never=>{throw new Error('denied');};
  expect(deliveryOptions({actionPriority:'ignorado'},deny)).toEqual({actionPriority:'ignorado'});
  expect(deliveryOptions({},deny)).toEqual({});
  expect(()=>deliveryOptions({actionPriority:'x'},deny)).toThrow();
 });

 it('o interruptor aparece entre as aprovações do Narrador',()=>{
  expect(RUNTIME_APPROVALS.map(([k])=>k)).toContain(ACTION_ECONOMY_FLAG);
 });
});
