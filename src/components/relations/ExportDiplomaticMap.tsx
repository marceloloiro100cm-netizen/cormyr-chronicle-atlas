import {useState,type RefObject} from 'react';
import {serializeDiplomaticMap,serializeDiplomaticSnapshot} from '@/lib/relations/export-map';
export function ExportDiplomaticMap({svg,title,caption}:{svg:RefObject<SVGSVGElement|null>;title:string;caption:string}){
 const [busy,setBusy]=useState<'letter'|'snapshot'|null>(null),[message,setMessage]=useState('');
 async function download(mode:'letter'|'snapshot'){
  if(!svg.current||busy)return;setBusy(mode);setMessage('');
  try{
   const {content,missingImages,fallbackImages}=await (mode==='snapshot'?serializeDiplomaticSnapshot:serializeDiplomaticMap)(svg.current,title,caption);
   if(missingImages){setMessage('Exportação interrompida: '+missingImages+' imagem(ns) indisponível(is). Tente novamente. Nenhum SVG incompleto foi salvo.');return;}
   const url=URL.createObjectURL(new Blob([content],{type:'image/svg+xml;charset=utf-8'}));
   const link=document.createElement('a');link.href=url;link.download=mode==='snapshot'?'cormyr-visao-atual.svg':'cormyr-carta-diplomatica.svg';link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   setMessage(fallbackImages?'SVG exportado com todos os brasões; '+fallbackImages+' usando a arte original do acervo local.':mode==='snapshot'?'Visão atual exportada em SVG.':'Carta diplomática exportada.');
  }catch{setMessage('Não foi possível exportar o mapa. Tente novamente.');}finally{setBusy(null);}
 }
 return <><button type="button" disabled={Boolean(busy)} onClick={()=>void download('letter')}
  className="rounded border border-amber-900/25 bg-white px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-40">
  {busy==='letter'?'Preparando carta…':'Exportar carta SVG'}</button>
   <button type="button" disabled={Boolean(busy)} onClick={()=>void download('snapshot')}
    title="Exportar exatamente o enquadramento, zoom e ramos atuais em SVG"
    className="rounded border border-amber-900/30 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-40">
    {busy==='snapshot'?'Fotografando…':'Fotografar visão (SVG)'}</button>{message&&<span role="status" className="text-xs">{message}</span>}</>;
}
