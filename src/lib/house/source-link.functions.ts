import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import { z } from 'zod';

export const linkExistingHouseSources=legacyServerFn<LegacyInput<z.ZodObject<{
    key: z.ZodString;
}, z.core.$strip>>,{
    house: string;
    status: string;
    message: string;
}[]>('linkExistingHouseSources');
export const resolveHouseSource=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    recordId: z.ZodString;
    sourceVersion: z.ZodNumber;
    origin: z.ZodString;
    key: z.ZodString;
}, z.core.$strip>>,{
    house: string;
    totals: import("./types").Resources;
    message: "Conciliação aplicada; compras preservadas. Posses e tropas legadas não importadas.";
}>('resolveHouseSource');