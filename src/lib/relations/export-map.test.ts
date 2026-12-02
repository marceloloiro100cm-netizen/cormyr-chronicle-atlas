import {afterEach,it,expect,vi} from 'vitest';
import {serializeDiplomaticMap} from './export-map';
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
