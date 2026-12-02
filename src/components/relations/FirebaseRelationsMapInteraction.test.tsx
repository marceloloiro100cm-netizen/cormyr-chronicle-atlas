import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {RelationshipMap} from './FirebaseNarratorRelations';
const a={kind:'house' as const,id:'a'};
const b={kind:'house' as const,id:'b'};
afterEach(()=>cleanup());
describe('Teia: mapa acessível do Narrador',()=>{
  it('mantém relações A→B e B→A separadas com dossiê direcional',()=>{
    const {container}=render(<RelationshipMap focus="house:a"
      entities={[{...a,name:'Casa Ashkar'},{...b,name:'Casa Goldfin'}]}
      attitudes={[
        {id:'a-b',source:a,target:b,disposition:2,version:1,
          reason:'Convergência política registrada na Chancelaria.',
          updatedAt:'2026-11-30T10:00:00Z'},
        {id:'b-a',source:b,target:a,disposition:-2,version:1,
          reason:'Hostilidade diplomática da outra corte.',
          updatedAt:'2026-11-30T11:00:00Z'},
      ]}
      ties={[]} obligations={[]} polar={false} includeFormal
      onSelect={vi.fn()}/>);
    const favorable=container.querySelector('line[stroke="#327444"]');
    const hostile=container.querySelector('line[stroke="#a03832"]');
    expect(favorable).not.toBeNull();
    expect(hostile).not.toBeNull();
    expect(favorable?.getAttribute('x1')).not.toBe(hostile?.getAttribute('x1'));
    const opposing=container.querySelector('[data-relation-edge="b-a"]');
    expect(opposing).not.toBeNull();
    fireEvent.click(opposing!);
    expect(screen.getByRole('complementary',{name:'Dossiê contextual do vínculo'}))
      .toHaveTextContent('Hostilidade diplomática da outra corte.');
    expect(screen.getByRole('complementary',{name:'Dossiê contextual do vínculo'}))
      .toHaveTextContent('Hostil');
    fireEvent.click(screen.getByRole('button',{name:'Fechar dossiê'}));
    expect(screen.queryByRole('complementary',{name:'Dossiê contextual do vínculo'})).toBeNull();
  });
  it('oferece zoom, enquadrar e mover nós sem gravar relações',()=>{
    const select=vi.fn();
    render(<RelationshipMap focus="house:a"
      entities={[{...a,name:'Casa Ashkar'},{...b,name:'Casa Goldfin'}]}
      attitudes={[{id:'a-b',source:a,target:b,disposition:1,version:1,
        reason:'Contato diplomático conhecido.',updatedAt:'2026-11-30T10:00:00Z'}]}
      ties={[]} obligations={[]} polar={false} includeFormal={false}
      onSelect={select}/>);
    expect(screen.getByRole('button',{name:'Restaurar zoom 100%'})).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button',{name:'Ampliar zoom'}));
    expect(screen.getByRole('button',{name:'Restaurar zoom 100%'})).toHaveTextContent('120%');
    fireEvent.click(screen.getByRole('button',{name:'Enquadrar'}));
    fireEvent.click(screen.getByRole('button',{name:'Restaurar zoom 100%'}));
    expect(screen.getByRole('button',{name:'Restaurar zoom 100%'})).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button',{name:'Organizar nós'}));
    expect(screen.getByRole('button',{name:'Organizar nós'})).toHaveAttribute('aria-pressed','true');
    expect(screen.getByText(/sem gravar alterações políticas/)).toBeInTheDocument();
    expect(select).not.toHaveBeenCalled();
  });
  it('só captura a roda após clique e libera com clique externo ou Escape',()=>{
    render(<RelationshipMap focus="house:a" entities={[{...a,name:'Casa Ashkar'}]}
      attitudes={[]} ties={[]} obligations={[]} polar={false} includeFormal={false} onSelect={()=>{}}/>);
    const svg=screen.getByRole('img',{name:'Mapa de relações registradas de Casa Ashkar'});
    const wheel=()=>{const ev=new WheelEvent('wheel',{deltaY:-100,bubbles:true,cancelable:true});fireEvent(svg,ev);return ev.defaultPrevented;};
    expect(wheel()).toBe(false);
    fireEvent.click(svg);
    expect(wheel()).toBe(true);
    fireEvent.pointerDown(document.body);
    expect(wheel()).toBe(false);
    fireEvent.click(svg);
    fireEvent.keyDown(document,{key:'Escape'});
    expect(wheel()).toBe(false);
  });
  it('mostra a conexão feudal mesmo sem pactos ou disposições políticas',()=>{
    const {container}=render(<RelationshipMap focus="house:a"
      entities={[{...a,name:'Casa Ashkar',parentHouseId:'b',
        hierarchyKind:'documented',hierarchyNote:'Vassalagem verificada no registro nobre.'},
        {...b,name:'Casa Grandragon'}]}
      attitudes={[]} ties={[]} obligations={[]} polar={false} includeFormal={false}
      onSelect={vi.fn()}/>);
    const link=container.querySelector('[data-relation-edge="hierarchy:a"]');
    expect(link).not.toBeNull();
    expect(link?.querySelector('line[stroke="#73518b"]')).not.toBeNull();
    fireEvent.click(link!);
    const dossier=screen.getByRole('complementary',{name:'Dossiê contextual do vínculo'});
    expect(dossier).toHaveTextContent('Casa Ashkar → Casa Grandragon');
    expect(dossier).toHaveTextContent('Vassalagem verificada no registro nobre.');
    expect(dossier).toHaveTextContent('Não é pacto ratificado');
    expect(screen.getByRole('button',{name:/Vassalagem: Casa Ashkar/})).toBeInTheDocument();
  });
  it('distingue a ligação histórica sem tratá-la como um tratado ativo',()=>{
    const {container}=render(<RelationshipMap focus="house:b"
      entities={[{...a,name:'Casa Obarskyr',parentHouseId:'b',
        hierarchyKind:'historical'}, {...b,name:'Casa Phelles'}]}
      attitudes={[]} ties={[]} obligations={[]} polar={false} includeFormal
      onSelect={vi.fn()}/>);
    expect(container.querySelector('line[stroke="#73518b"][stroke-dasharray="4 6"]'))
      .not.toBeNull();
    fireEvent.click(container.querySelector('[data-relation-edge="hierarchy:a"]')!);
    expect(screen.getByRole('complementary',{name:'Dossiê contextual do vínculo'}))
      .toHaveTextContent('Histórica');
  });

});
