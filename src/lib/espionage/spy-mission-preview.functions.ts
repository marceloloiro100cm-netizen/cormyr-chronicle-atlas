import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';

/** Client never receives HouseState, source Law, Holdings, member identity or
 * unpublished notes. PostgreSQL checks real JWT membership and agent ownership
 * for every single target. The number returned is explicitly a PREVIEW.
 */
export const previewSpyMissionOdds=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    agentId: z.ZodString;
    targetHouseId: z.ZodString;
}, z.core.$strict>>,{
    houseDefense: number;
    testDifficulty: number;
    difficultyLabel: string;
    successPercent: number;
    testDice: number;
    rulesVersion: "cormyr-spy-law-dc-v2";
    provisional: true;
    houseId: string;
    agentId: string;
    targetHouseId: string;
    houseName: string;
    targetRegionId: string;
    source: "operational_sheet" | "official_spreadsheet" | "regional_fallback";
    agentRank: "Verde" | "Elite" | "Treinada" | "Veterana";
    forgedDocuments: boolean;
    aceInTheHole: boolean;
}>('previewSpyMissionOdds');
