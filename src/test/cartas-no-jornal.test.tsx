import {describe,expect,it,vi} from 'vitest';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import type {EditorLetter} from '@/lib/newspaper/letters';
import {duplicateNewspaperBlock,letterToBlock,lettersInEditions,safeNewspaperBlocks,
  type NewspaperBlock,type NewspaperEdition} from '@/lib/newspaper/model';
import {parseClipboardBlocks,serializeBlocks} from '@/lib/newspaper/editing';
import {publicBlocks} from '@/lib/newspaper/firebase-public-newspaper.server';
import {NewspaperLettersDesk,WORKING_PLACEMENT} from '@/components/newspaper/NewspaperLettersDesk';

// Dados fictícios: nenhum conteúdo da campanha.
const ID='a'.repeat(64);
const letter=(over:Partial<EditorLetter>={}):EditorLetter=>({id:ID,characterName:'Mestra Ilvara',
  region:'Crownlands',text:'Os pães de Suzail subiram de preço outra vez, e ninguém explica por quê.',
  state:'pending',createdAt:'2026-12-01T10:00:00Z',reviewedAt:null,reviewNote:'',version:1,senderTag:'ab12',...over});

describe('Carta à Redação vira matéria editável',()=>{
  it('monta uma matéria com título, texto e a assinatura de quem escreveu',()=>{
    const b=letterToBlock(ID,{title:'  Pão caro  ',text:'Texto da carta.\r\nSegunda linha.',byline:' Mestra Ilvara '});
    expect(b).toMatchObject({type:'article',text:'Pão caro\n\nTexto da carta.\nSegunda linha.',
      byline:'Mestra Ilvara',letterId:ID,span:12});
    expect(letterToBlock(ID,{title:'',text:'Só o texto.',byline:''})).not.toHaveProperty('byline');
    expect(letterToBlock(ID,{title:'',text:'Só o texto.',byline:''}).text).toBe('Só o texto.');
    expect(letterToBlock('forjado',{title:'T',text:'X',byline:'Y'})).not.toHaveProperty('letterId');
  });
  it('o vínculo sobrevive ao salvar, mas não em cópias, colagens, imagens ou no leitor público',()=>{
    const b=letterToBlock(ID,{title:'T',text:'X',byline:'Y'});
    expect(safeNewspaperBlocks([b])[0]?.letterId).toBe(ID);
    expect(safeNewspaperBlocks([{...b,type:'image'}])[0]).not.toHaveProperty('letterId');
    expect(safeNewspaperBlocks([{...b,letterId:'x'}])[0]).not.toHaveProperty('letterId');
    expect(duplicateNewspaperBlock(b)).not.toHaveProperty('letterId');
    expect(parseClipboardBlocks(serializeBlocks([b]))?.[0]).not.toHaveProperty('letterId');
    const out=publicBlocks([b])[0]!;
    expect(out).not.toHaveProperty('letterId');
    expect(out['byline']).toBe('Y');
  });
  it('mostra onde cada carta foi parar, com a edição em andamento em primeiro lugar',()=>{
    const other='b'.repeat(64);
    const block=(id:string):NewspaperBlock=>({id:'blk-'+id.slice(0,4),type:'article',text:'x',span:6,height:190,letterId:id});
    const published={blocks:[block(ID),block(other)],state:'published',edition_no:4} as Pick<NewspaperEdition,'blocks'|'state'|'edition_no'>;
    const map=lettersInEditions({blocks:[block(ID)]},[published]);
    expect(map.get(ID)).toBe(WORKING_PLACEMENT);
    expect(map.get(other)).toBe('Saiu na edição nº 4');
    expect(lettersInEditions(null,[{...published,state:'draft'}]).size).toBe(0);
  });
});

describe('Cartas na Redação: Publicar no jornal',()=>{
  const base={loading:false,error:null,onRetry:vi.fn(),onReview:vi.fn(async()=>undefined)};
  it('abre o texto e a assinatura editáveis e envia o que o Editor-Chefe mudou',async()=>{
    const onPublish=vi.fn(async()=>undefined);
    render(<NewspaperLettersDesk {...base} letters={[letter()]} onPublish={onPublish}/>);
    fireEvent.click(screen.getByRole('button',{name:'Publicar no jornal'}));
    const text=screen.getByLabelText('Texto') as HTMLTextAreaElement;
    const byline=screen.getByLabelText(/^Assinatura/) as HTMLInputElement;
    expect(text.value).toBe(letter().text);
    expect(byline.value).toBe('Mestra Ilvara');
    expect(screen.getByText('Sai como “Por Mestra Ilvara” no fim da matéria.')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Título da matéria'),{target:{value:'O preço do pão'}});
    fireEvent.change(text,{target:{value:'Texto revisto pela Redação.'}});
    fireEvent.change(byline,{target:{value:'Uma padeira de Suzail'}});
    fireEvent.click(screen.getByRole('button',{name:'Colocar na edição'}));
    await waitFor(()=>expect(onPublish).toHaveBeenCalledWith(expect.objectContaining({id:ID}),
      {title:'O preço do pão',text:'Texto revisto pela Redação.',byline:'Uma padeira de Suzail'}));
    await waitFor(()=>expect(screen.queryByRole('button',{name:'Colocar na edição'})).not.toBeInTheDocument());
    // A decisão da carta (aprovar/recusar) é independente de levá-la ao jornal.
    expect(base.onReview).not.toHaveBeenCalled();
  });
  it('cancelar não envia nada e texto vazio não entra na edição',()=>{
    const onPublish=vi.fn();
    render(<NewspaperLettersDesk {...base} letters={[letter()]} onPublish={onPublish}/>);
    fireEvent.click(screen.getByRole('button',{name:'Publicar no jornal'}));
    fireEvent.change(screen.getByLabelText('Texto'),{target:{value:'   '}});
    expect(screen.getByRole('button',{name:'Colocar na edição'})).toBeDisabled();
    fireEvent.click(screen.getByRole('button',{name:'Cancelar'}));
    expect(onPublish).not.toHaveBeenCalled();
    expect(screen.getByText(letter().text)).toBeInTheDocument();
  });
  it('carta já na edição em andamento mostra onde está e leva até ela',()=>{
    const onOpen=vi.fn();
    render(<NewspaperLettersDesk {...base} letters={[letter()]} onPublish={vi.fn()} onOpenInEdition={onOpen}
      placements={new Map([[ID,WORKING_PLACEMENT]])}/>);
    expect(screen.getByText(WORKING_PLACEMENT)).toBeInTheDocument();
    expect(screen.queryByRole('button',{name:'Publicar no jornal'})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Ver na edição'}));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({id:ID}));
  });
});
