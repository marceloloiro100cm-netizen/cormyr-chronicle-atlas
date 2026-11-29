/**
 * A reply keeps its request id across a reload or an ambiguous network error.
 * Replaying the same id is deduplicated by the Firebase transaction.
 * Keys are scoped to the authenticated UID and conversation by the caller.
 */
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const suffix=':request-key';
export function replyMutationKey(draftKey:string):string {
  try {
    const stored=localStorage.getItem(draftKey+suffix);
    if(stored&&UUID.test(stored))return stored;
  } catch {/* private browsing or SSR */}
  const key=crypto.randomUUID();
  try {localStorage.setItem(draftKey+suffix,key);} catch {/* memory-only */}
  return key;
}
export function clearReplyMutationKey(draftKey:string):void {
  try {localStorage.removeItem(draftKey+suffix);} catch {/* memory-only */}
}

/** Keep already uploaded private image tokens if the reply HTTP call fails.
 * Never persist the image bytes or an authentication token in localStorage. */
const uploadedKey=(draftKey:string)=>draftKey+':uploaded-content';
export function rememberUploadedReply(draftKey:string,plain:string,rich:string):void {
  if(!rich.startsWith(plain)||rich===plain)return;
  try {localStorage.setItem(uploadedKey(draftKey),JSON.stringify({plain,rich}));}catch {/* memory-only */}
}
export function recoveredUploadedReply(draftKey:string,plain:string):string|null {
  try {
    const value=localStorage.getItem(uploadedKey(draftKey));
    if(!value)return null;
    const parsed:unknown=JSON.parse(value);
    if(!parsed||typeof parsed!=='object')return null;
    const entry=parsed as Record<string,unknown>;
    return entry['plain']===plain&&typeof entry['rich']==='string'&&
      entry['rich'].startsWith(plain)&&entry['rich'].length>plain.length?
      entry['rich']:null;
  }catch{return null;}
}
export function clearUploadedReply(draftKey:string):void {
  try {localStorage.removeItem(uploadedKey(draftKey));}catch {/* memory-only */}
}
