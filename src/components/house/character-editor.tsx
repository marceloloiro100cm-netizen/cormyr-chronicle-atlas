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
const steps = ["identity", "abilities", "special", "traits", "gear", "review"] as const;
export function ChronicleCharacterEditor({
  row,
  initial,
  houseId,
  houseName,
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
  playerId?: string | undefined;
  canEdit: boolean;
  statusCap: number | null;
  onSave: () => unknown;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  const [sheet, setSheet] = useState<ChronicleSheet>(
    () => initial ?? { ...blankChronicleSheet(), role: "Lorde / Herdeiro" },
  );
  const [source] = useState(row);
  const [original] = useState(sheet);
  const [index, select] = useState(0);
  const step = steps[index];
  const top = useRef<HTMLElement>(null);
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
    top.current?.scrollIntoView?.({ block: "start" });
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
  const totals = budget && (
    <div className="lord-meter" aria-live="polite">
      <div>
        {l("budget")}
        <b>{rules && rules.label}</b>
      </div>
      <div>
        {l("abilities")}
        <b>
          {budget.spent} / {budget.skillBudget}
        </b>
      </div>
      <div>
        {l("special")}
        <b>
          {budget.specialtySpent} / {budget.specialtyBudget}
        </b>
      </div>
      <div>
        {l("start")}
        <b>{budget.initialDestiny ?? "—"}</b>
      </div>
    </div>
  );
  return (
    <article className="lord-card" ref={top}>
      <small>
        {houseName} ·{" "}
        {source ? t("workspace.player.version", { version: source.version }) : l("another")}
      </small>
      <h3>{sheet.name || l("lord")}</h3>
      <div className="lord-meter" aria-live="polite">
        {[
          [l("defense"), stats.combatDefense],
          [l("intrigue"), stats.intrigueDefense],
          [l("health"), stats.health],
          [l("calm"), stats.composure],
        ].map(([key, n]) => (
          <div key={key}>
            {key}
            <b>{n}</b>
          </div>
        ))}
      </div>
      <fieldset disabled={busy}>
        <nav className="lord-steps" aria-label={l("lord")}>
          {steps.map((x, i) => (
            <button
              type="button"
              key={x}
              aria-current={i === index ? "step" : undefined}
              onClick={() => go(i)}
            >
              <span>{i + 1} · </span>
              {l(x)}
            </button>
          ))}
        </nav>
        {step === "identity" && (
          <>
            <div className="lord-grid">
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
                    <input value={sheet[k] ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
                  )}
                </label>
              ))}
            </div>
          </>
        )}
        {step === "abilities" && (
          <>
            {totals}
            <p>
              {statusCap === null ? l("pending") : l("cap") + " · " + statusCap}{" "}
              {rules && " · " + rules.label + " ≤ " + rules.maxCreationSkill}
            </p>
            {sheet.skills.Briga !== 2 && (
              <small>
                {l("legacy")} · {sheet.skills.Briga}
              </small>
            )}
            <div className="lord-grid">
              {CHARACTER_SKILL_IDS.map((id) => {
                const label = CHARACTER_SKILL_LABELS[id];
                return (
                  <div className="lord-rank" key={id}>
                    <strong>{label}</strong>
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
              <details key={id}>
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
                {l("start")} · {rules.initialDestiny ?? l("remaining")} · {l("required")} · {flaws}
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
          <div className="lord-grid">
            {numeric("shield", l("shield"))}
            {numeric("armorPenalty", l("penalty"))}
            {numeric("movement", t("workspace.player.movement"))}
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
                <textarea value={sheet[k] ?? ""} onChange={(e) => set({ [k]: e.target.value })} />
              </label>
            ))}
          </div>
        )}
        {step === "review" && (
          <>
            {totals}
            <LordDetails sheet={sheet} />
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
              {l("back")}
            </Button>
          )}
          <Button
            type="button"
            variant={step === "review" ? "default" : "outline"}
            disabled={busy || blocked}
            onClick={() => (sheet.name.trim() ? void save() : setMessage(l("missing")))}
          >
            {t("workspace.player.save")}
          </Button>
          {step !== "review" && (
            <Button type="button" onClick={() => go(index + 1)}>
              {l("next")}
            </Button>
          )}
        </div>
      </fieldset>
    </article>
  );
}
