import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';

/** Only genuine narrator JWT can authorize a route. The production SQL RPC
 * independently checks auth.uid(), active access and is_campaign_admin().
 * Never accept a client-side "isAdmin" bit as sufficient authorization.
 */
export const approveSpyRegionLink=legacyServerFn<LegacyInput<import("zod").ZodObject<{
    id: import("zod").ZodString;
    fromRegion: import("zod").ZodString;
    toRegion: import("zod").ZodString;
    passage: import("zod").ZodEnum<{
        land_neighbor: "land_neighbor";
        sea_passage: "sea_passage";
    }>;
    bidirectional: import("zod").ZodBoolean;
    approved: import("zod").ZodLiteral<true>;
    blocked: import("zod").ZodLiteral<false>;
    visibility: import("zod").ZodLiteral<"public">;
    source: import("zod").ZodString;
    reason: import("zod").ZodString;
    requestKey: import("zod").ZodString;
}, import("zod/v4/core").$strict>>,{
    approved: true;
    routeId: string;
}>('approveSpyRegionLink');
