/**
 * Conta do jogo Guerras Cormyrianas: apelido, salvos na nuvem, histórico, conquistas,
 * patente e classificação de quem já pode jogar.
 *
 * ACESSO: quem decide é o portão (game-access-gate.mjs), consultado em TODA chamada antes
 * de qualquer leitura. Conta desconhecida ou desativada não chega aqui, e nada é criado.
 *
 * ISOLAMENTO: jogar não dá acesso a nada do Conselho. Este módulo só toca nas três
 * coleções abaixo, não importa nenhum módulo da campanha, não conhece perfil, Casa ou
 * missiva, e não altera a conta do Firebase Auth. O teste registra cada caminho lido ou
 * gravado e falha se algum sair daqui.
 *
 * PRIVACIDADE: do token só se usa o uid. E-mail, nome e foto do Google nunca são
 * gravados nem devolvidos. O Hall mostra apelido, patente e resultados a quem joga; decisões
 * ligadas a uma pessoa, só com consentimento, e o apelido pode ser escondido (hallOculto).
 */
import {createHash} from 'node:crypto';
import {hallCache,readHall} from './game-hall.mjs';
import {GAME_CONTRACT} from './game-contract.mjs';
import {GameAccountError,RUN_ID,accountAfter,campaignOf,cleanNickname,cleanSummary,earnedAchievements,
  emptyAccount,gameCampaigns,leaderboardScore,nicknameKey,rankOf} from './game-rules.mjs';

export {GameAccountError} from './game-rules.mjs';

export const GAME_COLLECTIONS=Object.freeze({
  profiles:'gameProfiles',nicknames:'gameNicknames',rankings:'gameRankings',
});
export const GAME_QUOTAS=Object.freeze({
  slots:['auto','1','2','3'],saveBytes:200_000,
  requestsPerMinute:90,writesPerWindow:60,windowMs:10*60_000,writesPerDay:800,
  finishesPerDay:20,nicknamesPerDay:5,history:500,historyPage:50,runs:12,
  leaderboardRead:200,leaderboardShown:50,
  /** Para entrar na classificação, o servidor precisa ter visto a partida começar. */
  runMinMs:12*60_000,runMinTouches:3,
});
const DEVICE=/^[\p{L}\p{N} ._-]{1,48}$/u;
const deny=(code,status,detail)=>{throw Object.assign(new GameAccountError(code,status),detail?{detail}:{});};
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const sha=text=>createHash('sha256').update(text).digest('hex');

export function createGameAccountService({gate,db,rankingEnabled=false,now=()=>Date.now(),contract=GAME_CONTRACT}){
  if(!db||typeof gate?.byIdToken!=='function')deny('invalid_server_configuration',503);
  const profiles=db.collection(GAME_COLLECTIONS.profiles),nicknames=db.collection(GAME_COLLECTIONS.nicknames);
  const entries=campaign=>db.collection(GAME_COLLECTIONS.rankings).doc(campaign).collection('entries');
  const iso=()=>new Date(now()).toISOString();
  const recent=requestLog(db);

  async function identify(idToken){
    const player=await gate.byIdToken(idToken);
    limitRequests(recent,player.uid,now());
    return player;
  }

  const blank=()=>({schema:1,apelido:null,apelidoChave:null,publico:false,criadoEm:iso(),atualizadoEm:iso(),
    conta:emptyAccount(),conquistas:{},melhores:{},partidas:{},salvos:{},historico:0,limites:{}});
  const profileFrom=snap=>({...blank(),...(snap.exists?snap.data():{})});
  const view=p=>({apelido:p.apelido,publico:p.publico===true,hallOculto:p.hallOculto===true,criadoEm:p.criadoEm,
    patente:rankOf(Object.keys(p.conquistas).length,p.conta,contract),conta:p.conta,
    conquistas:Object.entries(p.conquistas).map(([id,v])=>({id,em:v.em,campanha:v.campanha,...achievementText(id)}))
      .sort((a,b)=>a.em.localeCompare(b.em)),
    salvos:Object.values(p.salvos).map(s=>({...s,nomes:namesOf(s.campanha,s.resumo)})),classificacao:rankingEnabled});
  // Os nomes vão prontos do contrato: a tela do jogo mostra campanha nova sem conhecê-la,
  // e uma campanha retirada continua legível no histórico, ao menos pelo id.
  const achievementText=id=>{const a=contract.conquistas.find(x=>x.id===id);
    return a?{nome:a.nome,texto:a.texto,icone:a.icone,escopo:a.escopo,secreta:a.secreta===true}:{};};
  const namesOf=(id,r)=>{const c=contract.campanhas[id];
    return {campanha:c?.nome??id,geral:c?.generais[r.geral]??r.geral,dificuldade:c?.dificuldades[r.dif]??r.dif};};

  /** Conta uma gravação nas cotas do jogador; roda dentro da transação. */
  function spend(profile,kind){
    const t=now(),day=new Date(t).toISOString().slice(0,10),l=profile.limites??{};
    const window=t-(l.janela??0)<GAME_QUOTAS.windowMs?{janela:l.janela,n:l.n??0}:{janela:t,n:0};
    const today=l.dia===day?{dia:day,total:l.total??0,fins:l.fins??0,nomes:l.nomes??0}:{dia:day,total:0,fins:0,nomes:0};
    window.n++;today.total++;if(kind)today[kind]++;
    if(window.n>GAME_QUOTAS.writesPerWindow||today.total>GAME_QUOTAS.writesPerDay||
       today.fins>GAME_QUOTAS.finishesPerDay||today.nomes>GAME_QUOTAS.nicknamesPerDay)deny('too_many_requests',429);
    profile.limites={...window,...today};profile.atualizadoEm=iso();
  }
  /** Guarda quando o servidor viu a partida pela primeira vez. Ficam só as mais recentes. */
  function touchRun(profile,run,summary){
    if(typeof run!=='string'||!RUN_ID.test(run))deny('invalid_run');
    const t=now(),old=profile.partidas[run];
    if(old&&(old.c!==summary.campanha||old.d!==summary.dif))deny('run_mismatch',409);
    profile.partidas[run]={c:summary.campanha,d:summary.dif,i:old?.i??t,v:t,n:(old?.n??0)+1};
    profile.partidas=Object.fromEntries(Object.entries(profile.partidas)
      .sort(([,a],[,b])=>b.v-a.v).slice(0,GAME_QUOTAS.runs));
    return profile.partidas[run];
  }
  const publicEntry=(p,best)=>({apelido:p.apelido,geral:best.geral,dif:best.dif,meses:best.meses,baixas:best.baixas,
    derrotas:best.derrotas,pontos:best.pontos,em:best.em});
  const mayRank=p=>rankingEnabled&&p.publico===true&&Boolean(p.apelido)&&p.rankBloqueado!==true;
  /** A classificação é uma cópia do perfil: aparece, muda e some junto com ele. */
  function syncRanking(tx,uid,p){
    for(const campaign of gameCampaigns(contract)){
      const best=p.melhores[campaign],ref=entries(campaign).doc(uid);
      if(best&&mayRank(p))tx.set(ref,publicEntry(p,best));else if(best)tx.delete(ref);
    }
  }

  async function profile(token){
    const {uid,mayRank:allowed}=await identify(token),snap=await profiles.doc(uid).get();
    return {novo:!snap.exists,podeClassificar:allowed,...view(profileFrom(snap))};
  }

  async function setProfile(token,input){
    const {uid,mayRank:allowed}=await identify(token);
    if(!isObject(input)||typeof input.publico!=='boolean'||!['boolean','undefined'].includes(typeof input.hallOculto))deny('invalid_request');
    const name=cleanNickname(input.apelido),key=nicknameKey(name);
    if(input.publico&&!allowed)deny('google_required',403);
    return db.runTransaction(async tx=>{
      const ref=profiles.doc(uid),reservation=nicknames.doc(key);
      const [snap,taken]=await Promise.all([tx.get(ref),tx.get(reservation)]);
      if(taken.exists&&taken.data().uid!==uid)deny('nickname_taken',409);
      const p=profileFrom(snap),previous=p.apelidoChave;
      spend(p,p.apelido===name?null:'nomes');
      Object.assign(p,{apelido:name,apelidoChave:key,publico:input.publico});
      if(input.hallOculto!==undefined)p.hallOculto=input.hallOculto;
      if(!taken.exists)tx.set(reservation,{uid,em:iso()});
      if(previous&&previous!==key)tx.delete(nicknames.doc(previous));
      syncRanking(tx,uid,p);tx.set(ref,p);hallCache.delete(db);
      return {podeClassificar:allowed,...view(p)};
    });
  }

  const slotKey=(campaign,slot)=>{
    campaignOf(campaign,contract);
    if(!GAME_QUOTAS.slots.includes(slot))deny('invalid_slot');
    return `${campaign}__${slot}`;
  };

  /**
   * Salva com versão: quem grava diz sobre qual versão da nuvem trabalhou. Se outro
   * aparelho gravou depois, nada muda: responde 409 com o resumo da nuvem e o jogador
   * escolhe. Ao gravar por cima do que veio de outro aparelho, fica uma cópia anterior.
   */
  async function save(token,input){
    const {uid}=await identify(token);
    if(!isObject(input))deny('invalid_request');
    const key=slotKey(input.campanha,input.vaga),{versaoBase:base,estado:state,aparelho:device}=input;
    if(!Number.isSafeInteger(base)||base<0||typeof device!=='string'||!DEVICE.test(device))deny('invalid_request');
    if(typeof state!=='string'||!state.length)deny('invalid_save');
    const bytes=Buffer.byteLength(state,'utf8');
    if(bytes>GAME_QUOTAS.saveBytes)deny('save_too_large',413);
    let parsed;try{parsed=JSON.parse(state);}catch{deny('invalid_save');}
    if(!isObject(parsed))deny('invalid_save');
    const summary=cleanSummary({...(isObject(input.resumo)?input.resumo:{}),venceu:false},contract);
    if(summary.campanha!==input.campanha)deny('invalid_summary');
    const digest=sha(state),ref=profiles.doc(uid),slot=ref.collection('saves').doc(key);
    return db.runTransaction(async tx=>{
      const [snap,current]=await Promise.all([tx.get(ref),tx.get(slot)]);
      const p=profileFrom(snap),old=current.exists?current.data():null;
      // Resposta perdida: o mesmo conteúdo de novo não é conflito nem versão nova.
      if(old&&old.hash===digest&&old.aparelho===device)return {salvo:p.salvos[key],repetido:true};
      if((old?.versao??0)!==base)deny('save_conflict',409,{nuvem:p.salvos[key]??null});
      spend(p);touchRun(p,input.partida,summary);
      const saved={campanha:input.campanha,vaga:input.vaga,versao:base+1,salvoEm:iso(),aparelho:device,bytes,partida:input.partida,
        resumo:{geral:summary.geral,dif:summary.dif,meses:summary.meses,ano:summary.ano,lugares:summary.lugares,lugaresTotal:summary.lugaresTotal},
        anterior:p.salvos[key]?.anterior??null};
      if(old&&old.aparelho!==device){
        tx.set(ref.collection('saves').doc(key+'__anterior'),old);
        saved.anterior={salvoEm:old.salvoEm,aparelho:old.aparelho,versao:old.versao};
      }
      p.salvos={...p.salvos,[key]:saved};
      tx.set(slot,{versao:saved.versao,estado:state,hash:digest,aparelho:device,salvoEm:saved.salvoEm});
      tx.set(ref,p);
      return {salvo:saved,repetido:false};
    });
  }

  async function load(token,input){
    const {uid}=await identify(token),key=slotKey(input?.campanha,input?.vaga);
    const snap=await profiles.doc(uid).collection('saves').doc(input.anterior===true?key+'__anterior':key).get();
    if(!snap.exists)deny('save_not_found',404);
    const {estado,versao,salvoEm,aparelho}=snap.data();
    return {estado,versao,salvoEm,aparelho};
  }

  async function removeSave(token,input){
    const {uid}=await identify(token),key=slotKey(input?.campanha,input?.vaga),ref=profiles.doc(uid);
    return db.runTransaction(async tx=>{
      const p=profileFrom(await tx.get(ref));
      if(!p.salvos[key])return {apagado:false};
      if(p.salvos[key].versao!==input.versaoBase)deny('save_conflict',409,{nuvem:p.salvos[key]});
      spend(p);
      const {[key]:gone,...rest}=p.salvos;p.salvos=rest;
      tx.delete(ref.collection('saves').doc(key));
      if(gone.anterior)tx.delete(ref.collection('saves').doc(key+'__anterior'));
      tx.set(ref,p);
      return {apagado:true};
    });
  }

  /** O jogo avisa que a campanha começou ou continua; só serve de prova para a classificação. */
  async function seen(token,input){
    const {uid}=await identify(token);
    if(!isObject(input))deny('invalid_request');
    const summary=cleanSummary({...(isObject(input.resumo)?input.resumo:{}),venceu:false},contract),ref=profiles.doc(uid);
    return db.runTransaction(async tx=>{
      const p=profileFrom(await tx.get(ref));
      spend(p);touchRun(p,input.partida,summary);tx.set(ref,p);
      return {vista:true};
    });
  }

  /**
   * Fim de campanha. O navegador manda só o resumo; conquistas, pontos e patente são
   * calculados aqui. A mesma partida conta uma vez; se o jogador recarregou um salvo e
   * terminou melhor, o registro dela melhora, sem somar outra campanha.
   */
  async function finish(token,input){
    const {uid}=await identify(token);
    if(!isObject(input))deny('invalid_request');
    const run=input.partida;
    if(typeof run!=='string'||!RUN_ID.test(run))deny('invalid_run');
    const summary=cleanSummary(input.resumo,contract),digest=sha(JSON.stringify(summary));
    const ref=profiles.doc(uid),record=ref.collection('history').doc(run);
    const result=await db.runTransaction(async tx=>{
      const [snap,previous]=await Promise.all([tx.get(ref),tx.get(record)]);
      const p=profileFrom(snap),old=previous.exists?previous.data():null;
      if(old?.hash===digest)return {repetida:true,novas:[],partida:publicRun(run,old),...view(p)};
      if(old&&(old.resumo.campanha!==summary.campanha||old.resumo.dif!==summary.dif))deny('run_mismatch',409);
      if(!old&&p.historico>=GAME_QUOTAS.history)deny('history_full',409);
      spend(p,'fins');
      const points=leaderboardScore(summary,contract),at=iso(),known=p.partidas[run];
      const witnessed=Boolean(known&&known.c===summary.campanha&&known.d===summary.dif&&
        now()-known.i>=GAME_QUOTAS.runMinMs&&known.n>=GAME_QUOTAS.runMinTouches);
      if(!old){p.conta=accountAfter(p.conta,summary);p.historico++;}
      else if(summary.venceu&&!old.resumo.venceu)p.conta={...accountAfter(p.conta,summary),campanhas:p.conta.campanhas};
      const fresh=earnedAchievements(summary,p.conta,contract).filter(id=>!p.conquistas[id]);
      p.conquistas={...p.conquistas,...Object.fromEntries(fresh.map(id=>[id,{em:at,campanha:summary.campanha,partida:run}]))};
      const better=!old||(summary.venceu&&!old.resumo.venceu)||points>old.pontos;
      const saved=better?{resumo:summary,pontos:points,conferida:witnessed,em:at,hash:digest,
        conquistas:[...new Set([...(old?.conquistas??[]),...fresh])]}:{...old,conquistas:[...new Set([...old.conquistas,...fresh])]};
      // Reenvio após ampliar o catálogo: só acrescenta escolhas, sem alterar o resultado original.
      if(old&&!better&&summary.decisoes?.length>(old.resumo.decisoes??[]).length&&
        (old.resumo.decisoes??[]).every(key=>summary.decisoes.includes(key))&&
        Object.keys(summary).every(key=>key==='decisoes'||JSON.stringify(summary[key])===JSON.stringify(old.resumo[key]))){
        saved.resumo=summary;
        saved.hash=digest;
      }
      tx.set(record,saved);
      const best=p.melhores[summary.campanha];
      if(summary.venceu&&witnessed&&(!best||points>best.pontos)){
        p.melhores={...p.melhores,[summary.campanha]:{geral:summary.geral,dif:summary.dif,meses:summary.meses,
          baixas:summary.baixas,derrotas:summary.derrotas,pontos:points,em:at}};
        syncRanking(tx,uid,p);
      }
      tx.set(ref,p);
      return {repetida:false,novas:fresh,partida:publicRun(run,saved),...view(p)};
    });
    hallCache.delete(db);
    return result;
  }
  const publicRun=(id,r)=>{
    const c=contract.campanhas[r.resumo.campanha],phrases=(ids,list)=>ids.map(x=>list?.[x]).filter(Boolean);
    return {id,em:r.em,pontos:r.pontos,conferida:r.conferida,conquistas:r.conquistas,resumo:r.resumo,...namesOf(r.resumo.campanha,r.resumo),
      escolhas:phrases(r.resumo.marcas,c?.marcas),unicas:phrases(r.resumo.unicas,c?.unicas),unicasPerdidas:phrases(r.resumo.unicasPerdidas,c?.unicas)};
  };

  async function history(token){
    const {uid}=await identify(token);
    const found=await profiles.doc(uid).collection('history').orderBy('em','desc').limit(GAME_QUOTAS.historyPage).get();
    return {partidas:found.docs.map(d=>publicRun(d.id,d.data()))};
  }

  async function ranking(token,input){
    if(!rankingEnabled)deny('ranking_disabled',503);
    const {uid}=await identify(token);
    return readGameRanking(db,input?.campanha,{uid,contract,players:await gate.activePlayers()});
  }

  /** Hall dos Comandantes: os resultados de todos os que jogaram, sem uid nem dado do Google. */
  async function hall(token,input){
    if(!rankingEnabled)deny('ranking_disabled',503);
    const {uid}=await identify(token);
    campaignOf(input?.campanha,contract);
    return readHall(db,input.campanha,{uid,contract,players:await gate.activePlayers(),now:now()});
  }

  /** Apaga tudo o que o jogo guardou desta pessoa. A conta de acesso ao Atlas não muda. */
  async function erase(token,input){
    const {uid}=await identify(token);
    if(input?.confirmacao!=='APAGAR')deny('confirmation_required');
    const ref=profiles.doc(uid),snap=await ref.get(),key=snap.exists?snap.data().apelidoChave:null,targets=[];
    for(const name of ['saves','history'])targets.push(...(await ref.collection(name).get()).docs.map(d=>d.ref));
    for(const campaign of gameCampaigns(contract))targets.push(entries(campaign).doc(uid));
    if(key){const reservation=nicknames.doc(key),held=await reservation.get();if(held.exists&&held.data().uid===uid)targets.push(reservation);}
    // O perfil sai por último: se algo falhar no meio, pedir de novo termina o serviço.
    for(let i=0;i<targets.length;i+=400){
      const batch=db.batch();for(const target of targets.slice(i,i+400))batch.delete(target);await batch.commit();
    }
    await ref.delete();hallCache.delete(db);
    return {apagado:true};
  }

  return {profile,setProfile,save,load,removeSave,seen,finish,history,ranking,hall,erase};
}

/**
 * Classificação de uma campanha: apelido, general, dificuldade e números, nunca o uid.
 * Uma linha por jogador (a melhor vitória conferida). Empate: quem fez primeiro.
 * players: quem está ativo agora; conta desativada some da lista na mesma hora.
 */
export async function readGameRanking(db,campaign,{uid=null,contract=GAME_CONTRACT,players=null}={}){
  campaignOf(campaign,contract);
  const found=await db.collection(GAME_COLLECTIONS.rankings).doc(campaign).collection('entries')
    .orderBy('pontos','desc').limit(GAME_QUOTAS.leaderboardRead).get();
  const rows=found.docs.map(d=>({id:d.id,...d.data()})).filter(r=>r.oculto!==true&&(!players||players.has(r.id)))
    .sort((a,b)=>b.pontos-a.pontos||a.em.localeCompare(b.em))
    .map(({id,apelido,geral,dif,meses,baixas,derrotas,pontos,em},i)=>
      ({posicao:i+1,apelido,geral,dif,meses,baixas,derrotas,pontos,em,...(uid&&id===uid?{voce:true}:{})}));
  return {campanha:campaign,itens:rows.slice(0,GAME_QUOTAS.leaderboardShown),
    ...(uid?{voce:rows.find(r=>r.voce)??null}:{})};
}

/** Freio por instância do servidor, antes de tocar no Firestore. */
const LOGS=new WeakMap();
function requestLog(db){if(!LOGS.has(db))LOGS.set(db,new Map());return LOGS.get(db);}
function limitRequests(log,uid,at){
  const entry=log.get(uid);
  if(!entry||at-entry.t>=60_000){
    if(log.size>5000)for(const [key,value] of log)if(at-value.t>=60_000)log.delete(key);
    log.set(uid,{t:at,n:1});return;
  }
  if(++entry.n>GAME_QUOTAS.requestsPerMinute)deny('too_many_requests',429);
}
