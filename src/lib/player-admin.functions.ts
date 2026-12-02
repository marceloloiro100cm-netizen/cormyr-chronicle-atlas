import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import { z } from 'zod';
export const managePlayerAccount=legacyServerFn<LegacyInput<z.ZodObject<{
    playerId: z.ZodOptional<z.ZodString>;
    name: z.ZodString;
    email: z.ZodOptional<z.ZodString>;
    password: z.ZodOptional<z.ZodString>;
    houseId: z.ZodString;
    active: z.ZodBoolean;
    canEdit: z.ZodBoolean;
    canEditAttributes: z.ZodBoolean;
    requireChange: z.ZodBoolean;
    folderId: z.ZodNullable<z.ZodString>;
}, z.core.$strip>>,{
    message: "Conta de Leonardo criada ou atualizada e vínculo Espião verificado no banco." | "Jogador e permissões de ficha e point buy atualizados.";
    playerId: string;
}>('managePlayerAccount');
/** Only the authenticated Narrator may inspect the provisioning of Leonardo.
 * This endpoint never returns an account identifier, email or password, and
 * never reveals whether an unauthenticated email exists in Supabase.
 */
/** Independente das Casas: somente o Narrador cadastra ou corrige o Editor-Chefe.
 * Nunca usa admin_save_player_account, house_catalog ou house_memberships como concessão.
 */
export const manageEditorialAccount=legacyServerFn<LegacyInput<z.ZodObject<{
    email: z.ZodString;
    password: z.ZodOptional<z.ZodString>;
}, z.core.$strip>>,{
    message: "Editor-Chefe autorizado sem Casa, Ficha ou Missivas. A senha e o usuário existentes foram preservados, exceto se foi solicitada uma nova senha.";
}>('manageEditorialAccount');

/** Diagnóstico restrito ao Narrador, sem expor dados de identificação do usuário. */
export const inspectLeonardoAccess=legacyServerFn<LegacyInput<z.ZodObject<{
    email: z.ZodString;
}, z.core.$strip>>,{
    state: "missing";
    passwordChangeRequired?: never;
} | {
    state: "ready" | "incomplete";
    passwordChangeRequired: boolean;
}>('inspectLeonardoAccess');

export const completePasswordChange=legacyServerFn<LegacyInput<z.ZodObject<{
    password: z.ZodString;
}, z.core.$strip>>,{
    message: "Senha alterada.";
}>('completePasswordChange');