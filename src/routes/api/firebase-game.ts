import {createFileRoute} from '@tanstack/react-router';
import {createGameAccountService,GameAccountError,type GameAccountService} from '../../server/firebase/game-account-service.mjs';
import {gameBearer,gameError,gameFailure,gameFlags,gameGate,GAME_HEADERS} from '@/lib/game/game-runtime.server';
import {crossOriginRejected} from '@/lib/server/request-origin';

/**
 * Conta das Guerras Cormyrianas: salvos, histórico, conquistas, patente e classificação.
 * Em TODA chamada o portão confere a mesma ficha de acesso ativa que o Conselho exige;
 * conta desconhecida ou desativada recebe 403 e nada é lido nem criado. Jogar não dá
 * acesso a nada: o serviço só conhece as coleções do jogo.
 */
/** O maior pedido é um salvo de 200 KB, que cresce um pouco ao virar texto dentro do JSON. */
const MAX_BODY=460_000;

const ACTIONS:Readonly<Record<string,(s:GameAccountService,token:string,input:unknown)=>Promise<unknown>>>={
  perfil:(s,t)=>s.profile(t),
  definirPerfil:(s,t,i)=>s.setProfile(t,i),
  salvar:(s,t,i)=>s.save(t,i),
  carregar:(s,t,i)=>s.load(t,i),
  apagarSalvo:(s,t,i)=>s.removeSave(t,i),
  partida:(s,t,i)=>s.seen(t,i),
  encerrar:(s,t,i)=>s.finish(t,i),
  historico:(s,t)=>s.history(t),
  classificacao:(s,t,i)=>s.ranking(t,i),
  hall:(s,t,i)=>s.hall(t,i),
  apagarTudo:(s,t,i)=>s.erase(t,i),
};

async function boundedJson(request:Request):Promise<Record<string,unknown>>{
  if(request.headers.get('content-encoding'))throw new GameAccountError('unsupported_encoding',415);
  if(request.headers.get('content-type')?.split(';')[0]?.trim()!=='application/json')
    throw new GameAccountError('json_required',415);
  const reader=request.body?.getReader();
  if(!reader)throw new GameAccountError('invalid_request',400);
  const parts:Uint8Array[]=[];let total=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>MAX_BODY){await reader.cancel();throw new GameAccountError('body_too_large',413);}
    parts.push(value);
  }
  let input:unknown;
  try{input=JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{throw new GameAccountError('invalid_json',400);}
  if(!input||typeof input!=='object'||Array.isArray(input))throw new GameAccountError('invalid_json',400);
  return input as Record<string,unknown>;
}

export async function handleGame(request:Request):Promise<Response>{
  const flags=gameFlags();
  if(!flags.enabled)return gameError(503,'game_disabled');
  if(new URL(request.url).search||request.headers.has('cookie')||crossOriginRejected(request))
    return gameError(403,'request_rejected');
  const token=gameBearer(request);
  if(!token)return gameError(401,'authentication_required');
  try{
    const {acao,...input}=await boundedJson(request);
    const action=typeof acao==='string'&&Object.prototype.hasOwnProperty.call(ACTIONS,acao)?ACTIONS[acao]:undefined;
    if(!action)return gameError(400,'invalid_action');
    const {gate,db}=await gameGate();
    const service=createGameAccountService({gate,db,rankingEnabled:flags.ranking});
    return Response.json({resultado:await action(service,token,input)},{status:200,headers:GAME_HEADERS});
  }catch(e){return gameFailure('firebase-game',e);}
}

export const Route=createFileRoute('/api/firebase-game')({
  server:{handlers:{POST:async({request})=>handleGame(request)}},
});
