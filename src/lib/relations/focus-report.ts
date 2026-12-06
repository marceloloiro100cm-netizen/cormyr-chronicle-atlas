/**
 * Relatório textual de uma Casa/entidade, sempre gerado no dispositivo do Narrador.
 * Não consulta o Firestore, não escreve no servidor e nunca inventa relações.
 */
import {DISPOSITION_LABELS, type RelationsEntityRef, type Disposition} from './domain';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

type Entity=RelationsEntityRef & {name:string;region?:string;archived?:boolean};
type Attitude={source:RelationsEntityRef;target:RelationsEntityRef;
  disposition:number;reason:string};
type Tie={source:RelationsEntityRef;target:RelationsEntityRef;title:string;
  tieType:string;status:string;terms?:string;endDate?:string|null};
type Obligation={debtor:RelationsEntityRef;creditor:RelationsEntityRef;
  title:string;obligationType:string;status:string;
  details?:string;dueDate?:string|null};
export type DiplomaticFocusReportInput={
  focus:RelationsEntityRef;
  entities:readonly Entity[];
  attitudes:readonly Attitude[];
  ties:readonly Tie[];
  obligations:readonly Obligation[];
};
const TIE_STATUS:Record<string,string>={
  proposed:'Proposto',active:'Ativo',suspended:'Suspenso',
  fulfilled:'Cumprido',broken:'Rompido',expired:'Expirado',rejected:'Rejeitado',
};
const OBLIGATION_STATUS:Record<string,string>={
  open:'Em aberto',fulfilled:'Quitada',forgiven:'Perdoada',
  broken:'Descumprida',cancelled:'Cancelada',
};
const TIE_TYPE:Record<string,string>={
  alliance:'Aliança',treaty:'Tratado',vassalage:'Vassalagem',truce:'Trégua',
  trade_contract:'Contrato comercial',embargo:'Embargo',rivalry:'Rivalidade formal',
  patronage:'Patrocínio',political_marriage:'Casamento político',
  protection:'Proteção',
};
const OBLIGATION_TYPE:Record<string,string>={
  minor_favor:'Favor menor',major_favor:'Favor maior',debt:'Dívida',promise:'Promessa',
};
const matches=(a:RelationsEntityRef,b:RelationsEntityRef)=>
  a.kind===b.kind&&a.id===b.id;
export function focusReportSlug(name:string):string{
  return name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .toLowerCase().replace(/[^a-z0-9]+/g,'-')
    .replace(/^-|-$/g,'').slice(0,72)||'entidade';
}
export function formatDiplomaticFocusReport(input:DiplomaticFocusReportInput):string{
  const entityName=(ref:RelationsEntityRef)=>
    input.entities.find(e=>matches(e,ref))?.name??'[Entidade indisponível]';
  const selected=input.entities.find(e=>matches(e,input.focus));
  if(!selected)throw Error('focus_entity_unavailable');
  const attitudes=input.attitudes.filter(v=>matches(v.source,input.focus)||
    matches(v.target,input.focus)).sort((a,b)=>
      (entityName(a.source)+' '+entityName(a.target)).localeCompare(
        entityName(b.source)+' '+entityName(b.target),CAMPAIGN_LOCALE_TAG));
  const ties=input.ties.filter(v=>matches(v.source,input.focus)||
    matches(v.target,input.focus)).sort((a,b)=>a.title.localeCompare(b.title,CAMPAIGN_LOCALE_TAG));
  const obligations=input.obligations.filter(v=>matches(v.debtor,input.focus)||
    matches(v.creditor,input.focus)).sort((a,b)=>a.title.localeCompare(b.title,CAMPAIGN_LOCALE_TAG));
  const lines=[
    'TEIA DE RELAÇÕES — RELATÓRIO DIPLOMÁTICO',
    'Uso exclusivo do Narrador · Cormyr Chronicle Atlas',
    '',
    'Entidade: '+selected.name,
    'Tipo: '+selected.kind,
    'Região: '+(selected.region||'Não informada'),
    '',
    'DISPOSIÇÕES POLÍTICAS ('+attitudes.length+')',
    'As opiniões são direcionais. Ausência de registro NÃO significa neutralidade.',
  ];
  if(!attitudes.length)lines.push('Nenhuma disposição registrada.');
  for(const v of attitudes){
    const disposition=DISPOSITION_LABELS[v.disposition as Disposition]??'Não identificada';
    lines.push('- '+entityName(v.source)+' → '+entityName(v.target)+
      ': '+(v.disposition>0?'+':'')+v.disposition+' ('+disposition+')',
      '  Justificativa: '+v.reason);
  }
  lines.push('','PACTOS E TRATADOS ('+ties.length+')');
  if(!ties.length)lines.push('Nenhum pacto registrado.');
  for(const v of ties){
    lines.push('- '+v.title+' · '+(TIE_TYPE[v.tieType]??v.tieType)+
      ' · '+(TIE_STATUS[v.status]??v.status),
      '  Partes: '+entityName(v.source)+' → '+entityName(v.target));
    if(v.terms)lines.push('  Termos: '+v.terms);
    if(v.endDate)lines.push('  Vigência até: '+v.endDate+' (Harptos)');
  }
  lines.push('','FAVORES E OBRIGAÇÕES ('+obligations.length+')');
  if(!obligations.length)lines.push('Nenhuma obrigação registrada.');
  for(const v of obligations){
    lines.push('- '+v.title+' · '+(OBLIGATION_TYPE[v.obligationType]??v.obligationType)+
      ' · '+(OBLIGATION_STATUS[v.status]??v.status),
      '  Devedor: '+entityName(v.debtor)+' · Credor: '+entityName(v.creditor));
    if(v.details)lines.push('  Condições: '+v.details);
    if(v.dueDate)lines.push('  Prazo: '+v.dueDate+' (Harptos)');
  }
  lines.push('','Arquivo informativo. Nenhuma ação no jogo é executada por este relatório.');
  return lines.join('\n')+'\n';
}
