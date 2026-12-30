/* Som: só depois do primeiro gesto; falha sempre em silêncio. */
(function () {
  'use strict';
  const cache = {}, vol = { musica: 0.45, efeitos: 0.7 }; let liberado = false, musica = null, quer = null, ambQuer = null;
  const cria = n => { const a = new Audio(); a.src = `assets/audio/${n}.mp3`; a.preload = 'auto'; return a; };
  function tocar(n, v, taxa) {
    if (!liberado || !vol.efeitos || !n) return;
    try { const base = cache[n] || (cache[n] = cria(n)), a = base.paused ? base : base.cloneNode(); a.volume = Math.min(1, vol.efeitos * (v || 1)); a.playbackRate = taxa || 1; a.currentTime = 0; const p = a.play(); if (p) p.catch(() => {}); } catch (e) { /* sem som */ }
  }
  function tema(n) { // música em laço, com passagem suave
    quer = n; if (!liberado) return; if (musica && musica.nome === n) return; const velha = musica; musica = null;
    if (velha) { let v = velha.a.volume; const t = setInterval(() => { v -= 0.05; if (v <= 0) { clearInterval(t); velha.a.pause(); } else velha.a.volume = v; }, 60); }
    if (!n) return;
    try { const a = cria(n); a.loop = true; a.volume = vol.musica; musica = { nome: n, a }; const p = a.play(); if (p) p.catch(() => {}); } catch (e) { musica = null; }
  }
  let som = null; function ambiente(n, v) { // fundo sonoro discreto, em laço
    ambQuer = n ? [n, v] : null; if (som && (!n || som.nome !== n)) { som.a.pause(); som = null; } if (!n || !liberado || som) return;
    try { const a = cria(n); a.loop = true; a.volume = Math.min(1, vol.efeitos * v); som = { nome: n, a, v }; const p = a.play(); if (p) p.catch(() => {}); } catch (e) { som = null; }
  }
  function volume(tipo, v) { if (tipo === 'efeitos' && som) som.a.volume = Math.min(1, v * som.v); vol[tipo] = v; if (tipo === 'musica' && musica) musica.a.volume = v; }
  function liberar() { if (liberado) return; liberado = true; if (quer) { const q = quer; quer = null; tema(q); } if (ambQuer) ambiente(...ambQuer); }
  addEventListener('pointerdown', liberar, { capture: true }); addEventListener('keydown', liberar, { capture: true });
  document.addEventListener('visibilitychange', () => { if (musica) { if (document.hidden) { musica.a.pause(); if (som) som.a.pause(); } else [musica, som].forEach(q => { if (q) { const p = q.a.play(); if (p) p.catch(() => {}); } }); } });
  window.SOM = { tocar, tema, ambiente, volume, vol };
})();
