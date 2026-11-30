import {useEffect,useState} from 'react';
import {ArrowLeft,RefreshCw} from 'lucide-react';
import {relationsRequest,type AudienceOverview} from './relations-audience-client';

type PreviewHouse={id:string;name:string};

/**
 * Narrator-only informational preview. No impersonation, profile switch or
 * access to a player's proposals; actual authorization needs a player login.
 */
export function FirebaseRelationsNarratorPreview({playerName,houses,onReturn}:{
  playerName:string;houses:PreviewHouse[];onReturn:()=>void;
}){
  const [data,setData]=useState<AudienceOverview|null>(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [selected,setSelected]=useState(houses[0]?.id??'');
  const [revision,setRevision]=useState(0);
  useEffect(()=>{
    let active=true;
    setBusy(true);setError('');
    void relationsRequest<AudienceOverview>({action:'audienceOverview'}).then(result=>{
      if(!active)return;
      if(result.audience!=='narrador')throw Error('Confirme a sessão de Narrador.');
      setData(result);
    }).catch(err=>{
      if(active)setError(err instanceof Error?err.message:'Consulta indisponível.');
    }).finally(()=>{if(active)setBusy(false);});
    return()=>{active=false;};
  },[revision]);
  const published=(data?.notices??[]).filter(item=>
    item.sourceHouseId===selected||item.targetHouseId===selected);
  const name=(id:string|null)=>id?data?.houses.find(h=>h.id===id)?.name??
    houses.find(h=>h.id===id)?.name??'Casa não identificada':'Reino e região';
  return <section className="space-y-4 rounded-xl border border-amber-900/25 bg-[#fff8ec] p-4 text-stone-900"
    aria-label="Prévia diplomática administrativa de jogador">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-amber-900">Prévia administrativa · somente leitura</p>
        <h2 className="font-serif text-2xl font-bold">Conselho de {playerName}</h2>
      </div>
      <button className="rounded border border-amber-900/30 px-3 py-2 text-sm font-semibold"
        onClick={onReturn} type="button"><ArrowLeft className="mr-1 inline size-4"/>Voltar ao Narrador</button>
    </div>
    <p className="text-sm">
      Esta prévia mostra somente o recorte de comunicados diplomáticos publicados.
      Não simula permissões, propostas privadas, correspondências ou edição do jogador.
      O teste real de acesso exige entrar com uma conta de Jogador Firebase.
    </p>
    {houses.length===0?<p role="status">Este jogador não possui Casa vinculada na campanha.</p>:
      <label className="block text-sm font-semibold">Casa representada
        <select className="mt-1 w-full rounded border border-amber-900/30 bg-white p-2"
          value={selected} onChange={e=>setSelected(e.target.value)}>
          {houses.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
        </select>
      </label>}
    {error&&<p role="alert" className="text-red-800">{error}</p>}
    {busy&&<p role="status">Consultando apenas comunicados publicados…</p>}
    {data&&<section className="space-y-3" aria-label="Comunicados publicados para a Casa">
      <h3 className="font-serif text-lg font-bold">Relações Diplomáticas · visão publicada</h3>
      {published.length===0?<p className="text-sm">Não há comunicados da Casa nos registros carregados.</p>:
        published.map(row=><article key={row.id} className="rounded border border-amber-900/20 bg-white p-3">
          <p className="text-xs text-amber-900">{name(row.sourceHouseId)} → {name(row.targetHouseId)}</p>
          <h4 className="font-semibold">{row.title}</h4>
          <p className="whitespace-pre-wrap text-sm">{row.summary}</p>
        </article>)}
      {data.pagination.notices.hasMore&&<p className="text-xs text-amber-900">
        Prévia parcial: existem outros comunicados publicados ainda não consultados.
      </p>}
    </section>}
    <button type="button" className="rounded border border-amber-900/30 px-3 py-2 text-sm font-semibold"
      onClick={()=>setRevision(v=>v+1)} disabled={busy}>
      <RefreshCw className="mr-1 inline size-4"/>Atualizar publicações
    </button>
  </section>;
}
