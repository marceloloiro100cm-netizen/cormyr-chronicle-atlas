import { workspaceDb } from '@/lib/firebase-workspace/db';
import type {LooseWorkspaceDb} from '@/lib/firebase-workspace/db';
import {loadCampaignAccessScope,assertUnchangedAccessScope} from '@/lib/auth/campaign-access-scope';
import {firebaseWorkspaceClient} from '@/lib/firebase-workspace/state';

async function allRows<T>(query:(from:number,to:number)=>PromiseLike<{data:T[]|null;error:unknown}>):Promise<T[]>{
 const rows:T[]=[];
 for(let from=0;;from+=500){const r=await query(from,from+499);if(r.error)throw r.error;rows.push(...(r.data??[]));if(!r.data||r.data.length<500)return rows;}
}

/**
 * Firebase: identidade, escopo e todas as tabelas do Conselho são pedidos
 * ao mesmo tempo e viajam num único lote; o servidor confere o token e o
 * escopo no início e no fim do lote, então não há nova verificação aqui.
 */
/**
 * The protected Council opens with identity, Houses, memberships and records.
 * A slow or unavailable historical mailbox is not allowed to block all other
 * modules. Its separate query still checks Firebase permissions on the server.
 */
async function loadPanelFirebase(){
  const db=workspaceDb as unknown as LooseWorkspaceDb;
  const [auth,before,role,[houses,players,members,records,catalog],editorialRoles]=await Promise.all([
   workspaceDb.auth.getUser(),loadCampaignAccessScope(),workspaceDb.rpc('is_campaign_admin'),
   Promise.all([
    workspaceDb.from('campaign_houses').select('*').order('name'),
    workspaceDb.from('campaign_players').select('*').order('name'),
    workspaceDb.from('house_memberships').select('*'),
    workspaceDb.from('campaign_records').select('*').order('updated_at',{ascending:false}),
    workspaceDb.from('house_catalog').select('id,name').order('name'),
   ]),
   db.from('campaign_access_profiles').select('user_id').eq('profile','editor'),
  ]);
  const user=auth.data.user;
  if(auth.error||!user)throw new Error('Sessão expirada.');
  if(before.userId!==user.id)throw new Error('Identidade alterada durante consulta.');
  if(role.error)throw role.error;
  const admin=role.data;
  if(Boolean(admin)!==before.admin)throw new Error('Permissões alteradas. Recarregue o acervo.');
  for(const result of [houses,players,members,records,catalog])if(result.error)throw result.error;
  if(editorialRoles.error)throw new Error('Perfis editoriais indisponíveis.');
  const editors=new Set((editorialRoles.data??[]).map(row=>String(row.user_id)));
  return {user,catalog:catalog.data??[],admin:Boolean(admin),
    houses:houses.data??[],players:(players.data??[]).filter(p=>!p.user_id||!editors.has(p.user_id)),
    members:members.data??[],records:records.data??[],
    letters:[],receipts:[],replies:[],rounds:[]};
}

/** Load only the mail index (never bodies); a failure is shown in Missivas. */
export async function loadFirebasePanelMail(){
  if(!firebaseWorkspaceClient())throw new Error('Sessão do Conselho indisponível.');
  const db=workspaceDb as unknown as LooseWorkspaceDb;
  const [letters,receipts,replyRows,rounds]=await Promise.all([
    allRows<Omit<Panel['letters'][number],'content'>&{source?:string}>((from,to)=>db.from('campaign_letters').select('id,source,sender_user_id,sender_player_id,sender_name,recipient_house_id,recipient_player_id,subject,created_at,sync_state,last_synced_at,letter_number,letter_kind,publication_state,delivery_week,creation_week,conversation_id,deleted_at,delivered_at,version,batch_key,origin_house_id,court_member_id,court_assignment,military_unit_id,house_sheet_version,campaign_date').order('id').range(from,to)),
    allRows((from,to)=>workspaceDb.from('letter_receipts').select('*').order('letter_id').order('user_id').range(from,to)),
    allRows((from,to)=>workspaceDb.from('letter_replies').select('id,letter_id,author_user_id,author_player_id,author_name,house_id,recipient_user_id,created_at,delivered_at,publication_state,delivery_week,creation_week,reply_to_id,sync_state,campaign_date,version,updated_at,deleted_at').order('id').range(from,to)),
    workspaceDb.from('letter_rounds').select('*'),
  ]);
  if(rounds.error)throw rounds.error;
  return {letters:letters.map(l=>({...l,content:''})),receipts,
    replies:replyRows.map(r=>({...r,content:''})),rounds:rounds.data??[]};
}

export async function loadPanel(){
  if(firebaseWorkspaceClient())return loadPanelFirebase();
  const {data:{user},error:authError}=await workspaceDb.auth.getUser();if(authError||!user)throw new Error('Sessão expirada.');
  const before=await loadCampaignAccessScope();
  if(before.userId!==user.id)throw new Error('Identidade alterada durante consulta.');
  const {data:admin,error:roleError}=await workspaceDb.rpc('is_campaign_admin');if(roleError)throw roleError;
  if(Boolean(admin)!==before.admin)throw new Error('Permissões alteradas. Recarregue o acervo.');
  const [houses,players,members,records,letters,receipts,catalog]=await Promise.all([
    workspaceDb.from('campaign_houses').select('*').order('name'),workspaceDb.from('campaign_players').select('*').order('name'),workspaceDb.from('house_memberships').select('*'),workspaceDb.from('campaign_records').select('*').order('updated_at',{ascending:false}),allRows((from,to)=>workspaceDb.from('campaign_letters').select('id,sender_user_id,sender_player_id,sender_name,recipient_house_id,recipient_player_id,subject,created_at,sync_state,last_synced_at,letter_number,letter_kind,publication_state,delivery_week,creation_week,conversation_id,deleted_at,delivered_at,version,batch_key,origin_house_id,court_member_id,court_assignment,military_unit_id,house_sheet_version,campaign_date').order('id').range(from,to)).then(rows=>({data:rows.map(l=>({...l,content:''})),error:null})),allRows((from,to)=>workspaceDb.from('letter_receipts').select('*').order('letter_id').order('user_id').range(from,to)).then(data=>({data,error:null})),workspaceDb.from('house_catalog').select('id,name').order('name')]);
  for(const result of [houses,players,members,records,letters,receipts,catalog])if(result.error)throw result.error;
  const replyRows=await allRows((from,to)=>workspaceDb.from('letter_replies').select('id,letter_id,author_user_id,author_player_id,author_name,house_id,recipient_user_id,created_at,delivered_at,publication_state,delivery_week,creation_week,reply_to_id,sync_state,campaign_date,version,updated_at,deleted_at').order('id').range(from,to));
 const replies={data:replyRows.map(r=>({...r,content:''}))};
  const rounds=await workspaceDb.from('letter_rounds').select('*');if(rounds.error)throw rounds.error;
  const editorialRoles=await (workspaceDb as unknown as LooseWorkspaceDb).from('campaign_access_profiles')
   .select('user_id').eq('profile','editor');
  if(editorialRoles.error)throw new Error('Perfis editoriais indisponíveis.');
  const editors=new Set((editorialRoles.data??[]).map(row=>String(row.user_id)));
  // Results may arrive after membership revocation or an auth switch. Never
  // publish mixed-authority rows to React Query without a fresh scope check.
  const after=await loadCampaignAccessScope();
  assertUnchangedAccessScope(before,after);
  return {user,catalog:catalog.data??[],admin:Boolean(admin),houses:houses.data??[],players:(players.data??[]).filter(p=>!p.user_id||!editors.has(p.user_id)),members:members.data??[],records:records.data??[],letters:letters.data??[],receipts:receipts.data??[],replies:replies.data??[],rounds:rounds.data??[]};
}

export type Panel=Awaited<ReturnType<typeof loadPanel>>;
