import {describe,it,expect} from 'vitest';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,extname} from 'node:path';
import {runInNewContext} from 'node:vm';

const publicFile=(path:string)=>readFileSync(resolve(process.cwd(),'public/cormyr',path),'utf8');
type House={nobleId:string;name:string;region:string;crest:string;portrait?:string;historyPath?:string;hierarchy?:{kind?:string;parent?:string|null;formerParent?:string|null};catalogClassification?:string};
type Navigator={
 TYPES:{value:string;label:string}[];
 kindOf:(h:House)=>string;
 matchesKind:(h:House,k:string)=>boolean;
 relations:(houses:House[],h:House)=>{parent:House|null;direct:House[];historical:House[];pending:House[]};
 outline:(body:{type:string;text:string}[])=>{entries:{index:number;id:string;title:string}[];show:boolean};
};
type Formatter={parseHistory:(source:string,house:House)=>{preface:string[];supplemental:{label:string;value:string}[];body:{type:string;text:string}[]}};
const houses=():House[]=>JSON.parse(publicFile('data.js').replace(/^window\.CORMYR_DATA\s*=\s*/,'').replace(/;\s*$/,'')).regions.flatMap((r:{houses:House[]})=>r.houses);
function helpers(){
 const context:{window:{CORMYR_NOBILITY_NAV?:Navigator;CORMYR_NOBILITY_FORMAT?:Formatter}}={window:{}};
 runInNewContext(publicFile('nobility-navigation.js'),context);
 runInNewContext(publicFile('nobility-format.js'),context);
 return {nav:context.window.CORMYR_NOBILITY_NAV!,format:context.window.CORMYR_NOBILITY_FORMAT!};
}
const byName=(all:House[],name:string)=>{const h=all.find(x=>x.name===name);if(!h)throw new Error('Casa não localizada: '+name);return h;};

describe('Nobreza — fase 3, navegação sem inferência política',()=>{
 it('oferece classificação política e preserva os filtros na URL',()=>{
  const {nav}=helpers(),all=houses(),app=publicFile('app.js'),html=publicFile('index.html');
  expect(nav.TYPES.map(x=>x.value)).toEqual(['','royal','major','vassal','historical','unconfirmed']);
  const counts=all.reduce((result,h)=>{const type=nav.kindOf(h);result[type]=(result[type]||0)+1;return result;},{} as Record<string,number>);
  expect(counts).toEqual({royal:1,vassal:160,major:10,historical:2});
  expect(nav.TYPES.find(t=>t.value==='historical')?.label).toBe('Casa extinta');
  expect(all.filter(h=>nav.matchesKind(h,'historical')).map(h=>h.name).sort()).toEqual(['Marliir','Obarskyr']);
  for(const name of ['Arcantlet','Haldoneir','Melliholli','Tathcrown']){
   const house=byName(all,name);expect(house.region).toBe('Elfhold');expect(nav.matchesKind(house,'historical')).toBe(false);expect(nav.matchesKind(house,'unconfirmed')).toBe(false);expect(nav.matchesKind(house,'vassal')).toBe(true);expect(house.hierarchy?.parent).toBe('Vaylan');expect(house.hierarchy?.formerParent).toBe('Drauthglas');
  }
  expect(all.filter(h=>nav.matchesKind(h,'unconfirmed'))).toHaveLength(0);
  expect(nav.relations(all,byName(all,'Vaylan')).direct.map(h=>h.name).sort()).toEqual(['Arcantlet','Drauthglas','Haldoneir','Melliholli','Ridinghound','Roaringhorn','Sauvrurn','Tathcrown']);
  expect(nav.relations(all,byName(all,'Drauthglas')).historical.map(h=>h.name).sort()).toEqual(['Arcantlet','Haldoneir','Melliholli','Tathcrown']);
  expect(nav.matchesKind(byName(all,'Phelles'),'royal')).toBe(true);
  expect(nav.matchesKind(byName(all,'Drauthglas'),'vassal')).toBe(true);
  expect(nav.matchesKind(byName(all,'Erdusking'),'vassal')).toBe(true);
  expect(nav.matchesKind(byName(all,'Susfridun'),'vassal')).toBe(true);
  expect(nav.matchesKind(byName(all,'Von der Harten'),'vassal')).toBe(true);
  expect(html).toContain('id="noble-kind"');
  expect(html).toContain('nobility-navigation.js?v=20261201extinct');
  expect(app).toContain("kind:params.get('kind')||''");
  expect(app).toContain("state.noble.kind=e.target.value");
  expect(app).toContain("params.set(key,String(value))");
  expect(app).toContain('restoreNobleCatalogPosition');
  expect(app).toContain("history.replaceState({...history.state,[nobleCatalogReturnKey]");
  expect(app).toContain("window.addEventListener('popstate'");
 });
 it('resolve todos os vínculos explícitos do catálogo sem inventar Casas',()=>{
  const {nav}=helpers(),all=houses();
  expect(all).toHaveLength(173);
  expect(new Set(all.map(h=>h.nobleId)).size).toBe(all.length);
  expect(new Set(all.map(h=>h.name)).size).toBe(all.length);
  for(const house of all){
   const parentName=house.hierarchy?.parent;
   const relation=nav.relations(all,house);
   if(parentName)expect(relation.parent?.name,house.name+' -> '+parentName).toBe(parentName);
   const allChildren=[...relation.direct,...relation.historical,...relation.pending];
   for(const child of allChildren){
    expect(
      child.hierarchy?.parent===house.name||
      child.hierarchy?.formerParent===house.name,
      child.name+' -> '+house.name
    ).toBe(true);
    expect(child.nobleId).not.toBe(house.nobleId);
   }
  }
 });
 it('diferencia vassalos documentados de vínculos históricos',()=>{
  const {nav}=helpers(),all=houses();
  const torchwinter=nav.relations(all,byName(all,'Torchwinter'));
  expect(torwinterNames(torchwinter.direct)).toEqual(['Barelder','Paertrover','Silversword']);
  expect(torchwinter.historical).toHaveLength(0);
  const marliir=nav.relations(all,byName(all,'Marliir'));
  expect(marliir.historical.length).toBe(10);
  expect(marliir.direct).toHaveLength(0);
  const evenhand=nav.relations(all,byName(all,'Evenhand'));
  const formerNames=marliir.historical.map(h=>h.name).sort();
  const currentNames=evenhand.direct.filter(h=>
    h.hierarchy?.formerParent==='Marliir').map(h=>h.name).sort();
  expect(currentNames).toEqual(formerNames);
  expect(byName(all,'Montgomery').hierarchy?.parent).toBe('Iverson');
  expect(nav.kindOf(byName(all,'Marliir'))).toBe('historical');
  expect(nav.kindOf(byName(all,'Obarskyr'))).toBe('historical');
  expect(nav.relations(all,byName(all,'Phelles')).direct.some(h=>h.name==='Huntinghorn')).toBe(true);
  const app=publicFile('app.js');
  expect(app).toContain('Casas sob suserania documentada');
  expect(app).toContain('Vínculos históricos registrados');
  expect(app).toContain('data-noble-related=');
  expect(app).toContain('Suserania (registro histórico)');
 });
 it('cria índice só a partir dos cabeçalhos existentes e oferece foco acessível',()=>{
  const {nav,format}=helpers(),all=houses(),h=byName(all,'Huntinghorn');
  const original=JSON.parse(publicFile(h.historyPath!)).text as string;
  const parsed=format.parseHistory(original,h);
  const toc=nav.outline(parsed.body);
  expect(toc.show).toBe(true);
  expect(toc.entries.length).toBeGreaterThan(6);
  expect(new Set(toc.entries.map(e=>e.id)).size).toBe(toc.entries.length);
  for(const entry of toc.entries){
   expect(entry.title).toBe(parsed.body[entry.index]?.text);
   expect(entry.id).toBe('noble-history-section-'+entry.index);
  }
  expect(nav.outline([{type:'paragraph',text:'Texto sem capítulo'}]).show).toBe(false);
  const app=publicFile('app.js');
  expect(app).toContain('noble-history-sidebar-head');
  expect(app).toContain('data-noble-section');
  expect(app).toContain('heading.focus({preventScroll:true})');
  expect(app).toContain("if(story)story.open=true");
 });
});
function torwinterNames(houses:House[]){return houses.map(h=>h.name).sort((a,b)=>a.localeCompare(b,'pt-BR'));}

describe('Nobreza — faixa de mídia sem downloads',()=>{
 it('oculta a linha de baixar brasão/retrato e mantém as músicas da casa',()=>{
  const app=publicFile('app.js');
  const start=app.indexOf('function renderHouse(h){');
  const end=app.indexOf("document.querySelectorAll('[data-region-view]')",start);
  const view=app.slice(start,end);
  expect(view).toContain("musicLinks(h.music,'Música da casa')");
  expect(view).toContain("$('noble-media').hidden=!$('noble-media').innerHTML.trim()");
  const mediaAssignments=view.match(/\$\('noble-media'\)\.innerHTML\s*=\s*[^;]+;/g)||[];
  expect(mediaAssignments).toHaveLength(1);
  expect(mediaAssignments[0]).not.toMatch(/Baixar brasão|Baixar retrato|noble-downloads|download=/);
  expect(view).not.toContain('class="noble-downloads"');
  expect(view).toContain('noble-heraldry-flag');
  expect(view).toContain('noble-governor');
 });
});

describe('Nobreza — fase 4, integridade de todo o acervo público',()=>{
 it('mantém 173 brasões válidos, 98 retratos e 171 arquivos históricos acessíveis',()=>{
  const all=houses();
  expect(all).toHaveLength(173);
  expect(all.filter(h=>h.portrait)).toHaveLength(98);
  expect(all.filter(h=>h.historyPath)).toHaveLength(171);
  for(const h of all){
   expect(h.crest,h.name).toBeTruthy();
   const crest=resolve(process.cwd(),'public/cormyr',h.crest);
   expect(existsSync(crest),h.name+' sem brasão: '+h.crest).toBe(true);
   if(extname(crest)==='.webp')expect(readFileSync(crest).toString('ascii',0,4),h.name).toBe('RIFF');
   if(h.portrait)expect(existsSync(resolve(process.cwd(),'public/cormyr',h.portrait)),h.name+' sem retrato').toBe(true);
   if(h.historyPath)expect(existsSync(resolve(process.cwd(),'public/cormyr',h.historyPath)),h.name+' sem história').toBe(true);
  }
 });
 it('lê e estrutura os 171 históricos sem alterar seu conteúdo de origem',()=>{
  const {format,nav}=helpers();
  for(const h of houses().filter(h=>h.historyPath)){
   const original=JSON.parse(publicFile(h.historyPath!));
   expect(typeof original.text,h.name+' arquivo inválido').toBe('string');
   expect(original.text.trim().length,h.name+' histórico vazio').toBeGreaterThan(0);
   const parsed=format.parseHistory(original.text,h);
   expect(parsed.body.length+parsed.preface.length+parsed.supplemental.length,h.name+' histórico descartado').toBeGreaterThan(0);
   const chapterIndex=nav.outline(parsed.body);
   expect(chapterIndex.entries.every(e=>parsed.body[e.index]?.type==='heading'),h.name).toBe(true);
  }
 });
 it('carrega os recursos e preserva layout de desktop e celular',()=>{
  const html=publicFile('index.html'),css=publicFile('nobility-layout.css'),loader=publicFile('gm-loader.js');
  expect(html.indexOf('nobility-navigation.js')).toBeLessThan(html.indexOf('gm-loader.js'));
  expect(html).toContain('nobility-layout.css?v=20261127hist1');
  expect(html).toContain('app.js?v=20261201elfhold');
  expect(loader).toContain("s.src='app.js?v=20261201elfhold'");
  for(const path of ['app.js','nobility-format.js','nobility-navigation.js']){
   expect(()=>new Function(publicFile(path)),path).not.toThrow();
  }
  for(const breakpoint of ['@media(max-width:1100px)','@media(max-width:980px)','@media(max-width:767px)','@media(max-width:700px)','@media(max-width:480px)']){
   expect(css,breakpoint).toContain(breakpoint);
  }
  expect(css).toContain('.noble-relationship-list');
  expect(css).toContain('.noble-history-toc-link');
  expect(css).toContain('object-fit:contain');
  expect(css).toContain(':focus-visible');
 });
});
