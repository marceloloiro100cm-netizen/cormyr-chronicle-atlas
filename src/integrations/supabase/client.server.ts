import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from './types';

/** Servidor Supabase removido: as funções antigas que ainda o citam falham na hora. */
export const supabaseAdmin=new Proxy({} as SupabaseClient<Database>,{
  get(){throw new Error('legacy_backend_removed');},
});
