import {useMemo} from 'react';
import {auditVassalageTies,reconcileFocusVassalage,type SheetSuzerain,type SheetVassal,
  type SourceCheck,type VassalageHouse,type VassalageLink,type VassalageTie} from '@/lib/relations/vassalage-sources';

/**
 * Vassalagem unificada (Narrador). Fonte única: hierarquia do acervo
 * (public/cormyr/data.js). Ficha operacional e pactos antigos da Teia
 * aparecem apenas como conferência — nada aqui grava ou corrige dados.
 */
const sheetLabel:Record<SourceCheck,string>={
  confere:'Ficha confere',diverge:'Ficha diverge',ausente:'Falta na ficha',
  proposta:'Proposta na ficha',encerrada:'Encerrada na ficha',nao_consultada:'Ficha não conferida',
};
const tone=(ok:boolean|null)=>ok===null?'border-stone-300 bg-stone-50 text-stone-700':
  ok?'border-emerald-800/30 bg-emerald-50 text-emerald-900':'border-red-800/30 bg-red-50 text-red-900';
const loyaltyLabel:Record<string,string>={loyal:'leal',neutral:'neutra',rebellious:'rebelde',broken:'rompida'};
const kindLabel:Record<string,string>={documented:'Documentada',regional:'Regional',crown:'Coroa'};
const button='rounded-lg border border-amber-900/30 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50';

function Badge({children,ok}:{children:string;ok:boolean|null}){
  return <span className={'inline-flex rounded border px-2 py-0.5 text-xs font-semibold '+tone(ok)}>{children}</span>;
}
function sheetOk(s:SourceCheck){return s==='confere'?true:s==='nao_consultada'?null:false;}

export function FirebaseVassalageDesk({houses,focusId,ties,sheetVassals,sheetCoverage,sheetBusy,sheetError,
  suzerains,suzerainBusy,suzerainError,onReadSuzerains,onFocus,onOpenPacts,onOpenMap}:{
  houses:readonly VassalageHouse[];focusId:string;ties:readonly VassalageTie[];
  sheetVassals:readonly SheetVassal[]|null;sheetCoverage:'operational'|'unavailable'|'catalog_only'|null;
  sheetBusy:boolean;sheetError:string;
  suzerains:readonly SheetSuzerain[]|null;suzerainBusy:boolean;suzerainError:string;
  onReadSuzerains:()=>void;onFocus:(houseId:string)=>void;onOpenPacts:()=>void;onOpenMap:(houseId:string)=>void;
}){
  const index=useMemo(()=>new Map(houses.map(h=>[h.id,h])),[houses]);
  const name=(id:string)=>index.get(id)?.name??id;
  const focus=index.get(focusId);
  const result=useMemo(()=>reconcileFocusVassalage({focusId,houses,
    sheetVassals:sheetCoverage==='operational'?sheetVassals:null,sheetSuzerains:suzerains,ties}),
  [focusId,houses,sheetVassals,sheetCoverage,suzerains,ties]);
  const legacyWrong=useMemo(()=>auditVassalageTies(houses,ties).filter(l=>!l.matches),[houses,ties]);

  const row=(link:VassalageLink,role:'suserano'|'vassalo'|'fora')=>{
    const other=role==='suserano'?link.suzerainId:role==='vassalo'?link.vassalId:
      link.vassalId===focusId?link.suzerainId:link.vassalId;
    return <li key={link.vassalId+'>'+link.suzerainId} className="rounded border border-amber-900/20 bg-white p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="text-left font-semibold text-amber-950 underline-offset-2 hover:underline"
          onClick={()=>onFocus(other)}>
          {role==='fora'?`${name(link.vassalId)} → ${name(link.suzerainId)}`:name(other)}
        </button>
        <div className="flex flex-wrap gap-1">
          {link.canonical?<Badge ok={true}>{'Acervo · '+(kindLabel[link.hierarchyKind??'']??'Atual')}</Badge>:
            <Badge ok={false}>Não está no acervo</Badge>}
          {(link.canonical||link.sheet==='diverge')&&<Badge ok={sheetOk(link.sheet)}>{sheetLabel[link.sheet]}</Badge>}
          {link.teia!=='nenhum'&&<Badge ok={link.teia==='confere'}>
            {link.teia==='confere'?'Pacto antigo confere':'Pacto antigo diverge'}</Badge>}
        </div>
      </div>
      {link.loyalty&&<p className="mt-1 text-xs text-stone-600">Lealdade na ficha: {loyaltyLabel[link.loyalty]??link.loyalty}</p>}
      {link.note&&<p className="mt-1 text-xs text-stone-700">{link.note}</p>}
    </li>;
  };

  return <section className="space-y-4" aria-label="Vassalagem unificada">
    <header className="space-y-1">
      <h3 className="font-serif text-xl font-bold">Vassalagem{focus?' — '+focus.name:''}</h3>
      <p className="text-sm text-stone-700">
        <strong>Fonte única:</strong> a hierarquia do acervo das Casas. A ficha operacional e os pactos
        antigos da Teia são só conferidos contra ela: nada é corrigido automaticamente.
      </p>
    </header>
    {!focus?<p className="text-sm text-stone-600">Selecione uma Casa no seletor acima.</p>:<>
      <div className="flex flex-wrap items-center gap-2">
        <Badge ok={result.divergences===0?(sheetCoverage==='operational'?true:null):false}>
          {result.divergences===0?(sheetCoverage==='operational'?'Sem divergências':'Ficha ainda não conferida'):
            `${result.divergences} divergência(s)`}</Badge>
        <button type="button" className={button} onClick={()=>onOpenMap(focusId)}>Ver no mapa</button>
        <button type="button" className={button} disabled={suzerainBusy} onClick={onReadSuzerains}>
          {suzerainBusy?'Consultando fichas…':suzerains?'Conferir suseranos de novo':'Conferir suserano nas fichas'}</button>
      </div>
      {sheetBusy&&<p role="status" className="text-sm">Conferindo a ficha operacional…</p>}
      {sheetError&&<p role="alert" className="text-sm text-red-800">{sheetError}</p>}
      {sheetCoverage==='unavailable'&&<p className="text-sm text-stone-700">
        A ficha operacional desta Casa não está conciliada. O acervo continua valendo; a ausência na ficha não foi presumida.</p>}
      {sheetCoverage==='catalog_only'&&<p className="text-sm text-stone-700">
        Esta Casa não tem ficha operacional. Vale apenas o acervo.</p>}
      {suzerainError&&<p role="alert" className="text-sm text-red-800">{suzerainError}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
          <h4 className="font-semibold">Suserano</h4>
          {result.suzerain?<ul>{row(result.suzerain,'suserano')}</ul>:
            <p className="text-sm text-stone-700">{focus.hierarchyKind==='crown'?'Casa da Coroa: não presta vassalagem.':
              'Sem suserano atual no acervo.'}</p>}
          {focus.formerParentHouseId&&<p className="text-xs text-stone-600">Suserano anterior: {name(focus.formerParentHouseId)}</p>}
        </section>
        <section className="space-y-2 rounded-lg border border-amber-900/20 bg-[#fffdf8] p-3">
          <h4 className="font-semibold">Vassalos ({result.vassals.length})</h4>
          {result.vassals.length===0?<p className="text-sm text-stone-700">Nenhuma Casa vassala no acervo.</p>:
            <ul className="space-y-2">{result.vassals.map(v=>row(v,'vassalo'))}</ul>}
          {result.minorVassals.length>0&&<details className="text-sm">
            <summary className="cursor-pointer">Vassalos menores da ficha (sem Casa no acervo): {result.minorVassals.length}</summary>
            <ul className="mt-1 list-disc pl-5">{result.minorVassals.map(v=><li key={v.id}>{v.name}
              {' · '}{v.status==='approved'?'aprovado':v.status==='proposed'?'proposto':'encerrado'}</li>)}</ul>
          </details>}
        </section>
      </div>

      {result.outside.length>0&&<section className="space-y-2 rounded-lg border border-red-800/30 bg-red-50/40 p-3">
        <h4 className="font-semibold text-red-900">Fora do acervo — precisa de decisão</h4>
        <ul className="space-y-2">{result.outside.map(o=>row(o,'fora'))}</ul>
        <p className="text-xs text-stone-700">Como resolver: se o acervo está certo, corrija a ficha da Casa (Nobreza) ou encerre o
          pacto antigo em <button type="button" className="underline" onClick={onOpenPacts}>Pactos e favores</button>.
          Se o acervo está desatualizado, altere a hierarquia em <code>public/cormyr/data.js</code> e rode
          <code> node scripts/firebase/generate-relations-catalog.mjs</code>.</p>
      </section>}
    </>}

    {legacyWrong.length>0&&<section className="space-y-2 rounded-lg border border-amber-900/30 bg-amber-50/60 p-3">
      <h4 className="font-semibold">Pactos antigos de vassalagem que contradizem o acervo ({legacyWrong.length})</h4>
      <p className="text-xs text-stone-700">Criados antes da unificação. Não aparecem mais no mapa e não podem ser criados de novo.
        Encerre-os em Pactos e favores, com justificativa.</p>
      <ul className="space-y-1 text-sm">{legacyWrong.map(({tie})=><li key={tie.id}>
        <button type="button" className="underline" onClick={()=>onFocus(tie.target.id)}>
          {name(tie.source.id)} ↔ {name(tie.target.id)}</button> · {tie.title}</li>)}</ul>
    </section>}
  </section>;
}
