#!/usr/bin/env node
/**
 * Fonte única das vassalagens entre Casas: o campo `hierarchy` de
 * public/cormyr/data.js. Este gerador reescreve CORMYR_HOUSES e
 * CORMYR_HIERARCHY_AUDIT em cloud-relations-catalog.mjs a partir dele,
 * para que ninguém precise editar a cópia à mão.
 *
 *   node scripts/firebase/generate-relations-catalog.mjs          # grava
 *   node scripts/firebase/generate-relations-catalog.mjs --check  # só confere
 *
 * Não lê fichas privadas e não cria pactos, opiniões ou obrigações.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve} from 'node:path';
import {houseNameKey} from '../../src/server/firebase/house-name-key.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..','..');
const DATA=resolve(root,'public/cormyr/data.js');
const CATALOG=resolve(root,'src/server/firebase/cloud-relations-catalog.mjs');

const key=houseNameKey;

export function readArchive(raw=readFileSync(DATA,'utf8')){
  return JSON.parse(raw.slice(raw.indexOf('{'),raw.lastIndexOf('}')+1));
}

/** Derive the canonical house list exactly as the Teia consumes it. */
export function deriveCatalog(archive){
  const rows=archive.regions.flatMap(region=>region.houses.map(h=>({h,region})));
  const byName=new Map(rows.map(({h})=>[key(h.name),h.nobleId]));
  const idOf=(name,owner)=>{
    if(!name)return null;
    const id=byName.get(key(name));
    if(!id)throw Error('Suserano desconhecido em '+owner+': '+name);
    return id;
  };
  const houses=rows.map(({h,region})=>{
    const q=h.hierarchy??{};
    const row={id:h.nobleId,name:h.name,region:h.region||region.name,
      crest:h.crest??null,parentId:idOf(q.parent,h.name),
      hierarchyKind:q.kind??'unknown',hierarchyNote:q.note??null};
    const former=idOf(q.formerParent,h.name);
    if(former)row.formerParentId=former;
    if(h.extinct===true)row.extinct=true;
    return row;
  });
  const ids=new Set(houses.map(h=>h.id));
  if(ids.size!==houses.length)throw Error('ID de Casa duplicado em data.js');
  const byId=new Map(houses.map(h=>[h.id,h]));
  for(const h of houses){
    if(h.parentId===h.id)throw Error('Casa vassala de si mesma: '+h.name);
    const seen=new Set([h.id]);
    for(let p=h.parentId;p;p=byId.get(p)?.parentId??null){
      if(seen.has(p))throw Error('Ciclo de vassalagem em '+h.name);
      seen.add(p);
    }
  }
  const extant=houses.filter(h=>!h.extinct);
  const extantIds=new Set(extant.map(h=>h.id));
  const linked=extant.filter(h=>h.parentId);
  const active=linked.filter(h=>extantIds.has(h.parentId)&&h.hierarchyKind!=='historical');
  const connected=new Set(linked.filter(h=>extantIds.has(h.parentId))
    .flatMap(h=>[h.id,h.parentId]));
  const confirmed=new Set(active.flatMap(h=>[h.id,h.parentId]));
  const counts={crown:0,documented:0,unknown:0,regional:0,historical:0};
  for(const h of houses)counts[h.hierarchyKind]=(counts[h.hierarchyKind]??0)+1;
  const audit={source:'public/cormyr/data.js',total:houses.length,
    extant:extant.length,extinct:houses.length-extant.length,
    parentLinks:linked.length,
    mappedLinks:linked.filter(h=>extantIds.has(h.parentId)).length,
    activeLinks:active.length,
    historicalLinks:linked.filter(h=>h.hierarchyKind==='historical').length,
    connectedExtant:extant.filter(h=>connected.has(h.id)).length,
    confirmedConnectedExtant:extant.filter(h=>confirmed.has(h.id)).length,
    unconfirmedCurrent:extant.filter(h=>h.parentId&&h.hierarchyKind==='unknown').map(h=>h.name),
    unconnectedExtant:extant.filter(h=>!connected.has(h.id)&&h.hierarchyKind!=='crown').map(h=>h.name),
    unassigned:houses.filter(h=>!h.parentId&&h.hierarchyKind!=='crown'&&
      h.hierarchyKind!=='regional').map(h=>h.name),
    transferredFromMarliir:houses.filter(h=>h.formerParentId==='marliir')
      .map(h=>h.id).sort(),
    counts};
  const regions=archive.regions.map(r=>r.name);
  if(new Set(regions).size!==regions.length)throw Error('Região duplicada em data.js');
  return {houses,audit,regions};
}

export function renderCatalog(current,{houses,audit,regions}){
  const lines=current.split('\n');
  // Regiões entram logo após as Casas na primeira geração.
  if(regions&&!lines.some(l=>l.startsWith('export const CORMYR_REGIONS=Object.freeze('))){
    const i=lines.findIndex(l=>l.startsWith('export const CORMYR_HOUSES=Object.freeze('));
    lines.splice(i+1,0,'export const CORMYR_REGIONS=Object.freeze([]);'+(lines[i].endsWith('\r')?'\r':''));
  }
  const replace=(prefix,value)=>{
    const i=lines.findIndex(l=>l.startsWith(prefix));
    if(i<0)throw Error('Linha não encontrada: '+prefix);
    // Keep the checkout's line ending (Windows working copies use CRLF).
    lines[i]=prefix+JSON.stringify(value)+');'+(lines[i].endsWith('\r')?'\r':'');
  };
  replace('export const CORMYR_HOUSES=Object.freeze(',houses);
  replace('export const CORMYR_HIERARCHY_AUDIT=Object.freeze(',audit);
  if(regions)replace('export const CORMYR_REGIONS=Object.freeze(',regions);
  return lines.join('\n');
}

const CSV=resolve(root,'docs/teia-relacoes/VALIDACAO-VASSALAGEM-173.csv');
const csvCell=v=>{const s=String(v??'');return /[;"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
/** The human-readable validation table, derived from the same archive. */
export function renderValidationCsv({houses}){
  const byId=new Map(houses.map(h=>[h.id,h]));
  const rows=[['id_casa','casa','regiao','status','id_suserano','suserano',
    'antigo_suserano','classificacao','nota_documental']];
  for(const h of houses)rows.push([h.id,h.name,h.region,h.extinct?'extinta':'existente',
    h.parentId??'',h.parentId?byId.get(h.parentId)?.name:'',
    h.formerParentId?byId.get(h.formerParentId)?.name:'',h.hierarchyKind,h.hierarchyNote??'']);
  return rows.map(r=>r.map(csvCell).join(';')).join('\n')+'\n';
}
/** Git stores LF; Windows checkouts use CRLF. Compare content, not line endings. */
export const sameText=(a,b)=>a.replace(/\r\n/g,'\n')===b.replace(/\r\n/g,'\n');
const withEolOf=(current,next)=>current.includes('\r\n')?next.replace(/\r?\n/g,'\r\n'):next.replace(/\r\n/g,'\n');

const HISTORY_REPORT=resolve(root,'docs/teia-relacoes/VALIDACAO-HISTORIAS-VASSALAGEM.md');
/**
 * Compare the free-text "Suserano:" line of each House history with the
 * archive. Histories are narrative and never rewritten here; the report only
 * tells the Narrator which ones disagree.
 */
export function auditHistories(archive,readHistory=p=>JSON.parse(readFileSync(resolve(root,'public/cormyr',p),'utf8')).text){
  const houses=archive.regions.flatMap(r=>r.houses);
  const byKey=new Map(houses.map(h=>[key(h.name),h.nobleId]));
  const nameOf=new Map(houses.map(h=>[h.nobleId,h.name]));
  const rows=[];
  for(const h of houses){
    if(!h.historyPath)continue;
    const text=readHistory(h.historyPath)??'';
    const lines=[...text.matchAll(/^[^\S\r\n]*(Suseran[oa][^:\r\n]*):[^\S\r\n]*(.*)$/gmi)]
      .filter(m=>!/anterior|antigo|original/i.test(m[1]));
    const parent=h.hierarchy?.parent?byKey.get(key(h.hierarchy.parent))??null:null;
    const former=h.hierarchy?.formerParent?byKey.get(key(h.hierarchy.formerParent))??null:null;
    const base={id:h.nobleId,name:h.name,archive:parent,former};
    // The Crown and extinct Houses have no suzerain in the archive: nothing to cite.
    if(!lines.length&&!parent)continue;
    if(!lines.length){rows.push({...base,status:'sem_linha',text:''});continue;}
    const pick=lines.find(m=>/vigente|1522/i.test(m[1]+m[2]))??lines[0];
    const raw=pick[2].trim();
    const head=raw.replace(/\(.*?\)/g,'').split(/[—,;.]| - /)[0].trim();
    let id=/coroa/i.test(head)?'phelles':byKey.get(key(head))??null;
    if(!id)for(const w of head.split(/\s+/))if(byKey.has(key(w))){id=byKey.get(key(w));break;}
    const status=!id?'nao_identificado':id===parent?'confere':
      id===former?'cita_anterior':'diverge';
    rows.push({...base,status,history:id,text:raw.slice(0,160)});
  }
  return {rows,nameOf};
}
export function renderHistoryReport({rows,nameOf}){
  const n=s=>rows.filter(r=>r.status===s);
  const name=id=>id?nameOf.get(id)??id:'—';
  const table=list=>list.length?['| Casa | Acervo (fonte única) | História diz |','| --- | --- | --- |',
    ...list.map(r=>`| ${r.name} | ${name(r.archive)} | ${r.text.replace(/\|/g,'/')||'—'} |`)].join('\n'):'Nenhuma.';
  return `# Histórias × acervo — vassalagem

Gerado por \`node scripts/firebase/generate-relations-catalog.mjs\` a partir de \`public/cormyr/data.js\`
e da linha "Suserano:" de \`public/cormyr/histories/*.json\`. **Não edite à mão.**

O acervo é a fonte única. As histórias são texto narrativo e não são reescritas
automaticamente: esta lista só aponta onde o texto e o acervo discordam.

- Conferem: ${n('confere').length}
- Citam o suserano anterior (\`formerParent\`): ${n('cita_anterior').length}
- Divergem do acervo: ${n('diverge').length}
- Suserano não identificado no texto: ${n('nao_identificado').length}
- Sem linha "Suserano:": ${n('sem_linha').length}

## Sem linha "Suserano:"
${table(n('sem_linha'))}

## Divergem do acervo — decidir qual está certo
${table(n('diverge'))}

## Citam o suserano anterior — história desatualizada
${table(n('cita_anterior'))}

## Suserano não identificado no texto
${table(n('nao_identificado'))}
`;
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const archive=readArchive();
  const derived=deriveCatalog(archive);
  const targets=[
    [CATALOG,renderCatalog(readFileSync(CATALOG,'utf8'),derived)],
    [CSV,renderValidationCsv(derived)],
    [HISTORY_REPORT,renderHistoryReport(auditHistories(archive))],
  ];
  const stale=targets.map(([file,next])=>{
    const current=readFileSync(file,'utf8');
    return [file,withEolOf(current,next),current];
  }).filter(([,next,current])=>!sameText(current,next));
  if(process.argv.includes('--check')){
    if(stale.length){
      console.error('Desatualizado em relação a data.js: '+stale.map(([f])=>f).join(', ')+
        '. Rode: node scripts/firebase/generate-relations-catalog.mjs');
      process.exit(1);
    }
    console.log('Catálogo, CSV e relatório de histórias conferem com public/cormyr/data.js.');
  }else{
    for(const [file,next] of stale)writeFileSync(file,next);
    console.log(stale.length?'Regenerado a partir de data.js: '+stale.map(([f])=>f).join(', '):
      'Catálogo, CSV e relatório já estavam atualizados.');
  }
}
