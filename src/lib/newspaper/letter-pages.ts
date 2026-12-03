import type {EditorLetter,LetterState} from './letters';

/** Página de Cartas à Redação vinda do servidor (das mais recentes). */
export type LetterPage={letters:EditorLetter[];nextCursor:string|null;pending:number};
export const LETTERS_KEY=['campaign-newspaper-letters'] as const;

/** Junta as páginas carregadas sem repetir carta (uma carta nova empurra as páginas). */
export function uniqueLetters(pages:readonly LetterPage[]|undefined):EditorLetter[]{
 const seen=new Set<string>();
 const out:EditorLetter[]=[];
 for(const page of pages??[])for(const letter of page.letters){
  if(seen.has(letter.id))continue;
  seen.add(letter.id);out.push(letter);
 }
 return out;
}

/**
 * Aplica no cache uma decisão já aceita pelo servidor, para a fila e o
 * contador mudarem na hora. Só o total da primeira página conta.
 */
export function applyLetterDecision<T extends {pages:LetterPage[]}>(data:T,letter:EditorLetter,
 state:LetterState,note:string,at:string):T{
 const cleanNote=note.trim();
 if(letter.state===state&&letter.reviewNote===cleanNote)return data;
 const delta=(state==='pending'?1:0)-(letter.state==='pending'?1:0);
 return {...data,pages:data.pages.map((page,i)=>({...page,
  pending:i===0?Math.max(0,page.pending+delta):page.pending,
  letters:page.letters.map(l=>l.id===letter.id?
   {...l,state,reviewNote:cleanNote,reviewedAt:at,version:letter.version+1}:l)}))};
}
