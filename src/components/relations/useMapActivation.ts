import {useEffect,useState,type RefObject} from 'react';
/** Scrolling over an inactive map is ordinary page scrolling. */
export function useMapActivation(ref:RefObject<HTMLElement|null>){
 const [active,setActive]=useState(false);
 useEffect(()=>{
  function outside(event:PointerEvent){if(event.target instanceof Node&&!ref.current?.contains(event.target))setActive(false);}
  function escape(event:KeyboardEvent){if(event.key==='Escape')setActive(false);}
  const blur=()=>setActive(false);
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('keydown',escape);
  window.addEventListener('blur',blur);
  return ()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',escape);window.removeEventListener('blur',blur);};
 },[ref]);
 return {active,activate:()=>setActive(true),deactivate:()=>setActive(false)};
}
