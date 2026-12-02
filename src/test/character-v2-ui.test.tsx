import {describe,it,expect,vi} from 'vitest';
import {render,screen,fireEvent,within} from '@testing-library/react';
import {SkillPips,TraitCard} from '@/components/character-v2/character-sheet-parts';
import {findCharacterTrait} from '@/lib/character-v2/catalog';

describe('Character V2 — lote 03 UI de bolinhas',()=>{
 it('leitura mostra sete círculos e a quantidade correta preenchida',()=>{
  const {container}=render(<SkillPips skillId="cunning" value={4}/>);
  const group=screen.getByRole('group',{name:/Astúcia: 4 de 7/});
  expect(within(group).queryAllByRole('button')).toHaveLength(0);
  expect(container.querySelectorAll('.character-v2-pip')).toHaveLength(7);
  expect(container.querySelectorAll('.character-v2-pip.is-filled')).toHaveLength(4);
  expect(screen.getByText('4')).toBeInTheDocument();
 });
 it('edição oferece botões acessíveis com clique, foco e valor selecionado',()=>{
  const change=vi.fn();
  render(<SkillPips skillId="fighting" value={2} onValueChange={change}/>);
  const button=screen.getByRole('button',{name:'Luta: selecionar 5'});
  button.focus();expect(button).toHaveFocus();expect(button).toHaveAttribute('aria-pressed','false');
  fireEvent.click(button);expect(change).toHaveBeenCalledWith(5);
  expect(screen.getByRole('button',{name:'Luta: selecionar 2'}))
    .toHaveAttribute('aria-pressed','true');
 });
 it('trait revela categoria e pendência, sem inventar efeitos',()=>{
  const t=findCharacterTrait('Rápido')!;
  render(<TraitCard trait={t} tier={null}/>);
  expect(screen.getByRole('article',{name:'Rápido — Benefício'})).toBeInTheDocument();
  expect(screen.getByText(/pendente de conciliação/)).toBeInTheDocument();
 });
});
