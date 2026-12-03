// Read-only live smoke: actual browser serializer + real public token endpoint.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {exportMapClassicScript} from './relations-svg-inline-source.mjs';
import {diplomaticHouseTokenUrl,publicDiplomaticTokenIds} from '../../src/lib/relations/house-token-artwork.ts';
const names=['Phelles','Grandragon','Evenhand','Vaylan','Stonecastle','Brightaxe','Dauntinghorn','Huntinghorn','Iverson','Mantlepard','Rowanmantle','Thundersword','Calantar','Crownsilver'];
const origin='https://atlas.cormyr.com.br';
const assets=names.map(name=>({name,url:diplomaticHouseTokenUrl(name)}));
if(assets.some(a=>!a.url))throw Error('Missing public token mapping');
const {chromium}=await import(pathToFileURL(process.env.CORMYR_PLAYWRIGHT).href);
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage({viewport:{width:1200,height:500}});
 // Local test document at the real site origin; all image endpoint requests
 // remain real production requests. No credentials or private data are used.
 await page.route(origin+'/__svg-smoke-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;background:#faf5e8"></body>'}));
 await page.goto(origin+'/__svg-smoke-fixture');
 await page.addScriptTag({content:await exportMapClassicScript()});
 if(!await page.evaluate(()=>typeof window.capture==='function'&&typeof window.letter==='function'))throw Error('export-map.ts did not load as a classic script');
 const result=await page.evaluate(async assets=>{
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 980 280');
  svg.setAttribute('width','980');svg.setAttribute('height','280');
  for(let i=0;i<assets.length;i++){
   const a=assets[i],x=(i%7)*140,y=Math.floor(i/7)*140;
   const img=document.createElementNS(ns,'image');
   for(const [k,v] of Object.entries({href:a.url,x:x+10,y:y+10,width:120,height:120}))img.setAttribute(k,String(v));
   img.setAttribute('data-export-token-id',new URL(a.url).searchParams.get('id'));
   // Reproduce the reported regression: the DOM can carry an old flag href.
   if(i===0)img.setAttribute('href','/house-flags/player-ashkar.webp');
   svg.append(img);
  }
  document.body.append(svg);
  // Verify identity of the embedded artwork, not simply presence of images.
  const expected=await Promise.all(assets.map(async a=>{
   const id=new URL(a.url).searchParams.get('id');
   const response=await fetch('/api/firebase-relations-token?id='+encodeURIComponent(id));
   if(!response.ok)throw Error('Token endpoint '+response.status+': '+a.name);
   const blob=await response.blob();if(!blob.type.startsWith('image/'))throw Error('Not an image: '+a.name);
   return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(blob);});
  }));
  const capture=await window.capture(svg,'Grandragon','14 brasões públicos');
  const letter=await window.letter(svg,'Grandragon','14 brasões públicos');
  // The snapshot downsizes each crest to the pixels it occupies (#782, WhatsApp
  // size budget), so its bytes differ from the original. Identity is then
  // checked visually: both images at 32x32 must match closely, which still
  // catches a substituted flag or another House's crest.
  const thumb=async src=>{const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.drawImage(im,0,0,32,32);return x.getImageData(0,0,32,32).data;};
  const sameArtwork=async(a,b)=>{if(a===b)return true;const [p,q]=await Promise.all([thumb(a),thumb(b)]);let d=0;for(let i=0;i<p.length;i++)d+=Math.abs(p[i]-q[i]);return d/p.length<=12;};
  // Guard the threshold itself: two different Houses must never count as the same crest.
  for(let i=1;i<expected.length;i++)if(await sameArtwork(expected[0],expected[i]))throw Error('Artwork comparison too loose: '+assets[0].name+' vs '+assets[i].name);
  for(const [exported,exact] of [[capture,false],[letter,true]]){
   if(exported.missingImages!==0)throw Error('Missing '+exported.missingImages+' crests');
   const parsed=new DOMParser().parseFromString(exported.content,'image/svg+xml');
   const images=Array.from(parsed.querySelectorAll('image'));
   if(images.length!==14)throw Error('Expected 14 images, found '+images.length);
   for(const [index,img] of images.entries()){
    const href=img.getAttribute('href');
    if(exact?href!==expected[index]:!href||!await sameArtwork(href,expected[index]))throw Error('Wrong artwork: '+assets[index].name);
    if(!href?.startsWith('data:image/'))throw Error('External image reference');
    const probe=new Image();probe.src=href;await probe.decode();
    if(!probe.naturalWidth||!probe.naturalHeight)throw Error('Invalid embedded image');
    if(Math.abs(probe.naturalWidth/probe.naturalHeight-1)>.05)throw Error('Not a square circular-token asset: '+assets[index].name+' '+probe.naturalWidth+'x'+probe.naturalHeight);
   }
  }
  // Rasterize the final SVG and verify each of its 14 cells actually renders.
  const blobUrl=URL.createObjectURL(new Blob([capture.content],{type:'image/svg+xml'}));
  const picture=new Image();picture.src=blobUrl;await picture.decode();
  const canvas=document.createElement('canvas');canvas.width=980;canvas.height=280;
  const ctx=canvas.getContext('2d');ctx.drawImage(picture,0,0,980,280);
  for(let i=0;i<14;i++){
   const x=(i%7)*140+10,y=Math.floor(i/7)*140+10;
   const pixels=ctx.getImageData(x,y,120,120).data;
   let colored=0;for(let j=0;j<pixels.length;j+=4){
    if(Math.abs(pixels[j]-250)+Math.abs(pixels[j+1]-245)+Math.abs(pixels[j+2]-232)>45)colored++;
   }
   if(colored<200)throw Error('Crest did not render: '+assets[i].name);
  }
  URL.revokeObjectURL(blobUrl);
  return {svg:capture.content,letter:letter.content,png:canvas.toDataURL('image/png').split(',')[1]};
 },assets);
 const dir='/tmp/cormyr-relations-svg-smoke';await mkdir(dir,{recursive:true});
 await writeFile(dir+'/grandragon-capture.svg',result.svg);
 await writeFile(dir+'/grandragon-letter.svg',result.letter);
 await writeFile(dir+'/grandragon-render.png',Buffer.from(result.png,'base64'));
 console.log('PASS: 14 actual embedded crests in each SVG, all 14 rendered in Chromium.');
 // Full catalog, real production assets, independent local SVG file navigation.
 const ids=publicDiplomaticTokenIds();
 if(ids.length<150)throw Error('Incomplete full-map fixture');
 const full=await page.evaluate(async ids=>{
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 1120 1120');
  svg.setAttribute('width','1120');svg.setAttribute('height','1120');
  for(const [i,id] of ids.entries()){
   const img=document.createElementNS(ns,'image');
   for(const [k,v] of Object.entries({x:(i%14)*80,y:Math.floor(i/14)*80,width:72,height:72,'data-export-token-id':id}))img.setAttribute(k,String(v));
   svg.append(img);
  }
  document.body.replaceChildren(svg);
  const out=await window.capture(svg,'Cormyr','Todas as Casas');
  if(out.missingImages)throw Error('Full map missing '+out.missingImages+' tokens');
  const doc=new DOMParser().parseFromString(out.content,'image/svg+xml');
  if(doc.documentElement.namespaceURI!==ns||doc.querySelector('parsererror'))throw Error('Invalid full-map SVG');
  const images=Array.from(doc.querySelectorAll('image'));
  if(images.length!==ids.length)throw Error('Wrong full-map token count');
  for(const img of images){
   const href=img.getAttribute('href');
   if(!href?.startsWith('data:image/')||img.hasAttributeNS('http://www.w3.org/1999/xlink','href'))throw Error('Missing or duplicated full-map token');
   const probe=new Image();probe.src=href;await probe.decode();
   if(Math.abs(probe.naturalWidth/probe.naturalHeight-1)>.05)throw Error('Full-map token is not square');
  }
  const blob=new Blob([out.content],{type:'image/svg+xml'});
  const url=URL.createObjectURL(blob);const picture=new Image();picture.src=url;await picture.decode();URL.revokeObjectURL(url);
  return out.content;
 },ids);
 const fullPath=dir+'/cormyr-full-map.svg';await writeFile(fullPath,full);
 const local=await browser.newPage();await local.goto(pathToFileURL(fullPath).href);
 const verified=await local.evaluate(()=>({ns:document.documentElement.namespaceURI,count:document.querySelectorAll('image').length,error:!!document.querySelector('parsererror')}));
 if(verified.ns!=='http://www.w3.org/2000/svg'||verified.error||verified.count!==ids.length)throw Error('Standalone full-map file did not open as SVG');
 console.log('PASS: standalone full-map SVG opens from disk with '+ids.length+' tokens; '+Math.round(Buffer.byteLength(full)/1024)+' KiB.');
}finally{await browser.close();}
