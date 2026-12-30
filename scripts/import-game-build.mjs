/**
 * Copia uma versão pronta das Guerras Cormyrianas para game-build/.
 *
 *   node scripts/import-game-build.mjs --from <pasta do jogo>
 *   node scripts/import-game-build.mjs --from <pasta> --check       (só confere, não grava)
 *   node scripts/import-game-build.mjs --from <pasta> --deny <arquivo fora do repositório>
 *
 * O jogo é HTML, CSS e JS puros e vive no repositório público dele. Aqui entra só o que o
 * navegador usa, e FORA de public/: tudo o que está em public/ é entregue a qualquer
 * visitante, e o jogo só pode sair pela rota /jogo, que confere o acesso. Antes de gravar, o script recusa: tipo de arquivo inesperado,
 * atalho simbólico, peso demais, script de fora, código montado em texto, segredo,
 * e-mail, link do Google Drive e caminho temporário. --deny recebe uma lista de termos
 * (um por linha) que não podem aparecer; por ser sigilosa, ela nunca entra no git.
 *
 * Arte que nenhum código do jogo cita fica de fora. Se o jogo ainda não traz a conta do
 * jogador (js/conta.js), o script acrescenta a de scripts/game-account/ e liga os arquivos
 * no index.html; quando o jogo trouxer a dele, vale a dele.
 *
 * As conquistas, patentes e limites do jogo também saem daqui, como DADOS, para
 * src/server/firebase/game-contract.mjs: o servidor confere os resultados com a
 * mesma lista que o jogador vê, e ninguém copia nada à mão.
 */
import {createHash} from 'node:crypto';
import {chmodSync,existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,renameSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import vm from 'node:vm';

export const GAME_LIMITS=Object.freeze({
  totalBytes:45*1024*1024,warnBytes:35*1024*1024,fileBytes:3*1024*1024,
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
/** Lê os dados de conquistas do jogo num ambiente vazio e devolve só JSON conferido.
 * O node:vm não é uma prisão: serve para código revisado do próprio projeto, nunca de terceiros. */
export function readContract(contents){
  if(!contents.has('js/conquistas.js'))fail('Falta js/conquistas.js na pasta do jogo.');
  const packs=[...contents.keys()].filter(path=>/^campanhas\/[^/]+\/conquistas\.js$/.test(path)).sort();
  if(!packs.length)fail('Nenhuma campanha tem conquistas.js.');
  const sandbox=vm.createContext(Object.create(null),{codeGeneration:{strings:false,wasm:false}});
  for(const file of ['js/conquistas.js',...packs])vm.runInContext(contents.get(file).toString('utf8'),sandbox,{timeout:1000,filename:file});
  const raw=vm.runInContext('JSON.stringify({c:CONQUISTAS.COMUNS,p:CONQUISTAS.PATENTES,q:CONQUISTAS.PONTOS_PATENTE,f:CONQUISTAS.CAMPOS,g:CONQUISTAS.CAMPANHAS})',sandbox,{timeout:1000});
  const {c,p,q,f,g}=JSON.parse(raw);
  const campanhas={},conquistas=[...c];
  for(const [id,data] of Object.entries(g)){
    if(!ID.test(id)||data.id!==id)fail(`Campanha com id inválido: ${id}`);
    const {conquistas:own,...rest}=data;campanhas[id]=rest;conquistas.push(...own);
    for(const key of ['nome','generais','dificuldades','limites','pontos','marcas','exclusivas'])
      if(!rest[key])fail(`Campanha ${id} sem "${key}".`);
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
      if(t.campo==='marcas'&&item.escopo!=='comum'&&!campanhas[item.escopo].marcas[t.valor])
        fail(`Conquista ${item.id} usa marca desconhecida: ${t.valor}`);
    }
    if(!contents.get('js/assets-data.js')?.includes(`i-${item.icone}\\"`)&&!contents.has(`assets/${item.icone}.webp`))
      fail(`Conquista ${item.id} sem o ícone ${item.icone}.`);
  }
  return {campos:f,conquistas,patentes:p,pontosPatente:q,campanhas};
}
export function contractModule(contract){
  return '// Gerado por scripts/import-game-build.mjs a partir do jogo. Não edite à mão.\n'+
    `export const GAME_CONTRACT = ${JSON.stringify(contract,null,1)};\n`;
}

/** Camada da conta: arquivos novos do jogo, guardados aqui até entrarem no repositório dele. */
const ACCOUNT_LAYER=['js/conquistas.js','campanhas/marcha-de-ferro/conquistas.js','js/conta.js','js/conta-telas.js','css/conta.css'];
export function withAccountLayer(contents,layerRoot){
  if(contents.has('js/conta.js'))return false;
  for(const path of ACCOUNT_LAYER)contents.set(path,readFileSync(join(layerRoot,path)));
  const html=contents.get('index.html').toString('utf8');
  const scripts=ACCOUNT_LAYER.filter(p=>p.endsWith('.js')).map(p=>`<script src="${p}"></script>`).join('\n');
  if(!html.includes('<script src="js/principal.js"></script>')||!html.includes('</head>'))
    fail('index.html mudou: não sei onde ligar a conta do jogador.');
  contents.set('index.html',Buffer.from(html
    .replace('</head>','<link rel="stylesheet" href="css/conta.css">\n</head>')
    .replace('<script src="js/principal.js"></script>',tag=>`${tag}\n${scripts}`)));
  return true;
}
/**
 * Arte sem uso: nem o nome aparece no código. O jogo escreve os nomes inteiros, então a
 * busca é segura; casas ficam de fora dela, porque lá o nome é montado em partes.
 */
export function unusedAssets(contents){
  const code=[...contents].filter(([path])=>/^(?:js|css|campanhas)\/|^index\.html$/.test(path)&&/\.(?:js|css|html)$/.test(path))
    // A lista geral de arquivos cita tudo e não prova uso.
    .map(([,data])=>data.toString('utf8').replace(/"arquivos":\s*\[[^\]]*\]/,'')).join('\n');
  return [...contents.keys()].filter(path=>path.startsWith('assets/')&&path!=='assets/CREDITS.md'&&
    !/^assets\/(?:licenses|casas)\//.test(path)&&!code.includes(path.split('/').at(-1).replace(/\.[^.]+$/,'')));
}

export function importGameBuild({from,siteRoot,check=false,denied=[],log=()=>{}}){
  const root=resolve(from),target=join(siteRoot,'game-build');
  if(!existsSync(root)||!lstatSync(root).isDirectory())fail('A pasta do jogo não existe.');
  if((root+sep).startsWith(resolve(siteRoot)+sep))fail('A origem não pode ser o próprio site.');
  if(existsSync(join(siteRoot,'public/jogo')))fail('Apague public/jogo: ali o jogo ficaria aberto a qualquer visitante.');
  const contents=new Map(collect(root).map(({path})=>[path,readFileSync(join(root,path))]));
  const layered=withAccountLayer(contents,join(siteRoot,'scripts/game-account'));
  const dropped=unusedAssets(contents);for(const path of dropped)contents.delete(path);
  const files=[...contents].map(([path,data])=>({path,bytes:data.length})).sort((x,y)=>x.path<y.path?-1:1);
  const total=files.reduce((sum,f)=>sum+f.bytes,0),problems=[],hash=createHash('sha256');
  if(files.length>GAME_LIMITS.files)problems.push(`Arquivos demais: ${files.length} (limite ${GAME_LIMITS.files})`);
  if(total>GAME_LIMITS.totalBytes)problems.push(`Peso demais: ${(total/1048576).toFixed(1)} MB (limite ${GAME_LIMITS.totalBytes/1048576} MB)`);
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
  const result={version,files:files.length,bytes:total,campaigns:Object.keys(contract.campanhas),layered,dropped:dropped.length};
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

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const args=process.argv.slice(2),value=name=>{const i=args.indexOf(name);return i>=0?args[i+1]:undefined;};
  const siteRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..');
  try{
    const from=value('--from');
    if(!from)fail('Uso: node scripts/import-game-build.mjs --from <pasta do jogo> [--check] [--deny <lista>]');
    const denied=value('--deny')?readDeniedTerms(value('--deny'),siteRoot):[];
    const r=importGameBuild({from,siteRoot,check:args.includes('--check'),denied,log:m=>console.log(m)});
    console.log(`${args.includes('--check')?'Conferido':'Copiado'}: versão ${r.version}, ${r.files} arquivos, ${(r.bytes/1048576).toFixed(1)} MB, campanhas: ${r.campaigns.join(', ')}. `+
      `Arte sem uso deixada de fora: ${r.dropped} arquivos.${r.layered?' Conta do jogador acrescentada pelo site.':''}`);
  }catch(error){console.error(error instanceof Error?error.message:'Falha na cópia.');process.exitCode=1;}
}
