import {useMemo,useState} from 'react';
import {Check,X,Undo2,MailOpen,Newspaper} from 'lucide-react';
import type {EditorLetter,LetterState} from '@/lib/newspaper/letters';
import {LETTER_LIMITS} from '@/lib/newspaper/letters';
import {LETTER_STORY_LIMITS,type LetterStory} from '@/lib/newspaper/model';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

/**
 * Cartas à Redação, visão do Editor-Chefe: fila de cartas enviadas pelos
 * leitores do site. Aprovar publica a carta no botão "Cartas" do Jornal;
 * recusar só a tira da fila (ela continua guardada e pode ser reaberta).
 * "Publicar no jornal" leva uma cópia editável da carta para a edição em
 * andamento, como matéria assinada por quem escreveu. Nada é apagado por aqui.
 */
type Filter=LetterState;
const FILTERS:readonly {id:Filter;label:string;empty:string}[]=[
  {id:'pending',label:'Aguardando',empty:'Nenhuma carta aguardando decisão.'},
  {id:'approved',label:'Publicadas',empty:'Nenhuma carta publicada ainda.'},
  {id:'rejected',label:'Recusadas',empty:'Nenhuma carta recusada.'},
];
export const WORKING_PLACEMENT='Na edição em andamento';
const realDate=(iso:string|null)=>{
  if(!iso)return '';
  const d=new Date(iso);
  return Number.isNaN(d.getTime())?'':d.toLocaleString(CAMPAIGN_LOCALE_TAG,{dateStyle:'short',timeStyle:'short'});
};
const storyOf=(letter:EditorLetter):LetterStory=>({title:'Carta à Redação',text:letter.text,byline:letter.characterName});

export function NewspaperLettersDesk({letters,pendingTotal,loading,error,hasMore=false,loadingMore=false,
  onLoadMore,onRetry,onReview,placements,onPublish,onOpenInEdition}:{
  letters:readonly EditorLetter[];
  /** Total aguardando no servidor (não só nas páginas carregadas). */
  pendingTotal?:number;
  loading:boolean;
  hasMore?:boolean;
  loadingMore?:boolean;
  onLoadMore?:()=>void;
  error:string|null;
  onRetry:()=>void;
  onReview:(letter:EditorLetter,state:LetterState,note:string)=>Promise<void>;
  /** Onde cada carta já foi parar no Jornal (id da carta → rótulo). */
  placements?:ReadonlyMap<string,string>;
  /** Leva a carta, já editada, para a edição em andamento. */
  onPublish?:(letter:EditorLetter,story:LetterStory)=>Promise<void>|void;
  /** Abre a edição em andamento com o bloco da carta selecionado. */
  onOpenInEdition?:(letter:EditorLetter)=>void;
}){
  const [filter,setFilter]=useState<Filter>('pending');
  const [busy,setBusy]=useState<string|null>(null);
  const [failure,setFailure]=useState<string|null>(null);
  const [notes,setNotes]=useState<Record<string,string>>({});
  const [composing,setComposing]=useState<string|null>(null);
  const [story,setStory]=useState<LetterStory>({title:'',text:'',byline:''});
  const loaded=useMemo(()=>({
    pending:letters.filter(l=>l.state==='pending').length,
    approved:letters.filter(l=>l.state==='approved').length,
    rejected:letters.filter(l=>l.state==='rejected').length,
  }),[letters]);
  // Aguardando: total do servidor. As outras abas mostram o que já foi carregado (+ se há mais).
  const pendingCount=Math.max(pendingTotal??loaded.pending,loaded.pending);
  const countLabel=(f:Filter)=>f==='pending'?String(pendingCount):loaded[f]+(hasMore?'+':'');
  const missing=filter==='pending'?pendingCount-loaded.pending:0;
  const visible=useMemo(()=>{
    const rows=letters.filter(l=>l.state===filter);
    // Fila em ordem de chegada; publicadas e recusadas das mais recentes.
    return filter==='pending'?[...rows].sort((a,b)=>a.createdAt.localeCompare(b.createdAt))
      :[...rows].sort((a,b)=>(b.reviewedAt??b.createdAt).localeCompare(a.reviewedAt??a.createdAt));
  },[letters,filter]);
  const decide=async(letter:EditorLetter,state:LetterState)=>{
    setBusy(letter.id);setFailure(null);
    try{await onReview(letter,state,notes[letter.id]??letter.reviewNote);}
    catch(e){
      const message=e instanceof Error?e.message:'';
      setFailure(/conflict|409/.test(message)?
        'Esta carta mudou em outra tela. A lista foi atualizada; confira e decida de novo.':
        'Não foi possível registrar a decisão. Nada foi perdido; tente de novo.');
    }finally{setBusy(null);}
  };
  const compose=(letter:EditorLetter)=>{setComposing(letter.id);setStory(storyOf(letter));setFailure(null);};
  const publish=async(letter:EditorLetter)=>{
    if(!onPublish||!story.text.trim())return;
    setBusy(letter.id);setFailure(null);
    try{await onPublish(letter,story);setComposing(null);}
    catch{setFailure('Não foi possível levar a carta para a edição. O texto continua aqui; tente de novo.');}
    finally{setBusy(null);}
  };
  const L=LETTER_STORY_LIMITS;

  return <div className="folha-letters">
    <div className="folha-letters-filters" role="tablist" aria-label="Filtrar cartas">
      {FILTERS.map(f=><button key={f.id} type="button" role="tab" aria-selected={filter===f.id}
        onClick={()=>setFilter(f.id)}>
        {f.label}<span className="folha-archive-count">{countLabel(f.id)}</span>
      </button>)}
    </div>
    {error&&<p role="alert" className="folha-check">{error}{' '}
      <button type="button" className="folha-notice-action" onClick={onRetry}>Tentar de novo</button></p>}
    {failure&&<p role="alert" className="folha-check">{failure}</p>}
    {loading&&<p role="status" className="folha-empty-copy">Abrindo a correspondência…</p>}
    {!loading&&!error&&visible.length===0&&!hasMore&&<p className="folha-empty-copy">
      {FILTERS.find(f=>f.id===filter)?.empty}</p>}
    <ol className="folha-letters-list">
      {visible.map(letter=>{
        const placement=placements?.get(letter.id);
        const inWorking=placement===WORKING_PLACEMENT;
        return <li key={letter.id} className="folha-letter" data-state={letter.state}>
        <article aria-label={`Carta de ${letter.characterName}`}>
          <header>
            <MailOpen size={18} aria-hidden="true"/>
            <div className="folha-archive-meta">
              <strong>{letter.characterName}</strong>
              <small>{letter.region} · recebida em {realDate(letter.createdAt)}
                {letter.senderTag&&<> · remetente #{letter.senderTag}</>}
                {letter.reviewedAt&&letter.state!=='pending'&&<> · decidida em {realDate(letter.reviewedAt)}</>}
              </small>
            </div>
            {placement&&<span className="folha-letter-placement"><Newspaper size={13} aria-hidden="true"/>{placement}</span>}
          </header>
          {composing===letter.id?<form className="folha-letter-compose"
            aria-label={`Preparar a carta de ${letter.characterName} para o Jornal`}
            onSubmit={e=>{e.preventDefault();void publish(letter);}}>
            <label>Título da matéria
              <input value={story.title} maxLength={L.titleMax}
                onChange={e=>setStory(s=>({...s,title:e.target.value}))}/></label>
            <label>Texto
              <textarea value={story.text} rows={8} maxLength={L.textMax}
                onChange={e=>setStory(s=>({...s,text:e.target.value}))}/></label>
            <label>Assinatura
              <input value={story.byline} maxLength={L.bylineMax} placeholder="Sem assinatura"
                onChange={e=>setStory(s=>({...s,byline:e.target.value}))}/>
              <small>{story.byline.trim()?`Sai como “Por ${story.byline.trim()}” no fim da matéria.`:
                'Em branco, a matéria sai sem assinatura.'}</small></label>
            <p className="folha-letter-compose-hint">Entra na edição em andamento como matéria. Depois dá para
              mexer em tudo direto na folha, inclusive a assinatura.</p>
            <div className="folha-letter-actions">
              <button type="submit" className="folha-letter-approve" disabled={busy!==null||!story.text.trim()}>
                <Newspaper size={16} aria-hidden="true"/>Colocar na edição</button>
              <button type="button" disabled={busy!==null} onClick={()=>setComposing(null)}>
                <X size={16} aria-hidden="true"/>Cancelar</button>
              {busy===letter.id&&<span role="status">Levando para a edição…</span>}
            </div>
          </form>:<>
          <p className="folha-letter-text">{letter.text}</p>
          <label className="folha-letter-note">Nota da Redação (só a Redação vê)
            <input maxLength={LETTER_LIMITS.noteMax} value={notes[letter.id]??letter.reviewNote}
              onChange={e=>setNotes(n=>({...n,[letter.id]:e.target.value}))}
              placeholder="Opcional: motivo da recusa, edição em que saiu…"/>
          </label>
          <div className="folha-letter-actions">
            {letter.state!=='approved'&&<button type="button" className="folha-letter-approve"
              disabled={busy!==null} onClick={()=>void decide(letter,'approved')}>
              <Check size={16} aria-hidden="true"/>{letter.state==='pending'?'Aprovar e publicar':'Aprovar'}</button>}
            {letter.state!=='rejected'&&<button type="button" disabled={busy!==null}
              onClick={()=>void decide(letter,'rejected')}>
              <X size={16} aria-hidden="true"/>{letter.state==='approved'?'Retirar do Jornal':'Recusar'}</button>}
            {letter.state!=='pending'&&<button type="button" disabled={busy!==null}
              onClick={()=>void decide(letter,'pending')}>
              <Undo2 size={16} aria-hidden="true"/>Voltar à fila</button>}
            {inWorking&&onOpenInEdition?<button type="button" disabled={busy!==null}
              onClick={()=>onOpenInEdition(letter)}>
              <Newspaper size={16} aria-hidden="true"/>Ver na edição</button>
            :onPublish&&<button type="button" disabled={busy!==null} onClick={()=>compose(letter)}>
              <Newspaper size={16} aria-hidden="true"/>Publicar no jornal</button>}
            {busy===letter.id&&<span role="status">Registrando…</span>}
          </div>
          </>}
        </article>
      </li>;})}
    </ol>
    {hasMore&&onLoadMore&&<div className="folha-letters-more">
      {missing>0&&<small>Mostrando {loaded.pending} de {pendingCount} aguardando.</small>}
      <button type="button" className="folha-notice-action" disabled={loadingMore} onClick={onLoadMore}>
        {loadingMore?'Carregando…':'Carregar cartas mais antigas'}</button>
    </div>}
  </div>;
}
