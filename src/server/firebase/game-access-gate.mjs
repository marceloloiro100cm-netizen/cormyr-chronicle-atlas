/**
 * Portão das Guerras Cormyrianas: quem pode abrir o jogo.
 *
 * Por decisão do proprietário, jogam contas ativas no site e convidados exclusivos do jogo. A
 * conferência é a do próprio Conselho (createFirebaseCloudReadonly().session): token
 * verificado com revogação, conta não desativada, ficha de acesso ativa e senha já trocada.
 * Nada é gravado: conta desconhecida é recusada sem criar perfil nem documento.
 *
 * O caminho é de mão única. O portão PERGUNTA ao Conselho e devolve só o uid; perfil e
 * Casas ficam aqui dentro, e jogar não acrescenta permissão nenhuma.
 *
 * publicEnabled (chave própria, desligada) abre o jogo a qualquer conta no futuro.
 */
import {createHash} from 'node:crypto';
import {createFirebaseCloudReadonly,CloudAccessError} from './cloud-readonly-service.mjs';
import {readWorkspaceTable} from './workspace-import.mjs';
import {currentAccountAccess,listCurrentAccountAccess} from './operational-account-access.mjs';
import {GameAccountError} from './game-rules.mjs';

/** __session é o único nome de cookie que toda a borda do Firebase deixa passar. */
export const GAME_COOKIE='__session';
export const GAME_COOKIE_PATH='/jogo';
export const GAME_COOKIE_SECONDS=60*60;
/** Por quanto tempo uma decisão vale para os arquivos: a tela inicial pede centenas de uma vez. */
export const GAME_DECISION_MS=5000;

const SAFE_UID=/^[A-Za-z0-9:_-]{1,128}$/;
const deny=(code,status)=>{throw new GameAccountError(code,status);};

export function createGameGate({auth,db,snapshotId,enabled=false,publicEnabled=false,
  projectId='cormyr',env=process.env,now=()=>Date.now()}){
  if(enabled!==true||projectId!=='cormyr'||env.FIRESTORE_EMULATOR_HOST||env.FIREBASE_AUTH_EMULATOR_HOST)
    deny('game_disabled',503);
  if(!db||typeof auth?.verifyIdToken!=='function')deny('invalid_server_configuration',503);

  // Convites privados criados pelo administrador no Firestore. Não são fichas do Conselho.
  const inviteEmail=value=>typeof value==='string'&&/^[^/@\s]+@[^/@\s]+$/.test(value)?value.toLowerCase():null;
  const eligible=(user,email)=>user?.disabled===false&&user.emailVerified===true&&
    inviteEmail(user.email)===email&&user.providerData?.some(p=>p.providerId==='google.com'&&inviteEmail(p.email)===email);
  async function invited(token){
    const email=inviteEmail(token?.email);
    if(!email||token.email_verified!==true||token.firebase?.sign_in_provider!=='google.com'||!SAFE_UID.test(token.uid))return false;
    const invite=await db.collection('gameInvites').doc(email).get();
    if(invite.data()?.active!==true)return false;
    const user=await auth.getUser(token.uid);
    return user.uid===token.uid&&eligible(user,email)&&!(await currentAccountAccess(db,snapshotId,token.uid));
  }

  /** verify: como conferir a credencial (token do login ou cookie do jogo). */
  async function admit(credential,verify){
    if(typeof credential!=='string'||credential.length<10||credential.length>10_000)deny('authentication_required',401);
    let decoded;
    const checked=async(value,checkRevoked)=>decoded=await verify(value,checkRevoked);
    if(publicEnabled===true){
      try{await checked(credential,true);}catch{deny('authentication_required',401);}
    }else{
      try{
        await createFirebaseCloudReadonly({db,snapshotId,projectId,env,enabled:true,cacheImmutableStages:true,
          auth:{verifyIdToken:checked,getUser:uid=>auth.getUser(uid)}}).session(credential);
      }catch(error){
        if(error instanceof CloudAccessError){
          if(error.status===401)deny('authentication_required',401);
          if(error.status===403){
            let allowed=false;
            try{allowed=await invited(decoded);}catch{deny('game_unavailable',503);}
            if(!allowed)deny('access_denied',403);
          }else deny('game_unavailable',503);
        }else deny('game_unavailable',503);
      }
    }
    const provider=decoded?.firebase?.sign_in_provider;
    if(typeof decoded?.uid!=='string'||!SAFE_UID.test(decoded.uid)||provider==='anonymous')deny('authentication_required',401);
    // Com o jogo aberto ao público, aparecer na classificação exige um Google vinculado.
    return {uid:decoded.uid,mayRank:publicEnabled!==true||provider==='google.com'||
      Boolean(decoded.firebase?.identities?.['google.com']?.length)};
  }
  const byIdToken=token=>admit(token,(value,revoked)=>auth.verifyIdToken(value,revoked));

  /** Decisão curta por cookie, só para os arquivos. A API da conta confere sempre. */
  const decisions=decisionsFor(db);
  function byCookie(cookie){
    if(typeof cookie!=='string'||typeof auth.verifySessionCookie!=='function')return Promise.reject(new GameAccountError('authentication_required',401));
    const key=createHash('sha256').update(cookie).digest('hex'),known=decisions.get(key);
    if(known&&now()-known.at<GAME_DECISION_MS)return known.decision;
    const kind=cookie.slice(0,2),decision=admit(cookie.slice(2),(value,revoked)=>
      kind==='s.'?auth.verifySessionCookie(value,revoked):kind==='t.'?auth.verifyIdToken(value,revoked):Promise.reject(Error('cookie desconhecido')));
    if(decisions.size>=500)decisions.clear();
    const entry={at:now(),decision};decisions.set(key,entry);
    decision.catch(error=>{if(error.status>=500&&decisions.get(key)===entry)decisions.delete(key);});
    return decision;
  }

  /**
   * Troca o token do login por um cookie que só serve para pedir arquivos de /jogo.
   * "s." é o cookie de sessão do Firebase, que nenhuma API aceita. Criá-lo exige uma
   * permissão da conta de serviço (firebaseauth.users.createSession); se faltar, "t." leva o
   * próprio token, que vale no máximo uma hora e passa pela mesma conferência.
   */
  async function openSession(token){
    await byIdToken(token);
    let value;
    try{value='s.'+await auth.createSessionCookie(token,{expiresIn:GAME_COOKIE_SECONDS*1000});}
    catch{console.warn('[game-gate] cookie de sessão indisponível; usando o token do login');value='t.'+token;}
    if(!/^[st]\.[A-Za-z0-9._-]{10,3800}$/.test(value))deny('game_unavailable',503);
    return `${GAME_COOKIE}=${value}; Path=${GAME_COOKIE_PATH}; Max-Age=${GAME_COOKIE_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
  }

  /**
   * Quem pode aparecer no Hall agora, com o nome de jogador do cadastro do site (o mesmo que os
   * jogadores já veem ao escolher o destinatário de uma missiva). null: jogo aberto a todos.
   * Map uid -> nome; quem não está no cadastro (o Narrador) usa o nome da própria conta.
   */
  async function activePlayers(){
    if(publicEnabled===true)return null;
    const [all,registry]=await Promise.all([listCurrentAccountAccess(db,snapshotId),
      readWorkspaceTable(db,snapshotId,'campaign_players').catch(()=>[])]);// sem cadastro, o Hall abre sem nome
    const name=v=>typeof v==='string'&&v.trim()&&!v.includes('@')?v.trim().slice(0,60):null;
    const players=new Map(await Promise.all(all.filter(a=>a.active===true&&a.requirePasswordChange===false).map(async a=>{
      const listed=name(a.name)??name(registry.find(p=>p.user_id===a.userId&&p.id===a.playerId)?.name);
      return [a.userId,listed??name((await auth.getUser(a.userId).catch(()=>null))?.displayName)];
    })));
    const invites=await db.collection('gameInvites').limit(100).get();
    await Promise.all(invites.docs.map(async doc=>{
      const email=inviteEmail(doc.id);
      if(!email||doc.id!==email||doc.data().active!==true)return;
      const user=await auth.getUserByEmail(email).catch(()=>null);
      if(eligible(user,email)&&!all.some(a=>a.userId===user.uid))players.set(user.uid,name(doc.data().name));
    }));
    return players;
  }
  return {publicEnabled:publicEnabled===true,byIdToken,byCookie,openSession,activePlayers};
}
export const closedGameCookie=()=>`${GAME_COOKIE}=; Path=${GAME_COOKIE_PATH}; Max-Age=0; HttpOnly; Secure; SameSite=Strict`;

const DECISIONS=new WeakMap();
function decisionsFor(db){if(!DECISIONS.has(db))DECISIONS.set(db,new Map());return DECISIONS.get(db);}
