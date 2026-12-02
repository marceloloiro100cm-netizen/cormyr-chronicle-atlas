import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import { z } from 'zod';

export const syncPlayerFolder=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    importFiles: z.ZodBoolean;
}, z.core.$strip>>,{
    message: "Salvo no site; pasta ainda não autorizada.";
    imported: 0;
} | {
    imported: number;
    message: `${number} arquivos importados. ${string}${string}${string}`;
    synced: number;
    review: number;
    failed: number;
}>('syncPlayerFolder');