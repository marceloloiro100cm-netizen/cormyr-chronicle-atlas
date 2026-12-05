import {useState} from 'react';
import {useServerFn} from '@/lib/visual-preview/server-fn';
import type {Panel} from './panel-data';
import {upsertTranslationsBatch} from '@/lib/i18n/i18n.functions';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';

export function AdminPanel({data,onSave}:{data:Panel;onSave:()=>unknown}){
  const upsertTranslations=useServerFn(upsertTranslationsBatch);
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  const activePlayers=data.players.filter(p=>p.active).length;
  const activeHouses=data.houses.filter(h=>h.active&&h.season===2).length;

  async function importTranslations(file:File){
    setBusy(true);setMessage('');
    try{
      const items=JSON.parse(await file.text());
      if(!Array.isArray(items))throw new Error('O arquivo deve conter uma lista JSON.');
      const result=await upsertTranslations({data:{items}});
      onSave();
      setMessage(result.message||'Traduções atualizadas.');
    }catch(e){
      setMessage(e instanceof Error?e.message:'Não foi possível importar as traduções.');
    }finally{setBusy(false);}
  }

  return <section style={{display:'grid',gap:'12px',padding:'8px 0'}}>
    <p style={{margin:0,fontSize:'0.88rem',color:'#5c4c5d'}}>
      <b>{activePlayers}</b> jogador{activePlayers===1?'':'es'} ativo{activePlayers===1?'':'s'} · <b>{activeHouses}</b> Casas ativas na Temporada 2.
    </p>
    {firebaseWorkspaceClient()!==null
      // No Firebase a importação ainda não existe (exige revisão pública própria):
      // em vez de um botão que sempre falha, um aviso claro.
      ?<p role="note" style={{margin:0,fontSize:'0.84rem',color:'#5c4c5d',maxWidth:'520px'}}>
        <b>Importar traduções do site (EN / ES / DE):</b> ainda não disponível no Atlas no Firebase.
        As traduções publicadas continuam aparecendo normalmente.
      </p>
      :<label style={{display:'grid',gap:'4px',fontSize:'0.84rem',fontWeight:600,maxWidth:'420px'}}>
      Importar traduções do site (EN / ES / DE · JSON)
      <input type="file" accept=".json" disabled={busy} onChange={e=>{
        const file=e.target.files?.[0];
        // Limpa a escolha: o mesmo arquivo pode ser importado de novo.
        e.target.value='';
        if(file)void importTranslations(file);
      }}/>
    </label>}
    {message&&<p role="status" style={{margin:0,fontSize:'0.86rem'}}>{message}</p>}
  </section>;
}
