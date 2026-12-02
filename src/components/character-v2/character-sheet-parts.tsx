import type {CharacterSkillId} from '@/lib/character-v2/schema';
import {CHARACTER_SKILL_LABELS} from '@/lib/character-v2/schema';
import {type CharacterTrait} from '@/lib/character-v2/catalog';
import {getCharacterTraitRule} from '@/lib/character-v2/trait-rules';
import {describeCharacterTrait} from '@/lib/character-v2/trait-descriptions';
import './character-sheet-parts.css';

type PipsProps={
 label:string;value:number;max?:number;min?:number;disabled?:boolean|undefined;
 onValueChange?:((value:number)=>void)|undefined;
};
function Pips({label,value,max=7,min=1,disabled=false,onValueChange}:PipsProps){
 const editable=Boolean(onValueChange)&&!disabled;
 const capped=Math.max(0,Math.min(max,value));
 return <div className="character-v2-pips" role="group" aria-label={label+': '+value+' de '+max}>
  {Array.from({length:max},(_,i)=>{
    const grade=i+1,filled=grade<=capped,blocked=grade<min;
    return editable?<button key={grade} type="button" className={'character-v2-pip'+(filled?' is-filled':'')}
      aria-label={label+': selecionar '+grade} aria-pressed={filled} disabled={blocked}
      title={label+' '+grade} onClick={()=>onValueChange?.(grade)}/>:
      <span key={grade} aria-hidden="true" className={'character-v2-pip'+(filled?' is-filled':'')}/>;
  })}
  <output className="character-v2-pip-value" aria-live="polite">{value}</output>
 </div>;
}
export function SkillPips({skillId,value,max=7,onValueChange,disabled}:{
 skillId:CharacterSkillId;value:number;max?:number;disabled?:boolean|undefined;onValueChange?:((value:number)=>void)|undefined;
}){
 return <Pips label={CHARACTER_SKILL_LABELS[skillId]} value={value} max={max} min={1}
   disabled={disabled} onValueChange={onValueChange}/>;
}
export function TraitCard({trait,status='imported_unverified',tier}:{
 trait:CharacterTrait;status?:'imported_unverified'|'proposed'|'approved'|'inactive';tier?:number|null;
}){
 const detail=describeCharacterTrait(trait.id);
 return <article className={'character-v2-trait '+(trait.kind==='flaw'?'is-flaw':'is-benefit')}
   aria-label={trait.label+' — '+(trait.kind==='flaw'?'Desvantagem':'Benefício')}>
   <details className="character-v2-trait-details">
    <summary aria-label={'Ler efeito de '+trait.label}>
     <span className="character-v2-trait-heading"><strong>{trait.label}</strong>
      <span>{trait.kind==='flaw'?'Desvantagem':'Benefício'}</span></span>
     <span className="character-v2-trait-category">{trait.category==='flaw'?'Defeito':{
      fortune:'Fortuna',heritage:'Herança',ability:'Habilidade',
      martial:'Marcial',social:'Social'}[trait.category]}</span>
     {tier!==undefined&&tier!==null&&<span>Grau {tier}</span>}
     <span className="character-v2-trait-status">{status==='inactive'?'Inativo':status==='proposed'?'Pendente de aprovação':
      status==='approved'?(getCharacterTraitRule(trait.id)?.status==='verified'?
      'Regra implementada — somente na ficha homologada':'Aprovado; efeito depende de revisão ou cena'):
      'Importado — pendente de conciliação'}</span>
    </summary>
    <div className="character-v2-trait-explanation">
     <strong>Efeito e bônus</strong>
     <p>{detail?.effectDescription??'Efeito a conferir no livro.'}</p>
     <strong>Exigências</strong><p>{detail?.prerequisiteDescription??'A conferir'}</p>
     {detail?.cadence&&<p>{detail.cadence}</p>}
     <small>{detail?.sourceCoverage==='pending_transcription'
      ?'Transcrição incompleta: confira a descrição do livro com o Narrador.'
      :detail?.automationStatus==='verified'
      ?'Regra conferida; aplicação depende da ficha e seleção aprovadas.'
      :'Resumo do livro; aplicação automática ainda não homologada.'}</small>
     <small>{detail?.bookReference}</small>
    </div>
   </details>
 </article>;
}
