/**
 * Type declarations for the private Firebase Teia de Relações service.
 * Implementation lives in cloud-relations-service.mjs.
 */
export class CloudRelationsError extends Error{
  constructor(code:string,status?:number);
  readonly code:string;
  readonly status:number;
}
export type RelationsAction=
  'overview'|'createEntity'|'updateEntity'|'archiveEntity'|
  'setAttitude'|'createTie'|'transitionTie'|'createObligation'|'transitionObligation';
export type FirebaseRelationsService={
  execute(token:string,input:Record<string,unknown>):
    Promise<Record<string,unknown>>;
};
export function createFirebaseCloudRelations(options:{
  db:import('firebase-admin/firestore').Firestore;
  auth:import('firebase-admin/auth').Auth;
  snapshotId:string;
  projectId:string;
  enabled?:boolean;
  env?:NodeJS.ProcessEnv;
  clock?:()=>string;
}):FirebaseRelationsService;
