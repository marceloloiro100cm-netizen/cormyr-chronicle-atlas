import {firebaseWorkspaceClient,workspaceFunction} from '@/lib/firebase-workspace/state';
import {useServerFn as useStartServerFn} from '@tanstack/react-start';

/* eslint-disable @typescript-eslint/no-explicit-any -- mesma assinatura genérica de useServerFn. */
type AnyServerFn=(...deps:Array<any>)=>Promise<any>;

/**
 * Substituto de useServerFn para os componentes da segunda temporada.
 * Na área Firebase, cada função antiga é atendida pelo handler Firebase
 * registrado para ela; sem handler, a operação é recusada com aviso claro.
 */
export function useServerFn<T extends AnyServerFn>(serverFn:T):(...args:Parameters<T>)=>ReturnType<T>{
  const real=useStartServerFn(serverFn);
  if(!firebaseWorkspaceClient())return real as unknown as (...args:Parameters<T>)=>ReturnType<T>;
  return ((...args:Parameters<T>)=>{
    const handler=workspaceFunction(serverFn);
    return handler?handler(args[0]):Promise.reject(new Error('Esta operação ainda não está disponível no Firebase.'));
  }) as unknown as (...args:Parameters<T>)=>ReturnType<T>;
}
/* eslint-enable @typescript-eslint/no-explicit-any */
