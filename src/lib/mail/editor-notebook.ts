export type Clip={letterId:string;title:string;source:string;excerpt:string;addedAt:string;archived?:boolean};
export type Notebook={clips:Clip[];flags:string[]};
export const emptyBook:Notebook={clips:[],flags:[]};
export const bookBytes=(book:Notebook)=>new TextEncoder().encode(JSON.stringify(book)).length;
export const bookLimit=600000;
export function validBook(value:unknown):value is Notebook{
  const b=value as Notebook;
  const field=(v:unknown,n:number)=>typeof v==='string'&&v.length<=n;
  return !!b&&Object.keys(b).length===2&&Array.isArray(b.flags)&&b.flags.every(id=>field(id,128))&&
    Array.isArray(b.clips)&&b.clips.every(c=>c&&field(c.letterId,128)&&field(c.title,2000)&&
      field(c.source,2000)&&field(c.addedAt,64)&&field(c.excerpt,20000)&&
      (c.archived===undefined||typeof c.archived==='boolean')&&
      Object.keys(c).every(k=>['letterId','title','source','addedAt','excerpt','archived'].includes(k)));
}
// Apply only edits made here since the last successful sync. A stale device
// must neither restore deleted clips nor erase additions on another device.
export function mergeBook(base:Notebook,local:Notebook,remote:Notebook):Notebook{
  const key=(c:Clip)=>JSON.stringify([c.letterId,c.excerpt]);
  const before=new Map(base.clips.map(c=>[key(c),c]));
  const mine=new Map(local.clips.map(c=>[key(c),c]));
  const merged=new Map(remote.clips.map(c=>[key(c),c]));
  for(const id of before.keys())if(!mine.has(id))merged.delete(id);
  for(const [id,c] of mine){
    const old=before.get(id);
    if(!old&&!merged.has(id)||old&&old.archived!==c.archived&&merged.has(id))merged.set(id,c);
  }
  const flags=new Set(remote.flags),prior=new Set(base.flags),current=new Set(local.flags);
  for(const id of prior)if(!current.has(id))flags.delete(id);
  for(const id of current)if(!prior.has(id))flags.add(id);
  return {clips:[...merged.values()],flags:[...flags]};
}
