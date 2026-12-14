import type {PendingImage} from '@/components/campaign-content';
import type {PendingMedia} from '@/components/campaign-av';

/**
 * Transient, browser-only draft. Never persists to localStorage/sessionStorage,
 * GitHub, or the server. DB drafts use the existing guarded mail RPC.
 */
export type MailComposerDraft={
  campaignDate:string;
  subject:string;
  content:string;
  targets:string[];
  links:{origin:string;court:string;unit:string;role:string};
  week:string;
  signedBy:string;
  images:PendingImage[];
};
const drafts=new Map<string,MailComposerDraft>();
// Raw files stay in memory, never persistent storage. Keep them when changing
// conversation or opening another tab inside the authenticated workspace.
const attachments=new Map<string,{images:PendingImage[];media:PendingMedia[]}>();
export const readMailAttachments=(key:string)=>attachments.get(key)??{images:[],media:[]};
export function writeMailAttachments(key:string,patch:Partial<{images:PendingImage[];media:PendingMedia[]}>){
 const next={...readMailAttachments(key),...patch};
 if(next.images.length||next.media.length)attachments.set(key,next);else attachments.delete(key);
}
export const discardMailAttachments=(key:string)=>attachments.delete(key);
export const readMailComposerDraft=(scope:string)=>drafts.get(scope);
export const writeMailComposerDraft=(scope:string,draft:MailComposerDraft)=>{
  drafts.set(scope,draft);
};
export const discardMailComposerDraft=(scope:string)=>{
  drafts.delete(scope);
};
/** Must run when Supabase session changes, before private routes remount. */
export function clearMailComposerDrafts():void{
  drafts.clear();attachments.clear();
}
export function hasUnsavedMailComposerDraft(scope:string):boolean{
  const draft=drafts.get(scope);
  const a=readMailAttachments(scope);
  return Boolean(draft&&(draft.content||draft.subject||draft.images.length)||a.images.length||a.media.length);
}
