import {useState} from 'react';
import {Download,Feather,History,ScrollText,Trash2} from 'lucide-react';
import {formatDate} from '@/lib/calendar/harptos';
import {newspaperStatus,type NewspaperCommission,type NewspaperEdition,type NewspaperRevision} from '@/lib/newspaper/model';
import {editionWords,wordsLabel} from '@/lib/newspaper/editing';
import type {OfflineEditionBackup} from '@/lib/newspaper/offline-draft';
import type {RecoveryCandidate} from '@/lib/newspaper/working-draft';
import {NewspaperRecovery} from './NewspaperRecovery';
import {NewspaperAudit} from './NewspaperAudit';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

/** Drafts may retain imported technical numbers; none are official issues. */
export const issueLabel=(edition:NewspaperEdition)=>edition.state==='draft'? 'Rascunho (sem número oficial)':`Nº ${edition.edition_no}`;

export type ArchiveRecovery={candidates:RecoveryCandidate[];workingId:string|null;nextNumber:number|null;
 draftCount:number;unreadable:number;onUse:(candidate:RecoveryCandidate)=>void;onKeepOnlyWorking:()=>void};

/**
 * Arquivo de edições em três camadas: a edição em andamento em destaque, as
 * edições publicadas e, recolhido, todo o histórico (versões, rascunhos antigos,
 * envios cancelados, cópias do aparelho e revisões). Nada é removido daqui: só
 * fica atrás de "Histórico e versões guardadas", que abre sozinho quando há
 * algo a conferir (falha na consulta ou cópia local sem edição correspondente).
 */
export function NewspaperArchive(props:{
 current:NewspaperEdition|null;history:NewspaperEdition[];loading:boolean;busy:boolean;
 archiveNotice?:string|undefined;archiveError?:string|undefined;onRetryArchive?:(()=>void)|undefined;
 recovery?:ArchiveRecovery|undefined;
 localBackups?:OfflineEditionBackup[]|undefined;
 onExportLocalBackup?:((backup:OfflineEditionBackup,format?:'txt'|'json')=>void)|undefined;
 onRecoverLocalBackup?:((backup:OfflineEditionBackup)=>void)|undefined;
 onExportCurrent?:(()=>void)|undefined;
 onBrowse:(edition:NewspaperEdition)=>void;
 onDeleteEdition:(edition:NewspaperEdition)=>void;
 revisions:NewspaperRevision[];onRestoreRevision:(revision:NewspaperRevision)=>void;
 commissions:NewspaperCommission[];houseNames:Map<string,string>;
 readsOf?:((edition:NewspaperEdition)=>number)|undefined;
}){
 const {current,history,busy}=props;
 const working=history.find(e=>e.id===props.recovery?.workingId&&e.state==='draft')??
  (current?.state==='draft'&&!current.archive_preview?current:null);
 const published=history.filter(e=>e.state==='published'||e.state==='archived')
  .sort((a,b)=>b.edition_no-a.edition_no);
 const otherDrafts=history.filter(e=>e.state==='draft'&&e.id!==working?.id);
 const cancelled=history.filter(e=>e.state==='cancelled');
 const backups=props.localBackups??[];
 const orphanBackups=backups.some(b=>!history.some(e=>e.id===b.editionId));
 const versions=props.recovery?.candidates.length??0;
 // Abre sozinho quando há algo a conferir; no resto do tempo fica recolhido.
 const [historyOpen,setHistoryOpen]=useState(()=>orphanBackups||Boolean(props.archiveError));
 const historyCount=versions+otherDrafts.length+cancelled.length+backups.length+(current?props.revisions.length:0);
 const row=(e:NewspaperEdition,trash:boolean)=><div className="folha-archive-row" key={e.id}>
  <button type="button" onClick={()=>props.onBrowse(e)}><span>{issueLabel(e)} · {formatDate(e.campaign_date)}</span>
   <strong>{e.title}</strong><small>{newspaperStatus(e.state)}
    {props.readsOf&&(e.state==='published'||e.state==='archived')?` · ${props.readsOf(e)} leitura(s)`:''}</small></button>
  {trash&&e.state==='draft'&&<button type="button" className="folha-archive-trash" disabled={busy}
   aria-label={`Excluir rascunho nº ${e.edition_no}`} title="Descartar rascunho"
   onClick={()=>props.onDeleteEdition(e)}><Trash2 size={18}/></button>}
 </div>;

 return <section className="folha-section-content folha-archive">
  <h3>Arquivo de edições</h3>
  <p>A edição em andamento, as edições publicadas e todo o histórico de versões. Nada é apagado sem a sua confirmação.</p>
  {props.archiveNotice&&<p role="status" className="folha-field-hint">{props.archiveNotice}</p>}
  {props.archiveError&&<div role="alert" className="newspaper-alert">
   {props.archiveError}
   {props.onRetryArchive&&<button type="button" className="folha-text-link"
    onClick={props.onRetryArchive}>Atualizar arquivo</button>}
  </div>}

  {props.loading?<p role="status">Carregando arquivo…</p>:<>
   <section className="folha-archive-working" aria-label="Edição em andamento">
    <p className="folha-archive-kicker">Edição em andamento</p>
    {working?<>
     <div className="folha-archive-working-main">
      <div className="folha-archive-meta">
       <strong>{working.title||'Sem título'}</strong>
       <small>{formatDate(working.campaign_date)} · {wordsLabel(editionWords(working.blocks))} · {working.blocks.length} elemento(s)</small>
      </div>
      <div className="folha-archive-actions">
       <button type="button" className="folha-text-action" onClick={()=>props.onBrowse(working)}>
        <Feather size={15}/> Continuar escrevendo</button>
       {props.onExportCurrent&&current?.id===working.id&&
        <button type="button" className="folha-archive-secondary" onClick={props.onExportCurrent}>
         <Download size={15}/> Cópia de segurança</button>}
       <button type="button" className="folha-archive-trash" disabled={busy}
        aria-label={`Excluir rascunho nº ${working.edition_no}`} title="Descartar rascunho"
        onClick={()=>props.onDeleteEdition(working)}><Trash2 size={18}/></button>
      </div>
     </div>
     {versions>1&&<p className="folha-field-hint">Há {versions} versões guardadas desta edição.
      {' '}<button type="button" className="folha-text-link" onClick={()=>setHistoryOpen(true)}>Ver versões</button></p>}
    </>:<p className="folha-empty-copy">Nenhuma edição em andamento. Use “Escrever Matéria” para começar a próxima.</p>}
   </section>

   <section className="folha-archive-published" aria-label="Edições publicadas">
    <h4 className="newspaper-commission-heading">Edições publicadas ({published.length})</h4>
    {published.length===0?<p className="folha-empty-copy">Nenhuma edição publicada ainda.</p>:
     <div className="folha-archive-list">{published.map(e=>row(e,false))}</div>}
   </section>
  </>}

  <details className="folha-archive-history" open={historyOpen}
   onToggle={e=>setHistoryOpen((e.currentTarget as HTMLDetailsElement).open)}>
   <summary><History size={17}/> Histórico e versões guardadas
    {historyCount>0&&<span className="folha-archive-count">{historyCount}</span>}</summary>
   <p className="folha-field-hint">Versões anteriores, rascunhos antigos, envios cancelados e cópias deste aparelho.
    Tudo continua guardado; recupere qualquer versão quando precisar.</p>
   {props.recovery&&<NewspaperRecovery {...props.recovery} busy={busy}
    {...(props.onRetryArchive?{onRetry:props.onRetryArchive}:{})}/>}
   {(otherDrafts.length>0||cancelled.length>0)&&<section aria-label="Outros rascunhos e envios cancelados">
    <h4 className="newspaper-commission-heading">Outros rascunhos e envios cancelados ({otherDrafts.length+cancelled.length})</h4>
    <div className="folha-archive-list">{[...otherDrafts,...cancelled].map(e=>row(e,true))}</div>
   </section>}
   {current&&<div className="folha-revisions">
    <h4 className="newspaper-commission-heading">Revisões salvas · {issueLabel(current)}</h4>
    <p>Cada salvamento guarda a versão anterior. Restaure uma delas na tela e depois salve ou descarte.</p>
    {props.revisions.length===0?<p className="folha-empty-copy">Ainda não há versões anteriores desta edição.</p>:
     <ul className="folha-revision-list">{props.revisions.map(r=><li key={r.id}>
      <span>Versão {r.previous_version} · {new Date(r.changed_at).toLocaleString(CAMPAIGN_LOCALE_TAG,{dateStyle:'short',timeStyle:'short'})}</span>
      <small>{(r.snapshot.blocks?.length??0)} elemento(s)</small>
      <button type="button" disabled={busy||current.state==='published'||current.state==='archived'}
       onClick={()=>props.onRestoreRevision(r)}>Restaurar</button></li>)}</ul>}
   </div>}
   {backups.length>0&&<section aria-label="Cópias locais neste dispositivo" className="folha-archive-local">
    <h4>Cópias locais neste dispositivo</h4>
    <p>Histórico deste navegador, inclusive alterações ainda não sincronizadas. Baixe o texto ou a cópia
     integral para guardar um arquivo; Recuperar grava a versão na edição em andamento, depois de confirmar.</p>
    {backups.slice(0,100).map((backup,index)=><div key={backup.editionId+':'+backup.updatedAt+':'+index} className="folha-archive-row">
     <div className="folha-archive-meta"><strong>{backup.snapshot.title}</strong>
      <small>{backup.snapshot.subtitle?backup.snapshot.subtitle+' · ':''}{new Date(backup.updatedAt).toLocaleString(CAMPAIGN_LOCALE_TAG)}</small></div>
     <div className="folha-check-actions">
      <button type="button" onClick={()=>props.onExportLocalBackup?.(backup,'txt')}>Baixar texto (.txt)</button>
      <button type="button" onClick={()=>props.onExportLocalBackup?.(backup,'json')}>Cópia integral (.json)</button>
      {props.onRecoverLocalBackup&&
       <button type="button" disabled={busy} onClick={()=>props.onRecoverLocalBackup?.(backup)}>
        Recuperar esta versão</button>}
     </div>
    </div>)}
   </section>}
   {historyCount===0&&<p className="folha-empty-copy">Nenhuma versão anterior guardada.</p>}
  </details>

  <details className="folha-archive-history">
   <summary><ScrollText size={16}/> Auditoria das notícias contratadas</summary>
   <NewspaperAudit commissions={props.commissions} editions={history} houseNames={props.houseNames}/>
  </details>
 </section>;
}
