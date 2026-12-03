import {useRef,useState} from 'react';
import {useQuery} from '@tanstack/react-query';
import {ImagePlus,Trash2,Upload} from 'lucide-react';
import {engravingImageOrigin,signedEngravingImage} from '@/lib/newspaper/data';
import {NEWSPAPER_ENGRAVINGS,type NewspaperEngraving} from '@/lib/newspaper/model';

type EngravingStatus='ready'|'loading'|'error'|'legacy'|'none';
const STATUS_TEXT:Record<Exclude<EngravingStatus,'ready'>,string>={
 loading:'Carregando imagem…',
 error:'Imagem indisponível no acervo Firebase',
 legacy:'Imagem antiga, ainda não migrada para o Firebase',
 none:'Gravura sem imagem',
};
/** Origem e situação da imagem de uma gravura (uma consulta por caminho). */
function useEngravingImage(item:Pick<NewspaperEngraving,'image_path'|'public_src'>){
 const origin=engravingImageOrigin(item);
 const path=item.image_path;
 const url=useQuery({queryKey:['newspaper-engraving-url',path],queryFn:()=>signedEngravingImage(path!),
  enabled:origin==='firebase',staleTime:45*60*1000,retry:false});
 // Firebase indisponível: o arquivo fixo do site (quando há) serve de reserva.
 const src=origin==='public'?item.public_src:url.data??(url.isError?item.public_src:null)??null;
 const status:EngravingStatus=src?'ready':origin==='firebase'?(url.isError?'error':'loading'):
  origin==='public'?'ready':origin;
 return {src,status};
}
/** Mostra a gravura do acervo: original do site (src direto) ou enviada (link assinado do armazenamento). */
export function StoredEngravingImage({item,alt=''}:{item:Pick<NewspaperEngraving,'image_path'|'public_src'>;alt?:string}){
 const {src,status}=useEngravingImage(item);
 if(src)return <img src={src} alt={alt} loading="lazy"/>;
 return <div className="folha-engraving-placeholder" data-status={status}>
  <span>{STATUS_TEXT[status as Exclude<EngravingStatus,'ready'>]}</span></div>;
}

/**
 * Botão do seletor de gravuras (Ferramentas da Edição). Gravura sem imagem
 * utilizável fica desabilitada e diz que precisa ser reenviada: nunca é
 * escolhida sem aviso.
 */
export function EngravingPickerButton({item,onUse}:{item:NewspaperEngraving;onUse:(item:NewspaperEngraving)=>void}){
 const {status}=useEngravingImage(item);
 const unusable=status==='legacy'||status==='none'||status==='error';
 const hint='Sem imagem utilizável: reenvie em Matérias › Gravuras do Reino';
 return <button type="button" disabled={unusable} data-unusable={unusable||undefined}
  aria-label={unusable?`${item.name}: ${hint}`:'Usar gravura: '+item.name} title={unusable?hint:item.name}
  onClick={()=>{if(!unusable)onUse(item);}}>
  <StoredEngravingImage item={item}/><span>{item.name}</span>
  {unusable&&<em className="folha-engraving-needs">Reenviar</em>}</button>;
}

/** Uma linha só, quando há gravuras antigas/sem imagem no seletor. */
export function EngravingPickerNote({items}:{items:readonly NewspaperEngraving[]}){
 const n=items.filter(e=>{const o=engravingImageOrigin(e);return o==='legacy'||o==='none';}).length;
 if(n===0)return null;
 return <small className="folha-field-hint">{n===1?'1 gravura está':`${n} gravuras estão`} sem imagem utilizável
  (marcadas “Reenviar”). Reenvie em Matérias › Gravuras do Reino.</small>;
}

/** Um quadro do acervo; gravuras sem imagem utilizável podem receber a imagem de novo. */
function EngravingTile({item,busy,onToggle,onDelete,onReplace}:{
 item:NewspaperEngraving;busy:boolean;
 onToggle:(item:NewspaperEngraving,inCollection:boolean)=>void;
 onDelete:(item:NewspaperEngraving)=>void;
 onReplace?:((item:NewspaperEngraving,file:File)=>Promise<boolean>)|undefined;
}){
 const {status}=useEngravingImage(item);
 const [sending,setSending]=useState(false);
 const [error,setError]=useState('');
 const canReplace=onReplace!==undefined&&!item.public_src&&(status==='legacy'||status==='none'||status==='error');
 const replace=async(file:File|undefined)=>{
  if(!file||!onReplace)return;
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){setError('Use PNG, JPG ou WebP.');return;}
  if(file.size<1||file.size>5*1024*1024){setError('Até 5 MB.');return;}
  setError('');setSending(true);
  try{if(!await onReplace(item,file))setError('A imagem não foi guardada; tente de novo.');}
  finally{setSending(false);}
 };
 return <figure className="folha-engraving-tile" data-status={status}>
  <div className="folha-engraving-square"><StoredEngravingImage item={item} alt={item.name}/></div>
  <figcaption>{item.name}{item.public_src&&<small className="folha-engraving-origin"> · original do Reino</small>}</figcaption>
  {canReplace&&<label className="folha-file-button folha-engraving-replace">
   <Upload size={14} aria-hidden="true"/>{sending?'Enviando…':'Reenviar imagem'}
   <input type="file" accept="image/png,image/jpeg,image/webp" disabled={busy||sending}
    aria-label={`Reenviar imagem da gravura ${item.name}`}
    onChange={e=>{const file=e.target.files?.[0];e.target.value='';void replace(file);}}/></label>}
  {error&&<small role="alert" className="folha-engraving-error">{error}</small>}
  <div className="folha-engraving-controls">
   <button type="button" role="switch" className={`folha-dot${item.in_collection?' on':''}`}
    aria-checked={item.in_collection} aria-label={`${item.name}: aparece no acervo`}
    title={item.in_collection?'Aparece no acervo':'Fora do acervo'} disabled={busy}
    onClick={()=>onToggle(item,!item.in_collection)}/>
   <button type="button" aria-label={`Excluir gravura ${item.name}`} title="Excluir" disabled={busy}
    onClick={()=>onDelete(item)}><Trash2 size={15}/></button>
  </div></figure>;
}

/** Gravuras do Reino: o Editor-Chefe envia imagens quadradas e escolhe quais aparecem no acervo. */
export function NewspaperEngravings({items,busy,onUpload,onToggle,onDelete,onRestore,onReplace}:{
 items:NewspaperEngraving[];busy:boolean;
 onRestore:()=>void;
 /** Reenvia a imagem de uma gravura antiga ao acervo Firebase, mantendo a mesma gravura. */
 onReplace?:((item:NewspaperEngraving,file:File)=>Promise<boolean>)|undefined;
 onUpload:(file:File,name:string,requestKey?:string)=>Promise<boolean>;
 onToggle:(item:NewspaperEngraving,inCollection:boolean)=>void;
 onDelete:(item:NewspaperEngraving)=>void;
}){
 const [name,setName]=useState('');
 const [file,setFile]=useState<File|null>(null);
 const [error,setError]=useState('');
 const [sending,setSending]=useState(false);
 const requestKey=useRef<string|null>(null);
 const submit=async()=>{
  if(busy||sending)return;
  if(!file){setError('Escolha uma imagem para enviar.');return;}
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)){
   setError('Selecione uma imagem PNG, JPG ou WebP.');return;
  }
  if(file.size===0||file.size>5*1024*1024){
   setError('A gravura deve ter entre 1 byte e 5 MB.');return;
  }
  setError('');
  setSending(true);
  try{
   const key=requestKey.current??crypto.randomUUID();requestKey.current=key;
   const ok=await onUpload(file,name,key);
   if(ok){requestKey.current=null;setFile(null);setName('');}
  }catch{
   setError('Falha no envio da gravura. O arquivo selecionado foi preservado.');
  }finally{setSending(false);}
 };
 return <section className="folha-engravings-manager" aria-label="Gravuras do Reino">
  <h4>Gravuras do Reino</h4>
  <p className="folha-empty-copy">Este é o Acervo de gravuras: tudo o que aparece na Folha fica aqui, inclusive as originais do Reino. A bolinha marca se a gravura aparece no acervo da folha; desmarcada, ela continua guardada aqui. A lixeira exclui a gravura (edições já publicadas não mudam).</p>
  {NEWSPAPER_ENGRAVINGS.some(e=>!items.some(i=>i.public_src===e.src))&&
   <button type="button" className="folha-text-link" disabled={busy} onClick={onRestore}>
    Restaurar gravuras originais do Reino</button>}
  <form className="folha-engraving-upload" onSubmit={e=>{e.preventDefault();void submit();}}>
   <label>Nome da gravura<input value={name} maxLength={80} placeholder="Ex.: Torre de Suzail"
    onChange={e=>setName(e.target.value)}/></label>
   <label className="folha-file-button"><ImagePlus size={16}/> {file?file.name:'Escolher imagem'}
    <input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Selecionar gravura"
     onChange={e=>{
      // Clear stale "Escolha uma imagem" immediately after a successful
      // selection; clearing the native input also permits choosing the same
      // file again after a failed upload without losing the File in state.
      requestKey.current=null;
      setFile(e.target.files?.[0]??null);setError('');e.target.value='';
     }}/></label>
   <button type="submit" className="folha-text-action" disabled={busy||sending}>
    {sending?'Enviando gravura…':'Enviar gravura'}</button>
  </form>
  {error&&<p className="newspaper-alert" role="alert">{error}</p>}
  {items.length===0?<p className="folha-empty-copy">Nenhuma gravura enviada ainda.</p>:
   <div className="folha-engraving-library">{items.map(item=><EngravingTile key={item.id} item={item} busy={busy}
    onToggle={onToggle} onDelete={onDelete} onReplace={onReplace}/>)}</div>}
 </section>;
}
