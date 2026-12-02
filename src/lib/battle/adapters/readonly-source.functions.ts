import {legacyServerFn,type LegacyInput} from '@/lib/legacy-server-fn';
import {z} from 'zod';
/** Não retorna HouseState nem atributos privados; somente casas sob sessão administrativa. */
export const listBattleSourceHouses=legacyServerFn<LegacyInput<undefined>,Readonly<{
    id: string;
    name: string;
    region: string;
    crest?: string | null;
    classification?: string | null;
}>[]>('listBattleSourceHouses');
export const listBattleSourceUnits=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
}, z.core.$strict>>,{
    houseId: string;
    sourceVersion: number;
    sourceStatus: "recorded";
    units: {
        id: string;
        name: string;
        types: string[];
        training: string;
        strength: number;
        casualties: number;
        destroyed: boolean;
    }[];
    warReadiness: Readonly<{
        readiness: import("./house-war-effects").NpcWarReadiness;
        autoHouseModifiersAllowed: boolean;
        missingEvidence: readonly string[];
    }>;
} | {
    houseId: string;
    sourceVersion: null;
    sourceStatus: "scenario-roster";
    units: {
        id: string;
        name: string;
        types: string[];
        training: "green" | "trained" | "veteran" | "elite";
        strength: number;
        casualties: number;
        destroyed: boolean;
        sourceStatus: string;
    }[];
    warReadiness: Readonly<{
        readiness: import("./house-war-effects").NpcWarReadiness;
        autoHouseModifiersAllowed: boolean;
        missingEvidence: readonly string[];
    }>;
} | {
    houseId: string;
    sourceVersion: number | null;
    sourceStatus: "empty" | "no-military-sheet";
    units: [];
    warReadiness: Readonly<{
        readiness: import("./house-war-effects").NpcWarReadiness;
        autoHouseModifiersAllowed: boolean;
        missingEvidence: readonly string[];
    }>;
}>('listBattleSourceUnits');
/** O cliente envia IDs e decisão, JAMAIS um HouseState. A conversão acontece no servidor. */
export const previewBattleSourceStack=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    unitId: z.ZodString;
    side: z.ZodEnum<{
        attacker: "attacker";
        defender: "defender";
    }>;
    position: z.ZodObject<{
        q: z.ZodNumber;
        r: z.ZodNumber;
    }, z.core.$strict>;
    primaryTypeId: z.ZodString;
    profileDecisionReason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>,Readonly<{
    id: string;
    side: import("../domain/types").Side;
    name: string;
    primaryTypeId: string;
    originalTypeIds: readonly string[];
    training: import("../domain/types").Training;
    source: import("../domain/types").SourceReference;
    initialCount: number;
    currentHp: number;
    hpPerSoldier: number;
    damagePerSoldier: number;
    attack: number;
    defense: number;
    armor: number;
    movementHex: number;
    rangeHex: number;
    moraleTypeModifier: number;
    moraleState: import("../domain/types").Morale;
    position: import("../domain/types").Hex;
    movedThisActivation: boolean;
    attackedThisActivation: boolean;
    waitedThisRound: boolean;
    defenseGuard: boolean;
    retaliationUsedRound: number | null;
    profileDecisionReason?: string;
    appliedEffectIds: readonly string[];
}>>('previewBattleSourceStack');
export const previewBattleWarUnit=legacyServerFn<LegacyInput<z.ZodObject<{
    houseId: z.ZodString;
    unitId: z.ZodString;
    side: z.ZodEnum<{
        attacker: "attacker";
        defender: "defender";
    }>;
    position: z.ZodObject<{
        x: z.ZodNumber;
        y: z.ZodNumber;
    }, z.core.$strict>;
    typeId: z.ZodString;
    rangeOverride: z.ZodOptional<z.ZodEnum<{
        long: "long";
        short: "short";
    }>>;
}, z.core.$strict>>,Readonly<{
    id: string;
    name: string;
    side: import("../got/types").WarSide;
    typeId: string;
    position: import("../got/types").WarPosition;
    training: "green" | "trained" | "veteran" | "elite";
    ability: Readonly<{
        agility: number;
        athletics: number;
        awareness: number;
        endurance: number;
        fighting: number;
        marksmanship: number;
        animalHandling: number;
        warfare?: number;
    }>;
    defense: number;
    discipline: number;
    armor: number;
    bulk: number;
    meleeDamage: number;
    rangedDamage: number;
    range: import("../got/types").WarRange;
    mounted: boolean;
    naval: boolean;
    meleeBonusDice?: number;
    rangedBonusDice?: number;
    maxHealth: number;
    health: number;
    condition: import("../got/types").WarCondition;
    disorganizations: number;
    standing: import("../got/types").WarOrder | null;
    activated: boolean;
    defendRoll: number | null;
    formation?: import("../got/formations").WarFormation;
    facing?: import("../got/formations").WarFacing;
    hidden?: boolean;
    exposedFacingUntilRound?: number;
    suppressionPenalty?: number;
    suppressionRound?: number;
    probeDefenseRound?: number;
    counterChargeReady?: boolean;
    wildfire?: Readonly<{
        rounds: number;
        damage: number;
    }> | undefined;
    burning?: Readonly<{
        remainingRounds: number;
        damagePerRound: number;
        source: string;
    }> | undefined;
    oilSoaked?: boolean;
    oilIgnition?: Readonly<{
        remainingRounds: number;
    }> | undefined;
    fieldEquipment?: import("../got/field-equipment").WarFieldEquipmentId;
    fieldEquipmentConsumed?: boolean;
    envelopingTargetId?: string | undefined;
    envelopedBy?: string | undefined;
    laddersDeployed?: boolean;
    wallClimbedRound?: number;
    ladderDefensePenaltyRound?: number;
    issuedThisRound: number;
    actedThisRound: boolean;
    criticalThisRound: boolean;
    source: Readonly<{
        kind: "model" | "house-readonly";
        houseId?: string;
        unitId?: string;
        version?: number;
        warEffects?: Readonly<{
            source: "official-house-sheet";
            masterOfArmsSurvivorBonus: 0 | 1;
            deferredFortDefense: number;
            deferredFortArmor: number;
            automatic: readonly Readonly<{
                holdingId: string;
                description: string;
            }>[];
            narratorReview: readonly string[];
        }>;
    }>;
}>>('previewBattleWarUnit');
