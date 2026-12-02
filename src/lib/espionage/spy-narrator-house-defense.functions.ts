import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';

export const loadNarratorSpyHouseDefense=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    domainId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>,{
    sourceSpreadsheetRow: number | null;
    domains: {
        domainId: string;
        name: string;
        difficulty: number;
    }[];
    source: "own_house_sheet" | "imported_noble_sheet" | "regional_npc_fallback";
    law: number;
    regionalLaw: number | null;
    baseDifficulty: number;
    constructionBonus: number;
    difficulty: number;
    domainId: string | null;
    sources: {
        name: string;
        bonus: number;
        description: string;
    }[];
    houseId: string;
    houseName: string;
    region: string;
}>('loadNarratorSpyHouseDefense');
