import {CampaignDatePicker} from '@/components/calendar/date-picker';
import {useCampaignTime} from '@/lib/calendar/campaign-time';
import {dateKey} from '@/lib/calendar/harptos';
import {datedMail} from '@/lib/calendar/mail';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {supabase} from '@/integrations/supabase/client';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';
import {Button} from '@/components/ui/button';
import {CampaignContent} from '@/components/campaign-content';
import {NobleHouseHub} from '@/components/house/hub';
import {HouseIdentity} from '@/components/players/house-identity';
import {ActionPriorityChoice} from '@/components/players/chancelaria/ActionPriorityChoice';
import {heraldicHouseKey,type HeraldicHouse} from '@/lib/house/heraldry';
import {isNarrativeNpc} from '@/lib/house/narrative-npc';
import {useMailLinkCatalog} from '@/lib/mail/link-labels';
import type {ActionPriority} from '../../scripts/firebase/mail-action-priority.mjs';
import type {Database,Json} from '@/integrations/supabase/types';
type RecordRow=Database['public']['Tables']['campaign_records']['Row'];
type Letter=Database['public']['Tables']['campaign_letters']['Row'];
type Reply=Database['public']['Tables']['letter_replies']['Row'];
type Panel={player:{name:string;user_id:string|null};records:RecordRow[];letters:Letter[];replies:Reply[];houses:{id:string;name:string;region:string|null;crest:string|null;lord_name:string|null;castle:string|null}[];week:number|null};
const PRIORITY_REQUIRED='Marque a prioridade da ação (Alta, Baixa ou Ignorado) antes de enviar.';

export function PlayerRepresentation({onReturn,onHouseTheme}:{onReturn:()=>void;onHouseTheme?:(theme:HeraldicHouse|null)=>void}){
 const [panel,setPanel]=useState<Panel|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[representedHouse,setRepresentedHouse]=useState('');
 const cloudMode=firebaseWorkspaceClient()!==null;
 // Mesma fonte da Chancelaria: Casas destinatárias e o interruptor da economia de ações.
 const catalog=useMailLinkCatalog(cloudMode);
 const actionEconomy=cloudMode&&catalog.data?.actionEconomy===true;
 async function read(){const r=await supabase.rpc('campaign_representation_action',{p_action:'read',p_args:{}});if(r.error){setPanel(null);setMessage(r.error.message);return;}setPanel(r.data as unknown as Panel);}
 useEffect(()=>{void read();},[]);// eslint-disable-line react-hooks/exhaustive-deps
 useEffect(()=>{
  const houses=panel?.houses??[];
  const selected=houses.find(h=>h.id===(representedHouse||houses[0]?.id));
  onHouseTheme?.(selected?heraldicHouseKey(selected.name):null);
 },[panel,representedHouse,onHouseTheme]);
 /** Executa a ação como o jogador; devolve true quando o servidor confirmou. */
 async function action(name:string,args:Json,campaignDate?:string):Promise<boolean>{setBusy(true);try{
  const r=await (cloudMode
   ?supabase.rpc('campaign_representation_action',{p_action:name,p_args:{
     ...(args&&typeof args==='object'&&!Array.isArray(args)?args:{}),
     ...(campaignDate?{campaignDate}:{}),
    }})
   :campaignDate?datedMail('representation',{p_action:name,p_args:args},campaignDate)
    :supabase.rpc('campaign_representation_action',{p_action:name,p_args:args}));
  if(r.error)throw r.error;
  setMessage('Ação administrativa registrada.');await read();return true;
 }catch(error){setMessage(error instanceof Error?error.message:'Não foi possível executar.');return false;}
 finally{setBusy(false);}}
 const currentHouseId=representedHouse||panel?.houses[0]?.id||'';
 const recipients=(catalog.data?.houses??[]).filter(h=>h.id!==currentHouseId)
  .slice().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
 return <section><div className="campaign-round sticky top-0 z-20" role="status"><strong>Representação administrativa · {panel?.player.name??'Carregando'}</strong><Button variant="outline" onClick={async()=>{const r=await supabase.rpc('stop_campaign_representation');if(r.error)setMessage(r.error.message);else onReturn();}}>Voltar ao narrador</Button></div>
  <p role="status">{message}</p>
  {panel&&<>
   <section className="house-panel"><h2>Ficha da Casa · Visão do jogador representado</h2><p>Prévia somente de leitura. Os controles administrativos não são exibidos nem executados.</p>
    <div className="campaign-toolbar">{panel.houses.filter(h=>h.id===currentHouseId).map(h=><HouseIdentity key={h.id} house={h}/>)}{panel.houses.length>1&&<select aria-label="Trocar casa representada" value={currentHouseId} onChange={e=>setRepresentedHouse(e.target.value)}>{panel.houses.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}</select>}</div>
    {panel.houses.filter(h=>h.id===currentHouseId).map(h=><NobleHouseHub key={h.id} representationMode house={h} canEdit={false} npcs={panel.records.filter(r=>r.house_id===h.id&&isNarrativeNpc(r)).map(r=>({id:r.id,title:r.title}))} courtMembers={panel.records.filter(r=>r.house_id===h.id&&isNarrativeNpc(r)).map(r=>({id:r.id,title:r.title}))} records={panel.records.filter(r=>r.house_id===h.id)}/>)}
   </section>
   <h2>Missivas de {panel.player.name}</h2>
   {panel.letters.map(letter=><details className="campaign-letter" key={letter.id}>
    <summary>Semana {letter.delivery_week} · {letter.subject} · {letter.publication_state==='scheduled'?'Aguardando abertura':'Entregue'}</summary>
    <CampaignContent content={letter.content}/>
    {panel.replies.filter(r=>r.letter_id===letter.id&&!r.deleted_at).map(r=><div key={r.id}><strong>{r.author_name}</strong><CampaignContent content={r.content}/></div>)}
    {/* Cartas importadas são respondidas como qualquer missiva (regra de 19/11/2026). */}
    <RepresentedReply letter={letter} replies={panel.replies} player={panel.player} busy={busy} week={panel.week}
     actionEconomy={actionEconomy} onError={setMessage}
     onSubmit={(args,date)=>action('reply',args,date)}/>
   </details>)}
   <h2>Nova missiva</h2>
   <RepresentedLetter busy={busy} week={panel.week} actionEconomy={actionEconomy} onError={setMessage}
    recipients={recipients} catalogReady={!cloudMode||catalog.isSuccess}
    onSubmit={(draft,args,date)=>action(draft?'draft':'send',{...args,origin:currentHouseId},date)}/>
   <h2>Documentos autorizados</h2>
   {panel.records.map(record=><details className="campaign-add" key={record.id}><summary>{record.title}</summary><CampaignContent content={record.content}/><form className="campaign-form" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);void action('save_record',{id:record.id,version:record.version,title:String(f.get('title')),content:String(f.get('content'))});}}><label>Título<input name="title" defaultValue={record.title} required/></label><label>Texto<textarea name="content" defaultValue={record.content} required/></label><Button disabled={busy}>Salvar como jogador</Button></form></details>)}
  </>}
 </section>;
}

/** Resposta como o jogador: limpa o formulário só quando o servidor confirma. */
function RepresentedReply({letter,replies,player,busy,week,actionEconomy,onError,onSubmit}:{
 letter:Letter;replies:Reply[];player:Panel['player'];busy:boolean;week:number|null;actionEconomy:boolean;
 onError:(message:string)=>void;onSubmit:(args:Json,date:string)=>Promise<boolean>;
}){
 const replyAction=useRef<'draft'|'send'>('send');
 const [priority,setPriority]=useState<ActionPriority|null>(null);
 const [formKey,setFormKey]=useState(0);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const f=new FormData(e.currentTarget);
  const draft=replyAction.current==='draft';replyAction.current='send';
  if(actionEconomy&&!draft&&!priority){onError(PRIORITY_REQUIRED);return;}
  const ok=await onSubmit({letter:letter.id,reply:String(f.get('reply')||'')||null,content:String(f.get('content')),
   key:crypto.randomUUID(),draft,...(actionEconomy&&priority?{priority}:{})},String(f.get('campaign_date')));
  if(ok){setPriority(null);setFormKey(k=>k+1);}
 }
 return <form key={formKey} className="campaign-form" onSubmit={e=>void submit(e)}>
  <RepresentationDate/>
  <label>Responder a
   <select name="reply" aria-label={'Mensagem à qual responder em '+letter.subject}>
    <option value="">Missiva original</option>
    {replies.filter(r=>r.letter_id===letter.id&&!r.deleted_at&&r.publication_state==='delivered'
      &&r.author_user_id!==player.user_id&&r.recipient_user_id===player.user_id)
     .map(r=><option key={r.id} value={r.id}>Resposta de {r.author_name} · {r.content.slice(0,80)}</option>)}
   </select></label>
  <label>Resposta<textarea name="content" required/></label>
  {actionEconomy&&<ActionPriorityChoice name={'rep-priority-'+letter.id} value={priority} onChange={setPriority} disabled={busy}/>}
  <div className="campaign-actions"><Button name="action" value="draft" variant="outline" disabled={busy} onClick={()=>{replyAction.current='draft';}}>Salvar rascunho como jogador</Button>
  <Button disabled={busy||week===null} onClick={()=>{replyAction.current='send';}}>Responder como jogador</Button></div>
 </form>;
}

/** Nova missiva como o jogador, com a Casa destinatária escolhida numa lista. */
function RepresentedLetter({busy,week,actionEconomy,recipients,catalogReady,onError,onSubmit}:{
 busy:boolean;week:number|null;actionEconomy:boolean;recipients:{id:string;name:string}[];catalogReady:boolean;
 onError:(message:string)=>void;onSubmit:(draft:boolean,args:Record<string,Json>,date:string)=>Promise<boolean>;
}){
 const [priority,setPriority]=useState<ActionPriority|null>(null);
 const [formKey,setFormKey]=useState(0);
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();const f=new FormData(e.currentTarget);
  const draft=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='draft';
  if(actionEconomy&&!draft&&!priority){onError(PRIORITY_REQUIRED);return;}
  const ok=await onSubmit(draft,{subject:String(f.get('subject')),content:String(f.get('content')),house:String(f.get('house')??''),
   key:crypto.randomUUID(),...(actionEconomy&&priority?{priority}:{})},String(f.get('campaign_date')));
  if(ok){setPriority(null);setFormKey(k=>k+1);}
 }
 return <form key={formKey} className="campaign-form" onSubmit={e=>void submit(e)}>
  <RepresentationDate/>
  <label>Destinatário
   {recipients.length>0||catalogReady
    ?<select name="house" defaultValue="">
      <option value="">Narrador</option>
      {recipients.map(h=><option key={h.id} value={h.id}>Casa {h.name}</option>)}
     </select>
    :<input name="house" placeholder="ID da casa ou vazio para Narrador"/>}
  </label>
  <label>Assunto<input name="subject" required/></label>
  <label>Texto<textarea name="content" required/></label>
  {actionEconomy&&<ActionPriorityChoice name="rep-priority-new" value={priority} onChange={setPriority} disabled={busy}/>}
  <div className="campaign-actions"><Button variant="outline" name="action" value="draft" disabled={busy}>Salvar rascunho</Button><Button disabled={busy||week===null}>Enviar como jogador</Button></div>
 </form>;
}

function RepresentationDate(){const [date,setDate]=useState('');const {data:currentTime}=useCampaignTime();return <CampaignDatePicker value={date} referenceDate={currentTime?dateKey(currentTime):undefined} onChange={setDate}/>;}
