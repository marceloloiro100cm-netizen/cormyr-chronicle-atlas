import {useEffect,useRef,useState,type FormEvent} from 'react';
import {BookOpen,X} from 'lucide-react';
import {relationsRequest} from './relations-audience-client';
import {readUrlParam} from '@/lib/navigation/url-state';

type Entity={id:string;kind:'house'|'merchant'|'npc'|'faction'|'crown_institution';
  name:string;archived?:boolean};
type Overview={houses:Entity[];entities:Entity[]};
type Evidence={id:string;title:string;campaignDate:string|null;
  originHouseId:string|null;targetHouseId:string|null};
type Catalog={mail:Evidence[];newspaper:{id:string}[]};
const button='rounded-md border border-amber-900/30 bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-950 disabled:opacity-60';
const input='w-full rounded border border-amber-900/30 bg-white px-3 py-2 text-sm text-stone-950';
const keyOf=(e:Pick<Entity,'kind'|'id'>)=>e.kind+':'+e.id;
function refFromKey(key:string,entities:Entity[]){
  const entity=entities.find(e=>keyOf(e)===key);
  return entity?{kind:entity.kind,id:entity.id}:null;
}
/**
 * Companion action for the Firebase Chancelaria. This is deliberately mounted
 * OUTSIDE the integrity-locked Missivas UI. All evidence checks and the write
 * happen in the Narrator-only server; the letter itself is never changed.
 */
export function FirebaseRelationsMailShortcut(){
  const [open,setOpen]=useState(false);
  const [loading,setLoading]=useState(false);
  const [sending,setSending]=useState(false);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState('');
  const [entities,setEntities]=useState<Entity[]>([]);
  const [mail,setMail]=useState<Evidence[]>([]);
  const [evidenceId,setEvidenceId]=useState('');
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [delta,setDelta]=useState(1);
  const [reason,setReason]=useState('');
  const operation=useRef<{key:string;fingerprint:string}|null>(null);
  useEffect(()=>{
    if(!open)return;
    let active=true;
    setLoading(true);setError('');
    void Promise.all([
      relationsRequest<Overview>({action:'overview'}),
      relationsRequest<Catalog>({action:'listEvidence'}),
    ]).then(([overview,catalog])=>{
      if(!active)return;
      if(!Array.isArray(overview.houses)||!Array.isArray(overview.entities)||
        !Array.isArray(catalog.mail))throw Error('Lista de fontes inválida.');
      const available=[...overview.houses,...overview.entities].filter(x=>!x.archived);
      const letters=catalog.mail;
      setEntities(available);setMail(letters);
      const selected=readUrlParam('carta');
      if(selected&&letters.some(x=>x.id===selected)){
        setEvidenceId(selected);
        const row=letters.find(x=>x.id===selected)!;
        const origin=available.find(e=>e.kind==='house'&&e.id===row.originHouseId);
        const target=available.find(e=>e.kind==='house'&&e.id===row.targetHouseId);
        setFrom(origin?keyOf(origin):'');
        setTo(target&&target.id!==origin?.id?keyOf(target):'');
      }else if(selected){
        setNotice('A Missiva selecionada não consta entre as fontes Firebase entregues consultadas. Escolha uma fonte válida.');
      }
    }).catch(e=>{if(active)setError(e instanceof Error?e.message:'Não foi possível consultar a Teia.');})
      .finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[open]);
  function chooseMail(id:string){
    setEvidenceId(id);operation.current=null;
    const row=mail.find(x=>x.id===id);
    if(!row)return;
    const origin=entities.find(e=>e.kind==='house'&&e.id===row.originHouseId);
    const target=entities.find(e=>e.kind==='house'&&e.id===row.targetHouseId);
    setFrom(origin?keyOf(origin):'');
    setTo(target&&origin?.id!==target.id?keyOf(target):'');
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(sending||loading)return;
    const source=refFromKey(from,entities),target=refFromKey(to,entities);
    if(!source||!target||from===to){setError('Escolha duas entidades diferentes e a direção política.');return;}
    if(!mail.some(m=>m.id===evidenceId)){
      setError('Selecione uma Missiva entregue e comprovada pelo Firebase.');return;
    }
    if(reason.trim().length<10){setError('Descreva o impacto em pelo menos 10 caracteres.');return;}
    const req={action:'proposeConsequence',source,target,delta,
      evidenceModule:'cloud_mail',evidenceId,reason:reason.trim(),expectedVersion:0};
    const fingerprint=JSON.stringify(req);
    if(operation.current?.fingerprint!==fingerprint)
      operation.current={fingerprint,key:crypto.randomUUID()};
    setSending(true);setError('');setNotice('');
    try{
      await relationsRequest({...req,requestKey:operation.current.key});
      operation.current=null;setReason('');setNotice(
        'Proposta registrada na fila privada da Teia. Nenhuma disposição foi alterada e a Missiva permaneceu intacta.');
    }catch(e){setError(e instanceof Error?e.message:'Não foi possível registrar a proposta.');}
    finally{setSending(false);}
  }
  return <>
    <button type="button" onClick={()=>{setOpen(true);setNotice('');}}
      aria-label="Abrir impacto diplomático de Missiva"
      className="fixed bottom-5 right-4 z-[100] rounded-lg border-2 border-amber-400 bg-[#3f2554] px-4 py-3 text-sm font-bold text-white shadow-xl">
      <BookOpen className="mr-1 inline size-4"/>Impacto na Teia
    </button>
    {open&&<div className="fixed inset-0 z-[160] flex flex-col bg-[#f8f2e7] text-stone-900"
      role="dialog" aria-modal="true" aria-label="Impacto diplomático de Missiva">
      <header className="flex items-center justify-between gap-3 border-b-2 border-amber-700 bg-[#45275e] p-4 text-white">
        <h2 className="font-serif text-xl font-bold">Missivas · Impacto na Teia de Relações</h2>
        <button className="rounded border border-white/40 px-3 py-2" type="button"
          onClick={()=>setOpen(false)} aria-label="Fechar impacto diplomático"><X className="inline size-4"/>Fechar</button>
      </header>
      <main className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="mx-auto max-w-2xl space-y-4">
          <p className="text-sm">Atalho reservado ao Narrador: seleciona uma Missiva Firebase entregue
            e cria uma proposta de impacto. A aprovação ou rejeição ocorre depois em
            Teia → Consequências. Não altera recursos da Casa, cartas nem pactos automaticamente.</p>
          {loading&&<p role="status">Conferindo fontes oficiais e entidades…</p>}
          {error&&<p role="alert" className="rounded border border-red-400 bg-red-50 p-3 text-sm">{error}</p>}
          {notice&&<p role="status" className="rounded border border-amber-600 bg-amber-50 p-3 text-sm">{notice}</p>}
          {!loading&&entities.length>0&&<form onSubmit={event=>void submit(event)}
            className="grid gap-4 rounded-lg border border-amber-900/25 bg-white p-4 sm:grid-cols-2">
            <label className="text-sm sm:col-span-2">Missiva entregue (fonte oficial)
              <select className={input} required value={evidenceId}
                onChange={e=>chooseMail(e.target.value)}>
                <option value="">Selecione uma Missiva…</option>
                {mail.map(row=><option value={row.id} key={row.id}>
                  {row.title}{row.campaignDate?' · '+row.campaignDate:''}
                </option>)}
              </select>
            </label>
            <label className="text-sm">Casa ou entidade de origem
              <select required className={input} value={from} onChange={e=>{setFrom(e.target.value);operation.current=null;}}>
                <option value="">Selecionar…</option>
                {entities.map(e=><option key={keyOf(e)} value={keyOf(e)}>{e.name}</option>)}
              </select>
            </label>
            <label className="text-sm">Casa ou entidade de destino
              <select required className={input} value={to} onChange={e=>{setTo(e.target.value);operation.current=null;}}>
                <option value="">Selecionar…</option>
                {entities.map(e=><option key={keyOf(e)} value={keyOf(e)}>{e.name}</option>)}
              </select>
            </label>
            <label className="text-sm">Alteração política sugerida
              <select className={input} value={delta} onChange={e=>{setDelta(Number(e.target.value));operation.current=null;}}>
                <option value={-2}>−2 · Impacto grave</option>
                <option value={-1}>−1 · Impacto desfavorável</option>
                <option value={1}>+1 · Impacto favorável</option>
                <option value={2}>+2 · Impacto marcante</option>
              </select>
            </label>
            <p className="text-xs text-stone-600">A relação A → B é independente de B → A.
              Confirme a direção antes de propor.</p>
            <label className="text-sm sm:col-span-2">Justificativa diplomática
              <textarea className={input} required minLength={10} maxLength={2000} rows={4}
                value={reason} onChange={e=>{setReason(e.target.value);operation.current=null;}}/>
            </label>
            <button className={button+' sm:col-span-2'} type="submit"
              disabled={sending||loading||!mail.length||from===to}>
              {sending?'Registrando…':'Adicionar consequência à fila da Teia'}
            </button>
          </form>}
          {!loading&&mail.length===0&&<p role="status">
            Não existem Missivas Firebase entregues entre as fontes verificadas da página atual.
            A Teia permanecerá sem alterações.
          </p>}
        </div>
      </main>
    </div>}
  </>;
}
