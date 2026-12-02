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

export const retryFolderSync=legacyServerFn<LegacyInput<undefined>,{
    connected: false;
    message: "Credenciais do Google Drive indisponíveis. A fila permanece preservada.";
} | {
    connected: false;
    message: `Google Drive respondeu com erro ${number}: ${string}`;
} | {
    synced: number;
    review: number;
    failed: number;
    message: string;
    connected: true;
}>('retryFolderSync');

export const configureDriveBinding=legacyServerFn<LegacyInput<z.ZodObject<{
    folderId: z.ZodString;
    scope: z.ZodEnum<{
        house: "house";
        player: "player";
        master: "master";
    }>;
    houseId: z.ZodNullable<z.ZodString>;
    playerId: z.ZodNullable<z.ZodString>;
    ownerUserId: z.ZodString;
    privacyReviewed: z.ZodBoolean;
    runtimeAuthorized: z.ZodBoolean;
    enabled: z.ZodBoolean;
}, z.core.$strip>>,{
    message: "Mapeamento salvo. A ativação não concede permissão aos jogadores.";
}>('configureDriveBinding');

export const organizeDriveFiles=legacyServerFn<LegacyInput<undefined>,{
    moved: number;
    folders: number;
    message: string;
}>('organizeDriveFiles');

export const refreshPublicArchive=legacyServerFn<LegacyInput<undefined>,{
    texts: number;
    images: number;
    failed: number;
    errors: string[];
    checked: number;
    message: string;
}>('refreshPublicArchive');