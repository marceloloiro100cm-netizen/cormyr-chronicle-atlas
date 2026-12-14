import {it,expect,vi,afterEach} from 'vitest';
import {renderHook,act,waitFor,cleanup} from '@testing-library/react';
import {useEditorNotebook} from '@/components/players/use-editor-notebook';
import {emptyBook,type Notebook} from '@/lib/mail/editor-notebook';

afterEach(()=>{cleanup();localStorage.clear();});
it('migra a pauta anterior, preserva 201 recortes ao reabrir e refaz a sincronização após conflito',async()=>{
 const clips=Array.from({length:201},(_,i)=>({letterId:String(i),source:'Casa',addedAt:'hoje',title:'Carta',excerpt:'trecho'}));
 localStorage.setItem('cormyr-editor-pauta:editor',JSON.stringify(clips));
 let book:Notebook=emptyBook;
 let conflict=true;
 const rpc=vi.fn(async(name:string,args:Record<string,unknown>)=>{
  if(name==='editor_notebook')return {data:{version:1,book},error:null};
  if(conflict){conflict=false;book={...emptyBook,flags:['outra']};return {data:{conflict:true},error:null};}
  book=args['book'] as Notebook;
  return {data:{version:2},error:null};
 });
 const first=renderHook(()=>useEditorNotebook('editor',true,rpc));
 await waitFor(()=>expect(first.result.current.status).toBe('Sincronizado'));
 expect(book.flags).toEqual(['outra']);
 expect(book.clips).toHaveLength(201);
 act(()=>first.result.current.change({...book,clips:book.clips.slice(1)}));
 first.unmount();
 const second=renderHook(()=>useEditorNotebook('editor',true,rpc));
 await waitFor(()=>expect(second.result.current.status).toBe('Sincronizado'));
 expect(book.clips).toHaveLength(200);
 expect(book.clips[0]?.letterId).toBe('1');
});
