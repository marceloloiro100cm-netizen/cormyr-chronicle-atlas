import {useState,type RefObject} from 'react';
import {serializeDiplomaticSnapshot} from '@/lib/relations/export-map';
export function ExportDiplomaticMap({svg,title,caption}:{svg:RefObject<SVGSVGElement|null>;title:string;caption:string}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function download(){
  if(!svg.current||busy)return;setBusy(true);setMessage('');
  try{
   const {content,missingImages}=await serializeDiplomaticSnapshot(svg.current,title,caption);
   if(missingImages){setMessage('Exportação interrompida: '+missingImages+' imagem(ns) indisponível(is). Nenhum token foi trocado por bandeira e nenhum SVG incompleto foi salvo. Tente novamente.');return;}
   const blob=new Blob([content],{type:'image/svg+xml;charset=utf-8'});
   const url=URL.createObjectURL(blob);
   try{
    // Do not save a document the browser itself cannot decode as an SVG image.
    const probe=new Image();probe.src=url;await probe.decode();
    if(!probe.naturalWidth||!probe.naturalHeight)throw Error('Invalid SVG image');
    const link=document.createElement('a');link.href=url;link.download='cormyr-visao-atual.svg';
    document.body.append(link);link.click();link.remove();
   }finally{setTimeout(()=>URL.revokeObjectURL(url),60000);}
   setMessage('Visão atual exportada em SVG.');
  }catch{setMessage('Não foi possível exportar o mapa. Tente novamente.');}finally{setBusy(false);}
 }
 return <><button type="button" disabled={busy} onClick={()=>void download()}
    title="Exportar exatamente o enquadramento, zoom e ramos atuais em SVG"
    className="rounded border border-amber-900/30 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-950 disabled:opacity-40">
    {busy?'Exportando…':'Exportar SVG'}</button>{message&&<span role="status" className="text-xs">{message}</span>}</>;
}
