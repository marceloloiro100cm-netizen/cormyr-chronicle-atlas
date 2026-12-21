/* Apresentação editorial das Casas Nobres.
 * Nunca altera o catálogo ou os documentos históricos de origem.
 * A remoção de duplicatas exige equivalência exata após normalização tipográfica.
 */
(function(root){
 'use strict';
 const clean=value=>String(value??'').replace(/\uFEFF/g,'').replace(/\u00a0/g,' ').replace(/[ \t]+/g,' ').trim();
 const normalize=value=>clean(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR')
  .replace(/[“”"']/g,'').replace(/\s*cv\b/gi,' CV').replace(/\s+/g,' ')
  .replace(/[.,;:!?]+$/g,'').replace(/^(?:casa|house)\s+/,'').trim();
 const isMissingPlace=value=>/^(?:sem cidade|sem castelo|não informado|nao informado|não definido|nao definido|no city|no castle|none|not recorded|not stated|sin ciudad|sin castillo|no informad[oa]|no definid[oa]|ninguno|ninguna|—|-)?$/i.test(clean(value));
 const labelKeys={
  nome:'leader',idade:'age',raca:'race',titulo:'titles',titulos:'titles',
  suserano:'suzerain',fundacao:'founding',brasao:'symbol',cores:'colors',
  lema:'motto',castelo:'castle',cidade:'city',
  // English archive (histories.en): same fields under the translated labels.
  name:'leader',age:'age',race:'race',title:'titles',titles:'titles',
  liege:'suzerain',founded:'founding',arms:'symbol',colors:'colors','house colors':'colors',
  motto:'motto',castle:'castle',city:'city',
  // Spanish archive (histories.es).
  nombre:'leader',edad:'age',raza:'race','senor feudal':'suzerain','senora feudal':'suzerain',
  fundacion:'founding',blason:'symbol',colores:'colors','colores de la casa':'colors',castillo:'castle',ciudad:'city',
 };
 const sourceLabels=new Set(Object.keys(labelKeys).concat(['fama','vassalos','mansao em suzail','regente','regencia','condicao','precedencia','ramo',
  'renown','vassals','manor in suzail','regent','regency','condition','precedence','branch',
  'vasallos','mansion en suzail','regencia','condicion','precedencia','rama']));
 const hues={
  branco:'#f5f1e8',preto:'#25252c',vermelho:'#a93236',azul:'#356ca4',
  verde:'#48764a',roxo:'#714c82',prata:'#aeb9c5',ouro:'#c79a37',
  dourado:'#c79a37',amarelo:'#d4b348',laranja:'#cf742f',bronze:'#ad7849',
  cinza:'#85858b',marrom:'#806044',vinho:'#772f4e',lilas:'#ac8bb7',
  ferro:'#66656b',ambar:'#cd923e',rosa:'#b77390',
  white:'#f5f1e8',black:'#25252c',red:'#a93236',blue:'#356ca4',green:'#48764a',purple:'#714c82',
  silver:'#aeb9c5',gold:'#c79a37',golden:'#c79a37',yellow:'#d4b348',orange:'#cf742f',
  gray:'#85858b',grey:'#85858b',brown:'#806044',wine:'#772f4e',lilac:'#ac8bb7',iron:'#66656b',amber:'#cd923e',pink:'#b77390',
  blanco:'#f5f1e8',negro:'#25252c',rojo:'#a93236',purpura:'#714c82',morado:'#714c82',plata:'#aeb9c5',plateado:'#aeb9c5',
  oro:'#c79a37',amarillo:'#d4b348',naranja:'#cf742f',bronce:'#ad7849',gris:'#85858b',marron:'#806044',
  vino:'#772f4e',lila:'#ac8bb7',hierro:'#66656b',
 };
 function colorTokens(value){
  const raw=clean(value);
  if(!raw)return [];
  const parts=raw.split(/\s*(?:,|&|\be\b|\band\b|\by\b)\s*/i).map(clean).filter(Boolean);
  return parts.map(part=>{
   const label=part.charAt(0).toLocaleUpperCase('pt-BR')+part.slice(1);
   const words=normalize(part).split(/[\s-]/);
   // English puts the shade first ("Sky blue"), so fall back to any colour word.
   const key=hues[words[0]]?words[0]:words.find(word=>hues[word]);
   return {label,swatch:hues[key]||null};
  });
 }
 function originalValue(key,house){
  if(key==='suzerain')return house?.hierarchy?.parent||'';
  return house?.[key]||'';
 }
 function matchesStructured(key,value,house){
  const expected=originalValue(key,house);
  return Boolean(clean(expected))&&normalize(expected)===normalize(value);
 }
 function parseHistory(raw,house){
  const lines=String(raw??'').replace(/\uFEFF/g,'').split(/\r?\n/);
  const preface=[],supplemental=[];
  let position=0,sawMetadata=false,removedHouseHeading=false;
  while(position<lines.length&&position<42){
   const line=clean(lines[position]);
   if(!line){position++;continue;}
   // O nome da Casa já está no cabeçalho estruturado.
   if(!removedHouseHeading&&normalize(line)===normalize(house?.name||'')&&position<5){
    removedHouseHeading=true;position++;continue;
   }
   if(/^(livro|libro|book)\s+[IVX]+\s+—/i.test(line))break;
   const matched=line.match(/^([^:]{2,45}):\s*(.+)$/);
   const label=matched?clean(matched[1]):'';
   const key=normalize(label);
   if(matched&&sourceLabels.has(key)){
    sawMetadata=true;
    const value=clean(matched[2]);
    const field=labelKeys[key];
    // Apenas valores efetivamente repetidos são omitidos do corpo apresentado.
    if(!field||!matchesStructured(field,value,house))supplemental.push({label,value});
    position++;
    continue;
   }
   if(!sawMetadata&&preface.length<3&&line.length<=165&&position<8){
    preface.push(line);position++;continue;
   }
   break;
  }
  const body=lines.slice(position).map(clean).filter(Boolean).map(line=>{
   if(/^[_━─—-]{4,}$/.test(line))return {type:'separator',text:''};
   const isHeading=line.length>=4&&line.length<100&&!/[.!?;:]["”'’»]?$/.test(line)&&!line.includes(':')&&!/^[“"'‘«\d•–—]/.test(line);
   return {type:isHeading?'heading':'paragraph',text:line};
  });
  return {preface,supplemental,body};
 }
 /* Somente a apresentação da história; não modifica documentos nem as fichas principais. */
 const absentMetadata=/^(?:-|—|–|n\/?a|n\.?\s*a\.?|não\s+informad[oa]s?|nao\s+informad[oa]s?|não\s+definid[oa]s?(?:\s+no\s+acervo)?|nao\s+definid[oa]s?(?:\s+no\s+acervo)?|sem\s+(?:vassal(?:o|os)|cidade|castelo|fama|registro)|nenhum(?:a|s|as)?|none|no\s+(?:vassals?|city|castle|renown|record)|not\s+(?:recorded|stated)|sin\s+(?:vasallos?|ciudad|castillo|fama|registro)|no\s+(?:informad[oa]s?|definid[oa]s?)|ningun[oa]s?)$/i;
 function metadataVisible(value){
  const plain=clean(value).replace(/[.!;,\s]+$/g,'').trim();
  return Boolean(plain)&&!absentMetadata.test(plain);
 }
 const numberedChapter=/^(?:[IVXLCDM]{1,8}\s*[.)]\s+|\d{1,2}[.)]\s+|(?:cap[ií]tulo|ato|parte|livro|libro|book)\s+(?:[IVXLCDM\d]+|\w+))/i;
 function historyDisplayModel(parsed){
  const source=parsed||{},body=Array.isArray(source.body)?source.body:[],
   preface=Array.isArray(source.preface)?source.preface:[],
   supplemental=Array.isArray(source.supplemental)?source.supplemental:[];
  const metadata=supplemental.filter(item=>clean(item?.label)&&metadataVisible(item?.value));
  const headings=body.map((item,index)=>item?.type==='heading'&&clean(item.text)?{index,text:item.text}:null).filter(Boolean);
  const hasExplicitChapters=headings.some(entry=>numberedChapter.test(entry.text));
  const entries=[];let primary=0,previousHeadingIndex=-2;
  for(const entry of headings){
   const isSubsection=hasExplicitChapters
    ?!numberedChapter.test(entry.text)
    :entry.index===previousHeadingIndex+1;
   const level=isSubsection?2:1;
   if(level===1)primary++;
   entries.push({
    index:entry.index,id:'noble-history-section-'+entry.index,title:entry.text,level,
    number:level===1?String(primary).padStart(2,'0'):null,
   });
   previousHeadingIndex=entry.index;
  }
  const hasText=Boolean(preface.some(clean)||body.some(item=>clean(item?.text)));
  return {
   metadata:hasText?metadata:[],preface,body,entries,hasText,
   showToc:hasText&&entries.length>=2,longToc:entries.length>10,
  };
 }
 root.CORMYR_NOBILITY_FORMAT=Object.freeze({clean,normalize,isMissingPlace,colorTokens,parseHistory,metadataVisible,historyDisplayModel});
})(window);
