import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';

export type PublicHouse={id:string;name:string;region:string;crest?:string|null;
  extinct?:boolean};
export type DiplomaticBulletin={
  id:string;sourceHouseId:string;targetHouseId:string|null;
  type:string;title:string;summary:string;publishedAt:string;
};
export type DiplomaticProposal={
  id:string;houseId:string;targetHouseId:string;
  type:string;title:string;message:string;
  status:'pending'|'acknowledged'|'declined';version:number;
  createdAt:string;reply:string|null;
  reviewedAt?:string|null;reviewedCampaignDate?:string|null;
};
export type AudienceOverview={
  audience:'jogador'|'editor'|'narrador';campaignDate:string;calendarVersion:number;
  houses:PublicHouse[];notices:DiplomaticBulletin[];
  pagination:{notices:{hasMore:boolean;nextCursor:string|null};
    proposals:{hasMore:boolean;nextCursor:string|null}};
  editableHouseIds:string[];
  proposals:DiplomaticProposal[];
};
export type BulletinPage={
  rows:DiplomaticBulletin[];hasMore:boolean;nextCursor:string|null;
};
export async function relationsRequest<T>(payload:Record<string,unknown>):Promise<T>{
  const session=firebasePilotAuth();
  const uid=session?.current()?.uid;
  if(!session||!uid)throw Error('Sessão Firebase indisponível.');
  const token=await session.getToken();
  if(!token||session.current()?.uid!==uid)throw Error('A sessão mudou. Entre novamente.');
  const response=await fetch('/api/firebase-cloud-relations',{
    method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
    headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
    body:JSON.stringify(payload),
  });
  if(session.current()?.uid!==uid)throw Error('A sessão mudou durante a consulta.');
  if(response.status===401||response.status===403)
    throw Error('Esta conta não possui permissão para esta operação.');
  if(response.status===503)throw Error('Teia compartilhada indisponível. Tente novamente mais tarde.');
  if(response.status===409)throw Error('O registro foi alterado. Atualize e confira a versão.');
  if(!response.ok)throw Error('Não foi possível concluir a operação. Confira os dados.');
  const value:unknown=await response.json();
  if(!value||typeof value!=='object'||!('result' in value))
    throw Error('Resposta inválida do serviço.');
  return (value as {result:T}).result;
}
