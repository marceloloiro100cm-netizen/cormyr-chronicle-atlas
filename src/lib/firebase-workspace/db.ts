import type {SupabaseClient} from '@supabase/supabase-js';
import type {Database} from './schema';
import {firebaseWorkspaceClient} from './state';

/**
 * Typed entry point to the campaign workspace database (Firestore).
 *
 * The Firebase workspace client (./client.ts) implements the same query
 * interface the season-two screens were written against (from/select/rpc),
 * so the type still comes from @supabase/supabase-js (types only, no runtime
 * code). The Supabase backend itself was retired on 2/12/2026.
 */
export type WorkspaceDb = SupabaseClient<Database>;
/** Same interface without table typing, for modules that query ad-hoc tables. */
export type LooseWorkspaceDb = SupabaseClient;

export const WORKSPACE_CLIENT_MISSING='The Firebase workspace client is not ready yet.' as const;

export const workspaceDb=new Proxy({} as WorkspaceDb,{
  get(_,prop){
    const client=firebaseWorkspaceClient();
    if(!client)throw new Error(WORKSPACE_CLIENT_MISSING);
    return Reflect.get(client,prop,client);
  },
});
