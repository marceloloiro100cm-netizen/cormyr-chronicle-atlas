import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
/** Confirma o armazenamento no servidor, sem expor segredos, antes da UI de salvamento.
 * Falha segura quando o projeto não possui a chave técnica, banco ou papel ativo.
 */
export const checkBattlePersistence=legacyServerFn<LegacyInput<undefined>,{
    available: true;
}>('checkBattlePersistence');
/** Os tipos do banco ainda não estão no cliente gerado: acesso tipado mínimo sem alterar tabelas existentes. */
export const listSavedBattles=legacyServerFn<LegacyInput<undefined>,{
    id: string;
    name: string;
    status: string;
    state_version: number;
    updated_at: string;
    rules_version: string;
}[]>('listSavedBattles');
export const readSavedBattle=legacyServerFn<LegacyInput<z.ZodObject<{
    sessionId: z.ZodString;
}, z.core.$strict>>,{
    replayJson: string;
    stateVersion: number;
}>('readSavedBattle');
export const saveBattleReplay=legacyServerFn<LegacyInput<z.ZodObject<{
    replayJson: z.ZodString;
}, z.core.$strict>>,{
    sessionId: string;
    stateVersion: number;
}>('saveBattleReplay');
