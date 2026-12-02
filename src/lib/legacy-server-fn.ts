import type {z} from 'zod';

/**
 * Chave de uma função da segunda temporada cujo servidor Supabase foi removido.
 *
 * As telas continuam chamando a função pelo mesmo nome e com os mesmos tipos.
 * Na área Firebase, `useServerFn` (src/lib/visual-preview/server-fn.ts) troca a
 * chamada pelo handler registrado em src/lib/firebase-workspace/activate.ts.
 * Sem handler, a chamada é recusada: nada chega a um backend desativado.
 */
export const LEGACY_FN_UNAVAILABLE='Esta operação não está disponível no Firebase.' as const;

/** Entrada `{data}` igual à do createServerFn original. */
export type LegacyInput<V>=
  V extends z.ZodType?{data:z.input<V>}:
  V extends (input:infer D)=>unknown?{data:D}:
  undefined;

export type LegacyServerFn<I,O>=
  undefined extends I?(input?:I)=>Promise<O>:(input:I)=>Promise<O>;

export function legacyServerFn<I,O>(name:string):LegacyServerFn<I,O>{
  const fn=()=>Promise.reject(new Error(LEGACY_FN_UNAVAILABLE));
  Object.defineProperty(fn,'name',{value:name});
  return fn as unknown as LegacyServerFn<I,O>;
}
