import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import { z } from 'zod';
import {type HouseState,type CatalogItem} from './types';
import {type VassalHouse} from './vassal-links';
export const readCourtMember=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    id: z.ZodString;
}, z.core.$strip>>,{
    id: string;
    title: string;
    content: string;
}>('readCourtMember');
export const readVassalNpc=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    id: z.ZodString;
}, z.core.$strip>>,{
    id: string;
    title: string;
    content: string;
}>('readVassalNpc');
/** Full history is fetched only for a requested export after read-access verification. */
export const loadHouseLedger=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
}, z.core.$strip>>,{
    id: string;
    action: string;
    explanation: string;
    rule: string;
    created_at: string;
    campaign_month?: number;
    actor?: string;
    version: number;
}[]>('loadHouseLedger');
export const loadHouseHub=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
}, z.core.$strip>>,{
    state: HouseState;
    version: number;
    catalog: CatalogItem[];
    houses: VassalHouse[];
    ledger: {
        id: string;
        action: string;
        explanation: string;
        rule: string;
        campaign_month: number;
        created_at: string;
        actor: string;
        version: number;
        operation_key: string;
    }[];
    syncState: string;
    admin: boolean;
    canEditAttributes: boolean;
}>('loadHouseHub');
export const houseOperation=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    version: z.ZodNumber;
    key: z.ZodString;
    action: z.ZodEnum<{
        submit: "submit";
        action: "action";
        convert: "convert";
        roll: "roll";
        import: "import";
        fortune: "fortune";
        equipment: "equipment";
        vassal: "vassal";
        draft: "draft";
        alternative: "alternative";
        unit: "unit";
        court: "court";
        admin_edit: "admin_edit";
        crest_import: "crest_import";
        restore_legacy_effects: "restore_legacy_effects";
        reconcile_legacy_costs: "reconcile_legacy_costs";
        treasury_deposit: "treasury_deposit";
        donate_gold: "donate_gold";
        donate_glory: "donate_glory";
        spend_influence: "spend_influence";
        redeem_intrigue: "redeem_intrigue";
        purchase: "purchase";
        domain: "domain";
        domain_edit: "domain_edit";
        domain_delete: "domain_delete";
        holdings_ready: "holdings_ready";
        court_remove: "court_remove";
        approve: "approve";
        advance: "advance";
        sync_calendar: "sync_calendar";
        condition: "condition";
        correct: "correct";
        undo: "undo";
        foundation_roll: "foundation_roll";
        history_roll: "history_roll";
        member_bonus: "member_bonus";
        unit_state: "unit_state";
        unit_edit: "unit_edit";
        grant_unit_xp: "grant_unit_xp";
        military_rename: "military_rename";
        military_config: "military_config";
        war_hounds: "war_hounds";
        broad_training: "broad_training";
        survivors: "survivors";
        train_unit: "train_unit";
        siege: "siege";
        siege_state: "siege_state";
        vassal_approve: "vassal_approve";
        vassal_end: "vassal_end";
        vassal_loyalty: "vassal_loyalty";
        vassal_npcs: "vassal_npcs";
        return_to_draft: "return_to_draft";
        clear_pending: "clear_pending";
        vassal_create: "vassal_create";
        vassal_purchase: "vassal_purchase";
        vassal_domain: "vassal_domain";
        custom_image: "custom_image";
    }>;
    args: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    explanation: z.ZodDefault<z.ZodString>;
}, z.core.$strip>>,{
    state: HouseState;
    version: number;
    duplicate: boolean;
}>('houseOperation');
export const saveHouseRule=legacyServerFn<LegacyInput<z.ZodObject<{
    id: z.ZodString;
    name: z.ZodString;
    original: z.ZodString;
    category: z.ZodEnum<{
        estate: "estate";
        improvement: "improvement";
        feature: "feature";
        terrain: "terrain";
        community: "community";
        lifestyle: "lifestyle";
        fortification: "fortification";
        personage: "personage";
        settlement: "settlement";
        equipment: "equipment";
        vassal: "vassal";
    }>;
    description: z.ZodString;
    costs: z.ZodArray<z.ZodObject<{
        resource: z.ZodEnum<{
            defense: "defense";
            influence: "influence";
            lands: "lands";
            law: "law";
            population: "population";
            power: "power";
            wealth: "wealth";
        }>;
        amount: z.ZodNumber;
        mode: z.ZodEnum<{
            allocation: "allocation";
            permanent: "permanent";
        }>;
    }, z.core.$strip>>;
    requirements: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            resource: "resource";
            parent: "parent";
            max_community: "max_community";
            any_of: "any_of";
            feature: "feature";
            forbidden_season: "forbidden_season";
            terrain: "terrain";
            forbidden_feature: "forbidden_feature";
            community: "community";
            holding: "holding";
            fortification: "fortification";
            max_resource: "max_resource";
            water: "water";
        }>;
        values: z.ZodOptional<z.ZodArray<z.ZodString>>;
        minimum: z.ZodOptional<z.ZodNumber>;
        maximum: z.ZodOptional<z.ZodNumber>;
        resource: z.ZodOptional<z.ZodEnum<{
            defense: "defense";
            influence: "influence";
            lands: "lands";
            law: "law";
            population: "population";
            power: "power";
            wealth: "wealth";
        }>>;
        alternatives: z.ZodOptional<z.ZodArray<z.ZodObject<{
            kind: z.ZodEnum<{
                feature: "feature";
                terrain: "terrain";
                community: "community";
                holding: "holding";
                fortification: "fortification";
                water: "water";
            }>;
            values: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>>;
    }, z.core.$strip>>;
    effects: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            action: "action";
            gain: "gain";
            fortune: "fortune";
            mitigation: "mitigation";
            discount: "discount";
            defensive: "defensive";
            conversion: "conversion";
        }>;
        amount: z.ZodOptional<z.ZodNumber>;
        resource: z.ZodOptional<z.ZodEnum<{
            defense: "defense";
            influence: "influence";
            lands: "lands";
            law: "law";
            population: "population";
            power: "power";
            wealth: "wealth";
        }>>;
        target: z.ZodOptional<z.ZodString>;
        description: z.ZodString;
        seasons: z.ZodOptional<z.ZodArray<z.ZodEnum<{
            winter: "winter";
            spring: "spring";
            summer: "summer";
            autumn: "autumn";
        }>>>;
        maxResource: z.ZodOptional<z.ZodObject<{
            resource: z.ZodEnum<{
                defense: "defense";
                influence: "influence";
                lands: "lands";
                law: "law";
                population: "population";
                power: "power";
                wealth: "wealth";
            }>;
            maximum: z.ZodNumber;
        }, z.core.$strip>>;
    }, z.core.$strip>>;
    duration: z.ZodObject<{
        months: z.ZodNumber;
        dice: z.ZodOptional<z.ZodNumber>;
        sides: z.ZodOptional<z.ZodNumber>;
    }, z.core.$strip>;
    source: z.ZodString;
    section: z.ZodString;
    version: z.ZodString;
    repeatable: z.ZodBoolean;
    pending: z.ZodOptional<z.ZodString>;
    parent: z.ZodOptional<z.ZodString>;
    capacity: z.ZodOptional<z.ZodNumber>;
    custom: z.ZodOptional<z.ZodBoolean>;
    coexists: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strip>>,{
    message: "Adaptação salva; custos antigos preservados.";
}>('saveHouseRule');
