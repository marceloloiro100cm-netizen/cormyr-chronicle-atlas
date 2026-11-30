import {useEffect,useRef,useState} from 'react';
import {relationsRequest,type PublicHouse} from './relations-audience-client';

type Incoming={id:string;sourceHouseId:string;targetHouseId:string;
  title:string;summary:string;status:'awaiting'|'answered';version:number;
  createdAt:string;reply:string|null;answeredAt:string|null};
type Page={rows:Incoming[];hasMore:boolean;nextCursor:string|null};
const button='rounded border border-amber-900/30 bg-amber-100 px-3 py-2 text-sm font-semibold disabled:opacity-50';

export function FirebaseRelationsIncoming({houseId,houses}:{
  houseId:string;houses:PublicHouse[];
}){
  const [items,setItems]=useState<Incoming[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [more,setMore]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [replies,setReplies]=useState<Record<string,string>>({});
  const keys=useRef<Record<string,string>>({});
  const name=(id:string)=>houses.find(h=>h.id===id)?.name??'Casa não identificada';
  async function load(reset=true){
    if(busy)return;
    setBusy(true);setError('');
    try{
      const response=await relationsRequest<Page>({
        action:'listIncomingForwarded',houseId,...(reset?{}:{cursor}),
      });
      setItems(old=>reset?response.rows:[...old,
        ...response.rows.filter(item=>!old.some(existing=>existing.id===item.id))]);
      setCursor(response.nextCursor);setMore(response.hasMore);
    }catch(e){setError(e instanceof Error?e.message:'Mensagens diplomáticas indisponíveis.');}
    finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[houseId]);
  async function respond(item:Incoming){
    const reply=(replies[item.id]??'').trim();
    if(item.status!=='awaiting'||reply.length<10||busy)return;
    if(!window.confirm('Enviar esta resposta somente ao Narrador?'))return;
    const key=keys.current[item.id]??crypto.randomUUID();
    keys.current[item.id]=key;
    setBusy(true);setError('');setNotice('');
    try{
      await relationsRequest({action:'respondForwarded',id:item.id,
        expectedVersion:item.version,reply,requestKey:key});
      delete keys.current[item.id];
      setNotice('Resposta enviada ao Narrador. A Casa de origem não foi notificada automaticamente.');
      const response=await relationsRequest<Page>({action:'listIncomingForwarded',houseId});
      setItems(response.rows);setCursor(response.nextCursor);setMore(response.hasMore);
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível enviar a resposta.');}
    finally{setBusy(false);}
  }
  return <section className="space-y-3 rounded-xl border border-amber-900/25 bg-white p-4"
    aria-label="Mensagens mediadas para minha Casa">
    <h4 className="font-serif text-lg font-bold">Mensagens mediadas para {name(houseId)}</h4>
    <p className="text-xs text-stone-700">Somente os textos encaminhados e aprovados
      pelo Narrador são exibidos aqui. Responder não cria pacto e não envia
      automaticamente sua mensagem à Casa de origem.</p>
    {error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
    {notice&&<p role="status" className="text-sm text-emerald-900">{notice}</p>}
    {items.length===0&&<p className="text-sm">Nenhuma mensagem mediada recebida nas páginas carregadas.</p>}
    {items.map(item=><article key={item.id} className="space-y-2 rounded border border-amber-900/15 p-3">
      <h5 className="font-semibold">{item.title}</h5>
      <p className="text-xs">De {name(item.sourceHouseId)} · {item.createdAt}</p>
      <p className="whitespace-pre-wrap text-sm">{item.summary}</p>
      {item.status==='awaiting'?<div className="space-y-2">
        <label className="block text-sm font-semibold">Sua resposta privada ao Narrador
          <textarea className="mt-1 w-full rounded border bg-white p-2" rows={3}
            minLength={10} maxLength={1200} value={replies[item.id]??''}
            onChange={e=>{setReplies(old=>({...old,[item.id]:e.target.value}));
              delete keys.current[item.id];}}/>
        </label>
        <button className={button} type="button" disabled={busy||
          (replies[item.id]??'').trim().length<10} onClick={()=>void respond(item)}>
          Responder ao Narrador</button>
      </div>:<div className="space-y-1">
        <p className="text-xs font-semibold">Resposta enviada</p>
        <p className="whitespace-pre-wrap text-sm">{item.reply}</p>
        {item.answeredAt&&<p className="text-xs">Enviada em {item.answeredAt}</p>}
      </div>}
    </article>)}
    {more&&<button className={button} disabled={busy||!cursor}
      onClick={()=>void load(false)}>Carregar mais mensagens mediadas</button>}
    <button className={button} disabled={busy} onClick={()=>void load()}>
      Atualizar mensagens desta Casa</button>
  </section>;
}
