import {useEffect,useState,type FormEvent} from 'react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {Dialog,DialogContent,DialogDescription,DialogHeader,DialogTitle} from '@/components/ui/dialog';
import {useTranslation} from '@/lib/i18n/context';
import type {createGameBridge} from '@/lib/game/game-bridge';
import type {GameProfile} from '../../server/firebase/game-account-service.mjs';

const KNOWN_ERRORS=new Set(['nickname_taken','nickname_reserved','invalid_nickname','google_required',
  'too_many_requests','authentication_required']);

/** Conta do jogador: apelido, consentimento da classificação, privacidade e apagar tudo. */
export function GameAccountDialog({bridge,open,onOpenChange,onChanged}:{
  bridge:ReturnType<typeof createGameBridge>;open:boolean;onOpenChange:(open:boolean)=>void;onChanged:()=>void;
}){
  const {t}=useTranslation(),g=(key:string)=>t('publicSite.game.'+key);
  const failure=(e:unknown)=>g('errors.'+(e instanceof Error&&KNOWN_ERRORS.has(e.message)?e.message:'generic'));
  const [profile,setProfile]=useState<GameProfile|null>(null);
  const [nickname,setNickname]=useState('');
  const [listed,setListed]=useState(false);
  const [hidden,setHidden]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [problem,setProblem]=useState('');
  const [sure,setSure]=useState(false);

  async function run(action:()=>Promise<void>){
    if(busy)return;
    setBusy(true);setMessage('');setProblem('');
    try{await action();}catch(e){setProblem(failure(e));}finally{setBusy(false);}
  }
  const show=(p:GameProfile)=>{setProfile(p);setNickname(p.apelido??'');setListed(p.publico);setHidden(p.hallOculto===true);};
  useEffect(()=>{
    if(!open)return;
    setSure(false);setMessage('');
    void run(async()=>show(await bridge.profile('perfil')));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- recarrega só ao abrir
  },[open]);

  const save=(event:FormEvent)=>{
    event.preventDefault();
    void run(async()=>{
      show({...profile,...await bridge.profile('definirPerfil',{apelido:nickname,publico:listed,hallOculto:hidden})});
      setMessage(g('saved'));onChanged();
    });
  };
  const erase=()=>void run(async()=>{
    await bridge.profile('apagarTudo',{confirmacao:'APAGAR'});
    setSure(false);show(await bridge.profile('perfil'));setMessage(g('erased'));onChanged();
  });

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="game-account">
      <DialogHeader>
        <DialogTitle>{g('accountTitle')}</DialogTitle>
        <DialogDescription>{g('accountIntro')}</DialogDescription>
      </DialogHeader>
      {!profile&&busy&&<p role="status">{g('loading')}</p>}
      {profile&&<>
        <dl className="game-account-facts">
          <div><dt>{g('rank')}</dt><dd>{profile.patente.nome}</dd></div>
          <div><dt>{g('finished')}</dt><dd>{profile.conta.campanhas}</dd></div>
          <div><dt>{g('achievements')}</dt><dd>{profile.conquistas.length}</dd></div>
        </dl>
        <form onSubmit={save} className="game-account-form">
          <label htmlFor="game-nickname">{g('nickname')}</label>
          <Input id="game-nickname" value={nickname} minLength={3} maxLength={24} required autoComplete="off"
            aria-describedby="game-nickname-hint" onChange={e=>setNickname(e.target.value)}/>
          <p id="game-nickname-hint">{g('nicknameHint')}</p>
          {profile.classificacao&&<label className="game-account-check">
            <input type="checkbox" checked={listed} disabled={profile.podeClassificar===false}
              onChange={e=>setListed(e.target.checked)}/>
            <span>{g(profile.podeClassificar===false?'rankingNeedsGoogle':'showInRanking')}</span>
          </label>}
          {profile.classificacao&&<label className="game-account-check">
            <input type="checkbox" checked={hidden} onChange={e=>setHidden(e.target.checked)}/>
            <span>{g('hideInHall')}</span>
          </label>}
          <Button type="submit" disabled={busy}>{g(busy?'saving':'save')}</Button>
        </form>
      </>}
      {message&&<p role="status" className="game-account-ok">{message}</p>}
      {problem&&<p role="alert" className="game-account-problem">{problem}</p>}
      <p className="game-account-note">{g('privacy')} {profile?.classificacao?g('hallPrivacy')+' ':''}{g('council')}</p>
      <div className="game-account-row">
        <Button type="button" variant="outline" onClick={()=>{onOpenChange(false);bridge.sair();}}>{g('signOut')}</Button>
        <small>{g('signOutHint')}</small>
      </div>
      {profile&&<details className="game-account-erase">
        <summary>{g('eraseTitle')}</summary>
        <p>{g('eraseDetail')}</p>
        <label className="game-account-check">
          <input type="checkbox" checked={sure} onChange={e=>setSure(e.target.checked)}/><span>{g('eraseConfirm')}</span>
        </label>
        <Button type="button" variant="destructive" disabled={!sure||busy} onClick={erase}>{g('erase')}</Button>
      </details>}
    </DialogContent>
  </Dialog>;
}
