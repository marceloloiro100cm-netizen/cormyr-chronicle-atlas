import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {ChancelariaReplyComposer,type ReplySubmitPayload} from '@/components/players/chancelaria/ChancelariaReplyComposer';
import {clearMailComposerDrafts} from '@/lib/mail/draft-cache';

afterEach(()=>{
 cleanup();
 clearMailComposerDrafts();
 localStorage.clear();
 sessionStorage.clear();
});

describe('Missivas: regressão de respostas de três Casas (dados sintéticos)',()=>{
 it.each(['Ashkar','Harcourt','Everlost'])('%s: resposta longa, anexo, recuperação, falha e reenvio único',async(house)=>{
  const draftKey='test:missivas:'+house;
  const text=('Relatório de teste da Casa '+house+'.\n').repeat(500);
  const onSubmit=vi.fn<(payload:ReplySubmitPayload)=>Promise<boolean>>()
   .mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const props={textareaId:'reply-'+house,draftKey,today:'1522-10-21',placeholder:'Responder…',
   admin:false,busy:false,note:'Teste isolado',onSubmit,actionEconomy:true};
  const first=render(<ChancelariaReplyComposer {...props}/>);
  fireEvent.change(screen.getByLabelText('Texto da resposta'),{target:{value:text}});
  fireEvent.click(screen.getByRole('button',{name:'Anexar imagem'}));
  const file=new File([new Uint8Array([137,80,78,71])],house+'.png',{type:'image/png'});
  fireEvent.change(screen.getByLabelText('Adicionar imagens'),{target:{files:[file]}});
  expect(screen.getByRole('button',{name:'1 imagem'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Expandir resposta'}));
  fireEvent.click(screen.getByRole('button',{name:'Ver carta'}));
  expect(screen.getByLabelText('Texto da resposta')).toHaveValue(text);
  fireEvent.click(screen.getByRole('button',{name:'Recolher resposta'}));
  fireEvent.click(screen.getByRole('button',{name:'Continuar resposta'}));
  expect(screen.getByLabelText('Texto da resposta')).toHaveValue(text);

  // Remonta o editor na mesma sessão; arquivos brutos ficam apenas em memória.
  first.unmount();
  render(<ChancelariaReplyComposer {...props}/>);
  expect(screen.getByLabelText('Texto da resposta')).toHaveValue(text);
  expect(screen.getByRole('button',{name:'1 imagem'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(screen.getByLabelText('Texto da resposta')).toHaveValue(text);
  expect(screen.getByRole('button',{name:'1 imagem'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalledTimes(2));
  for(const [payload] of onSubmit.mock.calls){
   expect(payload.text).toBe(text);
   expect(payload.images).toHaveLength(1);
   expect(payload.images[0]?.file.name).toBe(house+'.png');
   expect(payload.actionPriority).toBe('alta');
   expect(payload.draft).toBe(false);
  }
  await waitFor(()=>expect(screen.getByLabelText('Texto da resposta')).toHaveValue(''));
  expect(screen.getByRole('button',{name:'Anexar imagem'})).toBeInTheDocument();
  expect(localStorage.getItem(draftKey)).toBeNull();
 });

 it.each(['Ashkar','Harcourt','Everlost'])('%s: saldo indisponível bloqueia envio, mas não rascunho',async(house)=>{
  const onSubmit=vi.fn<(payload:ReplySubmitPayload)=>Promise<boolean>>(async()=>true);
  const props={textareaId:'balance-'+house,draftKey:'test:balance:'+house,today:'1522-10-21',
   placeholder:'Responder…',admin:false,busy:false,note:'Teste isolado',onSubmit,
   actionEconomy:true,sendBlocked:true,balanceKnown:true};
  render(<ChancelariaReplyComposer {...props}/>);
  const field=screen.getByLabelText('Texto da resposta');
  fireEvent.change(field,{target:{value:'Resposta de teste'}});
  expect(screen.getByRole('button',{name:'Enviar'})).toBeDisabled();
  fireEvent.keyDown(field,{key:'Enter',ctrlKey:true});
  expect(onSubmit).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:/Rascunho/i}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({draft:true,actionPriority:null});
 });

 it('mensagem entre Casas não recebe marcação de prioridade',async()=>{
  const onSubmit=vi.fn<(payload:ReplySubmitPayload)=>Promise<boolean>>(async()=>true);
  render(<ChancelariaReplyComposer textareaId="free-reply" draftKey="test:free" today="1522-10-21"
   placeholder="Responder…" admin={false} busy={false} note="Teste isolado"
   betweenHouses actionEconomy={false} onSubmit={onSubmit}/>);
  fireEvent.change(screen.getByLabelText('Texto da resposta'),{target:{value:'Mensagem entre Casas'}});
  fireEvent.click(screen.getByRole('button',{name:'Enviar'}));
  await waitFor(()=>expect(onSubmit).toHaveBeenCalledTimes(1));
  expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({draft:false,actionPriority:null});
 });
});
