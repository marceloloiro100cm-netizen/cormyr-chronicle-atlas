/**
 * Copia uma versão pronta das Guerras Cormyrianas para game-build/.
 *
 *   npm run jogo -- <pasta do jogo>             copia, confere, testa e diz o que mudou
 *   npm run jogo -- <pasta do jogo> --check     só confere e diz o que mudaria
 *   npm run jogo -- <pasta> --deny <arquivo fora do repositório>
 *
 * O jogo é HTML, CSS e JS puros e vive no repositório público dele. Aqui entra só o que o
 * navegador usa, e FORA de public/: tudo o que está em public/ é entregue a qualquer
 * visitante, e o jogo só pode sair pela rota /jogo, que confere o acesso. Antes de gravar, o script recusa: tipo de arquivo inesperado,
 * atalho simbólico, peso demais, script de fora, código montado em texto, segredo,
 * e-mail, link do Google Drive e caminho temporário. --deny recebe uma lista de termos
 * (um por linha) que não podem aparecer; por ser sigilosa, ela nunca entra no git.
 *
 * Arte que nenhum código do jogo cita fica de fora.
 *
 * Campanha nova não pede mudança no site. O script abre cada pasta de campanhas/indice.js
 * com o registro do próprio jogo e tira dela generais, dificuldades, escolhas, tropas
 * únicas e conquistas; o conquistas.js da campanha, se houver, melhora as frases e aperta
 * os limites. Tudo vira DADO em src/server/firebase/game-contract.mjs, que o servidor usa
 * para conferir resultado, dar conquista e escrever o histórico.
 */
import {createHash} from 'node:crypto';
import {chmodSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve,sep} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import vm from 'node:vm';

export const GAME_LIMITS=Object.freeze({
  totalBytes:45*1024*1024,sequoiasBytes:1536*1024,hillmarchMediaBytes:10*1024*1024,hillmarchOstBytes:40*1024*1024,warnBytes:35*1024*1024,fileBytes:3*1024*1024,
  textBytes:2*1024*1024,files:2000,
});
/** Só isto sai da pasta do jogo; documentos, testes e ferramentas ficam lá. */
const ROOT_FILES=['index.html','LICENSE'];
const FOLDERS=['js','css','campanhas','assets'];
const TEXT=new Set(['html','js','css','json','svg','md','txt']);
const BINARY={
  webp:b=>b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP',
  png:b=>b.readUInt32BE(0)===0x89504e47,
  jpg:b=>b[0]===0xff&&b[1]===0xd8,
  ico:b=>b.readUInt32LE(0)===0x00010000,
  woff2:b=>b.toString('latin1',0,4)==='wOF2',
  mp3:b=>b.toString('latin1',0,3)==='ID3'||(b[0]===0xff&&(b[1]&0xe0)===0xe0),
  ogg:b=>b.toString('latin1',0,4)==='OggS',
};
const SECRETS=[
  ['chave de API do Google',/AIza[0-9A-Za-z_-]{30,}/],
  ['chave privada',/-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['credencial',/\b(?:ghp|gho|ghs|github_pat|sk|xox[abp])[-_][A-Za-z0-9_-]{16,}/],
  ['link do Google Drive',/(?:drive|docs)\.google\.com/i],
  ['caminho temporário',/(?:^|[\s"'`(=])\/(?:tmp|root|home)\/[a-z]/i],
  ['sessão de ferramenta',/claude\.ai\/|session_[0-9A-Za-z]{16,}/],
  ['e-mail',/[A-Z0-9._%+-]+@[A-Z0-9-]+(?:\.[A-Z0-9-]+)*\.[A-Z]{2,}/i],
];
/** Autores e licenças de terceiros citam contatos públicos: só estes textos podem ter e-mail. */
const EMAIL_ALLOWED=/^(?:LICENSE|assets\/(?:CREDITS\.md|licenses\/))/;
const CODE=[
  ['eval ou Function',/\beval\s*\(|\bnew\s+Function\b/],
  ['document.write',/document\.write(?:ln)?\s*\(/],
  ['conexão própria com a rede',/\b(?:XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/],
  ['leitura da sessão do site',/cormyr:firebase|document\.cookie/],
];

const fail=message=>{throw new Error(message);};
const extension=path=>/\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase()??'';

function collect(root){
  const files=[];
  const visit=(path)=>{
    const stat=lstatSync(join(root,path));
    if(stat.isSymbolicLink())fail(`Atalho simbólico recusado: ${path}`);
    if(stat.isDirectory()){
      for(const name of readdirSync(join(root,path)).sort()){
        if(name.startsWith('.'))fail(`Arquivo oculto recusado: ${path}/${name}`);
        visit(`${path}/${name}`);
      }
    }else if(stat.isFile())files.push({path,bytes:stat.size});
    else fail(`Tipo de arquivo recusado: ${path}`);
  };
  for(const name of ROOT_FILES){if(!existsSync(join(root,name)))fail(`Falta ${name} na pasta do jogo.`);visit(name);}
  for(const name of FOLDERS)if(existsSync(join(root,name)))visit(name);
  if(!files.some(f=>f.path==='assets/CREDITS.md'))fail('Falta assets/CREDITS.md: a arte precisa ir com os créditos.');
  return files;
}

/** Confere um texto e devolve os problemas, sem nunca repetir o trecho encontrado. */
export function textProblems(path,text,denied=[]){
  const found=[];
  for(const [name,pattern] of SECRETS){
    if(name==='e-mail'&&EMAIL_ALLOWED.test(path))continue;
    if(pattern.test(text))found.push(`${path}: ${name}`);
  }
  if(extension(path)==='js')for(const [name,pattern] of CODE)if(pattern.test(text))found.push(`${path}: ${name}`);
  if(['html','svg'].includes(extension(path))){
    if(/<script\b(?![^>]*\bsrc=)/i.test(text))found.push(`${path}: script embutido`);
    if(/<script\b[^>]*\bsrc=["']?(?:[a-z]+:)?\/\//i.test(text))found.push(`${path}: script de fora`);
    if(/<[^>]+\son[a-z]+\s*=/i.test(text))found.push(`${path}: evento embutido no HTML`);
    if(/<(?:iframe|object|embed|base|form)\b/i.test(text))found.push(`${path}: elemento não permitido`);
  }
  if(extension(path)==='css'&&/(?:@import|url\()\s*["']?(?:[a-z]+:)?\/\//i.test(text))found.push(`${path}: estilo de fora`);
  const plain=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if(denied.some(term=>plain.includes(term)))found.push(`${path}: termo da lista reservada`);
  return found;
}

const ID=/^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const OPS=['=','!=','>=','<=','tem','naoTem'];
/** Uma frase por escolha no histórico. O teto aqui é do catálogo inteiro da campanha; o servidor segue aceitando até 200 marcas por partida. */
const PHRASE_MAX=90,MARKS_MAX=400;
/** O motor e o registro, na ordem em que o index.html do jogo os carrega. */
const ENGINE=['registro','comum','comum-textos','mundo','mecanicas','batalha','campanha','conquistas'].map(n=>`js/${n}.js`);
/** Sem conquistas.js, uma campanha vale com estes limites largos: nada impossível, nada fino. */
const DEFAULT_LIMITS={vitoria:{meses:1,vitorias:1,abatidos:1},teto:{versao:999,meses:600,ano:9999,batalhas:600,vitorias:600,derrotas:300,
  batalhasAMao:600,baixas:60000,recuperados:60000,abatidos:120000,incursoes:400,decretos:200,valas:99}};
const DEFAULT_POINTS={base:1000,tempo:{rapido:30,lento:130,vale:600},nomes:{teto:1500,vale:400},derrota:{cada:40,teto:200},
  dificuldade:{recruta:1,veterano:1.5,implacavel:2.2}};

/**
 * Abre as campanhas num ambiente vazio e devolve só JSON.
 * O node:vm não é uma prisão: serve para código revisado do próprio projeto, nunca de terceiros.
 */
function openCampaigns(contents){
  const run=(path)=>{
    if(!contents.has(path))fail(`Falta ${path} na pasta do jogo.`);
    try{vm.runInContext(contents.get(path).toString('utf8'),box,{timeout:5000,filename:path});}
    catch(error){fail(`${path}: ${error?.message??'não abriu'}`);}
  };
  const box=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
  vm.runInContext('globalThis.window=globalThis;globalThis.console={log(){},warn(){},error(){}};',box);
  for(const path of [...ENGINE,'campanhas/indice.js'])run(path);
  const read=code=>JSON.parse(vm.runInContext(`JSON.stringify(${code})`,box,{timeout:5000})??'null');
  const found=[];
  for(const folder of read('CAMPANHAS.indice')){
    if(!/^campanhas\/[a-z0-9-]+$/.test(folder))fail(`Pasta de campanha fora do padrão: ${folder}`);
    const before=read('CAMPANHAS.lista().map(m=>m.id)');
    vm.runInContext(`CAMPANHAS.lendo=${JSON.stringify(folder)}`,box);run(folder+'/manifesto.js');vm.runInContext('CAMPANHAS.lendo=null',box);
    const manifest=read('CAMPANHAS.lista()').find(m=>!before.includes(m.id));
    if(!manifest||!ID.test(manifest.id))fail(`${folder}/manifesto.js não registrou uma campanha com id válido.`);
    if(manifest.situacao!=='disponivel')continue;
    for(const file of manifest.arquivos)run(`${folder}/${file}`);
    if(manifest.conta)run(`${folder}/${manifest.conta}`);
    const key=JSON.stringify(manifest.id);
    found.push({manifest,declared:read(`CONQUISTAS.CAMPANHAS[${key}]||null`),data:read(`(D=>({
      generais:D.GENERAIS,dificuldades:D.DIFICULDADES,unicas:D.UNICAS,lugares:D.NOS.length-1,conquistas:D.CONQUISTAS,
      cartas:Object.entries(D.CARTAS).map(([id,c])=>({id,titulo:c.titulo,atos:(c.quando||{}).ato||[],arte:c.arte||null,opcoes:(c.opcoes||[]).map((o,i,l)=>({id:o.id||(o.marca&&l.filter(x=>x.marca===o.marca).length===1?o.marca:'op'+(i+1)),marca:o.marca||null,nome:o.nome,marcas:[o.marca].concat(Object.values(o.sorteio||{}).map(x=>x&&x.marca)).filter(Boolean)}))}))
    }))(CAMPANHAS.montar(${key}))`)});
  }
  if(!found.length)fail('Nenhuma campanha disponível em campanhas/indice.js.');
  return {found,common:read('{c:CONQUISTAS.COMUNS,p:CONQUISTAS.PATENTES,q:CONQUISTAS.PONTOS_PATENTE,f:CONQUISTAS.CAMPOS}')};
}

const names=object=>Object.fromEntries(Object.entries(object??{}).filter(([,v])=>v).map(([id,v])=>[id,String(v.nome)]));
/** O que o conquistas.js da campanha declara vale mais; o que ele não diz sai dos dados do jogo. */
function campaignContract({manifest,declared,data}){
  const marcas={},own=declared??{};
  // Cartas com escolha, para o Hall dos Comandantes. A chave de cada decisão é "carta.opcao".
  const decisoes=Object.fromEntries(data.cartas.filter(c=>c.opcoes.length>1).map(c=>[c.id,{titulo:c.titulo,atos:c.atos,arte:c.arte,
    opcoes:c.opcoes.map(o=>({id:o.id,nome:String(o.nome).replace(/\.$/,''),...(o.marca?{marca:o.marca}:{})}))}]));
  for(const card of data.cartas)for(const option of card.opcoes)for(const mark of option.marcas)
    marcas[mark]??=`${card.titulo}: ${String(option.nome).replace(/\.$/,'')}`;
  const limits=own.limites??{};
  return {id:manifest.id,nome:own.nome??manifest.nome,epoca:own.epoca??manifest.anos??manifest.era??'',
    generais:{...names(data.generais),...own.generais},dificuldades:{...names(data.dificuldades),...own.dificuldades},
    limites:{vitoria:{...(declared?{}:DEFAULT_LIMITS.vitoria),...limits.vitoria},
      teto:{...DEFAULT_LIMITS.teto,lugares:data.lugares,lugaresTotal:data.lugares,...limits.teto}},
    pontos:own.pontos??DEFAULT_POINTS,unicas:{...names(data.unicas),...own.unicas},marcas:{...marcas,...own.marcas},exclusivas:own.exclusivas??[],decisoes};
}

export function readContract(contents){
  const {found,common:{c,p,q,f}}=openCampaigns(contents);
  const campanhas={},conquistas=[...c];
  for(const item of found){
    const id=item.manifest.id,rest=campanhas[id]=campaignContract(item),taken=new Set(conquistas.map(a=>a.id));
    // A lista do conquistas.js primeiro; a de dados.js completa, sem repetir.
    for(const a of [...(item.declared?.conquistas??[]),...item.data.conquistas.filter(a=>a.escopo===id)])
      if(!taken.has(a.id)||(item.declared?.conquistas??[]).includes(a)){conquistas.push(a);taken.add(a.id);}
    for(const [kind,list] of Object.entries({geral:rest.generais,dificuldade:rest.dificuldades,marca:rest.marcas,'tropa única':rest.unicas}))
      for(const [key,text] of Object.entries(list))
        if(!/^[\w-]{1,40}$/.test(key)||typeof text!=='string'||!text||text.length>PHRASE_MAX)fail(`Campanha ${id}: ${kind} "${key}" sem frase ou com mais de ${PHRASE_MAX} letras.`);
    for(const [card,d] of Object.entries(rest.decisoes)){
      const keys=d.opcoes.map(o=>o.id);
      if(!/^[\w-]{1,40}$/.test(card)||keys.some(k=>!/^[\w-]{1,40}$/.test(k))||new Set(keys).size!==keys.length)fail(`Campanha ${id}: carta ${card} com opção repetida ou id inválido.`);
    }
    if(Object.keys(rest.marcas).length>MARKS_MAX)fail(`Campanha ${id}: mais de ${MARKS_MAX} marcas.`);
    for(const group of rest.exclusivas)for(const mark of group)if(!rest.marcas[mark])fail(`Campanha ${id}: marca sem frase, ${mark}`);
  }
  const fields=new Set([...Object.values(f).flat(),'venceu','campanhas','vitoriasPorDif','geraisVencedores']);
  const seen=new Set();
  for(const item of conquistas){
    if(!ID.test(item.id??'')||seen.has(item.id))fail(`Conquista repetida ou com id inválido: ${item.id}`);
    seen.add(item.id);
    for(const key of ['nome','texto','icone'])if(typeof item[key]!=='string'||!item[key])fail(`Conquista ${item.id} sem "${key}".`);
    if(item.escopo!=='comum'&&!campanhas[item.escopo])fail(`Conquista ${item.id} com escopo desconhecido.`);
    if(!Array.isArray(item.todos)||!item.todos.length)fail(`Conquista ${item.id} sem condição.`);
    for(const t of item.todos){
      if(!OPS.includes(t.op)||!fields.has(String(t.campo).split('.')[0])||!['string','number','boolean'].includes(typeof t.valor))
        fail(`Conquista ${item.id} com condição inválida.`);
      const known={marcas:'marcas',unicas:'unicas',unicasPerdidas:'unicas',geral:'generais',dif:'dificuldades'}[t.campo];
      if(known&&item.escopo!=='comum'&&!campanhas[item.escopo][known][t.valor])
        fail(`Conquista ${item.id} usa ${t.campo} que a campanha não tem: ${t.valor}`);
    }
    // Os desenhos comuns ficam em assets-data.js; os que só a campanha usa, no arte.js dela.
    const drawn=['js/assets-data.js',...found.filter(x=>x.manifest.id===item.escopo).map(x=>x.manifest.pasta+'/arte.js')];
    if(!drawn.some(path=>contents.get(path)?.includes(`i-${item.icone}\\"`)))fail(`Conquista ${item.id}: o jogo não tem o ícone ${item.icone} (js/assets-data.js ou arte.js da campanha).`);
  }
  return {campos:f,conquistas,patentes:p,pontosPatente:q,campanhas};
}
export function contractModule(contract){
  return '// Gerado por scripts/import-game-build.mjs a partir do jogo. Não edite à mão.\n'+
    `export const GAME_CONTRACT = ${JSON.stringify(contract,null,1)};\n`;
}

/**
 * Arte sem uso: nem o nome aparece no código. Quando o código monta o nome em partes
 * (`insignias/patente-${i}`), tudo o que começa daquele jeito fica.
 */
export function unusedAssets(contents){
  const code=[...contents].filter(([path])=>/^(?:js|css|campanhas)\/|^index\.html$/.test(path)&&/\.(?:js|css|html)$/.test(path))
    // A lista geral de arquivos cita tudo e não prova uso.
    .map(([,data])=>data.toString('utf8').replace(/"?arquivos"?:\s*\["[^\]]*\]|"arquivos":\s*\[[^\]]*\]/g,'')).join('\n');
  const built=[...new Set([...code.matchAll(/([\w-]+\/[\w-]*)\$\{/g)].map(m=>m[1]))];
  return [...contents.keys()].filter(path=>path.startsWith('assets/')&&path!=='assets/CREDITS.md'&&!path.startsWith('assets/licenses/')&&
    !built.some(start=>path.startsWith('assets/'+start))&&!code.includes(path.split('/').at(-1).replace(/\.[^.]+$/,'')));
}

const canonical=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:1)):x);
const oldContract=siteRoot=>{
  const path=join(siteRoot,'src/server/firebase/game-contract.mjs');
  if(!existsSync(path))return null;
  const text=readFileSync(path,'utf8');
  return JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
};
/** O que muda para o jogador e para o servidor, em poucas linhas. O que some merece atenção: há salvos antigos. */
export function describeChanges(siteRoot,contract,contents){
  const old=oldContract(siteRoot),lines=[],build=join(siteRoot,'game-build');
  const compare=(label,before,after)=>{
    const a=Object.keys(before??{}),b=Object.keys(after),added=b.filter(k=>!(k in (before??{}))),gone=a.filter(k=>!(k in after));
    const changed=b.filter(k=>k in (before??{})&&canonical(before[k])!==canonical(after[k]));
    if(added.length)lines.push(`+ ${label}: ${added.length} (${added.slice(0,6).join(', ')}${added.length>6?'…':''})`);
    if(changed.length)lines.push(`~ ${label}: ${changed.length} (${changed.slice(0,6).join(', ')}${changed.length>6?'…':''})`);
    if(gone.length)lines.push(`ATENÇÃO, saiu de ${label}: ${gone.join(', ')}`);
  };
  const byId=list=>Object.fromEntries((list??[]).map(a=>[a.id,a]));
  compare('campanhas',Object.fromEntries(Object.keys(old?.campanhas??{}).map(k=>[k,1])),Object.fromEntries(Object.keys(contract.campanhas).map(k=>[k,1])));
  compare('conquistas',byId(old?.conquistas),byId(contract.conquistas));compare('patentes',byId(old?.patentes),byId(contract.patentes));
  for(const [id,c] of Object.entries(contract.campanhas))for(const key of ['generais','dificuldades','marcas','unicas','limites'])
    compare(`${key} de ${id}`,old?.campanhas?.[id]?.[key],c[key]);
  let added=0,changed=0;const listed=existsSync(join(build,'manifesto.json'))?Object.keys(JSON.parse(readFileSync(join(build,'manifesto.json'),'utf8')).arquivos):[];
  for(const [path,data] of contents){
    if(!existsSync(join(build,path)))added++;else if(!readFileSync(join(build,path)).equals(data))changed++;
  }
  lines.push(`arquivos: ${added} novos, ${changed} mudaram, ${listed.filter(p=>!contents.has(p)).length} saíram`);
  return lines;
}

export function importGameBuild({from,siteRoot,check=false,denied=[],log=()=>{}}){
  const root=resolve(from),target=join(siteRoot,'game-build');
  if(!existsSync(root)||!lstatSync(root).isDirectory())fail('A pasta do jogo não existe.');
  if((root+sep).startsWith(resolve(siteRoot)+sep))fail('A origem não pode ser o próprio site.');
  if(existsSync(join(siteRoot,'public/jogo')))fail('Apague public/jogo: ali o jogo ficaria aberto a qualquer visitante.');
  const contents=new Map(collect(root).map(({path})=>[path,readFileSync(join(root,path))]));
  if(!contents.has('js/conta.js'))fail('Falta js/conta.js: este jogo é anterior à conta do jogador.');
  const dropped=unusedAssets(contents);for(const path of dropped)contents.delete(path);
  const files=[...contents].map(([path,data])=>({path,bytes:data.length})).sort((x,y)=>x.path<y.path?-1:1);
  const total=files.reduce((sum,f)=>sum+f.bytes,0),problems=[],hash=createHash('sha256');
  if(files.length>GAME_LIMITS.files)problems.push(`Arquivos demais: ${files.length} (limite ${GAME_LIMITS.files})`);
  // O pacote por demanda tem teto próprio. A verba do jogo base permanece em 45 MiB.
  const mediaBytes=files.filter(f=>/^campanhas\/cerco-de-hillmarch\/media\/[a-zA-Z0-9-]+\.(webp|mp3)$/.test(f.path)).reduce((a,f)=>a+f.bytes,0);
  if(mediaBytes>GAME_LIMITS.hillmarchMediaBytes)problems.push('Mídia de Hillmarch acima de 10 MiB');
  const ostRoot='campanhas/cerco-de-hillmarch/media/ost/';
  const ostFiles=files.filter(f=>f.path.startsWith(ostRoot));
  const ostBytes=ostFiles.reduce((a,f)=>a+f.bytes,0);
  if(ostFiles.length){
    const ids=Array.from({length:15},(_,n)=>String(n+1).padStart(2,'0'));
    const expected=new Set(['index.json',...ids.map(id=>id+'.mp3')]);
    if(ostFiles.length!==expected.size||ostFiles.some(f=>!expected.has(f.path.slice(ostRoot.length))))
      problems.push('OST de Hillmarch incompleta ou com arquivo inesperado');
    try{
      const index=JSON.parse(contents.get(ostRoot+'index.json').toString('utf8'));
      if(index.version!==1||JSON.stringify(index.tracks)!==JSON.stringify(ids))
        problems.push('Índice da OST de Hillmarch inválido');
    }catch{problems.push('Índice da OST de Hillmarch inválido');}
  }
  if(ostBytes>GAME_LIMITS.hillmarchOstBytes)problems.push('OST de Hillmarch acima de 40 MiB');
  const quadros=files.filter(f=>/^assets\/helmlands\/lorelei-(?:[1-9]|1[0-6])\.webp$/.test(f.path));
  const sequoiasBytes=quadros.reduce((a,f)=>a+f.bytes,0);
  if(quadros.length && quadros.length!==16)problems.push('Sequência das Sequoias incompleta');
  if(sequoiasBytes>GAME_LIMITS.sequoiasBytes)problems.push('Ilustrações das Sequoias acima de 1,5 MiB');
  if(total-mediaBytes-ostBytes-sequoiasBytes>GAME_LIMITS.totalBytes)problems.push(`Peso demais: ${(total/1048576).toFixed(1)} MB (limite ${GAME_LIMITS.totalBytes/1048576} MB)`);
  for(const {path,bytes} of files){
    const ext=path==='LICENSE'?'txt':extension(path),data=contents.get(path);
    hash.update(path).update('\0').update(data).update('\0');
    if(TEXT.has(ext)){
      if(bytes>GAME_LIMITS.textBytes)problems.push(`${path}: texto grande demais`);
      problems.push(...textProblems(path,data.toString('utf8'),denied));
    }else if(BINARY[ext]){
      if(bytes>GAME_LIMITS.fileBytes)problems.push(`${path}: ${(bytes/1048576).toFixed(1)} MB (limite ${GAME_LIMITS.fileBytes/1048576} MB por arquivo)`);
      if(data.length<12||!BINARY[ext](data))problems.push(`${path}: o conteúdo não é ${ext}`);
    }else problems.push(`${path}: tipo de arquivo não permitido`);
  }
  if(problems.length)fail('A cópia foi recusada:\n- '+problems.slice(0,40).join('\n- ')+(problems.length>40?`\n- e mais ${problems.length-40}`:''));
  const version=hash.digest('hex').slice(0,12);
  const contract=readContract(contents);
  const result={version,files:files.length,bytes:total,campaigns:Object.keys(contract.campanhas),dropped:dropped.length,
    changes:describeChanges(siteRoot,contract,contents)};
  if(total>GAME_LIMITS.warnBytes)log(`Atenção: ${(total/1048576).toFixed(1)} MB, perto do limite.`);
  if(check)return result;
  // Grava ao lado e troca no fim: uma cópia interrompida nunca deixa meio jogo no ar.
  const staging=mkdtempSync(join(siteRoot,'.game-build-'));
  try{
    for(const [path,data] of contents){mkdirSync(dirname(join(staging,path)),{recursive:true});writeFileSync(join(staging,path),data);}
    // O manifesto é a lista do que a rota /jogo pode entregar.
    writeFileSync(join(staging,'manifesto.json'),JSON.stringify({versao:version,bytes:total,campanhas:result.campaigns,
      arquivos:Object.fromEntries(files.map(f=>[f.path,{bytes:f.bytes}]))},null,1)+'\n');
    chmodSync(staging,0o755);
    rmSync(target,{recursive:true,force:true});
    renameSync(staging,target);
  }finally{rmSync(staging,{recursive:true,force:true});}
  writeFileSync(join(siteRoot,'src/server/firebase/game-contract.mjs'),contractModule(contract));
  return result;
}

export function readDeniedTerms(file,siteRoot){
  const path=resolve(file);
  if(path.startsWith(resolve(siteRoot)+sep))fail('A lista reservada não pode ficar dentro do repositório.');
  return readFileSync(path,'utf8').split('\n').map(line=>line.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase())
    .filter(line=>line.length>=4&&!line.startsWith('#'));
}

/** A lista curta: cópia, contrato, conta, acesso e arquivos. Menos de meio minuto. */
const TESTS=['scripts/import-game-build.test.mjs','src/server/firebase/game-account-service.test.mjs','src/server/firebase/game-files.test.mjs'];

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),deny=args.indexOf('--deny'),check=args.includes('--check');
  const from=args.find((a,i)=>!a.startsWith('--')&&(deny<0||i!==deny+1));
  const siteRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..');
  try{
    if(!from)fail('Uso: npm run jogo -- <pasta do jogo> [--check] [--deny <lista>]');
    const r=importGameBuild({from,siteRoot,check,denied:deny>=0?readDeniedTerms(args[deny+1],siteRoot):[],log:m=>console.log(m)});
    console.log(`${check?'Conferido, nada foi gravado':'Copiado'}: versão ${r.version}, ${r.files} arquivos, ${(r.bytes/1048576).toFixed(1)} MB, campanhas: ${r.campaigns.join(', ')}. Arte sem uso deixada de fora: ${r.dropped}.`);
    console.log('O que mudou:\n  '+r.changes.join('\n  '));
    if(!check){
      const t=spawnSync(process.execPath,['--test','--test-reporter=dot',...TESTS],{cwd:siteRoot,encoding:'utf8'});
      if(t.status!==0){console.error(t.stdout.slice(-3000));fail('Os testes falharam: não publique.');}
      console.log('Testes: passaram. Falta conferir a diferença, fazer o commit de game-build/ e game-contract.mjs, e publicar.');
    }
  }catch(error){console.error(error instanceof Error?error.message:'Falha na cópia.');process.exitCode=1;}
}
