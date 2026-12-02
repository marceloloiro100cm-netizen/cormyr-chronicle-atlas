import { describe, expect, it } from 'vitest';
import {hasDeliveredAnswer,relatedConversationLetters,groupReceivedLetters,isLetterRead,narratorThreadStage,nextLetterNumber,sentLetters,unreadReceivedCount,type LetterRow} from '@/lib/letters';

const row = (over: Partial<LetterRow>): LetterRow => ({
  id: crypto.randomUUID(),
  sender_user_id: 'narrador',
  sender_name: 'Mestre',
  recipient_house_id: 'erdenor',
  recipient_player_id: null,
  subject: 'Assunto',
  content: 'Conteúdo',
  created_at: '2026-10-01T00:00:00Z',
  sync_state: 'pending',
  last_synced_at: null,
  letter_number: 1,
  letter_kind: 'geral',
  ...over,
});

describe('groupReceivedLetters', () => {
  it('agrupa por número, do mais recente para o mais antigo', () => {
    const letters = [row({ letter_number: 1 }), row({ letter_number: 2 }), row({ letter_number: 1 })];
    const groups = groupReceivedLetters(letters, 'jogador');
    expect(groups.map((g) => g.number)).toEqual([2, 1]);
    expect(groups[1]?.letters).toHaveLength(2);
  });

  it('exclui as missivas escritas pelo próprio usuário', () => {
    const letters = [row({ sender_user_id: 'jogador', letter_number: null }), row({ letter_number: 1 })];
    const groups = groupReceivedLetters(letters, 'jogador');
    expect(groups).toHaveLength(1);
    expect(groups[0]?.letters).toHaveLength(1);
  });

  it('mantém missivas sem número em grupo próprio', () => {
    const groups = groupReceivedLetters([row({ letter_number: null })], 'jogador');
    expect(groups[0]?.number).toBeNull();
  });
});

describe('sentLetters', () => {
  it('retorna só as missivas do usuário, mais recentes primeiro', () => {
    const letters = [
      row({ sender_user_id: 'jogador', created_at: '2026-10-01T00:00:00Z' }),
      row({ sender_user_id: 'jogador', created_at: '2026-10-03T00:00:00Z' }),
      row({}),
    ];
    const mine = sentLetters(letters, 'jogador');
    expect(mine).toHaveLength(2);
    expect(mine[0]?.created_at).toBe('2026-10-03T00:00:00Z');
  });
});

describe('nextLetterNumber', () => {
  it('é um a mais que o maior número existente', () => {
    expect(nextLetterNumber([row({ letter_number: 1 }), row({ letter_number: 3 })])).toBe(4);
  });

  it('começa em 1 quando não há missivas numeradas', () => {
    expect(nextLetterNumber([row({ letter_number: null })])).toBe(1);
    expect(nextLetterNumber([])).toBe(1);
  });
});

describe('leitura com respostas novas',()=>{
  const receipt={letter_id:'a',user_id:'jogador',read_at:'2026-10-20T10:00:00Z'};
  it('missiva lida sem respostas continua lida',()=>{expect(isLetterRead('a',receipt,[])).toBe(true);});
  it('resposta mais nova que a leitura torna a missiva não lida',()=>{expect(isLetterRead('a',receipt,[{letter_id:'a',created_at:'2026-10-21T09:00:00Z'}])).toBe(false);});
  it('leitura depois da resposta mantém a missiva lida',()=>{expect(isLetterRead('a',receipt,[{letter_id:'a',created_at:'2026-10-19T09:00:00Z'}])).toBe(true);});
  it('sem registro de leitura, a missiva é não lida',()=>{expect(isLetterRead('a',undefined,[])).toBe(false);});
});

describe('contador de missivas não lidas',()=>{
  it('conta as missivas recebidas sem leitura registrada',()=>{
    expect(unreadReceivedCount([row({id:'a'}),row({id:'b',letter_number:2})],[],[],'jogador')).toBe(2);
  });
  it('não conta missivas escritas pelo próprio usuário',()=>{
    expect(unreadReceivedCount([row({id:'a',sender_user_id:'jogador'}),row({id:'b'})],[],[],'jogador')).toBe(1);
  });
  it('ignora excluídas, rascunhos e programadas',()=>{
    const letters=[row({id:'a',deleted_at:'2026-10-22T10:00:00Z'}),row({id:'b',publication_state:'draft'}),row({id:'c',publication_state:'scheduled'}),row({id:'d',publication_state:'delivered'})];
    expect(unreadReceivedCount(letters,[],[],'jogador')).toBe(1);
  });
  it('deixa de contar a missiva marcada como lida',()=>{
    const letters=[row({id:'a',publication_state:'delivered'})];
    const receipts=[{letter_id:'a',user_id:'jogador',read_at:'2026-10-20T10:00:00Z'}];
    expect(unreadReceivedCount(letters,[],receipts,'jogador')).toBe(0);
  });
  it('volta a contar quando chega resposta mais nova que a leitura',()=>{
    const letters=[row({id:'a',publication_state:'delivered'})];
    const receipts=[{letter_id:'a',user_id:'jogador',read_at:'2026-10-20T10:00:00Z'}];
    expect(unreadReceivedCount(letters,[{letter_id:'a',created_at:'2026-10-21T09:00:00Z'}],receipts,'jogador')).toBe(1);
    expect(unreadReceivedCount(letters,[{letter_id:'a',created_at:'2026-10-19T09:00:00Z'}],receipts,'jogador')).toBe(0);
  });
  it('usa o registro de leitura do narrador para as missivas que ele recebeu',()=>{
    const letters=[row({id:'a',sender_user_id:'jogador',publication_state:'delivered'}),row({id:'b',sender_user_id:'jogador',publication_state:'delivered'})];
    const receipts=[{letter_id:'a',user_id:'jogador',read_at:'2026-10-20T10:00:00Z'},{letter_id:'b',user_id:'narrador',read_at:'2026-10-20T10:00:00Z'}];
    expect(unreadReceivedCount(letters,[],receipts,'narrador')).toBe(1);
  });
});

describe('regressões de entrega e caixas',()=>{
 const letter=row({id:'thread',sender_user_id:'author',publication_state:'delivered'});
 const reply={letter_id:letter.id,author_user_id:'recipient',publication_state:'delivered',created_at:'2026-10-28T12:00:00Z'};
 it('não considera rascunho, resposta futura ou do próprio autor como resposta recebida',()=>{
  for(const r of [{...reply,publication_state:'draft'},{...reply,publication_state:'scheduled'},{...reply,author_user_id:'author'}])expect(hasDeliveredAnswer(letter,[r])).toBe(false);
  expect(hasDeliveredAnswer(letter,[reply])).toBe(true);
 });
 it('conta resposta recebida numa missiva enviada pelo usuário',()=>{
  expect(unreadReceivedCount([letter],[reply],[],'author')).toBe(1);
  expect(unreadReceivedCount([letter],[{...reply,publication_state:'scheduled'}],[],'author')).toBe(0);
 });
 it('ignora atividade própria e futura após leitura',()=>{
  const receipt={letter_id:letter.id,user_id:'author',read_at:'2026-10-28T11:00:00Z'};
  expect(isLetterRead(letter.id,receipt,[{...reply,author_user_id:'author'},{...reply,publication_state:'scheduled'}])).toBe(true);
  expect(isLetterRead(letter.id,receipt,[reply])).toBe(false);
 });
});

describe('lote 3: caixa de entrada e turnos do Narrador',()=>{
 const narrator='narrador';
 const gmLetter=row({id:'gm-letter',sender_user_id:narrator,recipient_house_id:'ashkar',publication_state:'delivered',delivered_at:'2026-10-24T10:00:00Z'});
 const houseReply={id:'answer',letter_id:'gm-letter',author_user_id:'ashkar-user',publication_state:'delivered',created_at:'2026-10-24T12:00:00Z'};
 it('conta apenas correspondências pessoais e respostas recebidas pelo Narrador',()=>{
  const peer=row({id:'peer',sender_user_id:'ashkar-user',recipient_house_id:'grantass',publication_state:'delivered'});
  const toNarrator=row({id:'to-gm',sender_user_id:'ashkar-user',recipient_house_id:null,recipient_player_id:null,publication_state:'delivered'});
  expect(unreadReceivedCount([gmLetter,peer,toNarrator],[houseReply],[],narrator,true)).toBe(2);
  expect(unreadReceivedCount([gmLetter,peer,toNarrator],[{...houseReply,publication_state:'scheduled'}],[],narrator,true)).toBe(1);
  expect(unreadReceivedCount([gmLetter,peer,toNarrator],[{...houseReply,publication_state:'draft'}],[],narrator,true)).toBe(1);
 });
 it('notifica o Narrador com uma cópia virtual das cartas entre casas',()=>{
  const mediated=row({id:'mediation-house-mail',sender_user_id:'harcourt-user',sender_player_id:'harcourt-player',recipient_house_id:'everlost',publication_state:'delivered'});
  const read=[{letter_id:mediated.id,user_id:narrator,read_at:'2026-11-02T19:00:00Z'}];
  expect(unreadReceivedCount([mediated],[],[],narrator,true)).toBe(1);
  expect(unreadReceivedCount([mediated],[],read,narrator,true)).toBe(0);
 });
 it('não conta como nova uma resposta do próprio Narrador nem uma já lida',()=>{
  const receipts=[{letter_id:'gm-letter',user_id:narrator,read_at:'2026-10-24T13:00:00Z'}];
  const self={...houseReply,author_user_id:narrator};
  expect(unreadReceivedCount([gmLetter],[self],[],narrator,true)).toBe(0);
  expect(unreadReceivedCount([gmLetter],[houseReply],receipts,narrator,true)).toBe(0);
  expect(unreadReceivedCount([gmLetter],[houseReply],[{...receipts[0]!,read_at:'2026-10-24T11:00:00Z'}],narrator,true)).toBe(1);
 });
 it('identifica se a próxima resposta cabe à Casa ou ao Narrador, ignorando rascunhos',()=>{
  expect(narratorThreadStage(gmLetter,[],narrator)).toBe('awaiting-house');
  expect(narratorThreadStage(gmLetter,[houseReply],narrator)).toBe('awaiting-narrator');
  expect(narratorThreadStage(gmLetter,[houseReply,{...houseReply,id:'draft',author_user_id:narrator,publication_state:'draft',created_at:'2026-10-25T10:00:00Z'}],narrator)).toBe('awaiting-narrator');
  expect(narratorThreadStage(gmLetter,[houseReply,{...houseReply,id:'return',author_user_id:narrator,created_at:'2026-10-25T10:00:00Z'}],narrator)).toBe('awaiting-house');
 });
 it('não atribui ao Narrador obrigação de responder conversa privada entre casas',()=>{
  const peer=row({id:'peer',sender_user_id:'house-a',recipient_house_id:'grantass',publication_state:'delivered'});
  expect(narratorThreadStage(peer,[{letter_id:'peer',author_user_id:'house-b',publication_state:'delivered',created_at:'2026-10-25T10:00:00Z'}],narrator)).toBeNull();
 });
});

describe('lote 5: privacidade de destinatários e respostas excluídas',()=>{
 it('não mistura duas cópias de um mesmo envio em lote no fio de respostas',()=>{
  const first=row({id:'first',batch_key:'same-send',conversation_id:'shared-legacy'});
  const second=row({id:'second',batch_key:'same-send',conversation_id:'shared-legacy'});
  expect(relatedConversationLetters(first,[first,second])).toEqual([]);
 });
 it('mantém cartas intencionalmente relacionadas quando não compartilham o lote',()=>{
  const first=row({id:'first',batch_key:'send-a',conversation_id:'shared-legacy'});
  const second=row({id:'second',batch_key:'send-b',conversation_id:'shared-legacy'});
  expect(relatedConversationLetters(first,[first,second])).toEqual([second]);
 });
 it('resposta excluída não muda status de leitura, resposta ou a próxima pessoa a responder',()=>{
  const letter=row({id:'letter',sender_user_id:'narrador',publication_state:'delivered',delivered_at:'2026-10-24T10:00:00Z'});
  const reply={letter_id:'letter',author_user_id:'player',publication_state:'delivered',delivered_at:'2026-10-25T10:00:00Z',deleted_at:'2026-10-26T10:00:00Z'};
  expect(hasDeliveredAnswer(letter,[reply])).toBe(false);
  expect(narratorThreadStage(letter,[reply],'narrador')).toBe('awaiting-house');
  expect(unreadReceivedCount([letter],[reply],[],'narrador',true)).toBe(0);
 });
});
