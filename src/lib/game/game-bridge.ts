import type {GameProfile} from '../../server/firebase/game-account-service.mjs';

/**
 * Ponte entre o Atlas e o jogo Guerras Cormyrianas (iframe de mesma origem, /jogo/).
 *
 * O jogo é um site estático sem build e não conhece Firebase, chave ou token: ele só
 * chama window.parent.ATLAS_CONTA. Quem guarda a sessão, renova o token e fala com
 * /api/firebase-game é esta página. Sem a ponte (arquivo aberto do disco, outra
 * hospedagem) o jogo funciona igual, só que sem conta.
 */
export type GameSession={entrou:boolean;conta:string|null};
export type GameReply={ok:true;corpo:unknown}|{ok:false;motivo:string;status:number;detalhe?:unknown};
export type GameBridge={
  readonly versao:1;
  sessao():GameSession;
  aoMudar(listener:(session:GameSession)=>void):()=>void;
  /** Leva à tela de login do Atlas, que volta para o jogo. */
  entrar():void;
  sair():void;
  pedir(acao:string,dados?:Record<string,unknown>,opcoes?:{urgente?:boolean}):Promise<GameReply>;
  /** Abre o painel da conta (apelido, privacidade, apagar dados) na página do Atlas. */
  abrirConta():void;
  voltar():void;
};
type Auth={
  current():{uid:string}|null;getToken():Promise<string|null>;signOut():void;
  subscribe(listener:()=>void):()=>void;
};
declare global{interface Window{ATLAS_CONTA?:GameBridge}}

/** O corpo com keepalive tem limite de 64 KB no navegador; acima disso, pedido comum. */
const KEEPALIVE_MAX=60_000;

export function createGameBridge({auth,signIn,openAccount,goBack,onRefused,request=fetch}:{
  auth:Auth;signIn:()=>void;openAccount:()=>void;goBack:()=>void;
  /** O servidor recusou a conta no meio do jogo (acesso desativado). */
  onRefused:()=>void;request?:typeof fetch;
}):GameBridge&{
  profile(acao:string,dados?:Record<string,unknown>):Promise<GameProfile>;
  /** O painel da conta mudou o perfil: o jogo busca de novo. */
  changed():void;dispose():void;
}{
  const listeners=new Set<(s:GameSession)=>void>();
  const session=():GameSession=>({entrou:auth.current()!==null,conta:auth.current()?.uid??null});
  let last=JSON.stringify(session());
  const tell=()=>{
    for(const listener of [...listeners])try{listener(session());}catch{/* o jogo cuida dos próprios erros */}
  };
  const announce=()=>{
    // A renovação do token também avisa; o jogo só precisa saber quando a pessoa muda.
    const now=JSON.stringify(session());
    if(now===last)return;
    last=now;tell();
  };
  const off=auth.subscribe(announce);
  async function pedir(acao:string,dados:Record<string,unknown>={},opcoes:{urgente?:boolean}={}):Promise<GameReply>{
    const token=await auth.getToken().catch(()=>null);
    if(!token)return {ok:false,motivo:'authentication_required',status:401};
    const body=JSON.stringify({...dados,acao});
    try{
      const response=await request('/api/firebase-game',{
        method:'POST',credentials:'omit',cache:'no-store',
        headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body,
        ...(opcoes.urgente&&body.length<KEEPALIVE_MAX?{keepalive:true}:{}),
      });
      const reply=await response.json().catch(()=>null) as {resultado?:unknown;error?:unknown}&Record<string,unknown>|null;
      if(response.ok&&reply&&'resultado' in reply)return {ok:true,corpo:reply.resultado};
      const {error,...detail}=reply??{};
      const reason=typeof error==='string'?error:'game_unavailable';
      if(reason==='access_denied')onRefused();
      return {ok:false,motivo:reason,status:response.status,detalhe:detail};
    }catch{return {ok:false,motivo:'network',status:0};}
  }
  return {
    versao:1,sessao:session,
    aoMudar(listener){listeners.add(listener);return ()=>{listeners.delete(listener);};},
    entrar:signIn,sair(){auth.signOut();},
    pedir,abrirConta:openAccount,voltar:goBack,
    async profile(acao,dados){
      const reply=await pedir(acao,dados);
      if(!reply.ok)throw Error(reply.motivo);
      return reply.corpo as GameProfile;
    },
    changed:tell,
    dispose(){off();listeners.clear();},
  };
}
