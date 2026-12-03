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
 const {missingImages}=await embedMapImages(clone);
 clone.querySelectorAll('*').forEach(el=>{
  for(const attr of Array.from(el.attributes))if(attr.name.startsWith('on')||attr.name==='tabindex'||attr.name==='class'||attr.name.startsWith('data-'))el.removeAttribute(attr.name);
 });
 return {content:serializeStandaloneSvg(clone),missingImages};
}

/** Photograph the live SVG viewport without moving its camera or expanding any branch. */
export async function serializeDiplomaticSnapshot(svg:SVGSVGElement,title:string,caption:string){
 const ns='http://www.w3.org/2000/svg';
 // Clone synchronously, before any asset request, so later interaction cannot alter the capture.
 const clone=svg.cloneNode(true) as SVGSVGElement;
 const box=(svg.getAttribute('viewBox')??'').trim().split(/[ ,]+/).map(Number);
 if(box.length!==4||!box.every(Number.isFinite)||box[2]!<=0||box[3]!<=0)throw Error('Invalid viewport');
 const rect=svg.getBoundingClientRect();
 const width=rect.width,height=rect.height;
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw Error('Map is not visible');
 const outer=document.createElementNS(ns,'svg');
 const scale=Math.max(4,4096/Math.max(width,height));
 outer.setAttribute('width',String(Math.round(width*scale)));
 outer.setAttribute('height',String(Math.round(height*scale)));
 outer.setAttribute('viewBox',`0 0 ${width} ${height}`);
 const titleNode=document.createElementNS(ns,'title');titleNode.textContent=title;
 const desc=document.createElementNS(ns,'desc');desc.textContent=caption;
 outer.append(titleNode,desc);
 let background='#faf5e8';
 for(let el:Element|null=svg;el;el=el.parentElement){
  const color=getComputedStyle(el).backgroundColor;
  if(color&&color!=='transparent'&&color!=='rgba(0, 0, 0, 0)'){background=color;break;}
 }
 const bg=document.createElementNS(ns,'rect');
 bg.setAttribute('width',String(width));bg.setAttribute('height',String(height));bg.setAttribute('fill',background);outer.append(bg);
 // A nested SVG retains the live camera and its aspect-ratio/letterboxing, including
 // the exact positions of labels selected by the smart zoom.
 const computed=getComputedStyle(svg);
 clone.removeAttribute('style');clone.removeAttribute('class');
 clone.setAttribute('x','0');clone.setAttribute('y','0');
 clone.setAttribute('width',String(width));clone.setAttribute('height',String(height));
 clone.setAttribute('overflow','hidden');
 for(const name of ['font-family','font-size','font-weight','color']){
  const value=computed.getPropertyValue(name);if(value)clone.setAttribute(name,value);
 }
 outer.append(clone);
 const {missingImages}=await embedMapImages(clone);
 for(const el of [outer,...Array.from(outer.querySelectorAll('*'))]){
  for(const attr of Array.from(el.attributes))if(attr.name.startsWith('on')||attr.name==='tabindex'||attr.name==='class'||attr.name.startsWith('data-'))el.removeAttribute(attr.name);
 }
 return {content:serializeStandaloneSvg(outer),missingImages};
}

// A standalone SVG must be recognized as an image when opened from disk.
function serializeStandaloneSvg(root:SVGSVGElement){
 root.setAttributeNS('http://www.w3.org/2000/xmlns/','xmlns','http://www.w3.org/2000/svg');
 return '<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(root);
}

const xlink='http://www.w3.org/1999/xlink';
async function embedMapImages(root:SVGSVGElement){
 const cache=new Map<string,Promise<string>>();
 let missingImages=0;
 const read=(href:string)=>{
  if(href.startsWith('data:image/'))return Promise.resolve(href);
  let existing=cache.get(href);
  if(!existing){
   existing=(async()=>{
    const response=await fetch(href,{credentials:'omit',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('image');
    const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('type');
    return new Promise<string>((resolve,reject)=>{
     const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);
    });
   })();cache.set(href,existing);
  }
  return existing;
 };
 const images=Array.from(root.querySelectorAll('image'));
 // A fully expanded kingdom can contain over 170 images. The graph and text
 // stay vector; use smaller, still sharp raster tokens only for dense maps.
 const tokenCount=images.filter(img=>img.hasAttribute('data-export-token-id')||img.getAttribute('href')?.startsWith('https://drive.google.com/thumbnail?')).length;
 const size=tokenCount>100?320:tokenCount>40?512:1024;
 let cursor=0;
 const worker=async()=>{while(cursor<images.length){
  const img=images[cursor++]!;
  const href=img.getAttribute('href')??img.getAttributeNS(xlink,'href');
  const match=href?.match(/^https:\/\/drive\.google\.com\/thumbnail\?id=([\w-]+)&sz=w320$/);
  const tokenId=img.getAttribute('data-export-token-id')??match?.[1];
  const source=tokenId?'/api/firebase-relations-token?id='+encodeURIComponent(tokenId)+(size===1024?'':'&size='+size):href;
  try{
   // Preserve the actual artwork in the live DOM; never substitute a flag.
   if(!source)throw Error('source');
   const data=await read(source);
   img.setAttribute('href',data);
   // SVG2 href is supported by current browsers. Do not duplicate megabytes
   // of base64 in a second xlink attribute, particularly for full-map export.
   img.removeAttributeNS(xlink,'href');
   img.removeAttribute('xlink:href');
  }catch{img.remove();missingImages++;}
 }};
 await Promise.all(Array.from({length:Math.min(images.length,8)},worker));
 return {missingImages};
}
