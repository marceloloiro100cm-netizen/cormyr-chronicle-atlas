import {createFileRoute} from '@tanstack/react-router';
import {gameFlags} from '@/lib/game/game-runtime.server';

/**
 * Diz só se o jogo está ligado (o menu do Atlas mostra o item) e se está aberto a quem
 * não tem conta. Não lê o Firestore e não fala de ninguém.
 */
export function handleGameStatus():Response{
  const flags=gameFlags();
  return Response.json({ativo:flags.enabled,aberto:flags.public},{status:200,headers:{
    'X-Content-Type-Options':'nosniff','Cache-Control':'public, max-age=60, s-maxage=60, stale-while-revalidate=300'}});
}

export const Route=createFileRoute('/api/public/game-status')({
  server:{handlers:{GET:async()=>handleGameStatus()}},
});
