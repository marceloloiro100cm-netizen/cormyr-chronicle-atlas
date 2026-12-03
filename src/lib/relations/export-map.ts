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
 // Crop to the drawn content: a wide screen must not become empty side margins.
 const crop=contentCrop(svg,rect);
 // On-screen size of each image, read now (same order as in the clone) to size its raster.
 const displayed=Array.from(svg.querySelectorAll('image')).map(img=>{const r=img.getBoundingClientRect();return Math.max(r.width,r.height);});
 const outer=document.createElementNS(ns,'svg');
 const scale=Math.max(4,4096/Math.max(crop.width,crop.height));
 outer.setAttribute('width',String(Math.round(crop.width*scale)));
 outer.setAttribute('height',String(Math.round(crop.height*scale)));
 outer.setAttribute('viewBox',`${crop.x} ${crop.y} ${crop.width} ${crop.height}`);
 const titleNode=document.createElementNS(ns,'title');titleNode.textContent=title;
 const desc=document.createElementNS(ns,'desc');desc.textContent=caption;
 outer.append(titleNode,desc);
 let background='#faf5e8';
 for(let el:Element|null=svg;el;el=el.parentElement){
  const color=getComputedStyle(el).backgroundColor;
  if(color&&color!=='transparent'&&color!=='rgba(0, 0, 0, 0)'){background=color;break;}
 }
 const bg=document.createElementNS(ns,'rect');
 bg.setAttribute('x',String(crop.x));bg.setAttribute('y',String(crop.y));
 bg.setAttribute('width',String(crop.width));bg.setAttribute('height',String(crop.height));bg.setAttribute('fill',background);outer.append(bg);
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
 const sources=new Map<string,Promise<Blob>>();
 // Each image is rasterized at the pixels it actually occupies in the export.
 // If the file still exceeds the budget (WhatsApp caps documents at 16 MB),
 // retry from the untouched capture with smaller rasters.
 for(const factor of [1,.6,.35,.2,.1]){
  const attempt=outer.cloneNode(true) as SVGSVGElement;
  const pixels=displayed.map(px=>Math.max(48,Math.min(1024,Math.ceil((px||64)*scale*factor))));
  const {missingImages}=await embedMapImages(attempt.querySelector('svg')!,{pixels,sources});
  for(const el of [attempt,...Array.from(attempt.querySelectorAll('*'))]){
   for(const attr of Array.from(el.attributes))if(attr.name.startsWith('on')||attr.name==='tabindex'||attr.name==='class'||attr.name.startsWith('data-'))el.removeAttribute(attr.name);
  }
  const content=serializeStandaloneSvg(attempt);
  if(missingImages||content.length<=MAX_EXPORT_BYTES||factor===.1)return {content,missingImages};
 }
 throw Error('unreachable');
}

/** Stay under WhatsApp's 16 MB document limit with margin. */
export const MAX_EXPORT_BYTES=15*1024*1024;

/** Bounding box of what is actually drawn, in the live SVG's screen pixels, plus a small margin. */
function contentCrop(svg:SVGSVGElement,rect:DOMRect){
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
 for(const child of Array.from(svg.children)){
  if(['defs','title','desc','style','clipPath'].includes(child.tagName))continue;
  const r=child.getBoundingClientRect();
  if(!(r.width>0||r.height>0))continue;
  left=Math.min(left,r.left);top=Math.min(top,r.top);right=Math.max(right,r.right);bottom=Math.max(bottom,r.bottom);
 }
 const pad=16;
 const x=Math.max(0,left-rect.left-pad),y=Math.max(0,top-rect.top-pad);
 const x2=Math.min(rect.width,right-rect.left+pad),y2=Math.min(rect.height,bottom-rect.top+pad);
 if(!Number.isFinite(x)||!Number.isFinite(y)||!(x2>x)||!(y2>y))return {x:0,y:0,width:rect.width,height:rect.height};
 return {x,y,width:x2-x,height:y2-y};
}

// A standalone SVG must be recognized as an image when opened from disk.
function serializeStandaloneSvg(root:SVGSVGElement){
 root.setAttributeNS('http://www.w3.org/2000/xmlns/','xmlns','http://www.w3.org/2000/svg');
 return '<?xml version="1.0" encoding="UTF-8"?>\n'+new XMLSerializer().serializeToString(root);
}

const xlink='http://www.w3.org/1999/xlink';
const toDataUrl=(blob:Blob)=>new Promise<string>((resolve,reject)=>{
 const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);
});

/** Downscale artwork to the pixels it occupies; keep the original when that is not smaller or not possible. */
async function shrink(blob:Blob,pixels:number):Promise<Blob>{
 if(typeof createImageBitmap!=='function'||typeof OffscreenCanvas!=='function'||blob.type==='image/svg+xml')return blob;
 try{
  const bitmap=await createImageBitmap(blob);
  const ratio=Math.min(1,pixels/Math.max(bitmap.width,bitmap.height));
  const w=Math.max(1,Math.round(bitmap.width*ratio)),h=Math.max(1,Math.round(bitmap.height*ratio));
  const canvas=new OffscreenCanvas(w,h);const ctx=canvas.getContext('2d');
  if(!ctx){bitmap.close();return blob;}
  ctx.imageSmoothingQuality='high';ctx.drawImage(bitmap,0,0,w,h);bitmap.close();
  // WebP keeps the transparency of round tokens at a fraction of PNG's size.
  const out=await canvas.convertToBlob({type:'image/webp',quality:.9});
  return out.size<blob.size?out:blob;
 }catch{return blob;}
}

async function embedMapImages(root:SVGSVGElement,options:{pixels?:number[];sources?:Map<string,Promise<Blob>>}={}){
 const sources=options.sources??new Map<string,Promise<Blob>>();
 const encoded=new Map<string,Promise<string>>();
 let missingImages=0;
 const load=(href:string)=>{
  let existing=sources.get(href);
  if(!existing){
   existing=(async()=>{
    const response=await fetch(href,{credentials:'omit',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('image');
    const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('type');
    return blob;
   })();sources.set(href,existing);
  }
  return existing;
 };
 const read=(href:string,pixels:number|undefined)=>{
  const key=href+'|'+(pixels??'');
  let existing=encoded.get(key);
  if(!existing){
   existing=(async()=>{
    if(href.startsWith('data:image/')){
     if(!pixels||typeof createImageBitmap!=='function')return href;
     const smaller=await shrink(await (await fetch(href)).blob(),pixels);
     const data=await toDataUrl(smaller);return data.length<href.length?data:href;
    }
    const blob=await load(href);
    return toDataUrl(pixels?await shrink(blob,pixels):blob);
   })();encoded.set(key,existing);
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
  const index=cursor++;const img=images[index]!;
  const href=img.getAttribute('href')??img.getAttributeNS(xlink,'href');
  const match=href?.match(/^https:\/\/drive\.google\.com\/thumbnail\?id=([\w-]+)&sz=w320$/);
  const tokenId=img.getAttribute('data-export-token-id')??match?.[1];
  const source=tokenId?'/api/firebase-relations-token?id='+encodeURIComponent(tokenId)+(size===1024?'':'&size='+size):href;
  try{
   // Preserve the actual artwork in the live DOM; never substitute a flag.
   if(!source)throw Error('source');
   const data=await read(source,options.pixels?.[index]);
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
