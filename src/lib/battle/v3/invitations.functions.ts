import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
export type BattleV3Invitation=Readonly<{
 id:string;title:string;target_house_id:string;scenario:string;
 attacker_model_id:string;defender_model_id:string;
 attacker_commander:string;defender_commander:string;
 created_at:string;status:'open'|'closed';
}>;
/** RLS em battle_v3_invitations garante que o jogador veja apenas sua casa.
 * Este endpoint não consulta nenhuma ficha de exército e não oferece gravações táticas.
 */
export const listV3Invitations=legacyServerFn<LegacyInput<undefined>,Readonly<{
    id: string;
    title: string;
    target_house_id: string;
    scenario: string;
    attacker_model_id: string;
    defender_model_id: string;
    attacker_commander: string;
    defender_commander: string;
    created_at: string;
    status: "open" | "closed";
}>[]>('listV3Invitations');
export const createV3Invitation=legacyServerFn<LegacyInput<z.ZodObject<{
    title: z.ZodString;
    houseId: z.ZodString;
    scenario: z.ZodEnum<{
        [x: string]: string;
    }>;
    attackerHouseId: z.ZodEnum<{
        [x: string]: string;
    }>;
    defenderHouseId: z.ZodEnum<{
        [x: string]: string;
    }>;
    attackerCommander: z.ZodEnum<{
        [x: string]: string;
    }>;
    defenderCommander: z.ZodEnum<{
        [x: string]: string;
    }>;
}, z.core.$strict>>,{
    id: string;
}>('createV3Invitation');
export const closeV3Invitation=legacyServerFn<LegacyInput<z.ZodObject<{
    id: z.ZodString;
}, z.core.$strict>>,{
    closed: true;
}>('closeV3Invitation');
