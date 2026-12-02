import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from './types';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';

/**
 * O Supabase foi desligado. As telas da segunda temporada continuam falando
 * com esta interface, que agora é servida só pelo cliente Firebase
 * (src/lib/firebase-workspace). Sem ele, qualquer acesso falha de forma clara.
 */
export const LEGACY_BACKEND_REMOVED='O Supabase foi removido; esta área usa o Firebase.' as const;

export const supabase=new Proxy({} as SupabaseClient<Database>,{
  get(_,prop){
    const client=firebaseWorkspaceClient();
    if(!client)throw new Error(LEGACY_BACKEND_REMOVED);
    return Reflect.get(client,prop,client);
  },
});
