import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
const status=z.enum(['available','assigned','traveling','operating','returning',
 'missing','captured','retired','lost','dead','pending_review']);
export const agentRowSchema=z.object({
 id:z.string().uuid(),codename:z.string().min(1).max(160),
 status,version:z.number().int().positive(),currentRegion:z.string().nullable(),
 missionSuccesses:z.number().int().nonnegative(),
 rank:z.enum(['Verde','Treinada','Veterana','Elite']),
 cunning:z.number().int().min(3).max(6),
 toNextRank:z.number().int().min(0).max(3),
 sourceHoldingId:z.string().nullable(),portraitId:z.string().nullable(),
 forgedDocuments:z.boolean(),
 aceInTheHole:z.boolean(),
}).strict();
const operationRowSchema=z.object({
 id:z.string().uuid(),assetId:z.string().uuid(),missionKind:z.string().min(1),
 targetType:z.enum(['house','region','person']),targetId:z.string().min(1),
 status:z.enum(['draft','planned','traveling','operating','pending_narrator_review',
  'returning','completed','cancelled']),
 travelDays:z.number().int().nonnegative().nullable(),arrivalKey:z.string().nullable(),
 departureKey:z.string().nullable().optional(),
 investigationEndKey:z.string().nullable().optional(),
 originRegion:z.string().nullable().optional(),destinationRegion:z.string().nullable().optional(),
 targetHouseName:z.string().nullable().optional(),
 objective:z.enum(['house_resources','army','possessions']).optional(),
 version:z.number().int().positive().optional(),
 createdAt:z.string(),
}).strict();
const historySchema=z.object({
 id:z.string().uuid(),agentId:z.string().uuid(),
 eventType:z.enum(['recruited','mission_success','mission_failure','escaped',
  'captured','dead','promoted','upgrade_purchased','retired']),
 dateKey:z.string().min(1),targetName:z.string().nullable(),
 targetRegion:z.string().nullable(),detail:z.string(),
 rank:z.enum(['Verde','Treinada','Veterana','Elite']),
 cunning:z.number().int().min(3).max(6),
 totalSuccesses:z.number().int().nonnegative(),
 failureDegrees:z.number().int().nullable(),operationId:z.string().uuid().nullable(),
}).strict();
const recruitmentSchema=z.object({
 sourceHoldingId:z.string().min(1),name:z.string().min(1),
 capacity:z.number().int().nonnegative(),
 occupied:z.number().int().nonnegative(),
 vacancies:z.number().int().nonnegative(),
}).strict();
export const spyManagementSchema=z.object({
 houseId:z.string().min(1),agents:z.array(agentRowSchema).max(2000),
 operations:z.array(operationRowSchema).max(5000),
 history:z.array(historySchema).max(15000),
 recruitment:z.array(recruitmentSchema).max(100),
 houseVersion:z.number().int().nonnegative(),
 portraits:z.array(z.object({
  id:z.string().min(1).max(80),label:z.string().min(1).max(100),
  imageUrl:z.string().url().startsWith('https://'),
  assignedAgentId:z.string().uuid().nullable(),
  // Optional during staged deployment: PostgreSQL returns a global occupancy
  // flag without leaking the agent ID or identity of other Houses.
  occupied:z.boolean().optional(),
 }).strict()).max(1000),
}).strict();
export type SpyManagement=z.infer<typeof spyManagementSchema> & {
availableWealth:number|null;
};

/** Authenticated, house-scoped read; raw agent purchases are joined only
 * AFTER spy_house_management validates membership in PostgreSQL.
 */
export const loadSpyHouseManagement=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
}, z.core.$strict>>,{
    portraits: {
        imageUrl: string;
        id: string;
        label: string;
        assignedAgentId: string | null;
        occupied?: boolean | undefined;
    }[];
    availableWealth: number | null;
    houseId: string;
    agents: {
        id: string;
        codename: string;
        status: "missing" | "traveling" | "operating" | "returning" | "captured" | "dead" | "available" | "assigned" | "retired" | "lost" | "pending_review";
        version: number;
        currentRegion: string | null;
        missionSuccesses: number;
        rank: "Verde" | "Elite" | "Treinada" | "Veterana";
        cunning: number;
        toNextRank: number;
        sourceHoldingId: string | null;
        portraitId: string | null;
        forgedDocuments: boolean;
        aceInTheHole: boolean;
    }[];
    operations: {
        id: string;
        assetId: string;
        missionKind: string;
        targetType: "house" | "region" | "person";
        targetId: string;
        status: "cancelled" | "draft" | "completed" | "planned" | "traveling" | "operating" | "pending_narrator_review" | "returning";
        travelDays: number | null;
        arrivalKey: string | null;
        createdAt: string;
        departureKey?: string | null | undefined;
        investigationEndKey?: string | null | undefined;
        originRegion?: string | null | undefined;
        destinationRegion?: string | null | undefined;
        targetHouseName?: string | null | undefined;
        objective?: "house_resources" | "army" | "possessions" | undefined;
        version?: number | undefined;
    }[];
    history: {
        id: string;
        agentId: string;
        eventType: "escaped" | "captured" | "dead" | "retired" | "recruited" | "mission_success" | "mission_failure" | "promoted" | "upgrade_purchased";
        dateKey: string;
        targetName: string | null;
        targetRegion: string | null;
        detail: string;
        rank: "Verde" | "Elite" | "Treinada" | "Veterana";
        cunning: number;
        totalSuccesses: number;
        failureDegrees: number | null;
        operationId: string | null;
    }[];
    recruitment: {
        sourceHoldingId: string;
        name: string;
        capacity: number;
        occupied: number;
        vacancies: number;
    }[];
    houseVersion: number;
}>('loadSpyHouseManagement');
export const renameSpyAgent=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    agentId: z.ZodString;
    expectedVersion: z.ZodNumber;
    name: z.ZodString;
    requestKey: z.ZodString;
}, z.core.$strict>>,{
    id: string;
    codename: string;
    version: number;
}>('renameSpyAgent');
