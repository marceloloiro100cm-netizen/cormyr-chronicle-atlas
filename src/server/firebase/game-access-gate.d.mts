export type GamePlayer={uid:string;mayRank:boolean};
export type GameGate={
  readonly publicEnabled:boolean;
  byIdToken(token:string):Promise<GamePlayer>;
  byCookie(cookie:string|undefined):Promise<GamePlayer>;
  /** Valor pronto para Set-Cookie. */
  openSession(token:string):Promise<string>;
  activePlayers():Promise<Map<string,string|null>|null>;
};
export const GAME_COOKIE:string;
export const GAME_COOKIE_PATH:string;
export const GAME_COOKIE_SECONDS:number;
export const GAME_DECISION_MS:number;
export function createGameGate(options:{auth:unknown;db:unknown;snapshotId:string;enabled?:boolean;publicEnabled?:boolean;
  projectId?:string;env?:Record<string,string|undefined>;now?:()=>number}):GameGate;
export function closedGameCookie():string;
