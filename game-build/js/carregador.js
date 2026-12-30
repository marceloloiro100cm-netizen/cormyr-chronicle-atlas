/* Traz do disco só o que a escolha pede: os manifestos no começo, e os arquivos de uma campanha quando ela é escolhida.
   Usa etiquetas <script>, que funcionam também por file:// (fetch não funciona). */
(function () {
  'use strict';
  const CP = window.CAMPANHAS, vindo = {};
  const script = src => new Promise((ok, ruim) => { const s = document.createElement('script'); s.src = src; s.async = false; s.onload = () => ok(); s.onerror = () => { s.remove(); ruim(new Error(`Arquivo não encontrado: ${src}`)); }; document.head.append(s); });
  /* Lê os manifestos de campanhas/indice.js, um por vez. Uma pasta quebrada não derruba as outras */
  async function manifestos(pastas) {
    for (const p of pastas || CP.indice) { CP.lendo = p; try { await script(p + '/manifesto.js'); } catch (e) { console.warn(e.message); } finally { CP.lendo = null; } }
    for (const m of CP.lista()) if (m.conta && window.CONQUISTAS) await script(m.pasta + '/' + m.conta).catch(e => console.warn(e.message)); // conquistas da campanha: a conta precisa delas já no título
    return CP.lista();
  }
  /* Traz os arquivos do pacote, na ordem da precedência, e faz dele a campanha da vez */
  function trazer(id) {
    const M = CP.manifestoDe(id); if (!M) return Promise.reject(new Error(`Campanha desconhecida: ${id}`)); if (M.situacao !== 'disponivel') return Promise.reject(new Error(`${M.nome} ainda não está pronta.`));
    if (!vindo[id]) vindo[id] = (async () => { if (!CP.carregada(id)) for (const a of M.arquivos) await script(M.pasta + '/' + a); })().catch(e => { delete vindo[id]; CP.esquecer(id); throw e; });
    return vindo[id];
  }
  const carregar = id => trazer(id).then(() => JOGOS.usar(id)); // trazer: só lê os arquivos; carregar: também faz dela a campanha da vez
  window.CARREGADOR = { script, manifestos, trazer, carregar };
})();
