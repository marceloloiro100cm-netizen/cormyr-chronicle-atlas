import {useMemo} from 'react';
import {useQuery} from '@tanstack/react-query';
import {getNewspaperEditions,getNewspaperReceipts,getNewspaperCommissions} from '@/lib/newspaper/data';
import {newspaperIsUnread} from '@/lib/newspaper/model';

export function useUnreadNewspaperCount(userId:string,enabled=true){
 const editions=useQuery({queryKey:['campaign-newspapers',userId],
  queryFn:getNewspaperEditions,enabled,refetchInterval:30_000});
 const receipts=useQuery({queryKey:['campaign-newspaper-reads',userId],
  queryFn:getNewspaperReceipts,enabled,refetchInterval:30_000});
 const count=useMemo(()=>{
  if(!editions.data||!receipts.data)return 0;
  const mine=new Map(receipts.data.filter(r=>r.user_id===userId).map(r=>[r.newspaper_id,r]));
  return editions.data.filter(e=>newspaperIsUnread(e,mine.get(e.id))).length;
 },[editions.data,receipts.data,userId]);
 return {count,editions,receipts};
}

/** Respostas (publicação ou recusa) que a Casa ainda não viu: alimenta o aviso na aba Jornal. */
export function useUnseenCommissionAnswers(userId:string,enabled=true){
 const query=useQuery({queryKey:['campaign-newspaper-commissions',userId],
  queryFn:getNewspaperCommissions,enabled,refetchInterval:30_000});
 return (query.data??[]).filter(c=>c.state!=='pending'&&!c.seen_at).length;
}
