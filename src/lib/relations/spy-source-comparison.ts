/**
 * Narrator-only, read-only comparison of two already authorized spy projections.
 * The import is a historical snapshot; the operational overlay may be newer.
 * IDs are authoritative; never use names, positions, or status to match records.
 */
export type SpyOperationalSignal={
  id:string;role:'origin'|'target';ownerHouseId:string;targetHouseId:string;
  missionKind:string;status:string;
};
export type SpyImportedSignal={
  id:string;role:'origin'|'target';ownerHouseId:string;targetHouseId:string;
  missionKind:string;statusAtImport:string;
};
export type SpySignalComparison={
  matched:{id:string;statusAtImport:string;operationalStatus:string;changed:boolean}[];
  archivedOnly:number;operationalOnly:number;
  changedCount:number;unchangedCount:number;
  totalHistorical:number;totalOperational:number;
};

export function compareSpySignalSources({
  operational,archive,
}:{
  operational:readonly SpyOperationalSignal[];
  archive:readonly SpyImportedSignal[];
}):SpySignalComparison{
  const validId=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
  const valid=(x:SpyOperationalSignal|SpyImportedSignal)=>
    x&&validId(x.id)&&validId(x.ownerHouseId)&&validId(x.targetHouseId)&&
    validId(x.missionKind)&&['origin','target'].includes(x.role);
  if(!Array.isArray(operational)||!Array.isArray(archive)||
    operational.some(x=>!valid(x)||!validId(x.status))||
    archive.some(x=>!valid(x)||!validId(x.statusAtImport)))
    throw Error('spy_source_comparison_invalid');

  const archiveMap=new Map(archive.map(x=>[x.id,x]));
  const liveMap=new Map(operational.map(x=>[x.id,x]));
  if(archiveMap.size!==archive.length||liveMap.size!==operational.length)
    throw Error('spy_source_duplicate');

  const matched:SpySignalComparison['matched']=[];
  let archivedOnly=0;
  for(const historical of archive){
    const live=liveMap.get(historical.id);
    if(!live){archivedOnly++;continue;}
    if(live.ownerHouseId!==historical.ownerHouseId||
      live.targetHouseId!==historical.targetHouseId||
      live.missionKind!==historical.missionKind||live.role!==historical.role)
      throw Error('spy_source_identity_conflict');
    matched.push({id:historical.id,statusAtImport:historical.statusAtImport,
      operationalStatus:live.status,changed:historical.statusAtImport!==live.status});
  }
  const operationalOnly=operational.filter(x=>!archiveMap.has(x.id)).length;
  matched.sort((a,b)=>a.id.localeCompare(b.id));
  return {
    matched,archivedOnly,operationalOnly,
    changedCount:matched.filter(x=>x.changed).length,
    unchangedCount:matched.filter(x=>!x.changed).length,
    totalHistorical:archive.length,totalOperational:operational.length,
  };
}
