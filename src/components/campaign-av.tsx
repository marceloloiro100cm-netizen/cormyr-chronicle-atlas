import {useEffect,useRef,useState} from 'react';
import {Clapperboard,Mic,Music,Square,Upload,X} from 'lucide-react';
import {Button,buttonVariants} from '@/components/ui/button';
import {validateAudioVideo} from '@/lib/campaign-content';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
import {privateAvPlaybackUrl} from '@/lib/firebase-workspace/private-media-client';
import './campaign-av.css';

/**
 * Missivas em áudio ou vídeo. O arquivo fica no Storage privado do Firebase
 * (mesma regra de leitura das imagens: só quem pode ler a missiva ouve) e a
 * missiva guarda apenas um marcador [cormyr-audio:…] ou [cormyr-video:…].
 */
export type PendingMedia={file:File;title:string;kind:'audio'|'video'};

const baseName=(name:string)=>name.replace(/\.[a-z0-9]{2,5}$/i,'').trim()||'Gravação';

/** Reprodutor de um áudio ou vídeo privado, carregado só quando pedido. */
export function PrivateAudioVideo({kind,path,title}:{kind:'audio'|'video';path:string;title:string}){
 const [source,setSource]=useState<{url:string;revoke?:()=>void}|null>(null);
 const [state,setState]=useState<'idle'|'loading'|'ready'|'error'>('idle');
 const resumeAt=useRef(0);
 const retried=useRef(false);
 const mediaRef=useRef<HTMLMediaElement|null>(null);
 useEffect(()=>()=>source?.revoke?.(),[source]);
 const load=async(autoplay:boolean)=>{
  setState('loading');
  try{
   const next=await privateAvPlaybackUrl(path);
   setSource(previous=>{previous?.revoke?.();return next;});
   setState('ready');
   if(autoplay)setTimeout(()=>{
    const el=mediaRef.current;if(!el)return;
    if(resumeAt.current)el.currentTime=resumeAt.current;
    void el.play().catch(()=>{/* o navegador pode exigir novo toque */});
   },0);
  }catch{setState('error');}
 };
 const label=kind==='audio'?'Áudio':'Vídeo';
 const Icon=kind==='audio'?Music:Clapperboard;
 return <figure className={'campaign-av campaign-av--'+kind}>
  <figcaption><Icon size={16} aria-hidden="true"/><strong>{title||label+' da missiva'}</strong><span> · {label}</span></figcaption>
  {state==='ready'&&source?(kind==='audio'
   ?<audio ref={el=>{mediaRef.current=el;}} controls preload="metadata" src={source.url}
     onError={()=>{
      // Link vencido no meio da escuta: renova uma vez e continua do mesmo ponto.
      if(retried.current)return setState('error');
      retried.current=true;resumeAt.current=mediaRef.current?.currentTime??0;void load(true);
     }}/>
   :<video ref={el=>{mediaRef.current=el;}} controls playsInline preload="metadata" src={source.url}
     onError={()=>{
      if(retried.current)return setState('error');
      retried.current=true;resumeAt.current=mediaRef.current?.currentTime??0;void load(true);
     }}/>)
   :<div className="campaign-av-actions">
    <Button type="button" variant="outline" disabled={state==='loading'} onClick={()=>{retried.current=false;void load(true);}}>
     {state==='loading'?'Carregando…':kind==='audio'?'▶ Ouvir áudio':'▶ Assistir vídeo'}
    </Button>
    {state==='error'&&<p role="alert">Não foi possível abrir o arquivo agora. Tente novamente.</p>}
   </div>}
 </figure>;
}

/** Escolha ou gravação de áudio e vídeo para uma missiva ou resposta. */
export function AudioVideoPicker({media,onChange,disabled}:{
 media:PendingMedia[];onChange:(media:PendingMedia[])=>void;disabled?:boolean;
}){
 const [error,setError]=useState('');
 const add=(files:File[])=>{
  try{
   const next=files.map(file=>({file,title:baseName(file.name),kind:validateAudioVideo(file)}));
   if(media.length+next.length>4)throw new Error('Até 4 áudios ou vídeos por missiva.');
   onChange([...media,...next]);setError('');
  }catch(err){setError(err instanceof Error?err.message:'Arquivo inválido.');}
 };
 return <div className="campaign-av-picker">
  <div className="campaign-av-picker-row">
   <label className={buttonVariants({variant:"outline",className:"campaign-av-file"})} data-disabled={disabled||undefined}>
    <Upload size={16} aria-hidden="true"/><span>Escolher áudio ou vídeo</span>
    <input aria-label="Adicionar áudio ou vídeo" type="file" multiple disabled={disabled}
     accept="audio/*,video/mp4,video/webm,video/quicktime"
     onChange={e=>{add(Array.from(e.target.files??[]));e.target.value='';}}/>
   </label>
   <AudioRecorder disabled={disabled} onRecorded={file=>add([file])} onError={setError}/>
  </div>
  <p className="campaign-av-hint">Áudio ou vídeo de até 120 MB cada. Quem pode ler a missiva ouve e assiste no site; o arquivo também aparece na Galeria da Casa.</p>
  {media.map((item,i)=><div className="campaign-image-selection" key={i}>
   <span>{item.kind==='audio'?'Áudio':'Vídeo'} · {item.file.name} ({(item.file.size/1048576).toFixed(1)} MB)</span>
   <input aria-label={'Título de '+item.file.name} value={item.title} maxLength={150}
    onChange={e=>onChange(media.map((m,n)=>n===i?{...m,title:e.target.value}:m))}/>
   <Button type="button" variant="ghost" size="icon" title="Remover arquivo" aria-label={'Remover '+item.file.name}
    disabled={disabled} onClick={()=>onChange(media.filter((_,n)=>n!==i))}><X size={16}/></Button>
  </div>)}
  {error&&<p role="alert">{error}</p>}
 </div>;
}

const RECORD_LIMIT_S=10*60;
function AudioRecorder({disabled,onRecorded,onError}:{
 disabled?:boolean|undefined;onRecorded:(file:File)=>void;onError:(message:string)=>void;
}){
 const [recording,setRecording]=useState(false);
 const [seconds,setSeconds]=useState(0);
 const recorder=useRef<MediaRecorder|null>(null);
 const timer=useRef<number|null>(null);
 const stopTracks=()=>recorder.current?.stream.getTracks().forEach(t=>t.stop());
 useEffect(()=>()=>{if(timer.current!==null)window.clearInterval(timer.current);stopTracks();},[]);
 if(typeof window==='undefined'||typeof window.MediaRecorder==='undefined'||!navigator.mediaDevices?.getUserMedia)return null;
 const stop=()=>{if(recorder.current?.state==='recording')recorder.current.stop();};
 const start=async()=>{
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   const preferred=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(t=>MediaRecorder.isTypeSupported(t));
   const rec=preferred?new MediaRecorder(stream,{mimeType:preferred}):new MediaRecorder(stream);
   const parts:Blob[]=[];
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
   rec.onstop=()=>{
    if(timer.current!==null){window.clearInterval(timer.current);timer.current=null;}
    stream.getTracks().forEach(t=>t.stop());
    setRecording(false);
    const type=(rec.mimeType||preferred||'audio/webm').split(';')[0]!;
    const ext=type==='audio/mp4'?'m4a':type==='audio/ogg'?'ogg':'webm';
    const stamp=new Date().toLocaleString(CAMPAIGN_LOCALE_TAG).replace(/[/:]/g,'-').replace(/,\s*/,' ');
    if(parts.length)onRecorded(new File(parts,`Gravação ${stamp}.${ext}`,{type}));
   };
   recorder.current=rec;
   rec.start(1000);
   setSeconds(0);setRecording(true);
   timer.current=window.setInterval(()=>setSeconds(s=>{
    if(s+1>=RECORD_LIMIT_S)stop();
    return s+1;
   }),1000);
  }catch{onError('Não foi possível usar o microfone. Verifique a permissão do navegador.');}
 };
 const clock=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
 return recording
  ?<Button type="button" variant="outline" className="campaign-av-rec campaign-av-rec--on" onClick={stop}>
    <Square size={14} aria-hidden="true"/>Parar gravação ({clock})</Button>
  :<Button type="button" variant="outline" className="campaign-av-rec" disabled={disabled} onClick={()=>void start()}>
    <Mic size={14} aria-hidden="true"/>Gravar áudio</Button>;
}
