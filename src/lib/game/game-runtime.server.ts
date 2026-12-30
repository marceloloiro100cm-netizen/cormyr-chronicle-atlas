import {createGameGate,type GameGate} from '../../server/firebase/game-access-gate.mjs';
import {createGameLibrary,gameFolder,type GameLibrary} from '../../server/firebase/game-files.mjs';
import {GameAccountError} from '../../server/firebase/game-account-service.mjs';
import {getFirebaseAdminServices} from '@/lib/firebase/admin.server';
import {cloudReadFailureCategory} from '@/lib/server/cloud-read-error-category';

/**
 * Chaves das Guerras Cormyrianas. Todas desligadas até o valor exato "true":
 * - CORMYR_FIREBASE_GAME_ENABLED: o jogo inteiro (menu, arquivos, conta);
 * - CORMYR_FIREBASE_GAME_RANKING_ENABLED: a classificação entre jogadores;
 * - CORMYR_FIREBASE_GAME_PUBLIC_ENABLED: abre o jogo a quem não tem acesso ao site.
 */
export function gameFlags(env:Record<string,string|undefined>=process.env){
  const enabled=env['CORMYR_FIREBASE_GAME_ENABLED']==='true'&&
    !env['FIRESTORE_EMULATOR_HOST']&&!env['FIREBASE_AUTH_EMULATOR_HOST'];
  return {enabled,ranking:enabled&&env['CORMYR_FIREBASE_GAME_RANKING_ENABLED']==='true',
    public:enabled&&env['CORMYR_FIREBASE_GAME_PUBLIC_ENABLED']==='true',
    snapshotId:env['CORMYR_FIREBASE_SNAPSHOT_ID']??''};
}

/** O portão usa a ficha de acesso do Conselho; sem a leitura do Conselho ligada, ninguém entra. */
export async function gameGate():Promise<{gate:GameGate;db:unknown}>{
  const flags=gameFlags();
  if(!flags.enabled||(!flags.public&&process.env['CORMYR_FIREBASE_CLOUD_READ_ENABLED']!=='true'))
    throw new GameAccountError('game_disabled',503);
  const {auth,db}=await getFirebaseAdminServices();
  return {gate:createGameGate({auth,db,snapshotId:flags.snapshotId,enabled:true,publicEnabled:flags.public}),db};
}

let library:GameLibrary|null=null;
/** null enquanto nenhuma versão do jogo foi copiada para game-build/. */
export function gameLibrary():GameLibrary|null{
  if(!library){const folder=gameFolder();if(folder)library=createGameLibrary({folder});}
  return library;
}

export const GAME_HEADERS={
  'Cache-Control':'private, no-store, max-age=0',
  'X-Content-Type-Options':'nosniff',
  'Vary':'Authorization',
};
export const gameError=(status:number,code:string,detail?:Record<string,unknown>)=>
  Response.json({...detail,error:code},{status,headers:GAME_HEADERS});
export function gameFailure(where:string,e:unknown):Response{
  if(e instanceof GameAccountError)return gameError(e.status,e.code,e.detail);
  // Nunca registrar a exceção crua: ela pode trazer caminho do Firestore ou dado pessoal.
  console.error(`[${where}] unavailable`,cloudReadFailureCategory(e));
  return gameError(503,'game_unavailable');
}
export const gameBearer=(request:Request):string|null=>
  /^Bearer ([^\s]{10,10000})$/.exec(request.headers.get('authorization')??'')?.[1]??null;
