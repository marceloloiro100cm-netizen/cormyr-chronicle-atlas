import {firebasePilotAuth} from '@/lib/auth/firebase-pilot-session';

/** Recusas com causa conhecida: a mensagem diz o que fazer. */
const ACCOUNT_ERROR_MESSAGES:Record<string,string>={
 email_already_registered:'Este e-mail já tem login no Atlas. Procure a conta na lista (inclusive as inativas) e edite-a.',
 email_change_requires_separate_review:'O e-mail de uma conta existente não pode ser trocado por aqui.',
 initial_password_required:'Defina uma senha inicial de pelo menos 6 caracteres.',
 invalid_initial_password:'A senha deve ter pelo menos 6 caracteres.',
 invalid_password_request:'A nova senha deve ter entre 6 e 128 caracteres.',
 player_house_required:'Selecione ao menos uma Casa ativa.',
 role_transfer_requires_review:'O perfil de uma conta existente não pode ser trocado por aqui.',
 version_conflict:'Esta conta mudou desde que a lista foi carregada. Clique em Atualizar e confira antes de salvar.',
 account_scope_changed:'Esta conta mudou desde que a lista foi carregada. Clique em Atualizar e confira antes de salvar.',
 account_operation_incomplete:'A gravação não foi concluída e nada mudou no acesso. Tente de novo.',
};
type AccountAction='status'|'list'|'submit'|'completePassword'|'googleStatus'|'prepareGoogleLink'|'unlinkGoogle';
export async function firebaseAccountRequest<T>(
 action:AccountAction,input:Record<string,unknown>={},
):Promise<T>{
 const auth=firebasePilotAuth();
 const beforeUid=auth?.current()?.uid;
 const token=await auth?.getToken();
 const uid=auth?.current()?.uid;
 if(!token||!uid||(beforeUid&&beforeUid!==uid)||auth?.current()?.uid!==uid)
   throw Error('Entre novamente com sua conta.');
 const response=await fetch('/api/firebase-accounts',{
   method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({action,...input}),
 });
 if(auth?.current()?.uid!==uid)throw Error('Sessão alterada durante a operação.');
 if(!response.ok){
   let code='';
   try{const body:unknown=await response.clone().json();
     if(body&&typeof body==='object'&&'error' in body)code=String((body as {error:unknown}).error);}catch{/* sem corpo */}
   const specific=ACCOUNT_ERROR_MESSAGES[code];
   if(specific)throw Object.assign(Error(specific),{code});
   const message=response.status===401?'Sessão expirada. Entre novamente.':
    response.status===403?'Esta operação exige autorização válida do Narrador.':
    response.status===404?'A conta não está disponível para esta operação.':
    response.status===409?'Outra atualização alterou esta conta. Recarregue os dados e confira antes de salvar.':
    response.status===400?'Confira os dados e as permissões selecionadas.':
    'Gestão de contas ainda não está liberada ou está indisponível.';
   throw Error(message);
 }
 const raw:unknown=await response.json();
 if(!raw||typeof raw!=='object'||!('result' in raw))
   throw Error('Resposta de contas inválida.');
 return (raw as {result:T}).result;
}
