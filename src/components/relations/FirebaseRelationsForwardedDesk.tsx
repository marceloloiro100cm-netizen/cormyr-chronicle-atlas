import {useEffect,useRef,useState,type FormEvent} from 'react';
import {relationsRequest,type PublicHouse} from './relations-audience-client';

type Pending={id:string;title:string;houseId:string;targetHouseId:string;
  version:number;status:string};
type Forwarded={id:string;sourceProposalId:string;sourceHouseId:string;
  targetHouseId:string;title:string;summary:string;status:'awaiting'|'answered';
  version:number;createdAt:string;reply:string|null;answeredAt:string|null};
type Page={rows:Forwarded[];hasMore:boolean;nextCursor:string|null};

const control='w-full rounded border border-amber-900/30 bg-white px-3 py-2 text-sm';
const button='rounded border border-amber-900/30 bg-amber-100 px-3 py-2 text-sm font-semibold disabled:opacity-50';

export function FirebaseRelationsForwardedDesk({requests,houses}:{
  requests:Pending[];houses:PublicHouse[];
}){
  const [rows,setRows]=useState<Forwarded[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [more,setMore]=useState(false);
  const [selected,setSelected]=useState('');
  const [title,setTitle]=useState('');
  const [summary,setSummary]=useState('');
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState('');
  const [error,setError]=useState('');
  const key=useRef<string|null>(null);
  const name=(id:string)=>houses.find(h=>h.id===id)?.name??'Casa não localizada';
  const pending=requests.filter(r=>r.status==='pending');
  const active=pending.find(r=>r.id===selected);
  const alreadyForwarded=new Set(rows.map(r=>r.sourceProposalId));
  async function load(reset=true){
    if(busy)return;
    setBusy(true);setError('');
    try{
      const response=await relationsRequest<Page>({
        action:'listNarratorForwarded',...(reset?{}:{cursor}),
      });
      setRows(old=>reset?response.rows:[
        ...old,...response.rows.filter(r=>!old.some(existing=>existing.id===r.id)),
      ]);
      setCursor(response.nextCursor);
      setMore(response.hasMore);
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível consultar encaminhamentos.');}
    finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[]);
  async function forward(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(!active||busy||alreadyForwarded.has(active.id))return;
    if(!window.confirm('Encaminhar somente este novo texto à Casa de destino? A proposta original permanecerá privada.'))return;
    const requestKey=key.current??crypto.randomUUID();key.current=requestKey;
    setBusy(true);setError('');setNotice('');
    try{
      await relationsRequest({action:'forwardPlayerProposal',
        proposalId:active.id,title,summary,expectedVersion:active.version,requestKey});
      key.current=null;setSelected('');setTitle('');setSummary('');
      setNotice('Texto autorizado entregue à Casa de destino. Nenhum pacto foi criado.');
      // Do not call load while busy: restore the list explicitly.
      const response=await relationsRequest<Page>({action:'listNarratorForwarded'});
      setRows(response.rows);setCursor(response.nextCursor);setMore(response.hasMore);
    }catch(e){setError(e instanceof Error?e.message:'Encaminhamento não concluído.');}
    finally{setBusy(false);}
  }
  return <section className="space-y-3 rounded-xl border border-amber-900/25 bg-[#fff8eb] p-4"
    aria-label="Encaminhamentos diplomáticos mediados">
    <h4 className="font-serif text-lg font-bold">Encaminhar proposta a outra Casa</h4>
    <p className="text-sm text-stone-700">Somente o Narrador autoriza a entrega.
      Redija um novo texto: a mensagem original do jogador e as notas privadas
      nunca são copiadas nem mostradas à Casa de destino.</p>
    {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
    {notice&&<p role="status" className="text-sm text-emerald-900">{notice}</p>}
    <form className="grid gap-3" onSubmit={e=>void forward(e)}>
      <label className="text-sm font-semibold">Proposta pendente para encaminhar
        <select className={control} value={selected}
          onChange={e=>{setSelected(e.target.value);key.current=null;}}>
          <option value="">Selecionar proposta…</option>
          {pending.filter(r=>!alreadyForwarded.has(r.id)).map(r=>
            <option key={r.id} value={r.id}>{r.title} · {name(r.houseId)} → {name(r.targetHouseId)}</option>)}
        </select>
      </label>
      {active&&<p className="text-xs">De {name(active.houseId)} para {name(active.targetHouseId)}</p>}
      <label className="text-sm font-semibold">Título aprovado pelo Narrador
        <input className={control} minLength={4} maxLength={140}
          required value={title} onChange={e=>{setTitle(e.target.value);key.current=null;}}/>
      </label>
      <label className="text-sm font-semibold">Mensagem autorizada à Casa de destino
        <textarea className={control} minLength={20} maxLength={1600}
          required rows={3} value={summary}
          onChange={e=>{setSummary(e.target.value);key.current=null;}}/>
      </label>
      <button className={button} type="submit" disabled={!active||busy||alreadyForwarded.has(selected)}>
        {busy?'Processando…':'Encaminhar somente este texto'}
      </button>
    </form>
    <h5 className="font-semibold">Histórico de encaminhamentos</h5>
    {rows.length===0&&<p className="text-sm">Nenhum encaminhamento registrado.</p>}
    {rows.map(row=><article key={row.id} className="space-y-1 rounded border bg-white p-3 text-sm">
      <p className="font-semibold">{row.title} · {row.status==='answered'?'Respondida':'Aguardando destino'}</p>
      <p>{name(row.sourceHouseId)} → {name(row.targetHouseId)}</p>
      <p className="whitespace-pre-wrap">{row.summary}</p>
      <p className="text-xs text-stone-600">Encaminhado em {row.createdAt}</p>
      {row.reply&&<p className="rounded bg-amber-50 p-2">
        Resposta da Casa destinatária: {row.reply}</p>}
      {row.answeredAt&&<p className="text-xs text-stone-600">Respondido em {row.answeredAt}</p>}
      <p className="text-xs text-stone-600">O autor original só recebe informação se o Narrador
        registrar uma resposta separada na proposta inicial.</p>
    </article>)}
    {more&&<button className={button} type="button" disabled={busy||!cursor}
      onClick={()=>void load(false)}>Carregar mais encaminhamentos</button>}
    <button className={button} type="button" disabled={busy}
      onClick={()=>void load()}>Atualizar respostas recebidas</button>
  </section>;
}
