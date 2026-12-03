import {afterEach,it,expect,vi} from 'vitest';
import {serializeDiplomaticMap,serializeDiplomaticSnapshot} from './export-map';
afterEach(()=>vi.unstubAllGlobals());
it('exporta somente o recorte recebido, escapa texto e remove referências externas indisponíveis',async()=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 900 525');
 svg.innerHTML='<text>Casa conhecida</text><image href="https://example.com/crest.png"/>';
 vi.stubGlobal('fetch',vi.fn().mockRejectedValue(Error('offline')));
 const out=await serializeDiplomaticMap(svg,'Casa <teste>','RESERVADO AO NARRADOR');
 expect(out.content).toContain('Casa &lt;teste&gt;');
 expect(out.content).toContain('RESERVADO AO NARRADOR');
 expect(out.content).not.toContain('https://example.com');
 expect(out.missingImages).toBe(1);
 expect(svg.querySelector('image')).not.toBeNull();
});

it('fotografa o viewport atual com proporção real e sem reenquadrar ou expandir ramos',async()=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','-100 -80 400 200');
 svg.innerHTML='<g><text>Ramo aberto</text><image href="data:image/png;base64,AAAA"/></g>';
 vi.spyOn(svg,'getBoundingClientRect').mockReturnValue({width:1200,height:500,x:0,y:0,top:0,right:1200,bottom:500,left:0,toJSON:()=>({})});
 const out=await serializeDiplomaticSnapshot(svg,'Casa','Recorte visível');
 const exported=new DOMParser().parseFromString(out.content,'image/svg+xml').documentElement;
 expect(exported.getAttribute('viewBox')).toBe('0 0 1200 500');
 expect(exported.getAttribute('width')).toBe('4800');
 expect(exported.getAttribute('height')).toBe('2000');
 const inner=exported.querySelector('svg');
 expect(inner?.getAttribute('viewBox')).toBe('-100 -80 400 200');
 expect(inner?.getAttribute('overflow')).toBe('hidden');
 expect(inner?.querySelectorAll('g')).toHaveLength(1);
 expect(inner?.querySelector('image')?.getAttribute('href')).toBe('data:image/png;base64,AAAA');
 expect(svg.getAttribute('viewBox')).toBe('-100 -80 400 200');
 expect(out.missingImages).toBe(0);
});

it('recorta as margens vazias ao redor do conteúdo desenhado',async()=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 1768 619');
 svg.innerHTML='<g><circle r="10"/></g>';
 const rect=(left:number,top:number,width:number,height:number)=>({x:left,y:top,left,top,width,height,right:left+width,bottom:top+height,toJSON:()=>({})});
 vi.spyOn(svg,'getBoundingClientRect').mockReturnValue(rect(0,0,1768,619));
 vi.spyOn(svg.querySelector('g')!,'getBoundingClientRect').mockReturnValue(rect(745,90,540,540));
 const out=await serializeDiplomaticSnapshot(svg,'Casa','Recorte');
 const exported=new DOMParser().parseFromString(out.content,'image/svg+xml').documentElement;
 expect(exported.getAttribute('viewBox')).toBe('729 74 572 545');
 expect(exported.querySelector('rect')?.getAttribute('x')).toBe('729');
});

it('incorpora tokens via endpoint local sem duplicar os dados em xlink:href',async()=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 900 525');
 svg.innerHTML='<image href="https://drive.google.com/thumbnail?id=knownPublicId&sz=w320"/>';
 const fetcher=vi.fn().mockResolvedValue({ok:true,blob:async()=>new Blob(['image bytes'],{type:'image/png'})});
 vi.stubGlobal('fetch',fetcher);
 const out=await serializeDiplomaticMap(svg,'Casa','Recorte');
 expect(fetcher).toHaveBeenCalledWith('/api/firebase-relations-token?id=knownPublicId',expect.anything());
 expect(out.missingImages).toBe(0);
 const img=new DOMParser().parseFromString(out.content,'image/svg+xml').querySelector('image');
 expect(img?.getAttribute('href')).toMatch(/^data:image\/png;base64,/);
 expect(img?.getAttributeNS('http://www.w3.org/1999/xlink','href')).toBeNull();
});
it('não troca token por bandeira quando a incorporação falha',async()=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 900 525');
 svg.innerHTML='<image href="https://drive.google.com/thumbnail?id=knownPublicId&sz=w320" data-export-fallback="/cormyr/assets/crest.webp"/>';
 const fetcher=vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce({ok:true,blob:async()=>new Blob(['crest'],{type:'image/webp'})});
 vi.stubGlobal('fetch',fetcher);
 const out=await serializeDiplomaticMap(svg,'Casa','Recorte');
 expect(out.missingImages).toBe(1);
 expect(fetcher).toHaveBeenCalledTimes(1);
 expect(out.content).not.toContain('data:image/webp;base64,');
 expect(out.content).not.toContain('data-export-fallback');
});

it('mantém a arte local somente quando ela já é a imagem exibida no mapa',async()=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 900 525');
 svg.innerHTML='<image href="/house-flags/player-ashkar.webp"/>';
 const fetcher=vi.fn().mockResolvedValue({ok:true,blob:async()=>new Blob(['local'],{type:'image/webp'})});
 vi.stubGlobal('fetch',fetcher);
 const out=await serializeDiplomaticMap(svg,'Casa','Recorte');
 expect(fetcher).toHaveBeenCalledWith('/house-flags/player-ashkar.webp',expect.anything());
 expect(out.missingImages).toBe(0);
 expect(out.content).toContain('data:image/webp;base64,');
});

it.each(['letter','snapshot'] as const)('usa identidade do token, nunca a bandeira presente no DOM (%s)',async mode=>{
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 900 525');
 svg.innerHTML='<image href="/house-flags/player-ashkar.webp" data-export-token-id="knownPublicId"/>';
 vi.spyOn(svg,'getBoundingClientRect').mockReturnValue({width:1200,height:500,x:0,y:0,top:0,right:1200,bottom:500,left:0,toJSON:()=>({})});
 const fetcher=vi.fn().mockResolvedValue({ok:true,blob:async()=>new Blob(['token'],{type:'image/png'})});
 vi.stubGlobal('fetch',fetcher);
 const out=await (mode==='snapshot'?serializeDiplomaticSnapshot:serializeDiplomaticMap)(svg,'Casa','Recorte');
 expect(fetcher).toHaveBeenCalledTimes(1);
 expect(fetcher).toHaveBeenCalledWith('/api/firebase-relations-token?id=knownPublicId',expect.anything());
 expect(out.missingImages).toBe(0);
 expect(out.content).toContain('data:image/png;base64,dG9rZW4=');
 expect(out.content).not.toContain('/house-flags/');
});

it('exporta a teia inteira com 172 tokens sem duplicar imagens ou alterar o viewport',async()=>{
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','-500 -400 3000 1800');
 svg.innerHTML=Array.from({length:172},(_,i)=>`<image data-export-token-id="token${i}" href="/house-flags/example.webp"/>`).join('');
 vi.spyOn(svg,'getBoundingClientRect').mockReturnValue({width:1200,height:720,x:0,y:0,top:0,right:1200,bottom:720,left:0,toJSON:()=>({})});
 const fetcher=vi.fn().mockResolvedValue({ok:true,blob:async()=>new Blob(['token'],{type:'image/png'})});
 vi.stubGlobal('fetch',fetcher);
 const out=await serializeDiplomaticSnapshot(svg,'Cormyr','Mapa completo');
 const doc=new DOMParser().parseFromString(out.content,'image/svg+xml');
 expect(doc.documentElement.namespaceURI).toBe(ns);
 expect(doc.querySelector('parsererror')).toBeNull();
 expect(doc.querySelector('svg svg')?.getAttribute('viewBox')).toBe('-500 -400 3000 1800');
 expect(doc.querySelectorAll('image')).toHaveLength(172);
 expect(fetcher).toHaveBeenCalledTimes(172);
 expect(fetcher).toHaveBeenCalledWith('/api/firebase-relations-token?id=token171&size=320',expect.anything());
 expect(out.content.match(/data:image\/png;base64,/g)).toHaveLength(172);
 expect(out.content).not.toContain('xlink:href');
 expect(out.missingImages).toBe(0);
});
