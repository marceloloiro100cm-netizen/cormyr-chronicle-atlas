import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
export const spyHouseTargetSchema=z.object({
 id:z.string().min(1).max(100),name:z.string().min(1).max(200),
 regionId:z.string().min(1),
}).strict();

/** Public target locator only: active House ID/name/region. Never expose
 * state, Law, construction bonuses, family data or member identities.
 */
export const listSpyHouseTargets=legacyServerFn<LegacyInput<z.ZodObject<{}, z.core.$strict>>,{
    id: string;
    name: string;
    regionId: string;
}[]>('listSpyHouseTargets');
