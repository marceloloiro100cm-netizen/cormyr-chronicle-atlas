import {createMiddleware} from '@tanstack/react-start';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from './types';

type LegacyContext={supabase:SupabaseClient<Database>;userId:string;claims:Record<string,unknown>&{sub:string}};
const removed=():LegacyContext=>{throw new Error('legacy_backend_removed');};

/** O Supabase foi removido: toda server function antiga é recusada antes de executar. */
export const requireSupabaseAuth=createMiddleware({type:'function'}).server(
  async({next})=>next({context:removed()}),
);
