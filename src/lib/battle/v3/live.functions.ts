import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';

export type LiveV3Match=Readonly<{
 id:string;title:string;attacker_house_id:string;defender_house_id:string;
 state_version:number;state_hash:string;replay_json:unknown;
 status:'active'|'completed'|'closed';updated_at:string;
}>;
export const listLiveV3Matches=legacyServerFn<LegacyInput<undefined>,Omit<Readonly<{
    id: string;
    title: string;
    attacker_house_id: string;
    defender_house_id: string;
    state_version: number;
    state_hash: string;
    replay_json: unknown;
    status: "active" | "completed" | "closed";
    updated_at: string;
}>, "state_hash" | "replay_json">[]>('listLiveV3Matches');
export const createLiveV3Match=legacyServerFn<LegacyInput<z.ZodObject<{
    title: z.ZodString;
    attackerHouseId: z.ZodString;
    defenderHouseId: z.ZodString;
    options: z.ZodObject<{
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
        scenario: z.ZodEnum<{
            [x: string]: string;
        }>;
    }, z.core.$strict>;
}, z.core.$strict>>,{
    id: string;
}>('createLiveV3Match');
export const readLiveV3Match=legacyServerFn<LegacyInput<z.ZodObject<{
    id: z.ZodString;
}, z.core.$strict>>,{
    id: string;
    title: string;
    version: number;
    status: "active" | "closed" | "completed";
    attackerHouseId: string;
    defenderHouseId: string;
    canPlay: boolean;
    gameJson: string;
}>('readLiveV3Match');
export const playLiveV3Turn=legacyServerFn<LegacyInput<z.ZodObject<{
    id: z.ZodString;
    expectedVersion: z.ZodNumber;
    step: z.ZodDiscriminatedUnion<[z.ZodObject<{
        type: z.ZodLiteral<"COMMAND">;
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
        actor: z.ZodEnum<{
            narrator: "narrator";
            ai: "ai";
        }>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"SKILL">;
        skill: z.ZodEnum<{
            CHARGE: "CHARGE";
            VOLLEY: "VOLLEY";
            SHIELD_WALL: "SHIELD_WALL";
            AMBUSH: "AMBUSH";
            SAPPERS: "SAPPERS";
        }>;
        targetId: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"POWER">;
        targetId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        type: z.ZodLiteral<"AI">;
    }, z.core.$strict>], "type">;
}, z.core.$strict>>,{
    version: number;
    status: import("../domain/types").Phase;
}>('playLiveV3Turn');
