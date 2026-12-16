import {useTranslation} from '@/lib/i18n/context';
import { useQuery } from '@tanstack/react-query';
import {handleTextareaTab} from '@/lib/text/textarea-indent';
import { useRef, useState } from 'react';
import { workspaceDb } from '@/lib/firebase-workspace/db';
import { Button } from '@/components/ui/button';
import { CampaignContent, ImagePicker, uploadImages, type PendingImage } from '@/components/campaign-content';
import { narrativeText } from '@/lib/campaign-content';
import { date, syncLabel, type RecordRow } from './shared';

export function RecordList({rows,narrativeOnly=false,canEdit,onSave}:{rows:RecordRow[];narrativeOnly?:boolean;canEdit:boolean;onSave:()=>unknown}){
  const {t}=useTranslation();
  return rows.length?<div>{rows.map(row=><RecordEditor key={row.id} row={row} narrativeOnly={narrativeOnly} canEdit={canEdit} onSave={onSave}/>)}</div>:<p className="campaign-empty">{t('workspace.archive.noRecords')}</p>;
}
export function RecordEditor({row,narrativeOnly=false,canEdit,onSave,initiallyEditing=false}:{row:RecordRow;narrativeOnly?:boolean;canEdit:boolean;onSave:()=>unknown;initiallyEditing?:boolean}){
  const {t}=useTranslation();
  const [editing,setEditing]=useState(initiallyEditing),[title,setTitle]=useState(row.title),[content,setContent]=useState(row.content),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const [images,setImages]=useState<PendingImage[]>([]);
  const {data:versions=[]}=useQuery({queryKey:['versions',row.id,row.version],enabled:editing,queryFn:async()=>{const {data,error}=await workspaceDb.from('record_versions').select('id,version,created_at,author,snapshot').eq('record_id',row.id).order('version',{ascending:false});if(error)throw error;return data??[];}});
  return <article className="campaign-record"><header><span className="campaign-eyebrow">{t(row.visibility==='house'?'workspace.player.shared':row.visibility==='gm'?'workspace.player.secret':'workspace.player.private')}</span><span className="text-sm text-muted-foreground">{t('workspace.player.version',{version:row.version})}</span></header>{editing?<form className="campaign-form" onSubmit={async e=>{e.preventDefault();setBusy(true);let richContent;try{richContent=await uploadImages(content,images,crypto.randomUUID());}catch(err){setMessage(err instanceof Error?err.message:'Falha na imagem.');setBusy(false);return;}const {error}=await workspaceDb.rpc('save_campaign_record',{p_id:row.id,p_version:row.version,p_title:title,p_content:richContent});if(error)setMessage(error.message);else{setEditing(false);setImages([]);onSave();}setBusy(false);}}><label>Título<input required value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Conteúdo<textarea required value={content} onChange={e=>setContent(e.target.value)}
   onKeyDown={e=>handleTextareaTab(e,setContent)}
   title="Tab insere recuo; Shift+Tab retorna ao campo anterior"/></label><ImagePicker images={images} onChange={setImages} disabled={busy}/><div className="campaign-actions"><Button disabled={busy}>Salvar nova versão</Button><Button type="button" variant="outline" onClick={()=>setEditing(false)}>Cancelar</Button></div><p role="status">{message}</p><details><summary>Histórico de versões</summary>{versions.map(v=><div key={v.id}><p>Versão {v.version} · {date(v.created_at)} · Autor: {v.author}</p><pre className="campaign-preserve">{typeof v.snapshot==='object'&&v.snapshot&&'content' in v.snapshot?String(v.snapshot['content']):''}</pre></div>)}</details></form>:<><h3>{row.title}</h3><CampaignContent content={narrativeOnly?narrativeText(row.content):row.content}/>{canEdit&&<Button variant="outline" onClick={()=>{setTitle(row.title);setContent(row.content);setEditing(true);}}>Editar</Button>}</>}<footer className="record-meta">
    <span>{t('workspace.player.lastEdit',{date:date(row.updated_at)})}</span>
    {row.sync_state!=='synced'&&<span role="status">{syncLabel(row.sync_state)}</span>}
    <details>
      <summary>{t('workspace.player.details')}</summary>
      {row.updated_by&&<p>{t('workspace.player.author')} · {row.updated_by}</p>}
      {row.last_synced_at&&<p>{t('workspace.player.synced')} · {date(row.last_synced_at)}</p>}
    </details>
  </footer></article>;
}
export function RecordForm({houseId,playerId,admin,onSave,kind}:{houseId:string;playerId?:string|undefined;admin:boolean;onSave:()=>unknown;kind:'document'|'character'}){
  const {t}=useTranslation();
  const [title,setTitle]=useState(''),[content,setContent]=useState(''),[visibility,setVisibility]=useState<'house'|'player'|'gm'>(playerId?'player':'house'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);const key=useRef<string|null>(null);
  const [images,setImages]=useState<PendingImage[]>([]);
  return <details className="campaign-add"><summary>{kind==='document'?t('workspace.player.record'):'Adicionar personagem ou informações'}</summary><form className="campaign-form" onSubmit={async e=>{e.preventDefault();setBusy(true);const {data:{user}}=await workspaceDb.auth.getUser();if(!user){setMessage('Sessão expirada.');setBusy(false);return;}key.current??=crypto.randomUUID();let richContent;try{richContent=await uploadImages(content,images,key.current);}catch(err){setMessage(err instanceof Error?err.message:'Falha na imagem.');setBusy(false);return;}const {error}=await workspaceDb.from('campaign_records').insert({id:key.current,title,content:richContent,visibility,kind,house_id:houseId,player_id:visibility==='player'?(playerId??null):null,created_by:user.id,updated_by:user.id});if(error){if(error.code==='23505'){onSave();setMessage('Este registro já foi salvo.');}else setMessage(error.message);}else{key.current=null;setTitle('');setContent('');setImages([]);setMessage(t('workspace.player.saved'));onSave();}setBusy(false);}}><label>{t('workspace.player.title')}<input required value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Visibilidade<select value={visibility} onChange={e=>setVisibility(e.target.value as 'house'|'player'|'gm')}><option value="house">{t('workspace.player.shared')}</option>{playerId&&<option value="player">{t('workspace.player.private')}</option>}{admin&&<option value="gm">{t('workspace.player.secret')}</option>}</select></label>{kind==='document'&&<label>Importar arquivo de texto<input type="file" accept=".txt,.md" onChange={async e=>{const file=e.target.files?.[0];if(file){if(file.size>2_000_000){setMessage('Limite de importação: 2 MB.');return;}setContent(await file.text());if(!title)setTitle(file.name);}}}/></label>}<label>{kind==='character'?'Descrição do personagem / informações':'Conteúdo'}<textarea required value={content} onChange={e=>setContent(e.target.value)}
   onKeyDown={e=>handleTextareaTab(e,setContent)}
   title="Tab insere recuo; Shift+Tab retorna ao campo anterior"/></label><ImagePicker images={images} onChange={setImages} disabled={busy}/><Button disabled={busy}>{t('common.save')}</Button><p role="status">{message}</p></form></details>;
}
