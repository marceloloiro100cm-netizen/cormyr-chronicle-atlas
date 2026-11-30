export function startMission(input:any):any;
export function cancelMission(input:any):any;
export function previewMission(input:any):any;
export function advanceMissions(input:any):any;
export function reconcileSolarInvestigation(input:any):{changes:any[];status:string};
export function auditSpyMissionSchedules(input:any):Array<{operationId:string;code:string}>;
export function resolveMission(input:any):any;

export const LINKS: Array<[string,string,string]>;
export function normalizeRegion(input:any):string;
