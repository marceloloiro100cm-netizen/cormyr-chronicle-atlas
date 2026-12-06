// Formas canônicas de JSON (fonte única). Puro: roda no navegador e no servidor.

/** Batalha: chaves ordenadas, `undefined` omitido, números só em passos de 0,5. */
export function battleCanonicalJson(value){
  if(value===null)return 'null';
  if(typeof value==='string'||typeof value==='boolean')return JSON.stringify(value);
  if(typeof value==='number'){
    // Custos diagonais usam incrementos exatos de 0,5; inteiros e hashes antigos não mudam.
    if(!Number.isSafeInteger(value)&&!Number.isSafeInteger(value*2))
      throw new Error('Replay exige números seguros em passos de meio ponto.');
    return JSON.stringify(value);
  }
  if(Array.isArray(value))return '['+value.map(battleCanonicalJson).join(',')+']';
  if(typeof value==='object'){
    const entries=Object.entries(value).filter(([,v])=>v!==undefined)
      .sort(([a],[b])=>a<b?-1:a>b?1:0);
    return '{'+entries.map(([k,v])=>JSON.stringify(k)+':'+battleCanonicalJson(v)).join(',')+'}';
  }
  throw new Error('Valor não serializável na batalha.');
}

/** Ficha da Casa: chaves ordenadas, só números finitos; `undefined` é recusado. */
export function houseStateJson(value){
  const normalize=v=>{
    if(v===null||typeof v==='string'||typeof v==='boolean')return v;
    if(typeof v==='number'&&Number.isFinite(v))return v;
    if(Array.isArray(v))return v.map(normalize);
    if(v&&typeof v==='object'){
      const out={};
      for(const k of Object.keys(v).sort())out[k]=normalize(v[k]);
      return out;
    }
    throw new Error('invalid_house_state_hash');
  };
  return JSON.stringify(normalize(value));
}
