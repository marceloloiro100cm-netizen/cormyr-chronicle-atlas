import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useQueryClient} from '@tanstack/react-query';
import {ImagePlus,Trash2} from 'lucide-react';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {Button} from '@/components/ui/button';
import {RESOURCE_KEYS,RESOURCE_NAMES,type Resource} from '@/lib/house/types';
import {customImageFromFile} from '@/lib/house/custom-image-file';
import {isCustomImageDataUrl} from '@/lib/house/custom-images';

export type ConsequenceCourtMember={id?:string;name:string;role:string;notes?:string;image?:string};
export type LetterConsequenceRow={
 id:string;letter_id:string;house_id:string;changes:unknown;active:boolean;created_at:string;
 court_member?:ConsequenceCourtMember|null;
};

function safeChanges(value:unknown):Partial<Record<Resource,number>>{
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 const row=value as Record<string,unknown>;
 return Object.fromEntries(RESOURCE_KEYS.filter(k=>Number.isInteger(row[k])&&Number.isFinite(row[k]))
  .map(k=>[k,Number(row[k])])) as Partial<Record<Resource,number>>;
}
export function consequenceLabel(changes:unknown,courtMember?:ConsequenceCourtMember|null){
 const values=safeChanges(changes);
 const parts=RESOURCE_KEYS.filter(resource=>values[resource]!==undefined&&values[resource]!==0)
  .map(resource=>RESOURCE_NAMES[resource]+' '+((values[resource]??0)>0?'+':'')+values[resource]);
 if(courtMember?.name?.trim()){
  const role=courtMember.role?.trim();
  parts.push(`Corte: +${courtMember.name.trim()}${role?` (${role})`:''}`);
 }
 return parts.join('; ');
}

type Props={
 letterId:string;houses:{id:string;name:string}[];suggestedHouse:string;
 admin:boolean;items:LetterConsequenceRow[];disabled?:boolean;
 open?:boolean|undefined;onOpenChange?:((next:boolean)=>void)|undefined;
 onSaved:()=>void;onError:(message:string)=>void;
};
const empty=Object.fromEntries(RESOURCE_KEYS.map(k=>[k,0])) as Record<Resource,number>;
const looseRpc=(name:string,args:Record<string,unknown>)=>
 (workspaceDb.rpc as unknown as (this:unknown,n:string,a:Record<string,unknown>)=>
  PromiseLike<{data:unknown;error:{message:string}|null}>).call(workspaceDb,name,args);

export function LetterConsequences({letterId,houses,suggestedHouse,admin,items,disabled,open:controlledOpen,onOpenChange,onSaved,onError}:Props){
 const [internalOpen,setInternalOpen]=useState(false),[house,setHouse]=useState(suggestedHouse);
 const open=controlledOpen??internalOpen;
 const setOpen=(next:boolean)=>{
  if(onOpenChange)onOpenChange(next);
  else setInternalOpen(next);
 };
 const [changes,setChanges]=useState<Record<Resource,number>>({...empty});
 const [addCourt,setAddCourt]=useState(false);
 const [courtName,setCourtName]=useState('');
 const [courtRole,setCourtRole]=useState('');
 const [courtNotes,setCourtNotes]=useState('');
 const [courtImage,setCourtImage]=useState('');
 const [courtImageBusy,setCourtImageBusy]=useState(false);
 const [courtImageError,setCourtImageError]=useState('');
 const courtFileRef=useRef<HTMLInputElement>(null);
 const [explanation,setExplanation]=useState('');
 const [busy,setBusy]=useState(false);
 const [reverseId,setReverseId]=useState<string|null>(null);
 const [reverseReason,setReverseReason]=useState('');
 const operationKey=useRef<string|null>(null);
 const reverseKey=useRef<string|null>(null);
 const client=useQueryClient();
 useEffect(()=>{if(suggestedHouse)setHouse(suggestedHouse);},[suggestedHouse]);

 const notify=()=>{
  void client.invalidateQueries({queryKey:['letter-consequences']});
  void client.invalidateQueries({queryKey:['noble-house']});
  void client.invalidateQueries({queryKey:['mail-options']});
  onSaved();
 };
 async function currentVersion(houseId:string){
  const r=await workspaceDb.from('noble_house_sheets').select('version').eq('house_id',houseId).single();
  if(r.error||!r.data)throw new Error('Ficha não encontrada ou sem permissão de leitura.');
  return r.data.version;
 }
 const pendingCourt:ConsequenceCourtMember|null=addCourt&&courtName.trim().length>=2&&courtRole.trim().length>=2
  ?{name:courtName.trim(),role:courtRole.trim(),notes:courtNotes.trim(),...(courtImage?{image:courtImage}:{})}:null;
 const previewText=consequenceLabel(changes,pendingCourt);

 async function onCourtFile(file:File|undefined){
  if(!file)return;
  setCourtImageBusy(true);setCourtImageError('');
  try{
   const dataUrl=await customImageFromFile(file);
   setCourtImage(dataUrl);operationKey.current=null;
  }catch(err){setCourtImageError(err instanceof Error?err.message:'Não foi possível preparar a imagem.');}
  finally{setCourtImageBusy(false);}
 }

 async function apply(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;
  if(!house){onError('Selecione a Casa que sofrerá a consequência.');return;}
  const effective=Object.fromEntries(RESOURCE_KEYS.filter(k=>changes[k]!==0).map(k=>[k,changes[k]]));
  if(addCourt&&(courtName.trim().length<2||courtRole.trim().length<2)){
   onError('Informe o nome e o cargo do novo membro da Corte (mín. 2 caracteres cada).');return;
  }
  const courtPayload=addCourt?{name:courtName.trim(),role:courtRole.trim(),notes:courtNotes.trim(),...(courtImage?{image:courtImage}:{})}:null;
  if(!Object.keys(effective).length&&!courtPayload){onError('Defina ao menos uma alteração de recurso ou um novo membro na Corte.');return;}
  if(RESOURCE_KEYS.some(k=>!Number.isInteger(changes[k])||Math.abs(changes[k])>100)){
   onError('Use apenas valores inteiros de −100 a +100.');return;
  }
  if(explanation.trim().length<10){onError('Descreva o evento em pelo menos dez caracteres.');return;}
  setBusy(true);
  try{
   operationKey.current??=crypto.randomUUID();
   const version=await currentVersion(house);
   const r=await looseRpc('apply_letter_consequence',{
    p_letter:letterId,p_house:house,p_changes:effective,
    ...(courtPayload?{p_court_member:courtPayload}:{}),
    p_explanation:explanation.trim(),
    p_key:operationKey.current,p_expected_version:version
   });
   if(r.error)throw new Error(r.error.message);
   operationKey.current=null;setOpen(false);setExplanation('');setChanges({...empty});
   setAddCourt(false);setCourtName('');setCourtRole('');setCourtNotes('');setCourtImage('');setCourtImageError('');notify();
  }catch(err){onError(err instanceof Error?err.message:'Erro ao registrar consequência.');}
  finally{setBusy(false);}
 }
 async function reverse(event:LetterConsequenceRow){
  if(busy||reverseReason.trim().length<10){onError('Justifique o estorno em pelo menos dez caracteres.');return;}
  setBusy(true);
  try{
   reverseKey.current??=crypto.randomUUID();
   const version=await currentVersion(event.house_id);
   const r=await workspaceDb.rpc('reverse_letter_consequence',{
    p_id:event.id,p_key:reverseKey.current,p_expected_version:version,p_reason:reverseReason.trim()
   });
   if(r.error)throw r.error;
   reverseKey.current=null;setReverseId(null);setReverseReason('');notify();
  }catch(err){onError(err instanceof Error?err.message:'Erro ao estornar consequência.');}
  finally{setBusy(false);}
 }

 const active=items.filter(x=>x.active);
 const inactive=items.filter(x=>!x.active);
 return <section className="campaign-letter-consequences" aria-label="Consequências da missiva">
  {active.map(event=><div key={event.id} className="campaign-consequence-band" role="status">
   {isCustomImageDataUrl(event.court_member?.image)&&<img className="campaign-consequence-avatar" src={event.court_member.image} alt={event.court_member.name}/>}
   <strong>Consequências:</strong>
   <span>{consequenceLabel(event.changes,event.court_member)}</span>
   {admin&&<small>Casa {houses.find(h=>h.id===event.house_id)?.name??event.house_id}</small>}
   {admin&&!disabled&&<Button type="button" size="sm" variant="outline" disabled={busy}
    onClick={()=>{setReverseId(reverseId===event.id?null:event.id);reverseKey.current=null;}}>Estornar</Button>}
   {admin&&reverseId===event.id&&<div className="campaign-consequence-reverse">
    <label>Justificativa do estorno
     <input value={reverseReason} maxLength={2000} onChange={e=>setReverseReason(e.target.value)}
      placeholder="Motivo da correção pelo Narrador"/>
    </label>
    <Button type="button" disabled={busy||reverseReason.trim().length<10} onClick={()=>void reverse(event)}>Confirmar estorno</Button>
    <Button type="button" variant="ghost" onClick={()=>{setReverseId(null);setReverseReason('');}}>Cancelar</Button>
   </div>}
  </div>)}
  {admin&&inactive.map(event=><p key={event.id} className="campaign-consequence-history">
   Consequência estornada · Casa {houses.find(h=>h.id===event.house_id)?.name??event.house_id} · {consequenceLabel(event.changes,event.court_member)}
  </p>)}
  {admin&&!disabled&&<div className="campaign-consequence-editor">
   <Button type="button" className="campaign-consequence-button" aria-expanded={open} onClick={()=>setOpen(!open)}>
    Consequências
   </Button>
   {open&&<form className="campaign-consequence-form" onSubmit={e=>void apply(e)}>
    <p className="text-sm">Apenas o Narrador aplica eventos. Perdas ficam alocadas na ficha, ganhos são bônus do evento e novos membros entram na Corte (tudo reversível pelo estorno).</p>
    <label>Casa afetada
     <select required value={house} onChange={e=>{setHouse(e.target.value);operationKey.current=null;}}>
      <option value="">Selecione a Casa</option>
      {houses.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
     </select>
    </label>
    <div className="campaign-consequence-grid">
     {RESOURCE_KEYS.map(resource=><label key={resource}>{RESOURCE_NAMES[resource]}
      <input type="number" step="1" min="-100" max="100" value={changes[resource]}
       onChange={e=>{setChanges(v=>({...v,[resource]:Number(e.target.value)}));operationKey.current=null;}}
       aria-label={'Alteração de '+RESOURCE_NAMES[resource]}/>
     </label>)}
    </div>
    <div className="campaign-consequence-court">
     <label className="campaign-check">
      <input type="checkbox" checked={addCourt} onChange={e=>{setAddCourt(e.target.checked);operationKey.current=null;}}/>
      <span>Adicionar membro à Corte da Casa</span>
     </label>
     {addCourt&&<div className="campaign-consequence-court-fields">
      <label>Nome na Corte
       <input required minLength={2} maxLength={120} value={courtName}
        onChange={e=>{setCourtName(e.target.value);operationKey.current=null;}}
        placeholder="Ex.: Neiva"/>
      </label>
      <label>Cargo / função
       <input required minLength={2} maxLength={120} value={courtRole}
        onChange={e=>{setCourtRole(e.target.value);operationKey.current=null;}}
        placeholder="Ex.: Maga / Servente da Corte"/>
      </label>
      <label className="campaign-consequence-court-notes">Observações (opcional)
       <input maxLength={500} value={courtNotes}
        onChange={e=>{setCourtNotes(e.target.value);operationKey.current=null;}}
        placeholder="Se vazio, usa a descrição do evento"/>
      </label>
      <div className="campaign-consequence-court-photo">
       {courtImage&&<img className="campaign-consequence-avatar campaign-consequence-avatar--lg" src={courtImage} alt={courtName.trim()||'Retrato do membro da Corte'}/>}
       <div className="campaign-consequence-court-photo-actions">
        <input ref={courtFileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden
         aria-label="Enviar imagem do membro da Corte"
         onChange={e=>{const file=e.target.files?.[0];e.target.value='';void onCourtFile(file);}}/>
        <Button type="button" size="sm" variant="outline" disabled={busy||courtImageBusy}
         onClick={()=>courtFileRef.current?.click()}>
         <ImagePlus size={14}/>{courtImageBusy?'Preparando…':courtImage?'Trocar imagem':'Enviar imagem do membro'}
        </Button>
        {courtImage&&<Button type="button" size="sm" variant="ghost" disabled={busy||courtImageBusy}
         aria-label="Remover imagem do membro da Corte"
         onClick={()=>{setCourtImage('');setCourtImageError('');operationKey.current=null;}}>
         <Trash2 size={14}/>Remover
        </Button>}
        {courtImageError&&<small role="alert" className="house-warning">{courtImageError}</small>}
       </div>
      </div>
     </div>}
    </div>
    <label>Descrição do evento
     <textarea rows={2} required minLength={10} maxLength={2000} value={explanation}
      onChange={e=>{setExplanation(e.target.value);operationKey.current=null;}}
      placeholder="Ex.: pagamento bônus de entrada de Neiva na Corte da Casa"/>
    </label>
    <p className="campaign-consequence-preview">Prévia: {previewText||'Nenhuma alteração selecionada'}</p>
    <div className="campaign-actions">
     <Button disabled={busy||!house||!previewText||(addCourt&&(courtName.trim().length<2||courtRole.trim().length<2))||explanation.trim().length<10}>
      {busy?'Registrando…':'Aplicar na ficha'}
     </Button>
     <Button type="button" variant="outline" onClick={()=>setOpen(false)}>Cancelar</Button>
    </div>
   </form>}
  </div>}
 </section>;
}
