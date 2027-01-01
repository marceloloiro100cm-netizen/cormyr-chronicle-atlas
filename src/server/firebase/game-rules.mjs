/**
 * Regras puras da conta das Guerras Cormyrianas: o que é um resumo possível, quais
 * conquistas ele merece, quantos pontos vale e qual é a patente. Sem rede e sem Firestore.
 *
 * O resultado nasce no navegador, então nada aqui PROVA que a partida foi jogada:
 * só recusa o que as regras do jogo tornam impossível e nunca aceita uma conquista
 * ou uma pontuação dita pelo jogador.
 */
import {GAME_CONTRACT} from './game-contract.mjs';

export class GameAccountError extends Error{
  constructor(code,status=400){super(code);this.name='GameAccountError';this.code=code;this.status=status;}
}
const deny=(code,status)=>{throw new GameAccountError(code,status);};
const own=(object,key)=>Object.prototype.hasOwnProperty.call(object??{},key);
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);

export const RUN_ID=/^[A-Za-z0-9_-]{12,40}$/;
export const gameCampaigns=(contract=GAME_CONTRACT)=>Object.keys(contract.campanhas);
export function campaignOf(id,contract=GAME_CONTRACT){
  if(typeof id!=='string'||!own(contract.campanhas,id))deny('unknown_campaign');
  return contract.campanhas[id];
}

const DECISIONS=new WeakMap();
/** Todas as decisões possíveis de uma campanha, "carta.opcao". */
export function decisionKeys(campaign){
  if(!DECISIONS.has(campaign))DECISIONS.set(campaign,Object.fromEntries(Object.entries(campaign.decisoes??{})
    .flatMap(([card,d])=>d.opcoes.map(o=>[`${card}.${o.id}`,true]))));
  return DECISIONS.get(campaign);
}

/** Resumo conferido: só os campos do contrato, com tipo, teto e coerência. */
export function cleanSummary(input,contract=GAME_CONTRACT){
  if(!isObject(input))deny('invalid_summary');
  const campaign=campaignOf(input.campanha,contract),top=campaign.limites.teto,out={campanha:input.campanha};
  if(!own(campaign.generais,input.geral))deny('unknown_general');
  if(!own(campaign.dificuldades,input.dif))deny('unknown_difficulty');
  if(typeof input.venceu!=='boolean')deny('invalid_summary');
  out.geral=input.geral;out.dif=input.dif;out.venceu=input.venceu;
  out.motivo=!input.venceu&&typeof input.motivo==='string'&&/^[a-z0-9-]{1,24}$/i.test(input.motivo)?input.motivo:null;
  out.titulo=typeof input.titulo==='string'&&/^[\p{L}\p{N} ,.'’-]{1,60}$/u.test(input.titulo)?input.titulo:null;
  for(const field of contract.campos.numero){
    const value=input[field]??0;
    if(!Number.isSafeInteger(value)||value<0||value>(top[field]??0))deny('impossible_result',422);
    out[field]=value;
  }
  if(out.campanha==='cerco-de-hillmarch'&&out.versao>=2){
    const c=input.cerco;
    if(!isObject(c)||!Array.isArray(c.leis)||c.leis.length>56||
       !c.leis.every(l=>typeof l==='string'&&/^(AL|TR|SA|HA|JU|AU|FE|EX)0[1-7]$/.test(l)))deny('invalid_summary');
    const siege={};
    for(const [key,max] of Object.entries({dias:30,presentes:3000,evacuados:3000,ausentes:3000,integridade:100,cumpridas:30,rompidas:30})){
      if(!Number.isSafeInteger(c[key])||c[key]<0||c[key]>max)deny('impossible_result',422);
      siege[key]=c[key];
    }
    if(c.transito != null && (!Number.isSafeInteger(c.transito)||c.transito<0||c.transito>3000))deny('impossible_result',422);
    if(c.transito != null) siege.transito=c.transito;
    if(!siege.dias||siege.presentes+siege.evacuados+siege.ausentes+(siege.transito||0)+out.baixas!==3000||
       !/^F(0[1-9]|1[0-4])$/.test(c.final)||typeof c.final!=='string'||
       out.venceu!==['F01','F02','F03','F08','F09','F10','F11','F12','F13'].includes(c.final)||
       (['F01','F03','F09','F10','F13'].includes(c.final)&&siege.dias!==30)||
       (c.final==='F08'&&(!siege.evacuados||siege.presentes||siege.transito)))deny('impossible_result',422);
    if(out.versao>=6){
      if(typeof c.migrada!=='boolean')deny('invalid_summary');
      siege.migrada=c.migrada;
    }
    if(out.versao>=4){
      const known=['Muralhas rompidas','Coerção','Evacuação','Luto','Promessas rompidas','Coleta subterrânea'];
      if(!Array.isArray(c.legado)||c.legado.length>known.length||c.legado.some(x=>!known.includes(x))||
         c.legado.includes('Luto')!==(out.baixas>0)||c.legado.includes('Evacuação')!==(siege.evacuados>0)||
         c.legado.includes('Promessas rompidas')!==(siege.rompidas>0))deny('impossible_result',422);
      siege.legado=[...new Set(c.legado)];
    }
    out.cerco={...siege,final:c.final,leis:[...new Set(c.leis)].sort()};
  }
  // Marca ou tropa que o servidor não conhece (jogo mais novo que o site) é ignorada.
  const known={marcas:campaign.marcas,unicas:campaign.unicas??{},unicasPerdidas:campaign.unicas??{},decisoes:decisionKeys(campaign)};
  for(const field of contract.campos.lista){
    const list=input[field]??[];
    if(!Array.isArray(list)||list.length>200||list.some(x=>typeof x!=='string'))deny('invalid_summary');
    out[field]=[...new Set(list)].filter(x=>own(known[field],x)).sort();
  }
  if(out.cerco&&(!out.marcas.includes(out.cerco.final)||out.marcas.filter(m=>/^F[0-9]{2}$/.test(m)).length!==1))deny('impossible_result',422);
  // Uma decisão por carta, e só uma.
  if(out.decisoes){const seen=new Set();out.decisoes=out.decisoes.filter(k=>{const card=k.split('.')[0];return !seen.has(card)&&seen.add(card);});}
  const impossible=out.vitorias+out.derrotas>out.batalhas||out.batalhasAMao>out.batalhas||
    out.incursoes>out.vitorias||out.lugares>out.lugaresTotal||out.meses<1||
    out.unicas.some(x=>out.unicasPerdidas.includes(x))||
    campaign.exclusivas.some(group=>group.filter(x=>out.marcas.includes(x)).length>1);
  if(impossible)deny('impossible_result',422);
  if(out.venceu)for(const [field,min] of Object.entries(campaign.limites.vitoria))
    if(out[field]<min)deny('impossible_result',422);
  return out;
}

const read=(object,path)=>path.split('.').reduce((v,key)=>isObject(v)&&own(v,key)?v[key]:undefined,object);
/** Mesma regra do js/conquistas.js do jogo; o teste de contrato compara as duas. */
export function conditionHolds(test,data){
  let value=read(data,test.campo);const list=Array.isArray(value);
  switch(test.op){
    case 'tem':return list&&value.includes(test.valor);
    case 'naoTem':return !list||!value.includes(test.valor);
    case '=':return value===test.valor;
    case '!=':return value!==test.valor;
    case '>=':case '<=':{
      if(list)value=value.length;
      if(value===undefined)value=0;
      return Number.isFinite(value)&&(test.op==='>='?value>=test.valor:value<=test.valor);
    }
    default:return false;
  }
}
export function earnedAchievements(summary,account,contract=GAME_CONTRACT){
  const data={...summary,campanhas:account.campanhas,vitoriasPorDif:account.vitoriasPorDif,geraisVencedores:account.geraisVencedores};
  return contract.conquistas.filter(a=>(a.escopo==='comum'||a.escopo===summary.campanha)&&
    a.todos.length>0&&a.todos.every(t=>conditionHolds(t,data))).map(a=>a.id);
}

export const emptyAccount=()=>({campanhas:0,vitoriasPorDif:{},geraisVencedores:[]});
export function accountAfter(account,summary){
  const next={campanhas:account.campanhas+1,vitoriasPorDif:{...account.vitoriasPorDif},geraisVencedores:[...account.geraisVencedores]};
  if(summary.venceu){
    next.vitoriasPorDif[summary.dif]=(next.vitoriasPorDif[summary.dif]??0)+1;
    if(!next.geraisVencedores.includes(summary.geral))next.geraisVencedores.push(summary.geral);
  }
  return next;
}
/** Patente do jogador: sobe com conquistas e campanhas terminadas. */
export function rankOf(achievementCount,account,contract=GAME_CONTRACT){
  const p=contract.pontosPatente;let points=achievementCount*p.conquista,wins=0;
  for(const [difficulty,count] of Object.entries(account.vitoriasPorDif)){
    wins+=count;points+=Math.min(count,p.maximoPorDificuldade)*(p.vitoria[difficulty]??p.vitoriaOutra);
  }
  points+=Math.min(p.maximoDerrotas,Math.max(0,account.campanhas-wins))*p.derrota;
  const reached=contract.patentes.filter(x=>x.pontos<=points),index=reached.length-1,next=contract.patentes[index+1];
  return {id:contract.patentes[index].id,nome:contract.patentes[index].nome,pontos:points,
    proxima:next?{id:next.id,nome:next.nome,pontos:next.pontos}:null};
}
/** Pontos da classificação, só para vitória. A conta está explicada em docs/firebase/JOGO-GUERRAS-CORMYRIANAS.md. */
export function leaderboardScore(summary,contract=GAME_CONTRACT){
  if(!summary.venceu)return 0;
  const p=campaignOf(summary.campanha,contract).pontos,clamp=v=>Math.max(0,Math.min(1,v));
  const time=p.tempo.vale*clamp((p.tempo.lento-summary.meses)/(p.tempo.lento-p.tempo.rapido));
  const names=p.nomes.vale*clamp(1-summary.baixas/p.nomes.teto);
  const defeats=Math.min(p.derrota.teto,summary.derrotas*p.derrota.cada);
  return Math.round((p.base+time+names-defeats)*(p.dificuldade[summary.dif]??1));
}

const RESERVED=/^(?:adm|admin|administrador|moderador|narrador|mestre|cormyr|atlas|firebase|google|suporte|sistema|oficial|anonimo)$/;
/** Apelido público: letras latinas (evita sósias), números e poucos sinais. Nunca parece e-mail, site ou telefone. */
export function cleanNickname(value){
  if(typeof value!=='string')deny('invalid_nickname');
  const name=value.normalize('NFC').trim().replace(/\s+/g,' ');
  if([...name].length<3||[...name].length>24||!/^[\p{Script=Latin}0-9][\p{Script=Latin}\p{M}0-9 '’-]*[\p{Script=Latin}\p{M}0-9]$/u.test(name)||
     (name.match(/[0-9]/g)??[]).length>5||!/\p{L}{2}/u.test(name))deny('invalid_nickname');
  const key=nicknameKey(name);
  if(key.length<3||RESERVED.test(key))deny('nickname_reserved');
  return name;
}
/** Duas grafias parecidas são o mesmo apelido: sem acento, sem sinal e sem maiúscula. */
export const nicknameKey=name=>name.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
