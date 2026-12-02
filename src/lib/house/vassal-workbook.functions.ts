import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
import type {VassalWorkbook} from './vassal-workbook';
export const loadVassalWorkbook=legacyServerFn<LegacyInput<z.ZodUnion<readonly [z.ZodObject<{
    parentHouseId: z.ZodLiteral<"ashkar">;
    vassalHouseId: z.ZodLiteral<"qazir">;
}, z.core.$strip>, z.ZodObject<{
    parentHouseId: z.ZodLiteral<"everlost">;
    vassalHouseId: z.ZodLiteral<"everet">;
}, z.core.$strip>]>>,VassalWorkbook>('loadVassalWorkbook');
