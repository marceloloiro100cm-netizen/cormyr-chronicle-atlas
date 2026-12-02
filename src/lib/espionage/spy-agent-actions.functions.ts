import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';

export const buySpyAgentUpgrade=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    agentId: z.ZodString;
    expectedAgentVersion: z.ZodNumber;
    requestKey: z.ZodString;
    code: z.ZodEnum<{
        forged_documents: "forged_documents";
        ace_in_the_hole: "ace_in_the_hole";
    }>;
    expectedHouseVersion: z.ZodNumber;
}, z.core.$strict>>,{
    agentId: string;
    upgrade: "forged_documents" | "ace_in_the_hole";
    alreadyApplied: boolean;
    agentVersion: number;
    houseVersion: number;
    remainingWealthEstimate?: number | undefined;
}>('buySpyAgentUpgrade');

export const recruitSpyAgent=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    sourceHoldingId: z.ZodString;
    codename: z.ZodString;
    requestKey: z.ZodString;
}, z.core.$strict>>,{
    id: string;
    codename: string;
    status: "available";
    rank: "Verde";
    cunning: 3;
    missionSuccesses: 0;
}>('recruitSpyAgent');
/** Single PostgreSQL transaction: creates the agent, reserves its portrait,
 * purchases upgrades and records all wealth debits. Any failure rolls back
 * the agent and BOTH upgrades together.
 */
export const createSpyAgent=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    sourceHoldingId: z.ZodString;
    codename: z.ZodString;
    portraitId: z.ZodNullable<z.ZodString>;
    upgrades: z.ZodArray<z.ZodEnum<{
        forged_documents: "forged_documents";
        ace_in_the_hole: "ace_in_the_hole";
    }>>;
    requestKey: z.ZodString;
}, z.core.$strict>>,{
    id: string;
    codename: string;
    rank: "Verde";
    cunning: 3;
    status: "available";
    missionSuccesses: 0;
    portraitId: string | null;
    version: number;
    upgrades: ("forged_documents" | "ace_in_the_hole")[];
    alreadyApplied: boolean;
}>('createSpyAgent');
export const assignSpyPortrait=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    agentId: z.ZodString;
    portraitId: z.ZodString;
    expectedVersion: z.ZodNumber;
}, z.core.$strict>>,{
    agentId: string;
    portraitId: string;
    version: number;
}>('assignSpyPortrait');
/** Only a real, pending adjudication may change an agent. SQL authenticates
 * the narrator independently and validates active mission + version + arrival.
 */
export const resolveSpyAgentMission=legacyServerFn<LegacyInput<z.ZodObject<{
    operationId: z.ZodString;
    roll: z.ZodNumber;
    modifier: z.ZodNumber;
    discovered: z.ZodBoolean;
    guardOverride: z.ZodNullable<z.ZodBoolean>;
    prisonOverride: z.ZodNullable<z.ZodBoolean>;
    expectedAgentVersion: z.ZodNumber;
    requestKey: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>>,{
    intelligenceStatus: "complete" | "waiting_catalog" | "no_success_award" | "retry_required";
    operationId: string;
    agentId: string;
    alreadyApplied: boolean;
    status: string;
    rank: "Verde" | "Elite" | "Treinada" | "Veterana";
    cunning: number;
    missionSuccesses: number;
    outcome?: "escaped" | "captured" | "dead" | "mission_success" | "mission_failure" | undefined;
    promoted?: boolean | undefined;
    dateKey?: string | undefined;
    targetName?: string | undefined;
    failureDegrees?: number | undefined;
    effectiveFailureDegrees?: number | undefined;
    difficulty?: number | undefined;
    forgedDocuments?: boolean | undefined;
    aceInTheHole?: boolean | undefined;
}>('resolveSpyAgentMission');
