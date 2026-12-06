/**
 * Leitor único do acervo público do site (public/cormyr/data.js).
 * Atlas, Nobreza e batalha leem nome, região, brasão, cores, sede e titular
 * das Casas por aqui: um download, uma interpretação, uma validação de brasão.
 * Nunca lê fichas nem dados privados.
 */
import {houseNameKey} from '../server/firebase/house-name-key.mjs';

const rec=(v:unknown):v is Record<string,unknown>=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown,max=160)=>typeof v==='string'?v.trim().slice(0,max):'';

/** Chave de nome sem acento, sem "Casa " e só com letras e números. */
export const archiveHouseKey=(name:string)=>houseNameKey(name);

/** Só brasões do próprio acervo (`assets/arquivo.webp`), sem subpastas nem `..`. */
export function safeArchiveCrest(value:unknown):string|null{
 const raw=text(value,200);
 const path=raw.startsWith('assets/')?'/cormyr/'+raw:raw;
 return /^\/cormyr\/assets\/[a-z0-9._-]+\.(?:webp|png|jpe?g)$/i.test(path)&&!path.includes('..')?path:null;
}

export type ArchiveHouseRow=Readonly<{
 id:string;name:string;region:string;regionMajor:string;crest:string|null;
 castle:string;leader:string;colors:string;symbol:string;
 hierarchyKind:string;hierarchyParent:string;
}>;

/** Extrai o objeto atribuído a window.CORMYR_DATA; null se malformado. */
export function readArchiveScript(source:string):unknown{
 const start=source.indexOf('{'),end=source.lastIndexOf('}');
 if(start<0||end<=start)return null;
 try{return JSON.parse(source.slice(start,end+1)) as unknown;}catch{return null;}
}

export function archiveHouseRows(data:unknown):ArchiveHouseRow[]{
 if(!rec(data)||!Array.isArray(data['regions']))return [];
 const out:ArchiveHouseRow[]=[],seen=new Set<string>();
 for(const region of data['regions']){
  if(!rec(region)||!Array.isArray(region['houses']))continue;
  const regionName=text(region['name'],80),regionMajor=text(region['major'],80);
  for(const row of region['houses']){
   if(!rec(row))continue;
   const name=text(row['name'],80);
   const id=text(row['nobleId'],80)||archiveHouseKey(name);
   if(!name||!id||seen.has(id))continue;
   seen.add(id);
   const hierarchy=rec(row['hierarchy'])?row['hierarchy']:{};
   out.push({id,name,region:text(row['region'],80)||regionName,regionMajor,
    crest:safeArchiveCrest(row['crest']),castle:text(row['castle']),leader:text(row['leader']),
    colors:text(row['colors'],80),symbol:text(row['symbol'],80),
    hierarchyKind:text(hierarchy['kind'],30),hierarchyParent:text(hierarchy['parent'],80)});
  }
 }
 return out;
}

export type ArchiveRegionText=Readonly<{name:string;description:string}>;

/** Nome e descrição em português de cada região do acervo, na ordem do acervo. */
export function archiveRegionTexts(data:unknown):ArchiveRegionText[]{
 if(!rec(data)||!Array.isArray(data['regions']))return [];
 return data['regions'].flatMap(region=>{
  if(!rec(region))return [];
  const name=text(region['name'],80);
  return name?[{name,description:text(region['description'],12_000)}]:[];
 });
}

let pending:Promise<string>|null=null;
/** Um único download de data.js por página, compartilhado por todos os módulos. */
export function loadArchiveScript():Promise<string>{
 if(typeof fetch!=='function')return Promise.resolve('');
 pending??=fetch('/cormyr/data.js',{credentials:'omit'})
  .then(r=>r.ok?r.text():'').catch(()=>'')
  .then(t=>{if(!t)pending=null;return t;});
 return pending;
}
