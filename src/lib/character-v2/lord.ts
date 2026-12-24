import { attackRoll, quality } from "./loadout";
import { chronicleStats, type ChronicleSheet, type CharacterSkill } from "../house/character-sheet";
import { AGE_RULES, SPECIALTY_REGISTRY, quoteCharacterCreation } from "./creation";
import { CHARACTER_SKILL_IDS, CHARACTER_SKILL_LABELS, type CharacterSkillId } from "./schema";

export const notes = [
  "goal",
  "motive",
  "virtue",
  "vice",
  "story",
  "gearNotes",
  "condition",
] as const;
export function lordRanks(s: ChronicleSheet) {
  return Object.fromEntries(
    CHARACTER_SKILL_IDS.map((id) => [
      id,
      id === "cunning" ? s.cunning : s.skills[CHARACTER_SKILL_LABELS[id] as CharacterSkill],
    ]),
  ) as Record<CharacterSkillId, number>;
}
export function lordBudget(s: ChronicleSheet, cap: number) {
  if (!s.ageGroup || !AGE_RULES[s.ageGroup]) return null;
  const skillRanks = lordRanks(s);
  const reductions = Object.values(skillRanks).filter((n) => n === 1).length;
  const quote = quoteCharacterCreation({
    ageGroup: s.ageGroup,
    statusCap: cap,
    skillRanks,
    specialties: s.training ?? [],
    benefitCount: s.qualities.split(/[;\n]/).filter((x) => x.trim()).length,
  });
  // A redução depende de autorização. Não creditar a diferença na prévia.
  const spent = quote.skillSpent + 50 * reductions;
  return { ...quote, spent, reductions };
}
export function lordDetails(s: ChronicleSheet) {
  const stats = chronicleStats(s);
  const g = stats.gear;
  return [
    ["role", s.role],
    ["age", s.ageGroup && AGE_RULES[s.ageGroup]?.label],
    ["workspace.player.birth", s.birthDate || s.birthYear?.toString()],
    ["total", s.destiny - s.spentDestiny + " / " + s.destiny],
    ["workspace.player.xp", String(s.xpSpent)],
    ["health", (s.healthNow ?? stats.health) + " / " + stats.health],
    ["calm", (s.calmNow ?? stats.composure) + " / " + stats.composure],
    [g ? "defensive" : "shield", String(g?.defense ?? s.shield)],
    ["penalty", String(-(g?.worn.penalty ?? s.armorPenalty))],
    ["workspace.player.movement", stats.movement + " m"],
    ["armor", g && g.worn.name + " · VA " + g.worn.va],
    ["bulk", g && String(g.bulk)],
    ["run", g && g.running + " m"],
    ["main", g && g.main.name + " · " + g.main.specialty + " · " + quality[s.kit!.mainQuality]],
    ["secondary", g?.secondary && g.secondary.name + " · " + quality[s.kit!.secondaryQuality]],
    [
      "action",
      g &&
        (g.guard
          ? "Defender"
          : g.attack.weapon.name + " · " + attackRoll(g.attack) + " · Dano " + g.attack.damage),
    ],
    [
      "stash",
      s.kit?.possessions
        .map(
          (x) =>
            x.quantity + " × " + x.name + (x.carried ? " · " + x.bulk * x.quantity + " vol." : ""),
        )
        .join("\n"),
    ],
    ["legacy", s.skills.Briga !== 2 ? String(s.skills.Briga) : ""],
    [
      "special",
      (s.training ?? [])
        .map(
          (x) =>
            CHARACTER_SKILL_LABELS[x.skillId] +
            " · " +
            (SPECIALTY_REGISTRY[x.skillId]?.find((a) => a.id === x.specialtyId)?.name ??
              x.specialtyId) +
            " +" +
            x.bonusDice +
            "B",
        )
        .join("\n"),
    ],
    ["recorded", s.specialties],
    ...notes.map((k) => [k, s[k]]),
  ].filter((x) => x[1]) as [string, string][];
}
