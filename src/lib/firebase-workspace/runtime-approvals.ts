/* eslint-disable @typescript-eslint/no-explicit-any -- limite do Firebase Admin. */
import {createHash} from 'node:crypto';
import {runtimeApprovalEnabled} from '../../server/firebase/runtime-approval-policy.mjs';
import {ACTION_ECONOMY_FLAG,actionEconomyEnabled,PRIORITY_LIMITS_KEY,priorityLimits,isPriorityLimit} from '../../server/firebase/mail-action-priority.mjs';
import {PUBLIC_TRANSLATION_EDITS_FLAG} from '../i18n/content-translations';

/**
 * Aprovações do runtime Firebase (campaignCloudRuntime/{snapshot}), ligadas
 * pelo Narrador em Configurações (antes Contas; 20/11/2026, renomeado 4/12/2026). As chaves do apphosting.yaml só
 * abrem as rotas; cada serviço ainda exige a aprovação abaixo antes de gravar.
 * Só estes campos booleanos podem ser alterados, sempre com auditoria.
 */
export const RUNTIME_APPROVALS=[
 ['houseOpsWriteApproved','Operações da Casa (compras, unidades, vassalos, Sorte, imagens)'],
 ['houseRulesWriteApproved','Edição de regras e catálogo pelo Narrador'],
 ['recordsReadApproved','Registros operacionais: leitura'],
 ['recordsWriteApproved','Registros operacionais: gravação (textos, personagens, documentos, NPCs)'],
 ['spyReadApproved','Espionagem operacional: leitura'],
 ['spyWriteApproved','Espionagem operacional: ações dos espiões e missões'],
 ['representationReadApproved','Acessar como jogador: leitura'],
 ['representationWriteApproved','Acessar como jogador: ações'],
 ['newspaperWriteApproved','Jornal: gravação e publicação de edições'],
 ['newspaperCommissionsReadApproved','Notícias contratadas: leitura'],
 ['newspaperCommissionsWriteApproved','Notícias contratadas: pedidos e recusas'],
 ['privateMediaReadApproved','Arquivos privados: leitura de imagens'],
 ['privateMediaWriteApproved','Arquivos privados: envio de imagens'],
 ['constructionReadApproved','Obras: leitura'],
 ['constructionWriteApproved','Obras: compras e andamento'],
 ['mailWriteApproved','Missivas: envio e respostas'],
 ['privateGmContentApproved','Eventos e Aventuras do Narrador'],
 [ACTION_ECONOMY_FLAG,'Economia de ações nas Missivas: Prioridade ou Negligenciado'],
 [PUBLIC_TRANSLATION_EDITS_FLAG,'Traduções do Narrador no site público (somente as aprovadas)'],
] as const;
export type RuntimeApprovalKey=typeof RUNTIME_APPROVALS[number][0];
const KEYS=new Set<string>(RUNTIME_APPROVALS.map(([k])=>k));

export class RuntimeApprovalError extends Error{
 constructor(readonly code:string,readonly status:number){super(code);}
}

export async function readRuntimeApprovals(db:any,snapshotId:string){
 const doc=await db.collection('campaignCloudRuntime').doc(snapshotId).get();
 const v=doc.exists?doc.data():{};
 return {
  priorityLimits:priorityLimits(v),
  runtimeActive:v?.status==='active'&&v?.applicationEnabled===true,
  // A regra de ações e a publicação de traduções são interruptores puros:
  // nunca herdam o atalho de funções ligadas.
  items:RUNTIME_APPROVALS.map(([key,label])=>({key,label,approved:
   key===ACTION_ECONOMY_FLAG?actionEconomyEnabled(v)
   :key===PUBLIC_TRANSLATION_EDITS_FLAG?v?.[key]===true
   :runtimeApprovalEnabled(v,key)})),
 };
}

export async function setRuntimeApprovals(db:any,snapshotId:string,actorUid:string,changes:unknown){
 if(!changes||typeof changes!=='object'||Array.isArray(changes))
  throw new RuntimeApprovalError('invalid_approval',400);
 const entries=Object.entries(changes as Record<string,unknown>);
 if(entries.length<1||entries.length>KEYS.size||
    entries.some(([k,v])=>k===PRIORITY_LIMITS_KEY
      ?!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==2||!Object.prototype.hasOwnProperty.call(v,'1')||!Object.prototype.hasOwnProperty.call(v,'2')||!isPriorityLimit((v as Record<string,unknown>)['1'])||!isPriorityLimit((v as Record<string,unknown>)['2'])
      :!KEYS.has(k)||typeof v!=='boolean'))
  throw new RuntimeApprovalError('invalid_approval',400);
 const root=db.collection('campaignCloudRuntime').doc(snapshotId);
 const now=new Date().toISOString();
 await db.runTransaction(async(tx:any)=>{
  const doc=await tx.get(root);
  if(!doc.exists)throw new RuntimeApprovalError('runtime_not_found',409);
  const before=Object.fromEntries(entries.map(([k])=>[k,k===PRIORITY_LIMITS_KEY?priorityLimits(doc.data()):doc.data()?.[k]===true]));
  tx.update(root,Object.fromEntries(entries));
  tx.create(root.collection('runtimeApprovalAudits').doc(
   createHash('sha256').update(actorUid+':'+now+':'+JSON.stringify(entries)).digest('hex')),
   {actorUid,occurredAt:now,before,after:Object.fromEntries(entries)});
 });
 return readRuntimeApprovals(db,snapshotId);
}
