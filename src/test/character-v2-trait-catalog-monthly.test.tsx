import {describe,it,expect} from 'vitest';
import {render,screen,fireEvent} from '@testing-library/react';
import {CHARACTER_TRAITS,auditCharacterCatalog,findCharacterTrait} from '@/lib/character-v2/catalog';
import {CHARACTER_BOOK_SUMMARIES} from '@/lib/character-v2/trait-book-index';
import {describeCharacterTrait} from '@/lib/character-v2/trait-descriptions';
import {TraitCard} from '@/components/character-v2/character-sheet-parts';
import {TraitCatalogPicker} from '@/components/character-v2/trait-catalog-picker';
import {readStructuredTraitText} from '@/lib/character-v2/legacy-traits';

describe('Biblioteca de qualidades e defeitos — livro básico',()=>{
 it('mantém todas as 150 entradas e sinopses tabulares com cobertura explícita',()=>{
  expect(CHARACTER_TRAITS).toHaveLength(150);
  expect(auditCharacterCatalog().duplicates).toEqual([]);
  expect(Object.keys(CHARACTER_BOOK_SUMMARIES).length).toBeGreaterThanOrEqual(110);
  const covered=CHARACTER_TRAITS.filter(t=>Boolean(describeCharacterTrait(t.id)?.effectDescription));
  expect(covered).toHaveLength(150);
  expect(describeCharacterTrait('pugilista-ii')?.sourceCoverage).toBe('pending_transcription');
  expect(describeCharacterTrait('abastado')?.automationStatus).toBe('verified');
 });
 it('abre qualidade e mostra bônus, pré-requisito, fonte e grau',()=>{
  render(<TraitCard trait={findCharacterTrait('Abastado')!}/>);
  const trigger=screen.getByText('Abastado').closest('summary');
  expect(trigger).not.toBeNull();
  fireEvent.click(trigger!);
  expect(screen.getByText(/10 dragões de ouro por grau de sucesso/)).toBeInTheDocument();
  expect(screen.getByText(/Uma oportunidade por mês de Harptos/)).toBeInTheDocument();
  expect(screen.getByText(/Capítulo 5 · Tabela 5-1/)).toBeInTheDocument();
 });
 it('seletor oferece o conjunto completo e grava itens sem ativar efeitos',()=>{
  let value='';
  const {rerender}=render(<TraitCatalogPicker kind="benefit" value={value} onChange={v=>{value=v;}}/>);
  expect(screen.getByText(/115 opções do catálogo/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Catálogo completo'),{target:{value:'abastado'}});
  fireEvent.click(screen.getByRole('button',{name:'Adicionar qualidade'}));
  expect(value).toBe('Abastado');
  rerender(<TraitCatalogPicker kind="benefit" value={value} onChange={v=>{value=v;}}/>);
  expect(screen.getByRole('button',{name:'Remover Abastado'})).toBeInTheDocument();
  expect(readStructuredTraitText(value,'')).toEqual(expect.arrayContaining([
   expect.objectContaining({kind:'quality',catalogTrait:expect.objectContaining({id:'abastado'}),status:'imported_unverified'})
  ]));
 });
 it('permite escolher habilidade de Defeito sem inventar pontos',()=>{
  let value='';
  render(<TraitCatalogPicker kind="flaw" value={value} onChange={v=>{value=v;}}/>);
  fireEvent.change(screen.getByLabelText('Catálogo completo'),{
   target:{value:'defeito-habilidade-parametrizada'}});
  fireEvent.change(screen.getByLabelText('Habilidade afetada'),{target:{value:'Pontaria'}});
  fireEvent.click(screen.getByRole('button',{name:'Adicionar defeito'}));
  expect(value).toBe('Defeito (Pontaria)');
  const parsed=readStructuredTraitText('',value);
  expect(parsed[0]).toMatchObject({skillId:'marksmanship',
   catalogTrait:expect.objectContaining({id:'defeito-habilidade-parametrizada'})});
 });
});
