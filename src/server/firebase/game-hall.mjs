/**
 * Hall dos Comandantes: os resultados de todos os que jogaram, para comparar.
 *
 * Lê só as coleções do jogo. Nunca devolve uid nem e-mail: cada comandante sai com um
 * código sem volta e o nome de jogador do cadastro do site (pedido do proprietário, 30/12/2026), ou
 * o apelido se não houver; quem pedir (hallOculto) sai sem nome.
 * As decisões de uma pessoa só aparecem ligadas a ela com consentimento (publico); nas
 * porcentagens de Hillmarch entram apenas partidas compatíveis com consentimento. O que não foi registrado sai como null.
 */
import {createHash} from 'node:crypto';
import {rankOf} from './game-rules.mjs';

export const HALL=Object.freeze({players:300,runs:50,cacheMs:60_000,
  /** Porcentagem de decisão só quando este tanto de comandantes terminou a campanha. A tela divide
   * pelo total de quem terminou, e não só por quem chegou à carta (pedido do proprietário). */
  sample:3});
const code=uid=>createHash('sha256').update('hall:'+uid).digest('hex').slice(0,16);

/** Um retrato do banco por minuto e por instância; quem termina, muda de nome ou apaga renova na hora. */
export const hallCache=new WeakMap();
async function snapshot(db,at){
  const known=hallCache.get(db);
  if(known&&at-known.at<HALL.cacheMs)return known.data;
  const data=(async()=>{
    const found=await db.collection('gameProfiles').limit(HALL.players).get();
    return Promise.all(found.docs.map(async d=>{
      const p=d.data(),runs=p.historico>0
        ?(await d.ref.collection('history').orderBy('em','desc').limit(HALL.runs).get()).docs.map(x=>x.data()):[];
      return {uid:d.id,p,runs};
    }));
  })();
  hallCache.set(db,{at,data});
  data.catch(()=>{if(hallCache.get(db)?.data===data)hallCache.delete(db);});
  return data;
}

/**
 * Decisões de uma partida: {carta:opcao}. Registro antigo só tem marcas; vale apenas para
 * carta em que TODA opção deixa marca, porque nas outras não dá para saber quem escolheu o resto.
 */
export function decisionsOf(summary,campaign){
  const out={};
  if(summary.decisoes?.length)for(const key of summary.decisoes){const [card,option]=key.split('.');out[card]=option;}
  else for(const [card,d] of Object.entries(campaign.decisoes??{})){
    if(!d.opcoes.every(o=>o.marca))continue;
    const taken=d.opcoes.filter(o=>summary.marcas?.includes(o.marca));
    if(taken.length===1)out[card]=taken[0].id;
  }
  return out;
}
const NUMBERS=['meses','batalhas','vitorias','derrotas','baixas','recuperados','abatidos','incursoes','lugares','lugaresTotal'];

export async function readHall(db,campaignId,{uid=null,contract,players=null,now=Date.now()}){
  const campaign=contract.campanhas[campaignId],all=await snapshot(db,now);
  const unique=ids=>(ids??[]).map(x=>campaign.unicas?.[x]).filter(Boolean);
  const people=[],choices={},units={},medals={};let first=0;
  for(const {uid:id,p,runs} of all){
    if(players&&!players.has(id)||p.rankBloqueado===true)continue;
    const mine=runs.filter(r=>r.resumo?.campanha===campaignId).sort((a,b)=>a.em.localeCompare(b.em));
    const marching=Object.values(p.salvos??{}).filter(s=>s.campanha===campaignId).sort((a,b)=>b.salvoEm.localeCompare(a.salvoEm))[0];
    if(!runs.length&&!Object.keys(p.salvos??{}).length&&!Object.keys(p.partidas??{}).length)continue;
    const self=id===uid,earned=Object.keys(p.conquistas??{});
    for(const a of earned)medals[a]=(medals[a]??0)+1;
    if(mine.length){
      // Uma pessoa, uma voz: a primeira campanha encerrada. Repetir não pesa na estatística.
      const eligible=campaignId==='cerco-de-hillmarch'
        ? mine.find(r=>r.resumo.versao===5&&r.resumo.dif==='veterano'&&!r.resumo.cerco?.migrada&&p.publico===true)
        : mine[0];
      if(eligible){
      first++;
      for(const [card,option] of Object.entries(decisionsOf(eligible.resumo,campaign))){
        const c=choices[card]??={};c[option]=(c[option]??0)+1;
      }
      }
      for(const r of mine)for(const [field,key] of [['unicas','vivas'],['unicasPerdidas','perdidas']])
        for(const u of r.resumo[field]??[]){const x=units[u]??={vivas:0,perdidas:0};x[key]++;}
    }
    const wins=mine.filter(r=>r.resumo.venceu).length;
    people.push({id:code(id),nome:p.hallOculto===true&&!self?null:players?.get(id)??p.apelido??null,...(self?{voce:true}:{}),
      patente:(({id:rank,nome})=>({id:rank,nome}))(rankOf(earned.length,p.conta??{campanhas:0,vitoriasPorDif:{}},contract)),
      conquistas:earned.length,campanhas:mine.length,vitorias:wins,
      emCurso:marching?{...marching.resumo,em:marching.salvoEm}:null,
      partidas:mine.reverse().map(r=>({em:r.em,
        ...(campaignId==='cerco-de-hillmarch'?{versao:r.resumo.versao,
          cerco:r.resumo.cerco?{...r.resumo.cerco,leis:self||p.publico===true?r.resumo.cerco.leis:null}:null}:{}),geral:r.resumo.geral,dif:r.resumo.dif,venceu:r.resumo.venceu,titulo:r.resumo.titulo??null,
        pontos:r.pontos??null,conferida:r.conferida===true,...Object.fromEntries(NUMBERS.map(k=>[k,r.resumo[k]??null])),
        unicas:unique(r.resumo.unicas),unicasPerdidas:unique(r.resumo.unicasPerdidas),
        decisoes:self||p.publico===true?decisionsOf(r.resumo,campaign):null}))});
  }
  const me=all.find(x=>x.uid===uid),own=new Set(Object.keys(me?.p.conquistas??{}));
  return {campanha:campaignId,nome:campaign.nome,generais:campaign.generais,dificuldades:campaign.dificuldades,
    atualizadoEm:new Date(hallCache.get(db)?.at??now).toISOString(),amostraMinima:HALL.sample,primeiras:first,jogadores:people,
    decisoes:Object.entries(campaign.decisoes??{}).map(([id,d])=>{
      const c=choices[id]??{},total=Object.values(c).reduce((a,b)=>a+b,0);
      return {id,titulo:d.titulo,atos:d.atos,arte:d.arte,total,
        opcoes:d.opcoes.map(o=>({id:o.id,nome:o.nome,n:first>=HALL.sample?c[o.id]??0:null}))};
    }),
    unicas:Object.entries(units).map(([id,x])=>({nome:campaign.unicas?.[id]??id,id,...x})),
    conquistas:contract.conquistas.filter(a=>a.escopo==='comum'||a.escopo===campaignId).map(a=>{
      const hidden=a.secreta===true&&!own.has(a.id);
      return {id:a.id,nome:hidden?'Conquista secreta':a.nome,texto:hidden?'Ainda guardada em segredo.':own.has(a.id)?a.texto:a.dica??'',
        icone:hidden?'medalha':a.icone,n:medals[a.id]??0,sua:own.has(a.id)};
    })};
}
