import {useEffect,useRef,useState} from 'react';
import {bookBytes,bookLimit,emptyBook,mergeBook,validBook,type Notebook} from '@/lib/mail/editor-notebook';

type Copy={base:Notebook;local:Notebook};
type Rpc=(name:string,args:Record<string,unknown>)=>PromiseLike<{data:unknown;error:unknown}>;
function load(uid:string,key:string):Copy{
  const raw=localStorage.getItem(key);
  if(raw){
    const copy=JSON.parse(raw);
    if(validBook(copy.local)&&validBook(copy.base))return copy;
    throw Error('invalid_copy');
  }
  const clips=JSON.parse(localStorage.getItem('cormyr-editor-pauta:'+uid)??'[]');
  const flags=JSON.parse(localStorage.getItem('cormyr-editor-furos:'+uid)??'[]');
  if(!validBook({clips,flags}))throw Error('invalid_import');
  return {base:emptyBook,local:{clips,flags}};
}
export function useEditorNotebook(uid:string,enabled:boolean,rpc:Rpc){
  const key='cormyr-editor-notebook-v1:'+uid;
  const [warning,warn]=useState('');
  const [copy,render]=useState<Copy|null>(()=>{try{return load(uid,key);}catch{return null;}});
  const latest=useRef(copy);
  const [tick,retry]=useState(0);
  const [status,setStatus]=useState('Sincronizando…');
  const persist=(next:Copy)=>{
    latest.current=next;
    render(next);
    try{localStorage.setItem(key,JSON.stringify(next));warn('');}
    catch{warn('Sem cópia local. Mantenha a página aberta até sincronizar.');}
  };
  const change=(local:Notebook)=>{
    if(!latest.current)return;
    persist({...latest.current,local});
    setStatus('Sincronizando…');
    retry(n=>n+1);
  };
  useEffect(()=>{
    if(!enabled||!latest.current)return;
    let disposed=false;
    const sync=async()=>{
      try{
        for(let i=0;i<3;i++){
          const res=await rpc('editor_notebook',{owner:uid});
          if(disposed)return;
          const remote=res.data as {version:number;book:Notebook};
          if(res.error||!validBook(remote?.book))throw Error();
          const {base,local}=latest.current!;
          const book=mergeBook(base,local,remote.book);
          if(bookBytes(book)>bookLimit){
            persist({base:remote.book,local:book});
            setStatus('Limite de sincronização atingido. Exporte e retire recortes para sincronizar.');
            return;
          }
          if(JSON.stringify(book)!==JSON.stringify(remote.book)){
            const result=await rpc('save_editor_notebook',{owner:uid,book,version:remote.version});
            if(disposed)return;
            if(result.error)throw Error();
            if((result.data as {conflict?:boolean}).conflict)continue;
          }
          persist({base:book,local:book});
          setStatus(bookBytes(book)>bookLimit*.85?'Sincronizado · próximo do limite de armazenamento.':'Sincronizado');
          return;
        }
        throw Error();
      }catch{if(!disposed)setStatus('Sincronização pendente');}
    };
    const timer=setTimeout(()=>void sync(),200);
    const refresh=()=>retry(n=>n+1);
    window.addEventListener('online',refresh);
    window.addEventListener('focus',refresh);
    return ()=>{disposed=true;clearTimeout(timer);window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh);};
  },[enabled,key,uid,rpc,tick]);
  return {book:copy?.local??emptyBook,change,retry:()=>retry(n=>n+1),status,warning,blocked:!copy};
}
