import { LordGear } from "@/components/character-v2/lord-gear";
import { newKit } from "@/lib/character-v2/loadout";
import { useTranslation } from "@/lib/i18n/context";
import { useState, useRef } from "react";
import { workspaceDb } from "@/lib/firebase-workspace/db";
import { Button } from "@/components/ui/button";
import {
  blankChronicleSheet,
  chronicleStats,
  serializeChronicleSheet,
  type ChronicleSheet,
} from "@/lib/house/character-sheet";
import type { RecordRow } from "@/components/players/shared";
import { TraitCatalogPicker } from "@/components/character-v2/trait-catalog-picker";

import {
  AGE_GROUPS,
  AGE_RULES,
  SPECIALTY_REGISTRY,
  type AgeGroup,
} from "@/lib/character-v2/creation";
import { CHARACTER_SKILL_IDS, CHARACTER_SKILL_LABELS } from "@/lib/character-v2/schema";
import { lordRanks, lordBudget, notes } from "@/lib/character-v2/lord";
import { SkillPips, SpecialtyPips } from "@/components/character-v2/character-sheet-parts";
import { LordDetails } from "@/components/character-v2/lord-details";
import {
  UserRound,
  BookOpen,
  Swords,
  ScrollText,
  Shield as ShieldIcon,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Save,
  Feather,
} from "lucide-react";
import { LordHeader, LordStats } from "@/components/character-v2/lord-header";
import { heraldicHouseKey } from "@/lib/house/heraldry";
import { CustomImageUpload } from "./custom-image-upload";
import { skillCreationCost } from "@/lib/character-v2/creation";
const icons = [UserRound, Swords, BookOpen, Sparkles, ShieldIcon, ScrollText] as const;
const steps = ["identity", "abilities", "special", "traits", "gear", "review"] as const;
export function ChronicleCharacterEditor({
  row,
  initial,
  houseId,
  houseName,
  crest,
  privatePath,
  suggestedName,
  playerId,
  canEdit,
  statusCap,
  onSave,
  onCancel,
}: {
  row?: RecordRow;
  initial?: ChronicleSheet;
  houseId: string;
  houseName: string;
  crest?: string | null;
  privatePath?: string | null | undefined;
  suggestedName?: string | null | undefined;
  playerId?: string | undefined;
  canEdit: boolean;
  statusCap: number | null;
  onSave: () => unknown;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [sheet, setSheet] = useState<ChronicleSheet>(
    () =>
      initial ?? {
        ...blankChronicleSheet(),
        kit: newKit(),
        name: suggestedName ?? "",
        role: "Lorde / Herdeiro",
      },
  );
  const [source] = useState(row);
  const [original] = useState(sheet);
  const [index, select] = useState(0);
  const step = steps[index]!;
  const top = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const creationId = useRef<string | null>(null);
  const l = (key: string) => t("lord." + key);
  const ranks = lordRanks(sheet);
  const budget = lordBudget(sheet, statusCap ?? 10);
  const blocked =
    sheet.skills.Status > (statusCap ?? 2) && sheet.skills.Status > original.skills.Status;
  const training = sheet.training ?? [];
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [manualDestiny, setManualDestiny] = useState(false);
  const [privateSheet, setPrivateSheet] = useState(Boolean(playerId) && !row);
  const stats = chronicleStats(sheet);
  const set = (patch: Partial<ChronicleSheet>) => setSheet((s) => ({ ...s, ...patch }));
  async function save() {
    if (busy || !canEdit) return;
    setBusy(true);
    setMessage("");
    try {
      if (
        sheet.healthNow != null &&
        (!Number.isInteger(sheet.healthNow) ||
          sheet.healthNow < 0 ||
          sheet.healthNow > stats.health)
      )
        throw new Error(l("health") + " · 0–" + stats.health);
      if (
        sheet.calmNow != null &&
        (!Number.isInteger(sheet.calmNow) || sheet.calmNow < 0 || sheet.calmNow > stats.composure)
      )
        throw new Error(l("calm") + " · 0–" + stats.composure);
      if (blocked) throw new Error("Status excede a Influência autorizada da Casa (Tabela 6-5).");
      const content = serializeChronicleSheet(sheet);
      if (source) {
        const result = await workspaceDb.rpc("save_campaign_record", {
          p_id: source.id,
          p_version: source.version,
          p_title:
            sheet.name === original.name
              ? source.title
              : "Ficha do Personagem — " + sheet.name.trim(),
          p_content: content,
        });
        if (result.error) throw new Error(result.error.message);
      } else {
        const user = await workspaceDb.auth.getUser();
        if (!user.data.user) throw new Error("Sessão expirada.");
        const inserted = await workspaceDb.from("campaign_records").insert({
          id: (creationId.current ??= crypto.randomUUID()),
          house_id: houseId,
          kind: "character",
          title: "Ficha do Personagem — " + sheet.name.trim(),
          content,
          visibility: privateSheet && playerId ? "player" : "house",
          player_id: privateSheet && playerId ? playerId : null,
          created_by: user.data.user.id,
          updated_by: user.data.user.id,
        });
        if (inserted.error) throw new Error(inserted.error.message);
      }
      setMessage(t("workspace.player.saved"));
      onSave();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : l("saveError"));
    } finally {
      setBusy(false);
    }
  }
  if (!canEdit) return null;
  const go = (i: number) => {
    select(i);
    setMessage("");
    const target = (top.current?.clientWidth ?? 0) < 750 ? panel.current : top.current;
    target?.scrollIntoView?.({ block: "start" });
  };
  const numeric = (
    key:
      | "shield"
      | "armorPenalty"
      | "movement"
      | "destiny"
      | "spentDestiny"
      | "xpSpent"
      | "healthNow"
      | "calmNow",
    label: string,
    max?: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={0}
        max={max}
        placeholder={max === undefined ? undefined : String(max)}
        value={sheet[key] ?? ""}
        onChange={(e) => {
          if (key === "destiny") setManualDestiny(true);
          set({
            [key]: e.target.value === "" && key.endsWith("Now") ? null : Number(e.target.value),
          });
        }}
      />
    </label>
  );
  const age = sheet.ageGroup;
  const flaws = age
    ? { child: 0, adolescent: 0, young: 0, adult: 1, middle: 1, old: 2, veryOld: 3, venerable: 4 }[
        age
      ]
    : 0;
  const rules = age && AGE_RULES[age];
  const checks = [...(budget?.violations ?? [])];
  if (!age && step === "review") checks.push(l("age"));
  if (budget && budget.spent < budget.skillBudget)
    checks.push(l("abilities") + " · " + (budget.skillBudget - budget.spent) + " XP");
  if (budget && budget.specialtyAvailable > 0)
    checks.push(l("special") + " · " + budget.specialtyAvailable + " XP");
  if (budget?.reductions) checks.push(l("permission"));
  if (
    budget &&
    budget.spent > budget.skillBudget &&
    !budget.violations.some((v) => v.includes("Experiência de habilidades"))
  )
    checks.push(l("abilities") + " · " + budget.spent + " / " + budget.skillBudget);
  if (flaws > sheet.flaws.split(/[;\n]/).filter((x) => x.trim()).length)
    checks.push(l("required") + " · " + flaws);
  if (age && AGE_GROUPS.indexOf(age) >= 4) {
    const allowed =
      age === "middle"
        ? ["Agilidade", "Atletismo", "Vigor"]
        : ["Agilidade", "Atletismo", "Vigor", "Percepção", "Astúcia", "Luta", "Pontaria"];
    const count = Math.max(1, flaws - 1);
    if (allowed.filter((label) => sheet.flaws.includes("Defeito (" + label + ")")).length < count)
      checks.push(l("required") + " · " + count + " × " + allowed.join(" / "));
  }
  const totals = budget ? (
    <div className="lord-meter" aria-live="polite">
      {(
        [
          ["abilities", budget.spent, budget.skillBudget],
          ["special", budget.specialtySpent, budget.specialtyBudget],
        ] as const
      ).map(([key, spent, limit]) => (
        <div key={key} data-over={spent > limit}>
          <div>
            <span>{l(key)}</span>
            <b>
              {spent} / {limit}
            </b>
          </div>
          <progress max={limit} value={Math.min(limit, spent)} aria-label={l(key)} />
          <small>
            {Math.abs(limit - spent)} {l(spent > limit ? "deficit" : "available")}
          </small>
        </div>
      ))}
    </div>
  ) : step !== "identity" ? (
    <p className="house-notice">{l("ageHint")}</p>
  ) : null;
  return (
    <article
      className="house-hub lord-shell"
      data-heraldry={heraldicHouseKey(houseName) ?? "default"}
      ref={top}
    >
      <LordHeader
        houseName={houseName}
        crest={crest}
        privatePath={privatePath}
        portrait={sheet.portrait}
        title={sheet.name || l("another")}
        subtitle={[sheet.role, rules?.label, sheet.birthYear ? sheet.birthYear + " CV" : null]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <CustomImageUpload
            label={sheet.name || l("lord")}
            hasImage={!!sheet.portrait}
            busy={busy}
            onSave={async (portrait) => {
              set({ portrait });
              return true;
            }}
          />
        }
      />
      <LordStats sheet={sheet} />
      <fieldset className="house-layout" disabled={busy}>
        <aside className="house-sidebar">
          <nav className="lord-steps" aria-label={l("lord")}>
            {steps.map((x, i) => {
              const Icon = icons[i]!;
              return (
                <Button
                  variant="ghost"
                  type="button"
                  key={x}
                  aria-current={i === index ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon size={17} />
                  {l(x)}
                </Button>
              );
            })}
          </nav>
        </aside>
        <div className="house-content lord-card" ref={panel}>
          <div className="lord-row">
            <h3>{l(step)}</h3>
            <small>
              {source
                ? t("workspace.player.version", { version: source.version })
                : String(index + 1).padStart(2, "0") + " / 06"}
            </small>
          </div>
          {step === "identity" && (
            <>
              <div className="lord-grid lord-identity">
                <label>
                  {l("name")}
                  <input
                    required
                    maxLength={160}
                    value={sheet.name}
                    onChange={(e) => set({ name: e.target.value })}
                  />
                </label>
                <label>
                  {l("role")}
                  <input
                    maxLength={160}
                    value={sheet.role}
                    onChange={(e) => set({ role: e.target.value })}
                  />
                </label>
                <label>
                  {l("age")}
                  <select
                    value={age ?? ""}
                    onChange={(e) => {
                      const a = e.target.value as AgeGroup;
                      set({
                        ageGroup: a,
                        ...(!source &&
                        !manualDestiny &&
                        !sheet.spentDestiny &&
                        (!sheet.destiny || sheet.destiny === rules?.initialDestiny)
                          ? { destiny: AGE_RULES[a].initialDestiny ?? 0 }
                          : {}),
                      });
                    }}
                  >
                    <option disabled value="">
                      {l("choose")}
                    </option>
                    {AGE_GROUPS.map((a) => (
                      <option key={a} value={a}>
                        {AGE_RULES[a].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("workspace.player.birth")}
                  <input
                    type="number"
                    min={1}
                    max={9999}
                    value={sheet.birthYear ?? ""}
                    onChange={(e) =>
                      set({ birthYear: e.target.value === "" ? null : Number(e.target.value) })
                    }
                  />
                </label>
                <label>
                  {t("workspace.player.date")}
                  <input
                    value={sheet.birthDate ?? ""}
                    placeholder="1492-03-17"
                    onChange={(e) => set({ birthDate: e.target.value })}
                  />
                </label>
              </div>
              {!source && playerId && (
                <label className="lord-check">
                  <input
                    type="checkbox"
                    checked={privateSheet}
                    onChange={(e) => setPrivateSheet(e.target.checked)}
                  />
                  {l("private")}
                </label>
              )}
              {totals}
              <details className="lord-story">
                <summary>
                  <Feather size={17} />
                  {l("personality")}
                </summary>
                <div className="lord-grid lord-personal">
                  {notes.slice(0, 5).map((k) => (
                    <label key={k} className={k === "story" ? "lord-wide" : ""}>
                      {l(k)}
                      {k === "story" ? (
                        <textarea
                          value={sheet[k] ?? ""}
                          onChange={(e) => set({ [k]: e.target.value })}
                        />
                      ) : (
                        <input
                          value={sheet[k] ?? ""}
                          onChange={(e) => set({ [k]: e.target.value })}
                        />
                      )}
                    </label>
                  ))}
                </div>
              </details>
            </>
          )}
          {step === "abilities" && (
            <>
              {totals}
              <p className="lord-limits">
                {l("limits")} · {statusCap === null ? l("pending") : l("cap") + " · " + statusCap}{" "}
                {rules && " · " + rules.label + " ≤ " + rules.maxCreationSkill}
              </p>
              {sheet.skills.Briga !== 2 && (
                <small>
                  {l("legacy")} · {sheet.skills.Briga}
                </small>
              )}
              <div className="lord-grid lord-abilities">
                {CHARACTER_SKILL_IDS.map((id) => {
                  const label = CHARACTER_SKILL_LABELS[id];
                  return (
                    <div className="lord-rank" key={id}>
                      <div className="lord-row">
                        <strong>{label}</strong>
                        {budget &&
                          ranks[id] <
                            (id === "status"
                              ? Math.min(7, statusCap ?? 2)
                              : (rules?.maxCreationSkill ?? 7)) &&
                          ranks[id] >= 1 && (
                            <small title={l("nextRank")}>
                              {ranks[id] + 1}D ·{" "}
                              {skillCreationCost(ranks[id] + 1) -
                                Math.max(0, skillCreationCost(ranks[id]))}{" "}
                              XP
                            </small>
                          )}
                      </div>
                      <SkillPips
                        skillId={id}
                        max={source ? 10 : 7}
                        value={ranks[id]}
                        onValueChange={(v) =>
                          set(
                            id === "cunning"
                              ? { cunning: v }
                              : { skills: { ...sheet.skills, [label]: v } },
                          )
                        }
                      />
                    </div>
                  );
                })}
              </div>
            </>
          )}
          {step === "special" && (
            <>
              {totals}
              {CHARACTER_SKILL_IDS.filter((id) => SPECIALTY_REGISTRY[id].length).map((id) => (
                <details className="lord-training" key={id}>
                  <summary>
                    {CHARACTER_SKILL_LABELS[id]} · {ranks[id]}D{" "}
                    {training.filter((x) => x.skillId === id).map((x) => " +" + x.bonusDice + "B")}
                  </summary>
                  {SPECIALTY_REGISTRY[id].map((item) => {
                    const same = (x: (typeof training)[number]) =>
                      x.skillId === id && x.specialtyId === item.id;
                    return (
                      <SpecialtyPips
                        key={item.id}
                        label={item.name}
                        max={ranks[id]}
                        bonusDice={training.find(same)?.bonusDice ?? 0}
                        onValueChange={(n) => {
                          const next = training.filter((x) => !same(x));
                          if (n)
                            next.push({
                              skillId: id,
                              specialtyId: item.id,
                              bonusDice: n,
                              verified: true,
                            });
                          set({ training: next });
                        }}
                      />
                    );
                  })}
                </details>
              ))}
              <label>
                {l("recorded")}
                <textarea
                  value={sheet.specialties}
                  onChange={(e) => set({ specialties: e.target.value })}
                />
              </label>
              <small>{l("free")}</small>
            </>
          )}
          {step === "traits" && (
            <>
              <div className="lord-grid">
                {numeric("destiny", l("total"))}
                {numeric("spentDestiny", l("spent"))}
                {numeric("xpSpent", t("workspace.player.xp"))}
              </div>
              {rules && (
                <p>
                  {l("start")} · {rules.initialDestiny ?? l("remaining")} · {l("required")} ·{" "}
                  {flaws}
                </p>
              )}
              <div className="lord-grid">
                <TraitCatalogPicker
                  kind="benefit"
                  value={sheet.qualities}
                  onChange={(qualities) => set({ qualities })}
                />
                <TraitCatalogPicker
                  kind="flaw"
                  value={sheet.flaws}
                  onChange={(flaws) => set({ flaws })}
                />
              </div>
              <small>{t("workspace.character.traits")}</small>
            </>
          )}
          {step === "gear" && (
            <>
              <LordGear sheet={sheet} set={set} />
              <div className="lord-grid">
                {!stats.gear && (
                  <>
                    {numeric("shield", l("shield"))}
                    {numeric("armorPenalty", l("penalty"))}
                    {numeric("movement", t("workspace.player.movement"))}
                  </>
                )}
                {numeric(
                  "healthNow",
                  l("health") + " · " + l("current") + " / " + stats.health,
                  stats.health,
                )}
                {numeric(
                  "calmNow",
                  l("calm") + " · " + l("current") + " / " + stats.composure,
                  stats.composure,
                )}
                {notes.slice(5).map((k) => (
                  <label className="lord-wide" key={k}>
                    {l(k)}
                    <textarea
                      value={sheet[k] ?? ""}
                      onChange={(e) => set({ [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
            </>
          )}
          {step === "review" && (
            <>
              {totals}
              <LordDetails sheet={sheet} />
              <LordGear sheet={sheet} />
              <div className="lord-grid">
                {CHARACTER_SKILL_IDS.map((id) => (
                  <span key={id}>
                    {CHARACTER_SKILL_LABELS[id]} · {ranks[id]}D
                  </span>
                ))}
              </div>
              <p>{sheet.qualities}</p>
              <p>{sheet.flaws}</p>
            </>
          )}
          {step === "review" && checks.length > 0 && (
            <aside className="character-v2-warnings">
              <strong>{l("remaining")}</strong>
              {checks.map((c, i) => (
                <p key={i}>{c}</p>
              ))}
            </aside>
          )}
          {step !== "review" && step !== "identity" && budget && (
            <div role="status">
              {budget.violations.map((v, i) => (
                <p key={i}>{v}</p>
              ))}
              {budget.reductions > 0 && <p>{l("permission")}</p>}
            </div>
          )}
          {blocked && (
            <p role="alert">{statusCap === null ? l("pending") : l("cap") + " · " + statusCap}</p>
          )}
          {message && <p role="alert">{message}</p>}
          <div className="lord-footer">
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (sheet === original || window.confirm(l("discard"))) onCancel();
              }}
            >
              {l("cancel")}
            </Button>
            {index > 0 && (
              <Button type="button" variant="outline" onClick={() => go(index - 1)}>
                <ChevronLeft />
                {l("back")}
              </Button>
            )}
            <Button
              type="button"
              variant={step === "review" ? "default" : "outline"}
              disabled={busy || blocked}
              onClick={() => (sheet.name.trim() ? void save() : setMessage(l("missing")))}
            >
              <Save />
              {t("workspace.player.save")}
            </Button>
            {step !== "review" && (
              <Button type="button" onClick={() => go(index + 1)}>
                {l("next")}
                <ChevronRight />
              </Button>
            )}
          </div>
        </div>
      </fieldset>
    </article>
  );
}
