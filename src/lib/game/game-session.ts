/**
 * Cookie do jogo visto do navegador. O valor é HttpOnly: a página só pede para abrir,
 * renovar e fechar. Uma marca em localStorage diz se há o que fechar ao sair da conta,
 * em qualquer tela do site.
 */
const MARK='cormyr:game-session';
const URL_PATH='/api/firebase-game-session';
export type GameEntry='open'|'signin'|'denied'|'closed'|'unavailable';

const mark=(on:boolean)=>{try{if(on)window.localStorage.setItem(MARK,'1');else window.localStorage.removeItem(MARK);}catch{/* sem armazenamento */}};
const marked=()=>{try{return window.localStorage.getItem(MARK)==='1';}catch{return false;}};

export async function openGameSession(token:string,request:typeof fetch=fetch):Promise<GameEntry>{
  try{
    // same-origin, e não omit: só assim o navegador guarda o Set-Cookie.
    const response=await request(URL_PATH,{method:'POST',credentials:'same-origin',cache:'no-store',
      headers:{Authorization:`Bearer ${token}`}});
    if(response.ok){mark(true);return 'open';}
    if(response.status===401)return 'signin';
    if(response.status===403)return 'denied';
    const code=(await response.json().catch(()=>null) as {error?:unknown}|null)?.error;
    return code==='game_disabled'||code==='game_build_missing'?'closed':'unavailable';
  }catch{return 'unavailable';}
}

/** Sair da conta fecha o jogo também. Só fala com o servidor se este navegador abriu o jogo. */
export function closeGameSession(request:typeof fetch=fetch):void{
  if(typeof window==='undefined'||!marked())return;
  mark(false);
  void request(URL_PATH,{method:'DELETE',credentials:'same-origin',cache:'no-store',keepalive:true}).catch(()=>{mark(true);});
}

/** ativo: o jogo está ligado. aberto: qualquer pessoa pode jogar (chave futura). */
export async function gameStatus(request:typeof fetch=fetch):Promise<{ativo:boolean;aberto:boolean}|null>{
  try{
    const response=await request('/api/public/game-status',{credentials:'omit',headers:{Accept:'application/json'}});
    const body=response.ok?await response.json() as {ativo?:unknown;aberto?:unknown}:null;
    return body&&typeof body.ativo==='boolean'?{ativo:body.ativo,aberto:body.aberto===true}:null;
  }catch{return null;}
}
