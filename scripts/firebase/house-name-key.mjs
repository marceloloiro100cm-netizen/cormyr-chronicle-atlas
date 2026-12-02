/**
 * Regra única para comparar e identificar nomes de Casa.
 * Sem acento, minúsculas, sem o prefixo "Casa ". Usada pelo app, pelo
 * gerador do catálogo e pelo CLI, para que um nome bata igual em todo lugar.
 */
const base=name=>String(name??'').trim().normalize('NFD').replace(/[̀-ͯ]/g,'')
  .toLowerCase().replace(/^casa\s+/,'');
/** Chave de comparação: só letras e números ("Von der Harten" → "vonderharten"). */
export const houseNameKey=name=>base(name).replace(/[^a-z0-9]/g,'');
/** Identificador legível ("Von der Harten" → "von-der-harten"), até 60 caracteres. */
export const houseSlug=name=>base(name).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
