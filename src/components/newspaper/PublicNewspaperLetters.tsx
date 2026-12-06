import {useId,useState,type FormEvent} from 'react';
import {useQuery} from '@tanstack/react-query';
import {Feather,Send} from 'lucide-react';
import {LETTER_LIMITS,LETTER_REGIONS,normalizeLetter,
  type PublicLetter} from '@/lib/newspaper/letters';
import {useFormatters,useTranslation} from '@/lib/i18n/context';

/**
 * Cartas à Redação no site aberto: as cartas já aprovadas pelo Editor-Chefe
 * e o formulário para qualquer visitante escrever uma nova. A carta nova só
 * aparece aqui depois de aprovada.
 */
const ENDPOINT='/api/public/newspaper-letters';
const PUBLISHED_DATE:Intl.DateTimeFormatOptions={day:'numeric',month:'long',year:'numeric'};

async function loadLetters():Promise<PublicLetter[]>{
  const response=await fetch(ENDPOINT,{credentials:'omit',cache:'no-store',headers:{Accept:'application/json'}});
  if(!response.ok)throw Error('letters_load_failed');
  const body=await response.json() as {items?:unknown};
  return Array.isArray(body.items)?body.items.filter((v):v is PublicLetter=>Boolean(v)&&typeof v==='object'&&
    typeof (v as PublicLetter).id==='string'&&typeof (v as PublicLetter).text==='string'&&
    typeof (v as PublicLetter).characterName==='string'&&typeof (v as PublicLetter).region==='string'):[];
}

export function PublicNewspaperLetters({visitor}:{visitor:()=>string|null}){
  const letters=useQuery({queryKey:['public-newspaper-letters'],queryFn:loadLetters,staleTime:60_000,retry:1});
  const [name,setName]=useState('');
  const [region,setRegion]=useState('');
  const [text,setText]=useState('');
  const [trap,setTrap]=useState('');
  const [sending,setSending]=useState(false);
  const [result,setResult]=useState<{ok:boolean;message:string}|null>(null);
  const ids={name:useId(),region:useId(),text:useId(),count:useId()};
  const {t}=useTranslation();
  const format=useFormatters();
  const publishedDate=(iso:string)=>format.date(iso,PUBLISHED_DATE);
  // Server and client validation answer with codes; the sentence follows the reader's language.
  const letterError=(code:string)=>{
    const key='publicSite.letters.errors.'+code;
    const text=t(key,{min:LETTER_LIMITS.textMin,max:LETTER_LIMITS.textMax});
    return text===key?t('publicSite.letters.sendFailed'):text;
  };

  const submit=async(event:FormEvent)=>{
    event.preventDefault();
    setResult(null);
    const checked=normalizeLetter({characterName:name,region,text});
    if(!checked.ok){setResult({ok:false,message:letterError(checked.code)});return;}
    const id=visitor();
    if(!id){setResult({ok:false,message:t('publicSite.letters.noStorage')});return;}
    setSending(true);
    try{
      const response=await fetch(ENDPOINT,{method:'POST',credentials:'omit',cache:'no-store',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({...checked.value,visitor:id,website:trap})});
      const body=await response.json().catch(()=>({})) as {error?:string;duplicate?:boolean};
      if(!response.ok){setResult({ok:false,message:letterError(body.error??'')});return;}
      setName('');setRegion('');setText('');
      setResult({ok:true,message:t(body.duplicate?'publicSite.letters.duplicate':'publicSite.letters.received')});
    }catch{
      setResult({ok:false,message:t('publicSite.letters.sendFailed')});
    }finally{setSending(false);}
  };

  return <div className="public-folha-letters">
    <section className="public-folha-letters-list" aria-labelledby="public-folha-letters-title">
      <h2 id="public-folha-letters-title">{t('publicSite.letters.title')}</h2>
      <p className="public-folha-letters-lede">{t('publicSite.letters.lede')}</p>
      {letters.isPending&&<p role="status">{t('publicSite.letters.loading')}</p>}
      {letters.isError&&<p role="alert">{t('publicSite.letters.loadFailed')}{' '}
        <button type="button" onClick={()=>void letters.refetch()}>{t('publicSite.letters.retry')}</button></p>}
      {letters.data&&letters.data.length===0&&<p className="public-folha-letters-empty">
        {t('publicSite.letters.empty')}</p>}
      {letters.data&&letters.data.length>0&&<ol>
        {letters.data.map(letter=><li key={letter.id}>
          <article className="public-folha-letter">
            <p className="public-folha-letter-text">{letter.text}</p>
            <footer>
              <strong>{letter.characterName}</strong>
              <span>{letter.region}{publishedDate(letter.publishedAt)?' · '+publishedDate(letter.publishedAt):''}</span>
            </footer>
          </article>
        </li>)}
      </ol>}
    </section>
    <form className="public-folha-letter-form" onSubmit={e=>void submit(e)} aria-labelledby="public-folha-write-title" noValidate>
      <h2 id="public-folha-write-title"><Feather size={20} aria-hidden="true"/> {t('publicSite.letters.writeTitle')}</h2>
      <p>{t('publicSite.letters.writeIntro')}</p>
      <label htmlFor={ids.name}>{t('publicSite.letters.nameLabel')}</label>
      <input id={ids.name} value={name} onChange={e=>setName(e.target.value)} maxLength={LETTER_LIMITS.nameMax}
        autoComplete="off" required placeholder={t('publicSite.letters.namePlaceholder')}/>
      <label htmlFor={ids.region}>{t('publicSite.letters.regionLabel')}</label>
      <select id={ids.region} value={region} onChange={e=>setRegion(e.target.value)} required>
        <option value="" disabled>{t('publicSite.letters.regionPlaceholder')}</option>
        {LETTER_REGIONS.map(r=><option key={r} value={r}>{r}</option>)}
      </select>
      <label htmlFor={ids.text}>{t('publicSite.letters.textLabel')}</label>
      <textarea id={ids.text} value={text} onChange={e=>setText(e.target.value)} rows={9}
        maxLength={LETTER_LIMITS.textMax} required aria-describedby={ids.count}
        placeholder={t('publicSite.letters.textPlaceholder')}/>
      <small id={ids.count} className="public-folha-letter-count">
        {t('publicSite.letters.counter',{count:text.trim().length,max:LETTER_LIMITS.textMax,min:LETTER_LIMITS.textMin})}</small>
      {/* Campo-isca para robôs: invisível e fora da ordem de foco. */}
      <div className="public-folha-letter-trap" aria-hidden="true">
        <label>Site<input tabIndex={-1} autoComplete="off" value={trap} onChange={e=>setTrap(e.target.value)} name="website"/></label>
      </div>
      {result&&<p role={result.ok?'status':'alert'} className={'public-folha-letter-result'+(result.ok?' is-ok':'')}>
        {result.message}</p>}
      <button type="submit" disabled={sending}><Send size={16} aria-hidden="true"/>{t(sending?'publicSite.letters.sending':'publicSite.letters.send')}</button>
    </form>
  </div>;
}
