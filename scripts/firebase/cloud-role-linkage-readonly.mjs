import {HEX64 as HASH} from '../../src/server/firebase/validators.mjs';
/**
 * Cloud Shell operator audit for Auth -> private Firestore access linkage.
 * At most four bounded GETs, fixed project, no writes or public identities.
 * Prints only aggregates; never print raw Google errors, UIDs, emails,
 * snapshot hashes, house IDs, tokens or record content.
 */
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const PROJECT='cormyr';
const ROOT='https://firestore.googleapis.com/v1/projects/cormyr/databases/(default)/documents/';
const PREFIX='projects/cormyr/databases/(default)/documents/migrationDomainStage/';
const AUTH='https://identitytoolkit.googleapis.com/v1/projects/cormyr/accounts:batchGet?maxResults=1000';
const PROFILE_TYPES=['narrador','jogador','editor'];
const MASK=['userId','profile','active','admin','requirePasswordChange',
  'memberHouseIds','editHouseIds'];
const HOUSE_FIELDS=['sourceId','active','season'];
const validUid=id=>typeof id==='string'&&id.length>0&&id.length<=128&&
  !/[/\u0000-\u001f\u007f]/.test(id);
const fieldString=v=>typeof v?.stringValue==='string'?v.stringValue:null;
const fieldBool=v=>v?.booleanValue===true;
const fieldArray=v=>{
  if(!v||typeof v!=='object'||!v.arrayValue)return null;
  const values=v.arrayValue.values??[];
  if(!Array.isArray(values)||values.length>250)return null;
  const names=values.map(fieldString);
  return names.every(validUid)&&new Set(names).size===names.length?names:null;
};

export async function inspectCloudRoleLinkage({
  tokenProvider=()=>execFileSync('gcloud',['auth','print-access-token','--quiet'],
    {encoding:'utf8',timeout:10000,stdio:['ignore','pipe','ignore']}).trim(),
  fetcher=fetch,
}={}){
  const token=await tokenProvider();
  if(typeof token!=='string'||token.length<10)
    throw Error('operator_token_unavailable');
  const request=async(url,auth=false)=>{
    // No external URL can be passed to this script: only our fixed project.
    if(url!==AUTH&&!url.startsWith(ROOT))throw Error('invalid_audit_target');
    let response;
    try{
      response=await fetcher(url,{
        method:'GET',redirect:'error',credentials:'omit',cache:'no-store',
        headers:{
          Authorization:'Bearer '+token,
          ...(auth?{'X-Goog-User-Project':PROJECT}:{}),
        },
        signal:AbortSignal.timeout(20000),
      });
    }catch{return {status:null,body:null};}
    if(response.status!==200)return {status:response.status,body:null};
    try{
      const body=await response.json();
      return {status:200,body:body&&typeof body==='object'&&!Array.isArray(body)
        ?body:null};
    }catch{return {status:200,body:null};}
  };
  const metadata=await request(ROOT+'migrationDomainStage?pageSize=2'+
    '&mask.fieldPaths=status&mask.fieldPaths=private');
  const docs=Array.isArray(metadata.body?.documents)?
    metadata.body.documents:[];
  const rootDoc=docs.length===1&&!metadata.body?.nextPageToken?docs[0]:null;
  const name=rootDoc?.name;
  const snapshotId=typeof name==='string'&&name.startsWith(PREFIX)&&
    HASH.test(name.slice(PREFIX.length))&&
    fieldString(rootDoc.fields?.status)==='complete'&&
    fieldBool(rootDoc.fields?.private)
      ?name.slice(PREFIX.length):null;
  const accounts=await request(AUTH,true);
  const users=Array.isArray(accounts.body?.users)?accounts.body.users:[];
  const ids=users.map(user=>user?.localId);
  const authComplete=accounts.status===200&&!!accounts.body&&
    !accounts.body.nextPageToken&&users.length<=1000&&
    ids.every(validUid)&&new Set(ids).size===ids.length;
  const base={
    project:PROJECT,scope:'FIREBASE_ROLE_LINKAGE_READ_ONLY',
    firestoreHttpStatus:metadata.status,authHttpStatus:accounts.status,
    accessHttpStatus:null,singleVerifiedSnapshot:Boolean(snapshotId),
    authListComplete:authComplete,accessListComplete:false,
    accounts:authComplete?users.length:null,
    disabledAccounts:authComplete?users.filter(v=>v.disabled===true).length:null,
    linkedAccounts:null,unlinkedAccounts:null,unmatchedAccessDocuments:null,
    profileCounts:null,structurallyEligibleProfiles:null,
    structurallyEligibleByProfile:null,structurallyIneligibleByProfile:null,
    blockingReasonCounts:null,
    houseCatalogHttpStatus:null,houseReferenceAuditComplete:false,
    houseCatalogCount:null,activeSeason2Houses:null,
    playerHouseReferencesTotal:null,unresolvedPlayerHouseReferences:null,
    playersWithUnresolvedHouseReferences:null,
    writes:0,cloudRoleE2EVerified:false,
    releaseDecision:'NO_GO',readyForCutover:false,
  };
  if(!snapshotId||!authComplete)return base;
  const query=new URLSearchParams({pageSize:'1000'});
  for(const field of MASK)query.append('mask.fieldPaths',field);
  const access=await request(ROOT+'migrationDomainStage/'+snapshotId+
    '/access?'+query.toString());
  const accessDocs=Array.isArray(access.body?.documents)?
    access.body.documents:[];
  const accessComplete=access.status===200&&!!access.body&&
    !access.body.nextPageToken&&accessDocs.length<=1000;
  if(!accessComplete)return {
    ...base,accessHttpStatus:access.status,accessListComplete:false,
  };
  const byUid=new Map();
  let malformedDocs=0;
  for(const doc of accessDocs){
    const id=fieldString(doc?.fields?.userId);
    if(!validUid(id)||doc?.name!==PREFIX+snapshotId+'/access/'+id||
       byUid.has(id)){
      malformedDocs++;
      continue;
    }
    byUid.set(id,doc.fields);
  }
  const profiles={narrador:0,jogador:0,editor:0,other:0};
  const eligibleByProfile={narrador:0,jogador:0,editor:0,other:0};
  const ineligibleByProfile={narrador:0,jogador:0,editor:0,other:0};
  // Counts are not mutually exclusive: a single access document can fail
  // multiple independent structural checks. Never log the affected UID.
  const blockingReasonCounts={
    missingProfile:0,unrecognizedProfile:0,
    accessInactiveOrInvalid:0,passwordChangePendingOrInvalid:0,
    adminFlagMismatch:0,invalidHouseLists:0,
    editScopeOutsideMembership:0,playerWithoutHouse:0,
    editorWithHouse:0,
  };
  let linked=0,eligible=0;
  for(const uid of ids){
    const v=byUid.get(uid);
    if(!v)continue;
    linked++;
    const role=fieldString(v.profile);
    const recognized=PROFILE_TYPES.includes(role);
    const category=recognized?role:'other';
    profiles[category]++;
    const failures=[];
    if(!recognized)
      failures.push(role===null?'missingProfile':'unrecognizedProfile');
    if(v.active?.booleanValue!==true)
      failures.push('accessInactiveOrInvalid');
    if(v.requirePasswordChange?.booleanValue!==false)
      failures.push('passwordChangePendingOrInvalid');
    if(recognized){
      const adminValid=role==='narrador'
        ?v.admin?.booleanValue===true
        :v.admin?.booleanValue===false;
      if(!adminValid)failures.push('adminFlagMismatch');
    }
    const members=fieldArray(v.memberHouseIds);
    const edits=fieldArray(v.editHouseIds);
    if(!members||!edits)failures.push('invalidHouseLists');
    else {
      if(!edits.every(x=>members.includes(x)))
        failures.push('editScopeOutsideMembership');
      if(role==='jogador'&&members.length===0)
        failures.push('playerWithoutHouse');
      if(role==='editor'&&members.length!==0)
        failures.push('editorWithHouse');
    }
    if(failures.length===0){
      eligible++;
      eligibleByProfile[category]++;
    }else{
      ineligibleByProfile[category]++;
      for(const reason of failures)blockingReasonCounts[reason]++;
    }
  }
  const summary={
    ...base,accessHttpStatus:access.status,accessListComplete:true,
    linkedAccounts:linked,unlinkedAccounts:users.length-linked,
    unmatchedAccessDocuments:accessDocs.length-linked,
    malformedAccessDocuments:malformedDocs,
    profileCounts:profiles,structurallyEligibleProfiles:eligible,
    structurallyEligibleByProfile:eligibleByProfile,
    structurallyIneligibleByProfile:ineligibleByProfile,
    blockingReasonCounts,
  };
  // Resolve actual player House references against the private, same-snapshot
  // House projection. Only active season-two House IDs count as resolvable.
  // No House names, castles, crests or source IDs are emitted in the report.
  const houseQuery=new URLSearchParams({pageSize:'250'});
  for(const field of HOUSE_FIELDS)houseQuery.append('mask.fieldPaths',field);
  const houseList=await request(ROOT+'migrationDomainStage/'+snapshotId+
    '/houses?'+houseQuery.toString());
  const houseDocs=Array.isArray(houseList.body?.documents)?
    houseList.body.documents:[];
  const houseListComplete=houseList.status===200&&!!houseList.body&&
    !houseList.body.nextPageToken&&houseDocs.length<=250;
  if(!houseListComplete)return {
    ...summary,houseCatalogHttpStatus:houseList.status,
  };
  const seenHouses=new Set();
  const validActiveHouses=new Set();
  for(const doc of houseDocs){
    const id=fieldString(doc?.fields?.sourceId);
    const name=doc?.name;
    if(!validUid(id)||seenHouses.has(id)||
       typeof name!=='string'||
       !name.startsWith(PREFIX+snapshotId+'/houses/')||
       !HASH.test(name.slice((PREFIX+snapshotId+'/houses/').length))||
       typeof doc?.fields?.active?.booleanValue!=='boolean'||
       !/^(0|[1-9][0-9]*)$/.test(doc?.fields?.season?.integerValue??'')){
      return {...summary,houseCatalogHttpStatus:houseList.status};
    }
    seenHouses.add(id);
    if(fieldBool(doc.fields.active)&&doc.fields.season.integerValue==='2')
      validActiveHouses.add(id);
  }
  let referenceCount=0,unresolvedCount=0,unresolvedPlayers=0;
  for(const uid of ids){
    const v=byUid.get(uid);
    if(!v||fieldString(v.profile)!=='jogador')continue;
    const members=fieldArray(v.memberHouseIds);
    if(!members)continue; // Previously reported as invalidHouseLists.
    let missing=false;
    for(const houseId of members){
      referenceCount++;
      if(!validActiveHouses.has(houseId)){
        unresolvedCount++;
        missing=true;
      }
    }
    if(missing)unresolvedPlayers++;
  }
  return {
    ...summary,houseCatalogHttpStatus:houseList.status,
    houseReferenceAuditComplete:true,houseCatalogCount:seenHouses.size,
    activeSeason2Houses:validActiveHouses.size,
    playerHouseReferencesTotal:referenceCount,
    unresolvedPlayerHouseReferences:unresolvedCount,
    playersWithUnresolvedHouseReferences:unresolvedPlayers,
  };
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const report=await inspectCloudRoleLinkage();
    process.stdout.write(JSON.stringify(report,null,2)+'\n');
  }catch{
    process.stderr.write('Auditoria não concluída; nenhuma alteração realizada.\n');
    process.exitCode=1;
  }
}
