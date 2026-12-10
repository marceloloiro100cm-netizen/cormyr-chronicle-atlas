import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor,within} from '@testing-library/react';
import {ChancelariaReplyComposer,type ReplySubmitPayload} from '@/components/players/chancelaria/ChancelariaReplyComposer';
import {formatConversationForAI} from '@/components/players/chancelaria/copy-thread';
import {buildConversations,queueMembers,type Conversation,type MailRow} from '@/components/players/chancelaria/chancelaria-model';

afterEach(()=>{cleanup();localStorage.clear();sessionStorage.clear();});

describe('ChancelariaReplyComposer: data da désdia, imagens e semana',()=>{
 it('permite escolher dia 24 dentro da 3ª désdia de Marpenoth e anexar imagem ao responder',async()=>{
  const onSubmit=vi.fn<(payload:ReplySubmitPayload)=>Promise<boolean>>(async()=>true);
  render(<ChancelariaReplyComposer
   textareaId="test-reply"
   placeholder="Responder como Narrador…"
   draftKey="test:reply:1"
   today="1522-10-21"
   admin={true}
   busy={false}
   defaultDeliveryWeek={3}
   recentSigs={['Conselho de Suzail']}
   note="Chega na Semana 3"
   onSubmit={onSubmit}
  />);

  // Abre seletor rápido da désdia (dias 21 a 30) e escolhe o dia 24.
  fireEvent.click(screen.getByRole('button',{name:/21 de Marpenoth/i}));
  const picker=within(screen.getByRole('group',{name:'Data da resposta'}));
  expect(picker.getByRole('button',{name:/21 de Marpenoth · 1522 CV/i})).toBeInTheDocument();
  expect(picker.getByRole('button',{name:/30 de Marpenoth · 1522 CV/i})).toBeInTheDocument();
  fireEvent.click(picker.getByRole('button',{name:/24 de Marpenoth · 1522 CV/i}));
  expect(picker.getByRole('button',{name:/24 de Marpenoth · 1522 CV/i})).toHaveAttribute('aria-pressed','true');

  // Abre o seletor de imagens e anexa uma imagem válida.
  fireEvent.click(screen.getByRole('button',{name:/Anexar imagem/i}));
  const file=new File([new Uint8Array([137,80,78,71])],'mapa.png',{type:'image/png'});
  fireEvent.change(screen.getByLabelText('Adicionar imagens'),{target:{files:[file]}});
  expect(screen.getByRole('button',{name:/1 imagem/i})).toBeInTheDocument();

  // Define semana de entrega opcional (Narrador), assinatura e texto.
  fireEvent.change(screen.getByLabelText('Semana de entrega da resposta'),{target:{value:'4'}});
  fireEvent.change(screen.getByLabelText('Texto da resposta'),{target:{value:'Relatório do dia 24 com mapa anexo.'}});
  fireEvent.click(screen.getByRole('button',{name:'Conselho de Suzail'}));
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));

  await waitFor(()=>expect(onSubmit).toHaveBeenCalledTimes(1));
  const payload=onSubmit.mock.calls[0]![0]!;
  expect(payload.campaignDate).toBe('1522-10-24');
  expect(payload.deliveryWeek).toBe(4);
  expect(payload.signedBy).toBe('Conselho de Suzail');
  expect(payload.draft).toBe(false);
  expect(payload.images).toHaveLength(1);
  expect(payload.images[0]!.file.name).toBe('mapa.png');
  expect(payload.media).toEqual([]);
 });

 it('jogador vê os 10 dias da désdia e anexo de imagem, mas sem seletor de semana nem calendário fora da désdia',()=>{
  render(<ChancelariaReplyComposer
   textareaId="player-reply"
   placeholder="Escreva sua resposta…"
   draftKey="test:reply:2"
   today="1522-10-21"
   admin={false}
   busy={false}
   note="Rascunho automático"
   onSubmit={vi.fn(async()=>true)}
  />);

  expect(screen.queryByLabelText('Semana de entrega da resposta')).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:/21 de Marpenoth/i}));
  expect(screen.getByRole('button',{name:/22 de Marpenoth · 1522 CV/i})).toBeInTheDocument();
  expect(screen.queryByRole('button',{name:/Outro mês/i})).toBeNull();
  expect(screen.getByRole('button',{name:/Anexar imagem/i})).toBeInTheDocument();
 });

 it('exibe o botão Copiar Fio e formata toda a conversa de forma estruturada para IA',async()=>{
  const onCopyThread=vi.fn(async()=>true);
  render(<ChancelariaReplyComposer
   textareaId="copy-reply"
   placeholder="Responder…"
   draftKey="test:reply:3"
   today="1522-10-21"
   admin={true}
   busy={false}
   defaultDeliveryWeek={4}
   note="Nota"
   onCopyThread={onCopyThread}
   onSubmit={vi.fn(async()=>true)}
  />);

  fireEvent.click(screen.getByRole('button',{name:'Copiar Fio'}));
  await waitFor(()=>expect(onCopyThread).toHaveBeenCalledTimes(1));
  expect(screen.getByRole('button',{name:'Fio copiado!'})).toBeInTheDocument();

  const conv={
   id:'l1',
   kind:'narrador',
   kindLabel:'Do Narrador',
   lastAt:'2026-11-28T10:00:00Z',
   root:{
    id:'l1',sender_user_id:'gm',sender_name:'Narrador',origin_house_id:null,
    recipient_house_id:'ashkar',subject:'Acampamento no Deserto',
    content:'Relato inicial.\n\n[cormyr-image:private/gm/abc/0.png|Acampamento Ashkar no Deserto]',
    created_at:'2026-11-27T10:00:00Z',creation_week:2,delivery_week:2,
    publication_state:'delivered',deleted_at:null,campaign_date:'1522-10-21',
    court_member_id:'c1',military_unit_id:null,
   },
   items:[
    {
     id:'r1',author:'Marcelo Belem',at:'2026-11-27T12:00:00Z',
     content:'Direcionar os homens e mulheres aptos para a pedreira.',
     letter:{
      id:'r1',sender_user_id:'p1',sender_name:'Marcelo Belem',origin_house_id:'ashkar',
      recipient_house_id:null,subject:'Re: Acampamento no Deserto',
      content:'Direcionar os homens e mulheres aptos para a pedreira.',
      created_at:'2026-11-27T12:00:00Z',creation_week:2,delivery_week:2,
      publication_state:'delivered',deleted_at:null,campaign_date:'1522-10-22',
     },
     reply:null,
     mine:()=>false,
     isNewFor:()=>false,
    },
   ],
  } as unknown as Conversation;

  const formatted=formatConversationForAI({
   conversation:conv,
   houseName:(id)=>id==='ashkar'?'Ashkar':'Narrador',
   groupLabel:'Grupo 1 · Costa do Dragão',
   courtLabel:'Intendente Varek · Administrador',
   unitLabel:null,
  });

  expect(formatted).toContain('# Fio de Missivas — Acampamento no Deserto');
  expect(formatted).toContain('- **Total de mensagens:** 2');
  expect(formatted).toContain('- **Vínculos:** Corte: Intendente Varek · Administrador');
  expect(formatted).toContain('## Mensagem 1 (Missiva original)');
  expect(formatted).toContain('[Imagem anexa: Acampamento Ashkar no Deserto]');
  expect(formatted).not.toContain('private/gm/abc/0.png');
  expect(formatted).toContain('## Mensagem 2 (Resposta 1)');
  expect(formatted).toContain('- **Autor:** Marcelo Belem (Casa Ashkar)');
  expect(formatted).toContain('- **Data:** 22 de Marpenoth · 1522 CV');
  expect(formatted).toContain('Direcionar os homens e mulheres aptos para a pedreira.');
 });

 it('marcar como lida não encerra resposta/mediação; Sem ação retira das pendências sem excluir de Todas',()=>{
  const toNarrator={
   id:'a'.repeat(64),source:'firebase-cloud',sender_user_id:'p1',sender_name:'Ashkar',
   origin_house_id:'ashkar',recipient_house_id:null,subject:'Pedido ao Narrador',
   content:'Texto',created_at:'2026-11-27T10:00:00Z',delivered_at:'2026-11-27T10:00:00Z',
   creation_week:3,delivery_week:3,publication_state:'delivered',deleted_at:null,
  } as unknown as MailRow;
  const mediation={
   id:'b'.repeat(64),source:'firebase-cloud',sender_user_id:'p2',sender_name:'Grantass',
   origin_house_id:'grantass',recipient_house_id:'ashkar',subject:'Aceite de convite',
   content:'Texto',created_at:'2026-11-27T11:00:00Z',delivered_at:'2026-11-27T11:00:00Z',
   creation_week:3,delivery_week:3,publication_state:'delivered',deleted_at:null,
  } as unknown as MailRow;
  const convs=buildConversations([toNarrator,mediation],[]);
  const unreadCtx={uid:'gm-uid',admin:true,receipts:[],openRound:3,editHouses:new Set<string>()};
  expect(queueMembers('attention',convs,unreadCtx)).toHaveLength(2);
  expect(queueMembers('yourturn',convs,unreadCtx).map(c=>c.root.id)).toEqual([toNarrator.id]);
  expect(queueMembers('mediation',convs,unreadCtx).map(c=>c.root.id)).toEqual([mediation.id]);

  // Ler não é responder, mediar ou arquivar. As duas continuam exigindo
  // atenção do Narrador até "Sem ação" ou uma resolução explícita.
  const readCtx={...unreadCtx,receipts:[
   {letter_id:toNarrator.id,user_id:'gm-uid',read_at:'2026-11-28T12:00:00Z'},
   {letter_id:mediation.id,user_id:'gm-uid',read_at:'2026-11-28T12:00:00Z'},
  ]};
  expect(queueMembers('attention',convs,readCtx).map(c=>c.root.id))
   .toEqual([toNarrator.id,mediation.id]);
  expect(queueMembers('yourturn',convs,readCtx).map(c=>c.root.id)).toEqual([toNarrator.id]);
  expect(queueMembers('mediation',convs,readCtx).map(c=>c.root.id)).toEqual([mediation.id]);

  const noActionCtx={...readCtx,receipts:readCtx.receipts.map(r=>({
    ...r,no_action_at:'2026-11-28T13:00:00Z',
  }))};
  expect(queueMembers('attention',convs,noActionCtx)).toHaveLength(0);
  expect(queueMembers('yourturn',convs,noActionCtx)).toHaveLength(0);
  expect(queueMembers('mediation',convs,noActionCtx)).toHaveLength(0);
  expect(queueMembers('all',convs,noActionCtx)).toHaveLength(2);
 });

 it('envia a semana padrão exibida mesmo quando o Narrador deixa Entrega vazio',async()=>{
  const onSubmit=vi.fn<(payload:ReplySubmitPayload)=>Promise<boolean>>(async()=>true);
  render(<ChancelariaReplyComposer textareaId="week-default" placeholder="Responder…"
   draftKey="test:reply:default-week" today="1522-10-21"
   admin={true} busy={false} defaultDeliveryWeek={4}
   note="Chega na Semana 4" onSubmit={onSubmit}/>);
  fireEvent.change(screen.getByLabelText('Texto da resposta'),{target:{value:'Resposta oficial'}});
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(onSubmit.mock.calls[0]![0]?.deliveryWeek).toBe(4);
 });

 it('restaura texto, assinatura e semana quando reabre o rascunho',()=>{
  const props={textareaId:'resumo-recuperado',draftKey:'test:reply:metadata',today:'1522-10-21',
   placeholder:'Responder…',admin:true,busy:false,note:'Mensagem',onSubmit:vi.fn(async()=>true)};
  render(<ChancelariaReplyComposer {...props}/>);
  fireEvent.change(screen.getByLabelText('Texto da resposta'),{target:{value:'Texto preservado'}});
  fireEvent.change(screen.getByLabelText('Assinado por (NPC ou cargo)'),{target:{value:'Intendente do Porto'}});
  fireEvent.change(screen.getByLabelText('Semana de entrega da resposta'),{target:{value:'4'}});
  cleanup();
  render(<ChancelariaReplyComposer {...props}/>);
  expect(screen.getByLabelText('Texto da resposta')).toHaveValue('Texto preservado');
  expect(screen.getByLabelText('Assinado por (NPC ou cargo)')).toHaveValue('Intendente do Porto');
  expect(screen.getByLabelText('Semana de entrega da resposta')).toHaveValue(4);
 });
 it('não envia duas respostas quando Enviar recebe dois cliques antes da confirmação',async()=>{
  let finish:((ok:boolean)=>void)|undefined;
  const onSubmit=vi.fn(()=>new Promise<boolean>(resolve=>{finish=resolve;}));
  render(<ChancelariaReplyComposer textareaId="double-reply" draftKey="test:reply:double"
   placeholder="Responder…" today="1522-10-21" admin={true} busy={false}
   defaultDeliveryWeek={3} note="Resposta" onSubmit={onSubmit}/>);
  fireEvent.change(screen.getByLabelText('Texto da resposta'),{target:{value:'Mensagem única'}});
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));
  expect(onSubmit).toHaveBeenCalledTimes(1);
  finish?.(true);
  await waitFor(()=>expect(screen.getByLabelText('Texto da resposta')).toHaveValue(''));
 });
 it('atualiza dinamicamente o aviso inferior de semana de entrega ao alterar o campo Entrega',()=>{
  render(<ChancelariaReplyComposer
   textareaId="dyn-note-reply"
   placeholder="Responder…"
   draftKey="test:reply:dyn-note"
   today="1522-10-21"
   admin={true}
   busy={false}
   defaultDeliveryWeek={4}
   note={(w)=>w&&w<=3?`Chega imediatamente na Semana ${w}.`:`Chega na Semana ${w} (próxima abertura).`}
   onSubmit={vi.fn(async()=>true)}
  />);

  expect(screen.getByText('Chega na Semana 4 (próxima abertura).')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Semana de entrega da resposta'),{target:{value:'3'}});
  expect(screen.getByText('Chega imediatamente na Semana 3.')).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Semana de entrega da resposta'),{target:{value:''}});
  expect(screen.getByText('Chega na Semana 4 (próxima abertura).')).toBeInTheDocument();
 });
});
