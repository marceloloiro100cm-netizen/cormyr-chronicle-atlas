import {createFileRoute} from '@tanstack/react-router';
import {GamePage} from '@/components/game/GamePage';

/**
 * Guerras Cormyrianas em tela cheia, com volta ao Atlas e a mesma sessão do site.
 * Por enquanto só joga quem já tem acesso ativo ao Atlas; o servidor confere na entrada,
 * nos arquivos de /jogo e na conta. O jogo é a cópia em game-build/, feita por
 * scripts/import-game-build.mjs.
 */
export const Route=createFileRoute('/guerras-cormyrianas')({
  ssr:false,
  component:GamePage,
  head:()=>({meta:[
    {title:'Guerras Cormyrianas · Atlas de Cormyr'},
    {name:'description',content:'Jogo de estratégia do Atlas de Cormyr, para quem já faz parte da campanha.'},
    {name:'robots',content:'noindex'},
  ]}),
});
