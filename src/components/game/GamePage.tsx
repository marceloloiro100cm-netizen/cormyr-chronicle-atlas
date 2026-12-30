import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,Maximize,Minimize,UserRound} from 'lucide-react';
import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';
import {createGameBridge} from '@/lib/game/game-bridge';
import {gameStatus,openGameSession,type GameEntry} from '@/lib/game/game-session';
import {GameAccountDialog} from '@/components/game/GameAccountDialog';
import {useTranslation} from '@/lib/i18n/context';
import './game.css';

const ATLAS='/cormyr/index.html',ENTRY='/jogo/index.html';
const LOGIN='/auth?next='+encodeURIComponent('/guerras-cormyrianas');
/** O cookie do jogo vale uma hora; com a página aberta ele é renovado bem antes. */
const RENEW_MS=20*60_000;
type Opening='checking'|GameEntry;

/**
 * O jogo em tela cheia, com volta ao Atlas. Esta página não autoriza nada: o servidor
 * confere a conta ao abrir a sessão, em cada arquivo de /jogo e em cada chamada da conta.
 */
export function GamePage(){
  const {t}=useTranslation(),g=(key:string)=>t('publicSite.game.'+key);
  const [opening,setOpening]=useState<Opening>('checking');
  const [signedIn,setSignedIn]=useState(false);
  const [account,setAccount]=useState(false);
  const [full,setFull]=useState(false);
  const frame=useRef<HTMLIFrameElement>(null);
  const publicGame=useRef(false),renewed=useRef({at:0,token:''});
  const auth=useMemo(()=>firebasePilotAuth(),[]);

  const leaving=useRef(false);
  /**
   * Vai para a única tela de login do site, que volta para cá. A sessão recusada sai antes:
   * com ela guardada, o login devolveria a pessoa ao jogo, e o jogo ao login, sem fim.
   */
  const toLogin=useCallback(()=>{
    leaving.current=true;
    if(auth?.current())auth.signOut();
    window.location.replace(LOGIN);
  },[auth]);
  const enter=useCallback(async():Promise<GameEntry>=>{
    const token=await auth?.getToken().catch(()=>null)??null;
    if(!token)return publicGame.current?'open':'signin';
    if(publicGame.current)return 'open';
    renewed.current={at:Date.now(),token};
    return openGameSession(token);
  },[auth]);
  const open=useCallback(async()=>{
    setOpening('checking');
    const status=await gameStatus();
    if(!status?.ativo){setOpening(status?'closed':'unavailable');return;}
    publicGame.current=status.aberto;
    const next=await enter();
    setSignedIn(Boolean(auth?.current()));
    if(next==='signin'){toLogin();return;}
    setOpening(next);
  },[auth,enter,toLogin]);
  useEffect(()=>{void open();},[open]);

  const bridge=useMemo(()=>auth?createGameBridge({auth,
    signIn:()=>window.location.assign(LOGIN),
    openAccount:()=>setAccount(true),
    goBack:()=>window.location.assign(ATLAS),
    onRefused:()=>{setAccount(false);setOpening('denied');},
  }):null,[auth]);
  // A ponte existe antes de o jogo carregar: conta.js a procura uma vez, ao iniciar.
  if(typeof window!=='undefined'&&bridge&&window.ATLAS_CONTA!==bridge)window.ATLAS_CONTA=bridge;
  useEffect(()=>{
    if(!bridge)return;
    const off=bridge.aoMudar(session=>{
      setSignedIn(session.entrou);
      // Saiu da conta, aqui ou em outra aba: o jogo fecha na hora.
      if(!session.entrou&&!publicGame.current&&!leaving.current)window.location.replace(ATLAS);
    });
    return ()=>{off();if(window.ATLAS_CONTA===bridge)delete window.ATLAS_CONTA;};
  },[bridge]);

  const playing=opening==='open';
  useEffect(()=>{
    if(!playing||publicGame.current)return;
    const renew=async()=>{
      // Token novo (o do login vale uma hora) ou cookie com 20 minutos: hora de renovar.
      const token=await auth?.getToken().catch(()=>null);
      if(token===renewed.current.token&&Date.now()-renewed.current.at<RENEW_MS)return;
      const next=await enter();
      // Queda de rede não derruba a partida; recusa do servidor, sim.
      if(next==='denied'||next==='closed')setOpening(next);
      else if(next==='signin')toLogin();
    };
    const timer=setInterval(()=>void renew(),30_000);
    const visible=()=>{if(!document.hidden)void renew();};
    document.addEventListener('visibilitychange',visible);
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);};
  },[playing,enter,auth,toLogin]);

  useEffect(()=>{
    const update=()=>setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange',update);
    return ()=>document.removeEventListener('fullscreenchange',update);
  },[]);
  const toggleFull=()=>{
    // Na página inteira, e não no iframe, para o painel da conta também aparecer.
    const change=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
    void change.then(()=>frame.current?.focus()).catch(()=>undefined);
  };
  const fullLabel=g(full?'exitFullscreen':'fullscreen');

  return <div className="game-page">
    <header className="game-bar">
      <a href={ATLAS} className="game-bar-back"><ArrowLeft size={18} aria-hidden="true"/><span>{g('backToAtlas')}</span></a>
      <h1>{g('title')}</h1>
      <div className="game-bar-actions">
        {playing&&(signedIn
          ?<button type="button" onClick={()=>setAccount(true)}><UserRound size={18} aria-hidden="true"/><span>{g('account')}</span></button>
          :<a href={LOGIN}><UserRound size={18} aria-hidden="true"/><span>{g('signIn')}</span></a>)}
        {playing&&typeof document!=='undefined'&&document.fullscreenEnabled&&
          <button type="button" onClick={toggleFull} aria-label={fullLabel} title={fullLabel}>
            {full?<Minimize size={18} aria-hidden="true"/>:<Maximize size={18} aria-hidden="true"/>}</button>}
      </div>
    </header>
    {playing
      ?<iframe ref={frame} className="game-frame" src={ENTRY} title={g('frameTitle')}
        allow="autoplay; fullscreen" onLoad={()=>frame.current?.focus()}/>
      :<main className="game-closed" role="status">
        <h2>{g({checking:'checking',signin:'checking',closed:'closedTitle',denied:'deniedTitle',unavailable:'unavailableTitle'}[opening])}</h2>
        {opening==='closed'&&<p>{g('closedDetail')}</p>}
        {opening==='denied'&&<><p>{g('deniedDetail')}</p>
          <button type="button" onClick={toLogin}>{g('otherAccount')}</button></>}
        {opening==='unavailable'&&<><p>{g('unavailableDetail')}</p>
          <button type="button" onClick={()=>void open()}>{g('retry')}</button></>}
      </main>}
    {bridge&&signedIn&&playing&&<GameAccountDialog bridge={bridge} open={account}
      onOpenChange={next=>{setAccount(next);if(!next)setTimeout(()=>frame.current?.focus(),0);}}
      onChanged={bridge.changed}/>}
  </div>;
}
