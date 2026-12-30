import {createFileRoute} from '@tanstack/react-router';
import {closedGameCookie} from '../../server/firebase/game-access-gate.mjs';
import {gameBearer,gameError,gameFailure,gameFlags,gameGate,gameLibrary,GAME_HEADERS} from '@/lib/game/game-runtime.server';
import {crossOriginRejected} from '@/lib/server/request-origin';

/**
 * Entrada no jogo. POST confere o acesso (a mesma ficha ativa do Conselho) e entrega um
 * cookie de sessão do Firebase: HttpOnly, Secure, SameSite=Strict, uma hora, válido só
 * para /jogo; nenhuma API o recebe nem o aceita. DELETE apaga o cookie ao sair da conta.
 */
export async function handleGameSession(request:Request):Promise<Response>{
  // Para o navegador aceitar o Set-Cookie, o pedido leva os cookies do site (idioma). Eles
  // são ignorados aqui: quem prova a identidade é só o Bearer, vindo da própria origem.
  if(new URL(request.url).search||crossOriginRejected(request))
    return gameError(403,'request_rejected');
  // Sair funciona mesmo com o jogo desligado.
  if(request.method==='DELETE')
    return new Response(null,{status:204,headers:{...GAME_HEADERS,'Set-Cookie':closedGameCookie()}});
  if(!gameFlags().enabled)return gameError(503,'game_disabled');
  const token=gameBearer(request);
  if(!token)return gameError(401,'authentication_required');
  try{
    const {gate}=await gameGate(),cookie=await gate.openSession(token);
    if(!await gameLibrary()?.ready())return gameError(503,'game_build_missing');
    return Response.json({entrou:true},{status:200,headers:{...GAME_HEADERS,'Set-Cookie':cookie}});
  }catch(e){return gameFailure('firebase-game-session',e);}
}

export const Route=createFileRoute('/api/firebase-game-session')({
  server:{handlers:{
    POST:async({request})=>handleGameSession(request),
    DELETE:async({request})=>handleGameSession(request),
  }},
});
