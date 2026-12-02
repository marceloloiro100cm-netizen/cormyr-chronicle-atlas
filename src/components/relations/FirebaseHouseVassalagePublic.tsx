import {useMemo} from 'react';
import {CORMYR_HOUSES} from '../../../scripts/firebase/cloud-relations-catalog.mjs';
import {canonicalSuzerain,type VassalageHouse} from '@/lib/relations/vassalage-sources';

/**
 * Vassalagem da Casa para jogadores e Redação. Só usa a hierarquia do acervo
 * público (a mesma exibida no Atlas aberto); nenhum dado privado da Teia.
 * "Contestar" apenas preenche uma proposta de correção para o Narrador.
 */
const houses:VassalageHouse[]=CORMYR_HOUSES.map(h=>({id:h.id,name:h.name,
  parentHouseId:h.parentId,formerParentHouseId:h.formerParentId??null,
  hierarchyKind:h.hierarchyKind,extinct:h.extinct===true}));
const index=new Map(houses.map(h=>[h.id,h]));
const button='rounded border border-amber-900/30 bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-950 hover:bg-amber-100';

export function FirebaseHouseVassalagePublic({houseId,onContest,onChoose}:{
  houseId:string;
  onContest?:(draft:{targetHouseId:string;title:string;message:string})=>void;
  onChoose?:(houseId:string)=>void;
}){
  const house=index.get(houseId);
  const suzerain=useMemo(()=>canonicalSuzerain(house,index),[house]);
  const vassals=useMemo(()=>houses.filter(h=>!h.extinct&&canonicalSuzerain(h,index)===houseId)
    .sort((a,b)=>a.name.localeCompare(b.name,'pt-BR')),[houseId]);
  if(!house)return null;
  const link=(id:string)=><button type="button" className="font-semibold underline-offset-2 hover:underline"
    onClick={()=>onChoose?.(id)}>{index.get(id)?.name??id}</button>;
  const contest=(otherId:string,relation:string)=>onContest&&<button type="button" className={button}
    onClick={()=>onContest({targetHouseId:otherId,title:'Correção de vassalagem: '+relation,
      message:`O registro de vassalagem "${relation}" no acervo não corresponde ao que minha Casa conhece. Detalhes: `})}>
    Contestar</button>;
  return <section className="space-y-2 rounded border border-amber-900/20 bg-[#fffdf8] p-3 text-sm"
    aria-label={'Vassalagem registrada de '+house.name}>
    <h4 className="font-serif text-base font-bold">Vassalagem registrada</h4>
    <p>Suserano: {suzerain?<>{link(suzerain)} {contest(suzerain,`${house.name} é vassala de ${index.get(suzerain)?.name}`)}</>:
      house.hierarchyKind==='crown'?'Casa da Coroa':'nenhum registrado'}</p>
    <div>
      <p>Vassalos ({vassals.length}){vassals.length===0?': nenhum registrado':':'}</p>
      {vassals.length>0&&<ul className="mt-1 flex flex-wrap gap-2">{vassals.map(v=><li key={v.id}
        className="flex items-center gap-1 rounded border border-amber-900/15 bg-white px-2 py-1">
        {link(v.id)} {contest(v.id,`${v.name} é vassala de ${house.name}`)}</li>)}</ul>}
    </div>
    <p className="text-xs text-stone-600">Fonte: acervo das Casas de Cormyr. Se algo estiver errado, use
      “Contestar” ou envie uma proposta de “Corrigir um registro”; só o Narrador altera o acervo.</p>
  </section>;
}
