import type {GameGate} from './game-access-gate.mjs';
export type GameLibrary={ready():Promise<boolean>;
  get(path:string):Promise<{data:Uint8Array;gzip:Uint8Array|null;type:string;etag:string}|null>};
export const GAME_PAGE:string;
export const GAME_FOLDER:string;
export const GAME_CSP:string;
export function gameFolder():string|null;
export function createGameLibrary(options:{folder:string;read?:(path:string)=>Promise<Uint8Array>;maxCacheBytes?:number}):GameLibrary;
export function serveGameFile(request:Request,options:{gate:GameGate;library:GameLibrary|null}):Promise<Response>;
