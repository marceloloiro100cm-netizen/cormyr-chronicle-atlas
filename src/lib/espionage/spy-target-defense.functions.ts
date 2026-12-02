import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';

/** Narrator-only defense inspection. It NEVER returns the target's HouseState,
 * Law or defensive investments to another player. A missing sheet is checked
 * through a narrator-authorized SELECT, not guessed from an RLS error.
 *
 * This server function is for review/planning. Real mission adjudication
 * still requires the separate sealed operational write path.
 */
export const reviewSpyTargetDefense=legacyServerFn<LegacyInput<z.ZodObject<{
    targetHouseId: z.ZodString;
    domainId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>,{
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
}>('reviewSpyTargetDefense');
