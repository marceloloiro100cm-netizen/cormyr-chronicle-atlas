/**
 * Pure authorization of Storage objects, ported from the storage.objects RLS
 * policies (0010, 0017 to 0021, 0058/0059, 0111, 0117, 0118, 0120). Default
 * deny: a bucket or operation without a policy is refused, as in the SQL.
 *
 * `actor` is null for an anonymous caller, otherwise
 *   {role:'narrador'|'jogador', uid, playerId, memberHouseIds:Set, editHouseIds:Set}
 * (an active account, as the access scope guarantees). Rules that depend on
 * other domains read `facts`, resolved by the caller from those domains:
 *   referencedByReadableContent  delivered, readable letter/reply or readable record embeds the path
 *   crestHouseId                 house whose sheet identity.crestPath equals the path
 *   publicGalleryImage           a reviewed house_catalog gallery lists the path
 *   canEditNewspaper             narrator or the newspaper editor identity
 *   newspaperAssetReadable       can_read_campaign_newspaper_asset(path)
 *   newspaperAssetUploadAllowed  the upload predicate of newspaper_asset_upload
 * No I/O.
 */
export class StorageAccessError extends Error {
  constructor(code,message){super(message);this.name='StorageAccessError';this.code=code;}
}
const IMAGE_NAME=/^[0-9a-f-]{36}\.(png|jpg|webp)$/;
const COMMISSION_NAME=/^[A-Za-z0-9_-]+\/[0-9a-f-]{36}\.(png|jpg|webp)$/;
const isNarrator=a=>!!a&&a.role==='narrador';
const folder0=name=>name.includes('/')?name.split('/')[0]:null;
const member=(a,h)=>!!a&&a.role==='jogador'&&a.memberHouseIds.has(h);
const editor=(a,h)=>!!a&&a.role==='jogador'&&a.editHouseIds.has(h);

function validName(name){
  return typeof name==='string'&&name.length>0&&name.length<=1024&&!name.startsWith('/')&&!name.includes('..')&&
    !name.includes('\\')&&!name.includes('\u0000')&&!name.split('/').some(p=>p==='');
}
