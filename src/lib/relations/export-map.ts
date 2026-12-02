/** Export only the currently rendered, authorized map. Never requests campaign data. */
export async function serializeDiplomaticMap(svg:SVGSVGElement,title:string,caption:string){
 const clone=svg.cloneNode(true) as SVGSVGElement;
 clone.removeAttribute('class');clone.removeAttribute('style');
 clone.setAttribute('width','1400');clone.setAttribute('height','900');
 const box=(svg.getAttribute('viewBox')??'0 0 900 525').split(/[ ,]+/).map(Number);
 const [x=0,y=0,w=900,h=525]=box;
 if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0)throw Error('Invalid viewport');
 clone.setAttribute('viewBox',`${x} ${y-h*.14} ${w} ${h*1.24}`);
 const ns='http://www.w3.org/2000/svg';
 const contentGroup=document.createElementNS(ns,'g');
 while(clone.firstChild)contentGroup.append(clone.firstChild);
 const clipId='export-viewport-'+crypto.randomUUID();
 const defs=document.createElementNS(ns,'defs'),clip=document.createElementNS(ns,'clipPath'),rect=document.createElementNS(ns,'rect');
 clip.setAttribute('id',clipId);
 for(const [key,value] of Object.entries({x,y,width:w,height:h}))rect.setAttribute(key,String(value));
 clip.append(rect);defs.append(clip);clone.append(defs,contentGroup);
 contentGroup.setAttribute('clip-path',`url(#${clipId})`);

 const bg=document.createElementNS(ns,'rect');
 for(const [key,value] of Object.entries({x,y:y-h*.14,width:w,height:h*1.24,fill:'#f5f1e8'}))bg.setAttribute(key,String(value));
 clone.insertBefore(bg,clone.firstChild);
 for(const [text,yy,size] of [[title,y-h*.075,w*.023],[caption,y+h*1.07,w*.014]] as const){
  const label=document.createElementNS(ns,'text');label.textContent=text;
  label.setAttribute('x',String(x+w/2));label.setAttribute('y',String(yy));
  label.setAttribute('text-anchor','middle');label.setAttribute('fill','#59351d');
  label.setAttribute('font-size',String(size));label.setAttribute('font-family','serif');clone.append(label);
 }
 let missingImages=0;
 await Promise.all(Array.from(clone.querySelectorAll('image')).map(async img=>{
  const href=img.getAttribute('href');if(!href)return;
  try{
   const response=await fetch(href,{credentials:'omit',signal:AbortSignal.timeout(8000)});
   if(!response.ok)throw Error('image');
   const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('type');
   const data=await new Promise<string>((resolve,reject)=>{
    const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);
   });img.setAttribute('href',data);
  }catch{img.remove();missingImages++;}
 }));
 clone.querySelectorAll('*').forEach(el=>{
  for(const attr of Array.from(el.attributes))if(attr.name.startsWith('on')||attr.name==='tabindex'||attr.name==='class'||attr.name.startsWith('data-'))el.removeAttribute(attr.name);
 });
 return {content:new XMLSerializer().serializeToString(clone),missingImages};
}
