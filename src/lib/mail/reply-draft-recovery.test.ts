import {afterEach,describe,expect,it} from 'vitest';
import {replyMutationKey,clearReplyMutationKey,rememberUploadedReply,recoveredUploadedReply,clearUploadedReply}
  from './reply-draft-recovery';

afterEach(()=>localStorage.clear());
describe('Resposta segura após falha ou recarregamento',()=>{
 it('reusa a mesma chave até confirmação e gera uma nova após sucesso',()=>{
  const k='chancelaria:resposta:narrador:missiva';
  const first=replyMutationKey(k);
  expect(first).toMatch(/^[0-9a-f-]{36}$/i);
  expect(replyMutationKey(k)).toBe(first);
  clearReplyMutationKey(k);
  expect(replyMutationKey(k)).not.toBe(first);
 });
 it('preserva o token de imagem privada ao recarregar após falha de envio',()=>{
  const k='chancelaria:resposta:narrador:missiva';
  const original='Resposta oficial';
  const image='[cormyr-image:private/'+('a'.repeat(64))+'/narrador/00000000-0000-4000-8000-000000000000.png|Mapa]';
  const rich=original+'\n\n'+image;
  rememberUploadedReply(k,original,rich);
  expect(recoveredUploadedReply(k,original)).toBe(rich);
  expect(recoveredUploadedReply(k,'Outra resposta')).toBeNull();
  clearUploadedReply(k);
  expect(recoveredUploadedReply(k,original)).toBeNull();
 });
 it('não conserva tokens quando não houve imagem nova anexada',()=>{
  const k='chancelaria:resposta:player:missiva';
  rememberUploadedReply(k,'Original','Original');
  expect(recoveredUploadedReply(k,'Original')).toBeNull();
 });
});
