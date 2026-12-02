import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import { z } from 'zod';

export const registerPlayer=legacyServerFn<LegacyInput<z.ZodObject<{
    name: z.ZodString;
    userId: z.ZodNullable<z.ZodString>;
    houseId: z.ZodString;
    folderId: z.ZodNullable<z.ZodString>;
    canEdit: z.ZodBoolean;
}, z.core.$strip>>,{
    active: boolean;
    created_at: string;
    details: string;
    folder_id: string | null;
    id: string;
    lord_name: string | null;
    name: string;
    require_password_change: boolean;
    roster_house_id: string | null;
    roster_source: string | null;
    user_id: string | null;
}>('registerPlayer');