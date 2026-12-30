import {createFileRoute} from '@tanstack/react-router';
import {serveGameFile} from '../server/firebase/game-files.mjs';
import {gameFailure,gameFlags,gameGate,gameLibrary,gameError} from '@/lib/game/game-runtime.server';

/**
 * Arquivos do jogo. Nada aqui é público: cada pedido passa pelo portão antes de o servidor
 * olhar o nome do arquivo. Ver src/server/firebase/game-files.mjs.
 */
export async function handleGameFile(request:Request):Promise<Response>{
  if(!gameFlags().enabled)return gameError(503,'game_disabled');
  try{return await serveGameFile(request,{gate:(await gameGate()).gate,library:gameLibrary()});}
  catch(e){return gameFailure('jogo',e);}
}

export const Route=createFileRoute('/jogo/$')({
  server:{handlers:{
    GET:async({request})=>handleGameFile(request),
    HEAD:async({request})=>handleGameFile(request),
  }},
});
