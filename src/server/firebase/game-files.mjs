/**
 * Entrega dos arquivos do jogo (/jogo/*) só a quem passou pelo portão.
 *
 * <img> e <script> não levam Authorization, então a prova é um cookie HttpOnly restrito a
 * /jogo. O jogo fica em game-build/, FORA de public/ (lá, qualquer visitante baixaria), e o
 * build o leva para dentro do servidor. O que pode sair está num manifesto de nomes exatos:
 * o texto pedido pelo visitante só serve para procurar nele, nunca para montar um caminho.
 */
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {GAME_COOKIE} from './game-access-gate.mjs';
import {GameAccountError} from './game-rules.mjs';

export const GAME_PAGE='/guerras-cormyrianas';
export const GAME_FOLDER='game-build';
const TYPES={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',
  json:'application/json; charset=utf-8',svg:'image/svg+xml',txt:'text/plain; charset=utf-8',md:'text/plain; charset=utf-8',
  webp:'image/webp',png:'image/png',jpg:'image/jpeg',ico:'image/x-icon',woff2:'font/woff2',mp3:'audio/mpeg',ogg:'audio/ogg'};
const GZIP=new Set(['html','js','css','json','svg','txt','md']);
/** Só scripts e conexões do próprio site: o jogo divide a origem com a sessão do Atlas. */
export const GAME_CSP="default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "+
  "media-src 'self' blob:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'";
const COMMON={'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex',
  'Content-Security-Policy':GAME_CSP,'Vary':'Cookie, Accept-Encoding'};
/** private: o CDN não guarda. no-cache: o navegador só usa a cópia dele depois de perguntar aqui. */
const FILE_CACHE='private, no-cache, must-revalidate';
const sha=data=>createHash('sha256').update(data).digest('hex');
const extension=path=>/\.([a-z0-9]+)$/.exec(path)?.[1]??'txt';

/** Ao lado do servidor compilado (dist/server) ou, no desenvolvimento, na raiz do projeto. */
export function gameFolder(){
  return [join(dirname(resolve(process.argv[1]??'.')),GAME_FOLDER),resolve(GAME_FOLDER)]
    .find(folder=>existsSync(join(folder,'manifesto.json')))??null;
}

/** Arquivos de uma versão do jogo, lidos uma vez e guardados em memória até o teto. */
export function createGameLibrary({folder,read=path=>readFile(join(folder,path)),maxCacheBytes=40*1024*1024}){
  let manifest;const cache=new Map();let cached=0;
  function loadManifest(){
    manifest??=(async()=>new Map(Object.entries(JSON.parse((await read('manifesto.json')).toString('utf8')).arquivos)))()
      .catch(error=>{manifest=undefined;throw error;});
    return manifest;
  }
  return {
    ready:async()=>{try{return (await loadManifest()).has('index.html');}catch{return false;}},
    async get(path){
      const entry=(await loadManifest()).get(path);
      if(!entry)return null;
      let file=cache.get(path);
      if(!file){
        file=(async()=>{
          const data=await read(path),type=extension(path);
          return {data,gzip:GZIP.has(type)&&data.length>1024?gzipSync(data):null,
            type:TYPES[type]??'application/octet-stream',etag:`"${sha(data).slice(0,32)}"`};
        })();
        // O jogo inteiro cabe na memória; o teto só protege a instância de 1 GiB.
        if(cached+entry.bytes<=maxCacheBytes){
          cached+=entry.bytes;cache.set(path,file);
          file.catch(()=>{if(cache.get(path)===file){cache.delete(path);cached-=entry.bytes;}});
        }
      }
      return file;
    },
  };
}

const cookieOf=request=>{
  const found=(request.headers.get('cookie')??'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(GAME_COOKIE+'='));
  // Dois cookies com o mesmo nome é sinal de cookie plantado: recusa.
  return found.length===1?found[0].slice(GAME_COOKIE.length+1):null;
};
const plain=(status,text,extra={})=>new Response(text,{status,headers:{...COMMON,'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store, max-age=0',...extra}});

/** Um trecho só (bytes=a-b), que é o que o Safari pede para tocar áudio. */
function range(header,size){
  const m=/^bytes=(\d*)-(\d*)$/.exec(header??'');
  if(!m||(!m[1]&&!m[2]))return null;
  const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2])),end=m[1]&&m[2]?Math.min(Number(m[2]),size-1):size-1;
  return start>end||start>=size?'invalid':{start,end};
}

/** library: null quando nenhuma versão foi copiada. */
export async function serveGameFile(request,{gate,library}){
  if(request.method!=='GET'&&request.method!=='HEAD')return plain(405,'Método não aceito.',{Allow:'GET, HEAD'});
  const page=['document','frame','iframe'].includes(request.headers.get('sec-fetch-dest')??'');
  // Primeiro a pessoa, depois o arquivo: quem está de fora não descobre nem quais nomes existem.
  if(!gate.publicEnabled){
    try{await gate.byCookie(cookieOf(request)??undefined);}
    catch(error){
      const status=error instanceof GameAccountError?error.status:503;
      if(status<500&&request.headers.get('sec-fetch-dest')==='document')
        return plain(303,'Entre pelo Atlas.',{Location:GAME_PAGE});
      return plain(status,status===403?'Esta conta não tem acesso ao jogo.':status===401?'Entre pelo Atlas para jogar.':'O jogo está indisponível agora.');
    }
  }
  if(request.headers.get('sec-fetch-dest')==='document')return plain(303,'Abra pelo Atlas.',{Location:GAME_PAGE});
  let path;
  try{path=decodeURIComponent(new URL(request.url).pathname).replace(/^\/jogo\/?/,'')||'index.html';}catch{return plain(404,'Não encontrado.');}
  let file;
  try{file=library?await library.get(path):null;}
  catch{
    console.error('[game-files] unavailable');
    return plain(503,'O jogo está indisponível agora.');
  }
  if(!file)return plain(404,page?'Não encontrado.':'');
  const headers={...COMMON,'Content-Type':file.type,'Cache-Control':FILE_CACHE,ETag:file.etag,'Accept-Ranges':'bytes'};
  if((request.headers.get('if-none-match')??'').split(',').some(x=>x.trim().replace(/^W\//,'')===file.etag))
    return new Response(null,{status:304,headers});
  const body=(data,status,extra)=>new Response(request.method==='HEAD'?null:data,{status,headers:{...headers,'Content-Length':String(data.length),...extra}});
  if(file.gzip&&/\bgzip\b/.test(request.headers.get('accept-encoding')??''))return body(file.gzip,200,{'Content-Encoding':'gzip'});
  const part=range(request.headers.get('range'),file.data.length);
  if(part==='invalid')return plain(416,'',{'Content-Range':`bytes */${file.data.length}`});
  if(part)return body(file.data.subarray(part.start,part.end+1),206,{'Content-Range':`bytes ${part.start}-${part.end}/${file.data.length}`});
  return body(file.data,200);
}
