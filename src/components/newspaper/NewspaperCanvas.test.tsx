import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {NewspaperCanvas} from './NewspaperCanvas';
import {safeNewspaperBlocks,type NewspaperEdition} from '@/lib/newspaper/model';

vi.mock('@tanstack/react-query',()=>({useQuery:()=>({data:'https://example.org/photo.png',isError:false})}));
vi.mock('@/lib/newspaper/data',()=>({signedNewspaperAsset:vi.fn()}));
afterEach(cleanup);

const edition:NewspaperEdition={
 id:'00000000-0000-4000-8000-000000000001',edition_no:1,
 campaign_date:'1522-01-01',title:'A Folha Sem Selo',subtitle:'Crônicas do Reino',
 template:'classico',font_style:'classico',state:'draft',pdf_path:null,
 version:1,publication_revision:0,created_by:'editor',
 updated_at:'',published_at:null,archived_at:null,cancelled_at:null,
 blocks:[
  {id:'head',type:'headline',text:'Manchete inicial',subtitle:'Uma notícia importante',span:12,height:130},
  {id:'text',type:'article',text:'Crônica\n\nO relato do reino',span:6,height:190},
  {id:'image',type:'image',text:'',imagePath:'id/photo.jpg',caption:'Castelo de Cormyr',
   imageStyle:'woodcut',span:6,height:250},
 ],
};

describe('Jornal: editor visual integrado ao banco',()=>{
 it.each([false,true])('exibe assinaturas de todos os blocos e o desenho abaixo da legenda (edição: %s)',editing=>{
  const blocks=safeNewspaperBlocks(JSON.parse(JSON.stringify(
   (['headline','subtitle','article','quote','notice','image'] as const).map(type=>({
    id:type,type,text:'Título\n\nTexto',span:6,height:250,
    byline:`Autor ${type}, Redação`,caption:'Vista do castelo',imageSrc:'/api/public/newspaper-image?edition=edition-one&index=5',
   }))
  )));
  const {container}=render(<NewspaperCanvas edition={{...edition,state:'published',blocks}} editing={editing}/>);
  for(const block of blocks){
   const story=container.querySelector(`[data-block-id="${block.id}"]`)!;
   expect(story.querySelectorAll('.newspaper-byline')).toHaveLength(1);
   expect(story.querySelector('.newspaper-byline')).toHaveTextContent(
    `${block.type==='image'?'Desenho por':'Por'} ${block.byline}`);
  }
  expect(container.querySelector('.newspaper-photo figcaption')?.nextElementSibling)
   .toHaveTextContent('Desenho por Autor image, Redação');
  fireEvent.click(screen.getByRole('button',{name:'Ampliar fotografia'}));
  expect(screen.getByRole('dialog',{name:'Ampliação da gravura'}))
   .toHaveTextContent('Desenho por Autor image, Redação');
 });
 it('não acrescenta assinatura nem altera blocos de uma edição antiga sem autoria',()=>{
  const original=JSON.stringify(edition);
  const {container}=render(<NewspaperCanvas edition={edition}/>);
  expect(container.querySelector('.newspaper-byline')).toBeNull();
  expect(container.querySelector('.newspaper-photo figcaption')).toHaveTextContent('Castelo de Cormyr');
  expect(container.querySelector('.newspaper-article')).toHaveTextContent('O relato do reino');
  expect(JSON.stringify(edition)).toBe(original);
 });
 it('mantém a folha limpa na leitura e os blocos selecionáveis somente na edição',()=>{
  const pinned={...edition,blocks:edition.blocks.map(b=>({...b,pinned:true}))};
  const {container,rerender}=render(<NewspaperCanvas edition={pinned} editing={false} selectedId="text"/>);
  const page=container.querySelector('.newspaper-page');
  const article=container.querySelector('[data-block-id="text"]');
  expect(page).toHaveClass('newspaper-page-reading');
  expect(page).not.toHaveClass('newspaper-page-editing');
  expect(article).not.toHaveClass('newspaper-story-selected');
  expect(article).not.toHaveClass('newspaper-story-pinned');
  expect(article).not.toHaveAttribute('tabindex');
  expect(container.querySelector('.newspaper-drag-handle')).toBeNull();
  rerender(<NewspaperCanvas edition={pinned} editing selectedId="text" onChangeBlock={vi.fn()}/>);
  expect(page).toHaveClass('newspaper-page-editing');
  expect(article).toHaveClass('newspaper-story-selected');
  expect(article).toHaveClass('newspaper-story-pinned');
  expect(article).toHaveAttribute('tabindex','0');
 });
 it('conserva avisos como um único destaque na folha publicada',()=>{
  const notice={...edition,blocks:[{id:'notice',type:'notice' as const,text:'PARA NOS CONTATAR\\n\\nProcure a redação.',span:12,height:140}]};
  const {container}=render(<NewspaperCanvas edition={notice}/>);
  expect(container.querySelector('.newspaper-page')).toHaveClass('newspaper-page-reading');
  expect(container.querySelector('.newspaper-story-notice .newspaper-notice-block')).toBeInTheDocument();
  expect(container.querySelector('.newspaper-story-notice')).not.toHaveClass('newspaper-story-editable');
 });

 it('preserva apenas o URL interno seguro ao normalizar bloco público',()=>{
  const route='/api/public/newspaper-image?edition=edition-one&index=2';
  const safe=safeNewspaperBlocks([{...edition.blocks[2],imagePath:undefined,imageSrc:route}]);
  expect(safe[0]?.imageSrc).toBe(route);
  const unsafe=safeNewspaperBlocks([{...edition.blocks[2],imagePath:undefined,
   imageSrc:'https://evil.example/image.png'}]);
  expect(unsafe[0]?.imageSrc).toBeUndefined();
  const {container}=render(<NewspaperCanvas edition={{...edition,state:'published',blocks:safe}}/>);
  expect(container.querySelector('.newspaper-story-image img')?.getAttribute('src')).toBe(route);
 });
 it('usa o subtítulo da edição no rodapé em vez do lema fixo, inclusive ao alterá-lo',()=>{
  const {container,rerender}=render(<NewspaperCanvas edition={edition}/>);
  const footer=container.querySelector('.newspaper-colophon');
  expect(footer).toHaveTextContent('A FOLHA SEM SELO · CRÔNICAS DO REINO');
  expect(footer).not.toHaveTextContent('A VOZ LIVRE DE CORMYR');
  rerender(<NewspaperCanvas edition={{...edition,subtitle:'Notícias de todo o reino'}}/>);
  expect(footer).toHaveTextContent('A FOLHA SEM SELO · NOTÍCIAS DE TODO O REINO');
  rerender(<NewspaperCanvas edition={{...edition,subtitle:''}}/>);
  expect(footer).toHaveTextContent('A FOLHA SEM SELO');
  expect(footer).not.toHaveTextContent(' · ');
 });

 it('separa fonte do título e do corpo, persistindo na estrutura JSON',()=>{
  const blocks=safeNewspaperBlocks([{...edition.blocks[1],titleFont:'old-english',bodyFont:'garamond'}]);
  expect(blocks[0]).toMatchObject({titleFont:'old-english',bodyFont:'garamond'});
  const {container}=render(<NewspaperCanvas edition={{...edition,blocks}}/>);
  expect(container.querySelector('.newspaper-article h3')).toHaveStyle({fontFamily:'"Old English Text MT","UnifrakturMaguntia","Cinzel",Georgia,serif'});
  expect(container.querySelector('.newspaper-article p')).toHaveStyle({fontFamily:'Garamond,"EB Garamond",Georgia,serif'});
 });
 it('edita manchetes diretamente na folha, sem HTML arbitrário',()=>{
  const update=vi.fn();
  render(<NewspaperCanvas edition={edition} editing onChangeBlock={update}/>);
  const heading=screen.getByRole('heading',{level:2,name:'Editar manchete'});
  Object.defineProperty(heading,'innerText',{configurable:true,value:'Nova manchete',writable:true});
  fireEvent.blur(heading);
  expect(update).toHaveBeenCalledWith('head',{text:'Nova manchete'});
  expect(screen.getByText('Uma notícia importante')).toBeInTheDocument();
  expect(screen.getByRole('heading',{level:1,name:'A Folha Sem Selo'})).toBeInTheDocument();
 });
 it('permite reposicionar blocos com a alça sem alterar o texto',()=>{
  const move=vi.fn();
  const newBlock=vi.fn();
  render(<NewspaperCanvas edition={edition} editing onReorderBlock={move} onInsertBlock={newBlock}/>);
  const target=screen.getByRole('group',{name:'Editar bloco headline'});
  const dataTransfer={getData:(type:string)=>type==='application/x-cormyr-newspaper-block'?'text':''};
  fireEvent.drop(target,{dataTransfer});
  expect(move).toHaveBeenCalledWith('text','head');
  const newDataTransfer={getData:(type:string)=>type==='application/x-cormyr-newspaper-tool'?'notice':''};
  fireEvent.drop(target,{dataTransfer:newDataTransfer});
  expect(newBlock).toHaveBeenCalledWith('notice','head');
 });
 it('usa a rota da edição pública para a gravura legada sem requisitar o Storage antigo',()=>{
   const published={...edition,state:'published' as const,
    published_at:'2026-11-20T00:00:00Z'};
   const {container}=render(<NewspaperCanvas edition={published} editing={false}/>);
   const img=container.querySelector('.newspaper-story-image img');
   expect(img?.getAttribute('src')).toBe(
    '/api/public/newspaper-image?edition=00000000-0000-4000-8000-000000000001&index=2'
   );
   expect(img?.getAttribute('src')).not.toContain('id/photo.jpg');
 });
 it('oferece filtros e ampliação de gravura a quem lê, sem ferramentas editoriais',()=>{
  render(<NewspaperCanvas edition={edition} editing={false}/>);
  expect(screen.queryByRole('button',{name:/arrastar para mudar ordem/i})).not.toBeInTheDocument();
  const img=screen.getByRole('img',{name:'Castelo de Cormyr'});
  expect(img).toHaveClass('newspaper-filter-woodcut');
  fireEvent.click(screen.getByRole('button',{name:'Ampliar fotografia'}));
  expect(screen.getByRole('dialog',{name:'Ampliação da gravura'})).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'+ Ampliar'}));
  expect(screen.getByText('125%')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Fechar ✕'}));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
 });
 it('altura fixa usa o recorte livre (foco e ampliação); altura automática mostra a imagem inteira',()=>{
  const crop:NewspaperEdition={...edition,blocks:edition.blocks.map(b=>b.type==='image'?
   {...b,autoHeight:false,focusX:20,focusY:80,cropZoom:1.5}:b)};
  const {unmount}=render(<NewspaperCanvas edition={crop} editing={false}/>);
  const img=screen.getByRole('img',{name:'Castelo de Cormyr'});
  expect(img).toHaveClass('newspaper-img-fixed');
  expect((img as HTMLElement).style.objectPosition).toBe('20% 80%');
  expect((img as HTMLElement).style.transform).toBe('scale(1.5)');
  unmount();
  render(<NewspaperCanvas edition={edition} editing={false}/>);
  expect(screen.getByRole('img',{name:'Castelo de Cormyr'})).toHaveClass('newspaper-img-auto');
 });
 it('mostra o tempo de leitura a quem lê, mas não durante a edição',()=>{
  const {unmount}=render(<NewspaperCanvas edition={edition} compactMasthead/>);
  expect(screen.getByText(/Leitura: cerca de 1 min/)).toBeInTheDocument();
  unmount();
  render(<NewspaperCanvas edition={edition} compactMasthead editing/>);
  expect(screen.queryByText(/Leitura: cerca de/)).toBeNull();
 });
 it('bloco fixo mostra o cadeado e perde alça, setas e redimensionamento; o texto segue editável',()=>{
  const fixed:NewspaperEdition={...edition,blocks:edition.blocks.map(b=>b.id==='text'?{...b,pinned:true}:b)};
  render(<NewspaperCanvas edition={fixed} editing onChangeBlock={vi.fn()} onMoveBlock={vi.fn()} onResize={vi.fn()}/>);
  const block=screen.getByRole('group',{name:'Editar bloco article'});
  expect(block).toHaveClass('newspaper-story-pinned');
  expect(screen.getByRole('button',{name:'Destravar bloco fixo'})).toBeInTheDocument();
  expect(block.querySelector('.newspaper-resize-handle')).toBeNull();
  expect(block.querySelector('.newspaper-edge-handle')).toBeNull();
  expect(block.querySelector('.newspaper-drag-handle')).toBeNull();
  expect(block.querySelector('.newspaper-move-buttons')).toBeNull();
  expect(screen.getByRole('heading',{level:3,name:'Editar título da reportagem'})).toHaveAttribute('contenteditable','true');
 });
 it('o cadeado alterna a fixação e a lateral redimensiona só a largura, a partir dos blocos do início do arraste',()=>{
  const change=vi.fn(),resize=vi.fn();
  render(<NewspaperCanvas edition={edition} editing onChangeBlock={change} onResize={resize}/>);
  fireEvent.click(screen.getAllByRole('button',{name:'Fixar bloco'})[1]!);
  expect(change).toHaveBeenCalledWith('text',{pinned:true});
  expect(screen.getAllByRole('button',{name:'Arrastar a lateral para mudar a largura do bloco'}).length).toBe(3);
 });
 it('letra capitular só marca o primeiro parágrafo da matéria que a pediu',()=>{
  const cap:NewspaperEdition={...edition,blocks:edition.blocks.map(b=>b.id==='text'?{...b,dropCap:true}:b)};
  const {container}=render(<NewspaperCanvas edition={cap}/>);
  expect(container.querySelectorAll('.newspaper-dropcap')).toHaveLength(1);
 });
});

describe('Jornal: campos da folha mais seguros',()=>{
 it('Tab dentro do corpo da reportagem insere recuo e preserva o texto ao sair',()=>{
  const patch=vi.fn();
  const {container}=render(<NewspaperCanvas edition={edition} editing onChangeBlock={patch}/>);
  const paragraph=container.querySelector('.newspaper-article p') as HTMLParagraphElement;
  const original=document.execCommand;
  Object.defineProperty(document,'execCommand',{configurable:true,value:()=>false});
  try{
   const node=paragraph.firstChild!;
   const selection=window.getSelection()!;
   const range=document.createRange();
   range.setStart(node,0);range.collapse(true);
   selection.removeAllRanges();selection.addRange(range);
   const result=fireEvent.keyDown(paragraph,{key:'Tab'});
   expect(result).toBe(false);
   expect(paragraph.textContent).toBe('    O relato do reino');
   fireEvent.blur(paragraph);
   expect(patch).toHaveBeenCalledWith('text',{text:'Crônica\n\n    O relato do reino'});
   selection.removeAllRanges();
  }finally{Object.defineProperty(document,'execCommand',{configurable:true,value:original});}
 });

 it('cola só texto puro e não deixa a formatação de fora entrar',()=>{
  render(<NewspaperCanvas edition={edition} editing onChangeBlock={vi.fn()}/>);
  const heading=screen.getByRole('heading',{level:2,name:'Editar manchete'});
  const exec=vi.fn(()=>true);
  Object.defineProperty(document,'execCommand',{configurable:true,value:exec});
  const clipboardData={getData:(type:string)=>type==='text/plain'?'Texto\ncolado':'<b>html</b>'};
  fireEvent.paste(heading,{clipboardData});
  expect(exec).toHaveBeenCalledWith('insertText',false,'Texto colado');
 });
 it('Enter na manchete confirma o campo e Esc devolve o foco ao bloco',()=>{
  render(<NewspaperCanvas edition={edition} editing onChangeBlock={vi.fn()}/>);
  const heading=screen.getByRole('heading',{level:2,name:'Editar manchete'});
  const block=screen.getByRole('group',{name:'Editar bloco headline'});
  heading.focus();
  fireEvent.keyDown(heading,{key:'Enter'});
  expect(document.activeElement).toBe(block);
  (document.activeElement as HTMLElement).blur();
  heading.focus();
  fireEvent.keyDown(heading,{key:'Escape'});
  expect(document.activeElement).toBe(block);
 });
 it('mostra texto de apoio no campo vazio e a contagem da manchete',()=>{
  render(<NewspaperCanvas edition={{...edition,blocks:[{...edition.blocks[0]!,text:''}]}} editing onChangeBlock={vi.fn()}/>);
  expect(screen.getByRole('heading',{level:2,name:'Editar manchete'})).toHaveAttribute('data-placeholder','Escreva a manchete');
  expect(screen.getByText(/0\/90 caracteres/)).toBeInTheDocument();
 });
});
