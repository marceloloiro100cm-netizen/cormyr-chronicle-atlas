import type { Database } from '@/lib/firebase-workspace/schema';
import {CAMPAIGN_LOCALE_TAG} from '@/lib/i18n/format';

export type RecordRow = Database['public']['Tables']['campaign_records']['Row'];
export const date=(value:string)=>new Date(value).toLocaleString(CAMPAIGN_LOCALE_TAG);
export const syncLabel=(state:string)=>({pending:'Salvo no site · pasta pendente',synced:'Sincronizado',error:'Erro de sincronização',conflict:'Conflito de versões'}[state]??state);
