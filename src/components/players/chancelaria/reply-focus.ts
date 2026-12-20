/** O atalho R retoma o rascunho mesmo com o editor recolhido. */
export function focusReply(id:string){
 const open=document.getElementById(id+'-open');
 if(open){open.click();return true;}
 const field=document.getElementById(id);
 field?.focus();
 return Boolean(field);
}
