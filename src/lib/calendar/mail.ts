import {workspaceDb} from '@/lib/firebase-workspace/db';
import type {Json} from '@/lib/firebase-workspace/schema';
export function datedMail(action:string,args:Json,date:string){
 return workspaceDb.rpc('dated_mail_action',{p_action:action,p_args:args,p_date:date});
}
