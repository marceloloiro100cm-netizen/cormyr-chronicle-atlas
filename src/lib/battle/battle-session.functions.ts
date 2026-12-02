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
/** Uma ação por chamada; servidor reexecuta reducer e transação faz CAS/idempotência. */
export const applySavedBattleCommand=legacyServerFn<LegacyInput<z.ZodObject<{
    sessionId: z.ZodString;
    commandId: z.ZodString;
    expectedVersion: z.ZodNumber;
    command: z.ZodDiscriminatedUnion<[z.ZodObject<{
        type: z.ZodLiteral<"MOVE">;
        unitId: z.ZodString;
        to: z.ZodObject<{
            q: z.ZodNumber;
            r: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"ATTACK">;
        unitId: z.ZodString;
        targetId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"DEFEND">;
        unitId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"WAIT">;
        unitId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"END_ACTIVATION">;
        unitId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"MANUAL_FINISH">;
        reason: z.ZodString;
        winnerSide: z.ZodUnion<readonly [z.ZodLiteral<"attacker">, z.ZodLiteral<"defender">, z.ZodNull]>;
    }, z.core.$strict>], "type">;
}, z.core.$strict>>,{
    duplicate: true;
    receipt: any;
    stateVersion: number;
} | {
    duplicate: false;
    receipt: {
        actionSeq: number;
        commandId: string;
        command: {
            type: "MOVE";
            unitId: string;
            to: {
                q: number;
                r: number;
            };
        } | {
            type: "ATTACK";
            unitId: string;
            targetId: string;
        } | {
            type: "DEFEND";
            unitId: string;
        } | {
            type: "WAIT";
            unitId: string;
        } | {
            type: "END_ACTIVATION";
            unitId: string;
        } | {
            type: "MANUAL_FINISH";
            reason: string;
            winnerSide: "attacker" | "defender" | null;
        };
        actor: "narrator";
        prevHash: any;
        stateHash: string;
    };
    stateVersion: number;
}>('applySavedBattleCommand');
