const groups=[
  {label:'Mesa diplomática',tabs:['mapa','relacoes','vassalagens']},
  {label:'Pactos e favores',tabs:['pactos','prazos']},
  {label:'Entidades',tabs:['entidades']},
  {label:'Chancelaria',tabs:['consequencias','sinais','historico','divulgacoes']},
];
export function DiplomaticNavigation<T extends string>({tab,tabs,onChange}:{
  tab:T;tabs:readonly {key:T;label:string}[];onChange:(tab:T)=>void;
}){
  const selected=groups.find(g=>g.tabs.includes(tab))??groups[0]!;
  const button='rounded-lg border border-amber-900/25 px-3 py-2 text-sm font-semibold';
  return <div className="space-y-2">
    <nav aria-label="Áreas da Teia de Relações" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {groups.map(group=><button key={group.label} type="button" aria-pressed={selected===group}
        className={button+(selected===group?' bg-amber-900 text-white':' bg-[#fffdf8] text-amber-950')}
        onClick={()=>onChange(group.tabs[0] as T)}>{group.label}</button>)}
    </nav>
    <nav aria-label="Seções da área diplomática" className="flex flex-wrap gap-2">
      {tabs.filter(item=>selected.tabs.includes(item.key)).map(item=><button key={item.key}
        type="button" onClick={()=>onChange(item.key)} aria-current={tab===item.key?'page':undefined}
        className={button+(tab===item.key?' bg-amber-100 text-amber-950':' bg-white text-stone-700')}>{item.label}</button>)}
    </nav>
  </div>;
}
