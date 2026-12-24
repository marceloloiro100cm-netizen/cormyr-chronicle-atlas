import type { ChronicleSheet } from "../house/character-sheet";
import { armor, weapons, type Weapon } from "./arsenal";
import { normalizeSpecialty } from "./creation";

export const quality = ["Baixa", "Comum", "Superior", "Extraordinária"] as const;
export type Kit = {
  manual?: boolean;
  armor: string;
  main: string;
  secondary: string;
  mainQuality: number;
  secondaryQuality: number;
  mounted: boolean;
  twoHands: boolean;
  attack: "main" | "secondary" | "dual" | "guard";
  possessions: { name: string; quantity: number; bulk: number; carried: boolean }[];
};
export function newKit(): Kit {
  return {
    armor: "Roupas",
    main: "Briga/Punho",
    secondary: "",
    mainQuality: 1,
    secondaryQuality: 1,
    mounted: false,
    twoHands: false,
    attack: "main",
    possessions: [],
  };
}
function bonus(s: ChronicleSheet, id: "athletics" | "fighting" | "marksmanship", name: string) {
  const rank =
    id === "athletics" ? s.skills.Atletismo : id === "fighting" ? s.skills.Luta : s.skills.Pontaria;
  const value =
    s.training?.find(
      (t) => t.verified && t.skillId === id && t.specialtyId === normalizeSpecialty(name),
    )?.bonusDice ?? 0;
  return Math.min(rank, Math.max(0, value));
}
export function resolveKit(s: ChronicleSheet) {
  const kit = s.kit ?? newKit();
  const worn = armor.find((x) => x.name === kit.armor) ?? armor[0]!;
  const main = weapons.find((w) => w.id === kit.main) ?? weapons.find((w) => w.name === "Punho")!;
  const secondary = weapons.find((w) => w.id === kit.secondary);
  const spare = kit.possessions.reduce((n, x) => n + (x.carried ? x.quantity * x.bulk : 0), 0);
  const bulk = worn.bulk + main.bulk + (secondary?.bulk ?? 0) + spare;
  const runB = bonus(s, "athletics", "Correr");
  const base = s.skills.Atletismo === 1 && !runB ? 3 : 4;
  const movement = Math.max(1, base + Math.floor(runB / 2) - Math.floor(bulk / 2));
  const running = Math.max(4, 4 * movement - bulk);
  const dual = kit.attack === "dual" && !main.ranged && !!secondary?.off;
  const secondaryAttack = kit.attack === "secondary" && !!secondary;
  const guard = kit.attack === "guard";
  const defense =
    (guard || secondaryAttack ? main.guard : 0) +
    (secondary && !secondaryAttack && !dual ? secondary.guard : 0);
  const test = (weapon: Weapon, q: number, other: boolean) => {
    const skill = weapon.ranged ? "Pontaria" : "Luta";
    const trained = bonus(s, weapon.ranged ? "marksmanship" : "fighting", weapon.specialty);
    const dice = s.skills[skill];
    const extra = Math.max(0, trained - weapon.training);
    const missing = Math.max(0, weapon.training - trained);
    const has = (trait: string) => weapon.traits.includes(trait);
    const penalty =
      missing +
      Number(q === 0) +
      2 * Number(has("Desajeitada") && kit.mounted) +
      2 * Number(has("Montada") && !kit.mounted) +
      2 * Number(has("Duas Mãos") && other);
    const force = has("Poderosa") ? bonus(s, "athletics", "Força") : 0;
    const grip = Number(has("Adaptável") && !other && kit.twoHands);
    const off = dual && weapon === main ? secondary!.off : 0;
    const damage =
      weapon.basis === "Nenhum"
        ? 0
        : Math.max(
            1,
            s.skills[weapon.basis] + weapon.damage + Number(q === 3) + force + grip + off,
          );
    return {
      weapon,
      skill,
      dice,
      trained,
      extra,
      missing,
      penalty,
      force,
      grip,
      off,
      damage,
      modifier: Number(q >= 2),
      quality: quality[q],
    };
  };
  const attack = secondaryAttack
    ? test(secondary!, kit.secondaryQuality, true)
    : test(main, kit.mainQuality, !!secondary);
  return {
    worn,
    main,
    secondary,
    bulk,
    spare,
    runB,
    base,
    movement,
    running,
    defense,
    attack,
    guard,
    dual,
  };
}
export function resolveHit(
  a: ReturnType<typeof resolveKit>["attack"],
  degree: number,
  targetVA: number,
  distance: number,
) {
  const w = a.weapon;
  const rangePenalty =
    w.ranged && w.reach
      ? Math.max(0, Math.ceil(distance / w.reach) - 1)
      : Number(w.traits.includes("Comprida") && distance < 3);
  const va = Math.max(0, targetVA - w.pierce);
  return { rangePenalty, va, damage: Math.max(0, a.damage * degree - va) };
}
export function attackRoll(a: ReturnType<typeof resolveKit>["attack"], distancePenalty = 0) {
  const minus = a.penalty + distancePenalty;
  return (
    a.dice +
    "D" +
    (a.extra ? " + " + a.extra + "B" : "") +
    (minus ? " − " + minus + "D" : "") +
    (a.modifier ? " + 1" : "")
  );
}
