import {useState} from 'react';
import {NewspaperCanvas} from './NewspaperCanvas';
import type {NewspaperEdition} from '@/lib/newspaper/model';
import type {RecoveryCandidate} from '@/lib/newspaper/working-draft';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

const when=(at:number)=>at?new Date(at).toLocaleString(CAMPAIGN_LOCALE_TAG,{dateStyle:'short',timeStyle:'short'}):'data não informada';
const previewOf=(c:RecoveryCandidate):NewspaperEdition=>({
 id:c.editionId,edition_no:0,state:'draft',version:1,publication_revision:0,created_by:'',
 updated_at:'',published_at:null,archived_at:null,cancelled_at:null,...c.snapshot,
 publish_on:null,
});
/** Quantas versões aparecem antes de "Mostrar todas": o resto continua na lista. */
export const RECOVERY_VISIBLE=5;

/**
 * Todas as versões que podem virar "a edição em andamento", lado a lado:
 * rascunhos do Atlas e cópias guardadas neste dispositivo. Usar uma versão
 * grava o conteúdo em UM rascunho; nada é apagado.
 */
export function NewspaperRecovery({candidates,workingId,nextNumber,draftCount,unreadable,busy,onUse,onKeepOnlyWorking,onRetry}:{
 candidates:RecoveryCandidate[];workingId:string|null;nextNumber:number|null;
 draftCount:number;unreadable:number;busy:boolean;
 onUse:(candidate:RecoveryCandidate)=>void;
 onKeepOnlyWorking:()=>void;
 onRetry?:()=>void;
}){
 const [preview,setPreview]=useState<string|null>(null);
 const [all,setAll]=useState(false);
 if(!candidates.length&&draftCount<2&&!unreadable)return null;
 const label=nextNumber?`Nº ${nextNumber}`:'em andamento';
 const limit=Math.min(candidates.length,60);
 const shown=all?candidates.slice(0,limit):candidates.slice(0,RECOVERY_VISIBLE);
 return <section aria-label="Recuperar a edição em andamento" className="folha-archive-local folha-recovery">
  <h4>Versões da edição em andamento ({label})</h4>
  <p>Escolha a versão mais completa e clique em <strong>Usar esta versão</strong>: o texto vai para a edição em andamento e é salvo no Atlas.
   A versão substituída fica no histórico de revisões e as cópias deste aparelho continuam guardadas.</p>
  {unreadable>0&&<p role="status" className="folha-field-hint">
   {unreadable===1?'Um rascunho antigo não carregou agora':`${unreadable} rascunhos antigos não carregaram agora`}; continua guardado no Atlas.
   {onRetry&&<>{' '}<button type="button" className="folha-text-link" onClick={onRetry}>Tentar de novo</button></>}</p>}
  {shown.map(c=><div key={c.key} className="folha-archive-row">
   <div className="folha-archive-meta">
    <strong>{when(c.updatedAt)} · {c.origin==='firebase'?'Atlas':'Este aparelho'}{c.working?' · em uso':''}</strong>
    <small>{c.snapshot.title||'Sem título'} · {c.words} palavra(s) · {c.elements} elemento(s)
     {c.origin==='device'&&!c.draftExists?' · o rascunho de origem não existe mais no Atlas':''}</small>
    {preview===c.key&&<div className="folha-recovery-preview"><NewspaperCanvas edition={previewOf(c)} compactMasthead/></div>}
   </div>
   <div className="folha-check-actions">
    <button type="button" onClick={()=>setPreview(p=>p===c.key?null:c.key)}>{preview===c.key?'Fechar':'Ver'}</button>
    <button type="button" disabled={busy||(c.working&&c.origin==='firebase')} onClick={()=>onUse(c)}>Usar esta versão</button>
   </div>
  </div>)}
  {candidates.length>RECOVERY_VISIBLE&&<button type="button" className="folha-text-link" aria-expanded={all}
   onClick={()=>setAll(v=>!v)}>{all?'Mostrar só as mais recentes':`Mostrar todas as ${limit} versões`}</button>}
  {draftCount>1&&<div className="folha-recovery-consolidate">
   <span>Há {draftCount} rascunhos no Atlas. Depois de escolher a versão certa, você pode manter só a edição em andamento.</span>
   <button type="button" disabled={busy||!workingId} onClick={onKeepOnlyWorking}>Manter só a edição em andamento</button>
  </div>}
 </section>;
}
