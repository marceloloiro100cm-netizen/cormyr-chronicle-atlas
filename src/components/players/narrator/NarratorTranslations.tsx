import {useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {Button} from '@/components/ui/button';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {workspaceRequest} from '@/lib/firebase-workspace/client';
import {useTranslation} from '@/lib/i18n/context';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
import {archiveRegionTexts,loadArchiveScript,readArchiveScript,type ArchiveRegionText} from '@/lib/public-archive';
import {
 CONTENT_TRANSLATION_LOCALES,CONTENT_TRANSLATION_MAX_TEXT,CONTENT_TRANSLATION_TABLE,PUBLIC_TRANSLATION_EDITS_FLAG,
 contentTranslationId,isContentTranslationRow,regionSlug,
 type ContentLocale,type ContentReviewState,type ContentTranslationRow,
} from '@/lib/i18n/content-translations';

const ROWS_KEY=['narrator-content-translations'] as const;
const APPROVALS_KEY=['firebase-runtime-approvals'] as const;
type Approvals={runtimeActive:boolean;items:{key:string;approved:boolean}[]};
const reason=(error:unknown)=>error instanceof Error?error.message:String(error);

async function loadRegions():Promise<ArchiveRegionText[]>{
 const regions=archiveRegionTexts(readArchiveScript(await loadArchiveScript()));
 if(regions.length===0)throw new Error('archive_unavailable');
 return regions;
}
async function loadRows():Promise<ContentTranslationRow[]>{
 const result=await workspaceDb.from(CONTENT_TRANSLATION_TABLE).select('*');
 if(result.error)throw result.error;
 const data:readonly unknown[]=result.data??[];
 return data.filter(isContentTranslationRow);
}

/**
 * Traduções do Narrador para o site público: rascunho fica no workspace,
 * texto aprovado aparece no Atlas só com a publicação ligada. O original em
 * português do acervo nunca é alterado.
 */
export function NarratorTranslations(){
 const {t}=useTranslation();
 const [locale,setLocale]=useState<ContentLocale>('en');
 const regions=useQuery({queryKey:['archive-region-texts'],queryFn:loadRegions,staleTime:Infinity,retry:1});
 const rows=useQuery({queryKey:ROWS_KEY,queryFn:loadRows});
 const byId=new Map((rows.data??[]).map(row=>[row.id,row]));
 return <section className="mx-auto max-w-4xl space-y-6 p-4" aria-labelledby="nw-translations-title">
  <header className="space-y-2">
   <h2 id="nw-translations-title" className="nw-group-title">{t('contentTranslations.title')}</h2>
   <p>{t('contentTranslations.intro')}</p>
  </header>
  <PublishingSwitch/>
  <div role="group" aria-label={t('contentTranslations.languageLabel')} className="flex flex-wrap gap-2">
   {CONTENT_TRANSLATION_LOCALES.map(code=><Button key={code} type="button" variant={code===locale?'default':'outline'}
    aria-pressed={code===locale} onClick={()=>setLocale(code)}>{t(`contentTranslations.languages.${code}`)}</Button>)}
  </div>
  {(regions.isPending||rows.isPending)&&<p role="status">{t('contentTranslations.loading')}</p>}
  {regions.isError&&<p role="alert">{t('contentTranslations.archiveFailed')}</p>}
  {rows.isError&&<p role="alert">{t('contentTranslations.loadFailed',{reason:reason(rows.error)})}</p>}
  {regions.data&&rows.data&&regions.data.map(region=>{
   const id=contentTranslationId('region',regionSlug(region.name),'description',locale);
   return <RegionTranslation key={id} id={id} region={region} locale={locale} saved={byId.get(id)??null}/>;
  })}
 </section>;
}

function RegionTranslation({id,region,locale,saved}:{
 id:string;region:ArchiveRegionText;locale:ContentLocale;saved:ContentTranslationRow|null;
}){
 const {t}=useTranslation();
 const qc=useQueryClient();
 const [edited,setEdited]=useState<string|null>(null);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const text=edited??saved?.translated_text??'';
 const dirty=edited!==null&&edited!==(saved?.translated_text??'');
 const state=dirty?'unsaved':saved?.review_state??'missing';
 const run=async(action:()=>PromiseLike<{error:unknown}>,done:string)=>{
  if(busy)return;
  setBusy(true);setMessage('');
  try{
   const result=await action();
   if(result.error)throw result.error;
   setEdited(null);
   await qc.invalidateQueries({queryKey:ROWS_KEY});
   setMessage(done);
  }catch(error){setMessage(t('contentTranslations.saveFailed',{reason:reason(error)}));}
  finally{setBusy(false);}
 };
 const save=(review_state:ContentReviewState)=>{
  if(!text.trim()){setMessage(t('contentTranslations.emptyText'));return;}
  void run(()=>workspaceDb.from(CONTENT_TRANSLATION_TABLE).upsert({
   id,entity_type:'region',entity_id:regionSlug(region.name),field_name:'description',
   locale,translated_text:text,review_state,
  },{onConflict:'id'}),t(review_state==='approved'?'contentTranslations.savedApproved':'contentTranslations.savedDraft',{region:region.name}));
 };
 const remove=()=>void run(()=>workspaceDb.from(CONTENT_TRANSLATION_TABLE).delete().eq('id',id),
  t('contentTranslations.removed',{region:region.name}));
 const fieldId=`translation-${id.replace(/[^a-z0-9-]/g,'-')}`;
 return <article className="space-y-3 rounded border p-4" aria-labelledby={`${fieldId}-title`}>
  <header className="flex flex-wrap items-baseline justify-between gap-2">
   <h3 id={`${fieldId}-title`} className="text-lg font-semibold">{region.name}</h3>
   <span className="text-sm" data-state={state}>{t(`contentTranslations.states.${state}`)}</span>
  </header>
  <div>
   <p className="text-xs uppercase tracking-wide">{t('contentTranslations.original')}</p>
   <p lang={CAMPAIGN_LOCALE_TAG} className="text-sm">{region.description||t('contentTranslations.noOriginal')}</p>
  </div>
  <label htmlFor={fieldId} className="sr-only">{t('contentTranslations.translationLabel',{region:region.name})}</label>
  <textarea id={fieldId} lang={locale} rows={5} maxLength={CONTENT_TRANSLATION_MAX_TEXT} className="w-full rounded border p-2"
   value={text} disabled={busy} onChange={event=>setEdited(event.target.value)}/>
  <div className="flex flex-wrap gap-2">
   <Button type="button" variant="outline" disabled={busy||!text.trim()} onClick={()=>save('draft')}>
    {busy?t('contentTranslations.saving'):t('contentTranslations.saveDraft')}</Button>
   <Button type="button" disabled={busy||!text.trim()||(!dirty&&saved?.review_state==='approved')}
    onClick={()=>save('approved')}>{t('contentTranslations.approve')}</Button>
   {saved&&<Button type="button" variant="ghost" disabled={busy} onClick={remove}>{t('contentTranslations.remove')}</Button>}
  </div>
  {message&&<p role="status" className="text-sm">{message}</p>}
 </article>;
}

/** Interruptor explícito e auditado; nunca é ligado pelo atalho de funções da campanha. */
function PublishingSwitch(){
 const {t}=useTranslation();
 const qc=useQueryClient();
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const query=useQuery({queryKey:APPROVALS_KEY,retry:false,
  queryFn:()=>workspaceRequest({kind:'rpc',name:'runtime_approvals',args:{}}) as Promise<Approvals>});
 if(query.isPending)return null;
 if(query.isError||!query.data)return <p role="alert">{t('contentTranslations.publishing.unavailable')}</p>;
 const on=query.data.items.some(item=>item.key===PUBLIC_TRANSLATION_EDITS_FLAG&&item.approved);
 const toggle=async()=>{
  if(busy)return;
  setBusy(true);setMessage('');
  try{
   const next=await workspaceRequest({kind:'rpc',name:'runtime_approvals_set',
    args:{p_changes:{[PUBLIC_TRANSLATION_EDITS_FLAG]:!on}}}) as Approvals;
   qc.setQueryData(APPROVALS_KEY,next);
   setMessage(t('contentTranslations.publishing.changed'));
  }catch(error){setMessage(t('contentTranslations.saveFailed',{reason:reason(error)}));}
  finally{setBusy(false);}
 };
 return <section className="space-y-2 rounded border p-4" aria-labelledby="nw-translations-publishing">
  <h3 id="nw-translations-publishing" className="font-semibold">{t('contentTranslations.publishing.title')}</h3>
  <p>{t(on?'contentTranslations.publishing.on':'contentTranslations.publishing.off')}</p>
  <Button type="button" variant={on?'outline':'default'} disabled={busy} onClick={()=>void toggle()}>
   {t(on?'contentTranslations.publishing.turnOff':'contentTranslations.publishing.turnOn')}</Button>
  {message&&<p role="status" className="text-sm">{message}</p>}
 </section>;
}
