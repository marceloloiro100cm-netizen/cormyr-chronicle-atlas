import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
import {supabase} from '@/integrations/supabase/client';

export const spyDossierObjectiveSchema=z.enum(['house_resources','army','possessions']);
const snapshotSchema=z.record(z.string(),z.unknown());
export const spyFindingSchema=z.object({
 id:z.string().uuid(),objective:spyDossierObjectiveSchema,
 key:z.string(),snapshot:snapshotSchema,
 discoveredDate:z.string(),verifiedDate:z.string(),
});
export const spyDossierSchema=z.object({
 id:z.string().uuid(),ownerHouseId:z.string(),targetHouseId:z.string(),
 ownerHouseName:z.string(),targetHouseName:z.string(),
 targetRegion:z.string().nullable(),updatedAt:z.string(),
 findings:z.array(spyFindingSchema),
 history:z.array(z.object({
  id:z.string().uuid(),objective:spyDossierObjectiveSchema,
  key:z.string(),action:z.string(),dateKey:z.string(),
  oldSnapshot:snapshotSchema.nullable(),newSnapshot:snapshotSchema,
 })),
 adminHistory:z.array(z.object({
  id:z.string().uuid(),objective:spyDossierObjectiveSchema,
  key:z.string(),action:z.string(),dateKey:z.string(),reason:z.string(),
 })),
});
export type SpyDossier=z.infer<typeof spyDossierSchema>;
export const spyDossierListSchema=z.array(spyDossierSchema).max(5000);
export const spyPendingSchema=z.array(z.object({
 operationId:z.string().uuid(),objective:spyDossierObjectiveSchema,
 ownerHouseId:z.string(),targetHouseId:z.string(),
 dateKey:z.string(),capacity:z.number().int().min(3).max(7),
})).max(5000);
export const spyAdminOptionsSchema=z.array(z.object({
 objective:spyDossierObjectiveSchema,key:z.string(),name:z.string(),
})).max(10000);

type RpcResponse={data:unknown;error:{message:string}|null};
type Rpc=(name:string,args:Record<string,unknown>)=>Promise<RpcResponse>;
async function browserRead(name:string,args:Record<string,unknown>){
 const session=await supabase.auth.getSession();
 if(session.error||!session.data.session?.access_token)
  throw new Error('Sessão expirada. Entre novamente no Cormyr.');
 // SupabaseClient.rpc usa `this`; invocar um método extraído perde o receptor
 // e quebra os dossiês mesmo quando a sessão e a RPC do banco estão corretas.
 const rpc=supabase.rpc.bind(supabase) as unknown as Rpc;
 let result:RpcResponse;
 try{result=await rpc(name,args);}
 catch{throw new Error('Não foi possível acessar o dossiê. Verifique sua conexão e tente novamente.');}
 if(result.error)throw new Error('Não foi possível consultar o dossiê. Confirme o acesso e tente novamente.');
 return result.data;
}
export async function readSpyDossiersBrowser(houseId:string|null):Promise<SpyDossier[]>{
 if(houseId!==null&&(!houseId.trim()||houseId.length>100))
  throw new Error('Casa inválida para consulta de dossiês.');
 const raw=await browserRead('spy_intelligence_read',{p_house:houseId});
 const parsed=spyDossierListSchema.safeParse(raw);
 if(!parsed.success || (houseId&&parsed.data.some(d=>d.ownerHouseId!==houseId)))
  throw new Error('Resposta de inteligência incompatível com esta Casa.');
 // Defesa em profundidade: a RPC já filtra o conteúdo pela Casa; este contrato
 // impede exibir auditoria administrativa ou snapshots históricos caso uma
 // migração futura mude inadvertidamente o formato para jogadores.
 if(houseId&&parsed.data.some(d=>
  d.adminHistory.length>0||d.history.some(e=>
   e.oldSnapshot!==null||Object.keys(e.newSnapshot).length>0)))
  throw new Error('O dossiê contém dados reservados e não pode ser exibido.');
 return parsed.data;
}
export async function readSpyIntelligencePendingBrowser(){
 return spyPendingSchema.parse(await browserRead('spy_intelligence_admin_pending',{}));
}
export async function readSpyIntelligenceOptionsBrowser(dossierId:string){
 return spyAdminOptionsSchema.parse(await browserRead('spy_intelligence_admin_options',{
  p_dossier:dossierId,
 }));
}
export const retrySpyIntelligence=legacyServerFn<LegacyInput<z.ZodObject<{
    operationId: z.ZodString;
}, z.core.$strict>>,{
    status: "complete" | "waiting_catalog" | "no_success_award";
}>('retrySpyIntelligence');
export const adjustSpyIntelligence=legacyServerFn<LegacyInput<z.ZodObject<{
    dossierId: z.ZodString;
    objective: z.ZodEnum<{
        house_resources: "house_resources";
        army: "army";
        possessions: "possessions";
    }>;
    subjectKey: z.ZodString;
    action: z.ZodEnum<{
        reveal: "reveal";
        revalidate: "revalidate";
        revoke: "revoke";
    }>;
    reason: z.ZodString;
}, z.core.$strict>>,{
    status: "applied";
    knownCount: number;
}>('adjustSpyIntelligence');
