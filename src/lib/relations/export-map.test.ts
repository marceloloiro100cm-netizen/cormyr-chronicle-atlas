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
