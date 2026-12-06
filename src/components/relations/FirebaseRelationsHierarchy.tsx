import {useEffect,useMemo,useState} from 'react';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';
export type DiplomaticHouse={id:string;name:string;region?:string;parentHouseId?:string|null;
  formerParentHouseId?:string|null;hierarchyKind?:string;hierarchyNote?:string;
  catalogOnly?:boolean;extinct?:boolean};
const labels:Record<string,string>={
  documented:'Documentada',regional:'Regional',historical:'Histórica',
  unknown:'Indefinida',crown:'Coroa',unmapped:'Não mapeada'};
const cls='rounded border border-amber-900/25 bg-[#fff8eb] px-3 py-2 text-sm';
const input='w-full rounded border border-amber-900/25 bg-white p-2 text-sm';
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function FirebaseRelationsHierarchy({houses,focus,onFocus}:{
  houses:DiplomaticHouse[];focus:string;onFocus:(id:string)=>void;
}){
  const [query,setQuery]=useState(''),[kind,setKind]=useState(''),[region,setRegion]=useState(''),[page,setPage]=useState(0);
  const indexed=useMemo(()=>new Map(houses.map(h=>[h.id,h])),[houses]);
  const selected=indexed.get(focus),parent=selected?.parentHouseId?indexed.get(selected.parentHouseId):null;
  const extant=houses.filter(h=>!h.extinct);
  const children=extant.filter(h=>h.parentHouseId===focus);
  const missing=extant.filter(h=>!h.parentHouseId&&h.hierarchyKind!=='crown');
  const edges=extant.filter(h=>h.parentHouseId&&indexed.has(h.parentHouseId)&&
    !indexed.get(h.parentHouseId)?.extinct);
  const connected=new Set(edges.flatMap(h=>[h.id,h.parentHouseId!]));
  const confirmed=edges.filter(h=>h.hierarchyKind!=='historical');
  const confirmedConnected=new Set(confirmed.flatMap(h=>[h.id,h.parentHouseId!]));
  const isolated=extant.filter(h=>!connected.has(h.id));
  const regions=[...new Set(houses.map(h=>h.region).filter((r):r is string=>Boolean(r)))]
    .sort((a,b)=>a.localeCompare(b,CAMPAIGN_LOCALE_TAG));
  const filtered=houses.filter(h=>(!kind||h.hierarchyKind===kind)&&(!region||h.region===region)&&
    (!query||normal([h.name,h.region??'',indexed.get(h.parentHouseId??'')?.name??'',
      indexed.get(h.formerParentHouseId??'')?.name??''].join(' ')).includes(normal(query))))
    .sort((a,b)=>(a.region??'').localeCompare(b.region??'',CAMPAIGN_LOCALE_TAG)||a.name.localeCompare(b.name,CAMPAIGN_LOCALE_TAG));
  useEffect(()=>{setPage(0);},[query,kind,region]);
  const max=Math.max(1,Math.ceil(filtered.length/24));
  return <section className="space-y-4" aria-label="Vassalagem documental das Casas de Cormyr">
    <h3 className="font-serif text-xl font-bold">Vassalagens e suseranias do acervo</h3>
    <p className="text-sm text-stone-700">Fonte: cadastro público das Casas de Cormyr.
      Vínculos documentais ou históricos não são pactos operacionais e não criam
      automaticamente disposição política, lealdade ou obrigação. As Casas extintas
      permanecem consultáveis somente como histórico.</p>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
      {[
        ['Casas existentes',extant.length],
        ['Conexões registradas',edges.length],
        ['Vassalagens atuais',confirmed.length],
        ['Casas conectadas',connected.size],
        ['Casas extintas',houses.filter(h=>h.extinct).length],
      ].map(([title,value])=><div key={title} className="rounded border border-amber-900/20 bg-white p-3">
        <p className="text-xs text-stone-600">{title}</p>
        <p className="font-mono text-2xl font-bold">{value}</p>
      </div>)}
    </div>
    {selected&&<div className="rounded-lg border border-amber-900/20 bg-white p-4">
      <h4 className="font-semibold">{selected.name} · {selected.extinct?'Casa extinta':
        labels[selected.hierarchyKind??'']??'Não classificada'}</h4>
      <p className="text-sm">{selected.hierarchyKind==='historical'?'Suserano histórico (atual a confirmar)':'Suserano atual'}:
        <strong> {parent?.name??
          (selected.hierarchyKind==='crown'?'Coroa':'Não definido no cadastro')}</strong></p>
      {selected.hierarchyNote&&<p className="mt-1 text-xs text-stone-600">{selected.hierarchyNote}</p>}
      {selected.formerParentHouseId&&<p className="mt-1 text-xs text-stone-600">
        Suserana anterior (histórica): {indexed.get(selected.formerParentHouseId)?.name??selected.formerParentHouseId}{indexed.get(selected.formerParentHouseId)?.extinct?' — extinta':''}
      </p>}
      <p className="mt-2 text-sm">Casas subordinadas indicadas: {children.length}
        {children.some(h=>h.hierarchyKind==='historical')?' (inclui históricos a confirmar)':''}
      </p>
      {children.length>0&&<div className="mt-2 flex flex-wrap gap-2">
        {children.map(h=><button key={h.id} type="button" className={cls}
          onClick={()=>onFocus(h.id)}>{h.name}</button>)}
      </div>}
    </div>}
    <div className="grid gap-3 sm:grid-cols-3">
      <label className="text-sm">Pesquisar Casa ou suserano
        <input className={input} value={query} onChange={e=>setQuery(e.target.value)}/>
      </label>
      <label className="text-sm">Região
        <select className={input} value={region} onChange={e=>setRegion(e.target.value)}>
          <option value="">Todas</option>{regions.map(r=><option key={r} value={r}>{r}</option>)}
        </select>
      </label>
      <label className="text-sm">Classificação do vínculo
        <select className={input} value={kind} onChange={e=>setKind(e.target.value)}>
          <option value="">Todas</option>{Object.entries(labels).map(([k,v])=>
            <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
    </div>
    <p className="text-xs" role="status">{filtered.length} Casas encontradas.
      Entre {extant.length} existentes, {connected.size} possuem ao menos uma ligação registrada,
      e {confirmedConnected.size} possuem conexão atual ou regional indicada.
      Os {edges.length-confirmed.length} vínculos históricos dependem de confirmação
      para 1522; {missing.length} Casas não têm suserano próprio indicado,
      embora possam ter vassalos. As duas Casas extintas permanecem no histórico.</p>
    <div className="overflow-x-auto rounded border border-amber-900/20">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-amber-50"><tr><th className="p-3">Casa</th>
          <th className="p-3">Região</th><th className="p-3">Suserano atual</th>
          <th className="p-3">Suserano anterior</th><th className="p-3">Situação</th></tr></thead>
        <tbody>{filtered.slice(page*24,(page+1)*24).map(h=><tr key={h.id} className="border-t border-amber-900/10">
          <td className="p-3">{h.extinct?<strong>{h.name}</strong>:
            <button type="button" className="font-semibold hover:underline"
              onClick={()=>onFocus(h.id)}>{h.name}</button>}</td>
          <td className="p-3">{h.region??'—'}</td>
          <td className="p-3">{h.extinct?'—':h.hierarchyKind==='historical'?
            'A confirmar':h.parentHouseId?
              indexed.get(h.parentHouseId)?.name??'Não localizada':
              h.hierarchyKind==='crown'?'Coroa':'Sem suserano indicado'}</td>
          <td className="p-3">{h.formerParentHouseId?
            indexed.get(h.formerParentHouseId)?.name??h.formerParentHouseId:
            h.hierarchyKind==='historical'&&h.parentHouseId?
              indexed.get(h.parentHouseId)?.name??'Histórico não localizado':'—'}</td>
          <td className="p-3">{h.extinct?'Extinta / histórico':
            labels[h.hierarchyKind??'']??'Não classificada'}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <nav className="flex items-center justify-between gap-2" aria-label="Páginas da vassalagem">
      <button type="button" className={cls} disabled={page<=0}
        onClick={()=>setPage(v=>Math.max(0,v-1))}>Anterior</button>
      <span className="text-sm">Página {page+1} de {max}</span>
      <button type="button" className={cls} disabled={page>=max-1}
        onClick={()=>setPage(v=>Math.min(max-1,v+1))}>Próxima</button>
    </nav>
    {isolated.length>0&&<p role="status"
      className="rounded border border-amber-900/30 bg-amber-50 p-3 text-sm">
      <strong>Vassalagem ainda sem fonte:</strong> {isolated.map(h=>h.name).join(' e ')}.
      Não foi criada ligação fictícia para essas Casas.
    </p>}
    <details className="rounded border border-amber-900/20 p-3 text-sm">
      <summary className="cursor-pointer font-semibold">Casas sem suserano indicado ({missing.length})</summary>
      <p className="mt-2">{missing.map(h=>h.name).join(' · ')}</p>
      <p className="mt-2 text-xs">Não preencher lacunas sem documento aprovado pelo Narrador.</p>
    </details>
  </section>;
}
