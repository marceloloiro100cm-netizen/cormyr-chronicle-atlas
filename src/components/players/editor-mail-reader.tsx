import {useEditorNotebook} from './use-editor-notebook';
import {indexReceipts} from './chancelaria/chancelaria-model';
import {Dialog,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog';
import {useEffect,useMemo,useState} from 'react';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {BookOpenCheck,ChevronDown,Eye,Filter,Flame,Newspaper,Search,ShieldCheck} from 'lucide-react';
import {Button} from '@/components/ui/button';
import './editor-intelligence.css';
import {CampaignContent} from '@/components/campaign-content';
import {workspaceDb} from '@/lib/firebase-workspace/db';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';
import {NARRATION_GROUPS,narrationHouseIds} from '@/lib/mail-groups';
import {isLetterRead,type ReceiptRef} from '@/lib/letters';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

/**
 * Editor-Chefe (decisão do proprietário, 19/11/2026): lê toda missiva e
 * resposta ENTREGUE de todas as Casas para escrever A Folha Sem Selo.
 * Não escreve, não responde, não edita, não cancela e não recebe missivas.
 * O servidor aplica a mesma regra (mail_page do Editor; escrita negada).
 * A leitura só conta quando o Editor marca; a pauta particular é sincronizada por conta.
 */
type Letter={id:string;subject:string;content:string;sender_name:string|null;
  sender_user_id:string;origin_house_id:string|null;recipient_house_id:string|null;
  delivered_at:string|null;created_at:string;delivery_week:number|null;
  letter_number:number|null;letter_kind:string|null;campaign_date?:string|null;
  edited_at?:string|null;conversation_id?:string|null};
type Reply={id:string;letter_id:string;content:string;author_name:string|null;
  author_user_id:string;delivered_at:string|null;created_at:string;deleted_at:string|null;
  publication_state:string};
type Page={total:number;letters:Letter[];replies:Reply[]};
const loose=(name:string,args:Record<string,unknown>)=>
  (workspaceDb.rpc as unknown as (this:unknown,n:string,a:Record<string,unknown>)=>
    PromiseLike<{data:unknown;error:{message:string}|null}>).call(workspaceDb,name,args);
const when=(v:string|null|undefined)=>{
  if(!v)return 'sem data';
  const d=new Date(v);return Number.isNaN(d.getTime())?v:d.toLocaleDateString(CAMPAIGN_LOCALE_TAG);
};

export function EditorMailReader({userId}:{userId:string}){
  return <Reader key={userId} userId={userId}/>;
}

function Reader({userId}:{userId:string}){
  const qc=useQueryClient();
  const firebase=firebaseWorkspaceClient()!==null;
  const [filters,setFilters]=useState({text:'',number:'',kind:'',read:'',group:'',house:'',origin:''});
  const [search,setSearch]=useState('');
  const [page,setPage]=useState(0);
  const [onlyFuros,setOnlyFuros]=useState(false);
  const [open,setOpen]=useState<Set<string>>(new Set());
  const notebook=useEditorNotebook(userId,firebase,loose);
  const {book,change}=notebook;
  const [archive,setArchive]=useState(false);
  const [original,setOriginal]=useState('');
  const [previousPage,setPreviousPage]=useState(0);
  const [clip,setClip]=useState<{letter:Letter;text:string;source:string}|null>(null);
  const [excerpt,setExcerpt]=useState('');
  const pauta=book.clips.filter(p=>Boolean(p.archived)===archive);
  const furos=useMemo(()=>new Set(book.flags),[book.flags]);
  const toggleFuro=(id:string)=>{
    const next=new Set(furos);
    if(next.has(id))next.delete(id);else next.add(id);
    change({...book,flags:[...next]});
  };
  const [message,setMessage]=useState('');
  useEffect(()=>{const t=setTimeout(()=>setSearch(filters.text),250);return()=>clearTimeout(t);},[filters.text]);
  useEffect(()=>{setPage(0);},[filters.number,filters.kind,filters.read,filters.group,filters.house,filters.origin,search,onlyFuros]);
  useEffect(()=>{if(onlyFuros)setPage(0);},[furos,onlyFuros]);
  const houses=useQuery({queryKey:['editor-mail-houses'],enabled:firebase,queryFn:async()=>{
    const r=await workspaceDb.from('campaign_houses').select('id,name');
    if(r.error)throw r.error;return (r.data??[]) as unknown as {id:string;name:string}[];
  }});
  const houseName=(id:string|null)=>id?houses.data?.find(h=>h.id===id)?.name??'Casa':'Narrador';
  const requestFilters=useMemo(()=>{
    if(original)return {marked_ids:[original]};
    const f:Record<string,unknown>={text:search,number:filters.number,kind:filters.kind,read:filters.read,house:filters.house,origin:filters.origin};
    if(filters.group)f['group_house_ids']=narrationHouseIds(filters.group,(houses.data??[]).map(h=>h.id));
    if(onlyFuros)f['marked_ids']=[...furos];
    return f;
  },[search,filters,houses.data,onlyFuros,furos,original]);
  const mailbox=useQuery({queryKey:['editor-mail-page',userId,requestFilters,page],enabled:firebase,
    queryFn:async()=>{
      const r=await loose('mail_page',{p_filters:requestFilters,p_page:page,p_size:20});
      if(r.error)throw r.error;return r.data as Page;
    }});
  const receipts=useQuery({queryKey:['editor-mail-receipts',userId],enabled:firebase,queryFn:async()=>{
    const r=await workspaceDb.from('letter_receipts').select('letter_id,user_id,read_at');
    if(r.error)throw r.error;return (r.data??[]) as unknown as ReceiptRef[];
  }});
  const refresh=()=>{void qc.invalidateQueries({queryKey:['editor-mail-page']});void qc.invalidateQueries({queryKey:['editor-mail-receipts']});};
  const mark=async(id:string,read:boolean)=>{
    const r=await loose(read?'mark_letter_read':'mark_letter_unread',{p_id:id});
    if(r.error)setMessage(r.error.message);else{setMessage(read?'Marcada como lida.':'Marcada como não lida.');refresh();}
  };
  const receiptIndex=useMemo(()=>indexReceipts(receipts.data??[],userId),[receipts.data,userId]);
  const addPauta=(letter:Letter,text:string,source:string)=>{
    setClip({letter,text,source});
    setExcerpt(text);
  };
  const saveClip=()=>{
    if(!clip)return;
    const {letter,source}=clip;
    const item={letterId:letter.id,title:letter.subject,source,excerpt:excerpt.trim(),addedAt:new Date().toISOString()};
    change({...book,clips:[...book.clips,item]});
    setArchive(false);setClip(null);setMessage('Recorte adicionado à pauta.');
  };
  const duplicate=clip&&book.clips.some(p=>p.letterId===clip.letter.id&&p.excerpt===excerpt.trim());
  const exportBook=()=>{
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([JSON.stringify(book,null,2)],{type:'application/json'}));
    link.download='pauta-cormyr.json';link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  };
  const pautaText=pauta.map(p=>`## ${p.title}\nFonte: ${p.source}\n${p.excerpt}\n`).join('\n');
  if(!firebase)return <p role="status" className="campaign-status-banner">
    A leitura de missivas do Editor-Chefe está disponível na área da campanha.
  </p>;
  const letters=mailbox.data?.letters??[];
  const replies=mailbox.data?.replies??[];
  const sel=(label:string,key:keyof typeof filters,opts:[string,string][])=>
    <label>{label}<select value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}>
      {opts.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>;
  const unreadOnPage=letters.filter(letter=>{
    const thread=replies.filter(r=>r.letter_id===letter.id&&!r.deleted_at);
    const receipt=receiptIndex.get(letter.id);
    return !isLetterRead(letter.id,receipt,thread);
  }).length;
  return <section className="folha-intel" aria-label="Central de Informações da Redação">
    <header className="folha-intel-hero">
      <div className="folha-intel-hero-copy">
        <p className="folha-intel-kicker"><ShieldCheck size={16}/> ACERVO CONFIDENCIAL · ACESSO EDITORIAL</p>
        <h3>Entrelinhas de Cormyr</h3>
        <p>Cartas, rumores e relatos de bastidores. Investigue conexões entre as Casas, encontre pistas e transforme os melhores achados em pautas para A Folha Sem Selo.</p>
      </div>
      <div className="folha-intel-readonly"><Eye size={17}/> Consulta exclusiva: nenhuma correspondência pode ser enviada ou respondida por aqui.</div>
    </header>
    <div className="folha-intel-stats" aria-label="Indicadores da investigação">
      <div><Newspaper size={21}/><strong>{mailbox.data?.total??'—'}</strong><span>Informes encontrados</span></div>
      <div><Search size={21}/><strong>{mailbox.data?unreadOnPage:'—'}</strong><span>Ainda não lidos nesta página</span></div>
      <div><Flame size={21}/><strong>{furos.size}</strong><span>Possíveis furos marcados</span></div>
      <div><BookOpenCheck size={21}/><strong>{book.clips.filter(p=>!p.archived).length}</strong><span>Recortes na pauta</span></div>
    </div>
    <div className="folha-intel-layout">
      <aside className="folha-intel-sidebar" aria-label="Ferramentas editoriais">
        <div className="folha-intel-panel">
          <h4><Filter size={18}/> Investigar acervo</h4>
          <div className="folha-intel-filter-fields">
            <label>Palavra ou pista<input type="search" value={filters.text}
              onChange={e=>setFilters({...filters,text:e.target.value})}
              placeholder="Nome, assunto, local, rumor…"/></label>
            {sel('Grupo de narração','group',[['','Todos os territórios'],...NARRATION_GROUPS.map(g=>[g.id,g.label] as [string,string])])}
            {sel('Casa envolvida','house',[['','Todas as Casas'],...(houses.data??[]).map(h=>[h.id,h.name] as [string,string])])}
            {sel('Casa remetente (opcional)','origin',[['','Todas as origens'],['none','Narrador / sem vínculo'],...(houses.data??[]).map(h=>[h.id,h.name] as [string,string])])}
            {sel('Período','number',[['','Todas as semanas'],...[1,2,3,4,5,6,7,8].map(n=>[String(n),'Semana '+n] as [string,string])])}
            {sel('Circulação','kind',[['','Todos os informes'],['geral','Geral'],['reservada','Reservada']])}
            {sel('Estado da leitura','read',[['','Todos'],['no','Não lidos'],['yes','Lidos']])}
            <label>Furos sinalizados
              <select value={onlyFuros?'only':'all'} onChange={e=>setOnlyFuros(e.target.value==='only')}>
                <option value="all">Todas as missivas</option>
                <option value="only">Somente furos marcados ({furos.size})</option>
              </select>
            </label>
            <Button variant="outline" onClick={()=>{setOriginal('');setOnlyFuros(false);setFilters({text:'',number:'',kind:'',read:'',group:'',house:'',origin:''});}}>Limpar investigação</Button>
          </div>
        </div>
        <div className="folha-intel-panel folha-intel-notebook" aria-label="Caderno de pautas">
          <h4><BookOpenCheck size={18}/> Caderno de pautas <span>{pauta.length}</span></h4>
          <p role="status">{notebook.blocked?'Não foi possível ler a cópia local. Os recortes foram preservados.':notebook.status} {notebook.warning}</p>
          {notebook.status.includes('pendente')&&<Button onClick={notebook.retry}>Tentar novamente</Button>}
          <button type="button" className="intel-archive" onClick={()=>setArchive(!archive)}>{archive?'Voltar à pauta':'Ver arquivo'}</button>
          {pauta.length===0?<p>{archive?'Arquivo vazio.':'Nenhum recorte na pauta.'}</p>:
            <ol>{pauta.map((p,i)=><li key={p.letterId+i}>
              <strong>{p.title}</strong><small>{p.source}</small>
              <details><summary>Ver recorte</summary><p>{p.excerpt}</p>
                <button type="button" onClick={()=>{if(!original)setPreviousPage(page);setPage(0);setOriginal(p.letterId);setOpen(new Set([p.letterId]));document.getElementById('intel-stream')?.scrollIntoView();}}>Abrir original</button>
                <button type="button" onClick={()=>change({...book,clips:book.clips.map(c=>c===p?{...c,archived:!archive}:c)})}>{archive?'Restaurar':'Arquivar'}</button>
                <button type="button" onClick={()=>{if(confirm('Excluir este recorte?'))change({...book,clips:book.clips.filter(c=>c!==p)});}}>Excluir</button>
              </details>
            </li>)}</ol>}
          <div className="folha-intel-notebook-actions">
            <Button size="sm" disabled={!pauta.length} onClick={()=>{void navigator.clipboard.writeText(pautaText)
              .then(()=>setMessage('Recortes copiados.'),()=>setMessage('Não foi possível copiar aqui.'));}}>Copiar {archive?'arquivo':'pauta'}</Button>
            <Button size="sm" variant="outline" disabled={notebook.blocked} onClick={exportBook}>Exportar tudo</Button>
            <Button size="sm" variant="outline" disabled={!pauta.length} onClick={()=>{
              if(confirm(archive?'Excluir todos os recortes arquivados?':'Excluir a pauta ativa? O arquivo será mantido.'))change({...book,clips:book.clips.filter(p=>Boolean(p.archived)!==archive)});
            }}>Limpar</Button>
          </div>
        </div>
      </aside>
      <Dialog open={!!clip} onOpenChange={v=>{if(!v)setClip(null);}}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>Recortar para a pauta</DialogTitle>
          <DialogDescription>Selecione um trecho ou guarde o texto inteiro. A missiva original será preservada.</DialogDescription>
          <textarea aria-label="Texto do recorte" className="w-full rounded-md border p-3" rows={8} value={excerpt}
            onChange={e=>setExcerpt(e.target.value)} id="intel-excerpt"/>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={()=>{const el=document.getElementById('intel-excerpt') as HTMLTextAreaElement|null;if(el&&el.selectionEnd>el.selectionStart)setExcerpt(el.value.slice(el.selectionStart,el.selectionEnd));}}>Usar seleção</Button>
            <Button variant="outline" onClick={()=>setExcerpt(clip?.text??'')}>Texto inteiro</Button>
          </div>
          {duplicate&&<p role="status">Este recorte já está na pauta ou no arquivo.</p>}
          {excerpt.length>20000&&<p role="alert">Selecione até 20.000 caracteres.</p>}
          <Button disabled={!!duplicate||!excerpt.trim()||excerpt.length>20000} onClick={saveClip}>Guardar recorte</Button>
        </DialogContent>
      </Dialog>
      <main id="intel-stream" className="folha-intel-stream" aria-label="Informes coletados">
        <div className="folha-intel-stream-head">
          <div><p>ARQUIVO DE FONTES</p><h4>Relatos e correspondências</h4></div>
          <span>{mailbox.data?.total??0} registro(s) · Somente leitura</span>
        </div>
        {original&&<Button variant="outline" onClick={()=>{setOriginal('');setPage(previousPage);}}>Voltar aos resultados</Button>}
        {message&&<p className="folha-intel-message" role="status" aria-live="polite">{message}</p>}
        {mailbox.isPending&&<p role="status" className="folha-intel-empty">Consultando o arquivo de Cormyr…</p>}
        {mailbox.error&&<p role="alert" className="folha-intel-empty">O acervo não pôde ser consultado. <Button onClick={()=>void mailbox.refetch()}>Tentar novamente</Button></p>}
        {mailbox.data&&letters.length===0&&<p className="folha-intel-empty">{original?'Esta missiva não está mais disponível.':onlyFuros
          ? 'Nenhum furo marcado corresponde aos filtros.'
          : 'Nenhum relato atende aos filtros da investigação.'}</p>}
        <div className="folha-intel-feed">{letters.map(letter=>{
          const thread=replies.filter(r=>r.letter_id===letter.id&&!r.deleted_at);
          const receipt=receiptIndex.get(letter.id);
          const read=isLetterRead(letter.id,receipt,thread);
          const isOpen=open.has(letter.id);
          const from=(letter.sender_name??'Remetente')+' · '+houseName(letter.origin_house_id);
          const important=furos.has(letter.id);
          return <article key={letter.id} className={'folha-intel-item'+(isOpen?' folha-intel-item-open':'')+(important?' folha-intel-item-furo':'')}>
            <button type="button" className="folha-intel-item-head" aria-expanded={isOpen}
              onClick={()=>setOpen(s=>{const n=new Set(s);if(n.has(letter.id))n.delete(letter.id);else n.add(letter.id);return n;})}>
              <div className="folha-intel-item-tags">
                <span>{letter.delivery_week?'SEMANA '+letter.delivery_week:'SEM PERÍODO'}</span>
                <span>{letter.letter_kind==='geral'?'CIRCULAÇÃO GERAL':'CIRCULAÇÃO RESERVADA'}</span>
                {!read&&<span className="folha-intel-unread">NÃO LIDO</span>}
                {important&&<span className="folha-intel-hot">FURO EM APURAÇÃO</span>}
              </div>
              <strong>{letter.subject}</strong>
              <small>Origem: {from} · Destino: {houseName(letter.recipient_house_id)} · {when(letter.delivered_at??letter.created_at)}</small>
              {thread.length>0&&<span className="folha-intel-thread-count">{thread.length} resposta(s) no fio</span>}
              <ChevronDown size={19} className="folha-intel-item-chevron"/>
            </button>
            {isOpen&&<div className="folha-intel-item-body">
              <div className="folha-intel-source">
                <p className="folha-intel-source-label">DOCUMENTO ORIGINAL · SEM ALTERAÇÕES</p>
                <CampaignContent content={letter.content}/>
              </div>
              {thread.length>0&&<section className="folha-intel-thread" aria-label={'Respostas de '+letter.subject}>
                <h5>Vozes e desdobramentos ({thread.length})</h5>
                {thread.map(r=><article key={r.id}>
                  <strong>{r.author_name??'Correspondente'}</strong><small>{when(r.delivered_at??r.created_at)}</small>
                  <div><CampaignContent content={r.content}/></div>
                  <Button size="sm" disabled={notebook.blocked} variant="outline" onClick={()=>addPauta(letter,r.content,(r.author_name??'Resposta')+', Semana '+(letter.delivery_week??'?'))}>Adicionar resposta à pauta</Button>
                </article>)}
              </section>}
              <div className="folha-intel-actions">
                <Button variant="outline" disabled={notebook.blocked} aria-pressed={important} onClick={()=>toggleFuro(letter.id)}>
                  <Flame size={15}/>{important?'Retirar sinalização de furo':'Sinalizar possível furo'}</Button>
                <Button disabled={notebook.blocked} variant="outline" onClick={()=>addPauta(letter,letter.content,from+', Semana '+(letter.delivery_week??'?'))}>Adicionar à pauta</Button>
                {read?<Button variant="outline" onClick={()=>void mark(letter.id,false)}>Marcar como não lido</Button>
                  :<Button onClick={()=>void mark(letter.id,true)}>Marcar como lido</Button>}
              </div>
            </div>}
          </article>;
        })}</div>
        <nav className="folha-intel-pagination" aria-label="Páginas do arquivo">
          <Button variant="outline" disabled={page===0||mailbox.isFetching} onClick={()=>setPage(x=>x-1)}>Anterior</Button>
          <span>Página {page+1} · {mailbox.data?.total??0} informes</span>
          <Button variant="outline" disabled={mailbox.isFetching||(page+1)*20>=(mailbox.data?.total??0)} onClick={()=>setPage(x=>x+1)}>Próxima</Button>
        </nav>
      </main>
    </div>
  </section>;
}
