import type {GameGate} from './game-access-gate.mjs';
export class GameAccountError extends Error{
  readonly code:string;readonly status:number;readonly detail?:Record<string,unknown>;
  constructor(code:string,status?:number);
}
export const GAME_COLLECTIONS:Readonly<{profiles:string;nicknames:string;rankings:string}>;
export const GAME_QUOTAS:Readonly<{saveBytes:number;slots:readonly string[];leaderboardShown:number}&Record<string,unknown>>;
export type GameRank={id:string;nome:string;pontos:number;proxima:{id:string;nome:string;pontos:number}|null};
export type GameSave={campanha:string;vaga:string;versao:number;salvoEm:string;aparelho:string;bytes:number;partida:string;
  resumo:{geral:string;dif:string;meses:number;ano:number;lugares:number;lugaresTotal:number};
  anterior:{salvoEm:string;aparelho:string;versao:number}|null;
  nomes?:{campanha:string;geral:string;dificuldade:string}};
export type GameProfile={apelido:string|null;publico:boolean;hallOculto?:boolean;criadoEm:string;patente:GameRank;
  conta:{campanhas:number;vitoriasPorDif:Record<string,number>;geraisVencedores:string[]};
  conquistas:{id:string;em:string;campanha:string;nome?:string;texto?:string;icone?:string}[];salvos:GameSave[];classificacao:boolean;
  novo?:boolean;podeClassificar?:boolean};
export type GameRankingRow={posicao:number;apelido:string;geral:string;dif:string;meses:number;baixas:number;
  derrotas:number;pontos:number;em:string;voce?:true};
export type GameRanking={campanha:string;itens:GameRankingRow[];voce?:GameRankingRow|null};
type Input=unknown;
export type GameAccountService={
  profile(token:string):Promise<GameProfile>;
  setProfile(token:string,input:Input):Promise<GameProfile>;
  save(token:string,input:Input):Promise<{salvo:GameSave;repetido:boolean}>;
  load(token:string,input:Input):Promise<{estado:string;versao:number;salvoEm:string;aparelho:string}>;
  removeSave(token:string,input:Input):Promise<{apagado:boolean}>;
  seen(token:string,input:Input):Promise<{vista:true}>;
  finish(token:string,input:Input):Promise<GameProfile&{repetida:boolean;novas:string[];partida:Record<string,unknown>}>;
  history(token:string):Promise<{partidas:Record<string,unknown>[]}>;
  ranking(token:string,input:Input):Promise<GameRanking>;
  hall(token:string,input:Input):Promise<Record<string,unknown>>;
  erase(token:string,input:Input):Promise<{apagado:true}>;
};
export function createGameAccountService(options:{gate:GameGate;db:unknown;rankingEnabled?:boolean;
  now?:()=>number;contract?:unknown}):GameAccountService;
export function readGameRanking(db:unknown,campaign:unknown,options?:{uid?:string|null;contract?:unknown;players?:{has(uid:string):boolean}|null}):Promise<GameRanking>;
