import {useState,type RefObject} from 'react';
import {serializeDiplomaticMap} from '@/lib/relations/export-map';
export function ExportDiplomaticMap({svg,title,caption}:{svg:RefObject<SVGSVGElement|null>;title:string;caption:string}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function download(){
  if(!svg.current||busy)return;setBusy(true);setMessage('');
  try{
   const {content,missingImages}=await serializeDiplomaticMap(svg.current,title,caption);
   const url=URL.createObjectURL(new Blob([content],{type:'image/svg+xml;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download='cormyr-carta-diplomatica.svg';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   setMessage(missingImages?'Carta exportada; algumas imagens indisponíveis foram omitidas. Os nomes foram preservados.':'Carta diplomática exportada.');
  }catch{setMessage('Não foi possível exportar a carta. Tente novamente.');}finally{setBusy(false);}
 }
 return <><button type="button" disabled={busy} onClick={()=>void download()}
  className="rounded border border-amber-900/25 bg-white px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-40">
  {busy?'Preparando carta…':'Exportar carta SVG'}</button>{message&&<span role="status" className="text-xs">{message}</span>}</>;
}
