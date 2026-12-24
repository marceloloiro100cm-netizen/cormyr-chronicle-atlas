import { useState } from "react";
import { Backpack, Shield, Swords, Trash2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n/context";
import type { ChronicleSheet } from "@/lib/house/character-sheet";
import { armor, weapons, supplies, type Weapon } from "@/lib/character-v2/arsenal";
import {
  newKit,
  resolveKit,
  resolveHit,
  attackRoll,
  quality,
  type Kit,
} from "@/lib/character-v2/loadout";
const groups = Array.from(new Set(weapons.map((x) => x.specialty)));
const price = (x: { gp: number | null; kg: number | null }) =>
  [x.kg != null ? x.kg + " kg" : "", x.gp != null ? x.gp + " gp" : ""].filter(Boolean).join(" · ");
const reserves = [...armor.slice(1), ...weapons.filter((x) => x.kg)].map((x) => ({
  name: "id" in x ? x.name + " · " + (x as Weapon).specialty : x.name,
  bulk: x.bulk,
  cost: price(x),
}));
const items = [
  ...Object.entries(supplies).map(([name, cost]) => ({ name, bulk: 0, cost })),
  ...reserves,
];
export function LordGear({
  sheet,
  set,
}: {
  sheet: ChronicleSheet;
  set?: (patch: Partial<ChronicleSheet>) => void;
}) {
  const { t } = useTranslation(),
    l = (k: string) => t("lord." + k);
  const [choice, choose] = useState(""),
    [degree, success] = useState(1),
    [va, protect] = useState(0),
    [distance, range] = useState(1);
  const k = sheet.kit ?? newKit();
  const change = (p: Partial<Kit>) => set?.({ kit: { ...k, ...p } });
  const g = resolveKit(sheet),
    a = g.attack,
    w = a.weapon;
  const hit = resolveHit(a, degree, va, distance);
  const [simulating, simulate] = useState(false);
  const rangeCost = simulating ? hit.rangePenalty : 0;
  const tooFar = w.traits.includes("Comprida") && distance > 3;
  const button = (
    <Button
      type="button"
      variant="outline"
      onClick={() => change({ manual: !!sheet.kit && !k.manual })}
    >
      {l(!sheet.kit || k.manual ? "book" : "manual")}
    </Button>
  );
  if (!sheet.kit || k.manual)
    return set ? (
      <div className="lord-row">
        {button}
        <small>{l("autoHint")}</small>
      </div>
    ) : null;
  const weaponSelect = (side: "main" | "secondary", weapon?: Weapon) => {
    const q = side === "main" ? "mainQuality" : "secondaryQuality";
    return (
      <section className="lord-weapon">
        <label>
          {l(side)}
          <select
            value={k[side]}
            onChange={(e) =>
              change({ [side]: e.target.value, [q]: 1, attack: "main", twoHands: false })
            }
          >
            {side === "secondary" && <option value="">{l("freeHand")}</option>}
            {groups.map((group) => (
              <optgroup key={group} label={group}>
                {weapons
                  .filter(
                    (x) =>
                      x.specialty === group &&
                      (side === "main" || (!x.ranged && !x.traits.includes("Duas Mãos"))),
                  )
                  .map((x) => (
                    <option value={x.id} key={x.id}>
                      {x.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        {weapon && (
          <>
            <label>
              {l("quality")}
              <select value={k[q]} onChange={(e) => change({ [q]: Number(e.target.value) })}>
                {quality.map((x, i) => (
                  <option key={x} value={i}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
            <small>
              {weapon.specialty} · {l("training")} {weapon.training}B{" "}
              {weapon.reach !== null && " · " + l("reach") + " " + weapon.reach + " m"}
            </small>
            <small>{[weapon.traits, price(weapon)].filter(Boolean).join(" · ")}</small>
          </>
        )}
      </section>
    );
  };
  const adjust = (i: number, p: Partial<Kit["possessions"][number]>) =>
    change({ possessions: k.possessions.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  const cargo = items.find((x) => x.name === choice);
  return (
    <div className="lord-gear">
      {set && (
        <>
          <div className="lord-row">
            <h4>
              <Shield />
              {l("armor")}
            </h4>
            {button}
          </div>
          <label>
            <select
              aria-label={l("armor")}
              value={k.armor}
              onChange={(e) => change({ armor: e.target.value })}
            >
              {armor.map((x) => (
                <option key={x.name} value={x.name}>
                  {x.name} · VA {x.va} · {l("bulk")} {x.bulk} · {l("penalty")} −{x.penalty}
                </option>
              ))}
            </select>
          </label>
          <small>{price(g.worn)}</small>
        </>
      )}
      <div className="military-sheet-stats lord-gear-summary">
        {[
          [l("va"), g.worn.va],
          [l("penalty"), "−" + g.worn.penalty],
          [l("bulk"), g.bulk],
          [l("run"), g.running + " m"],
        ].map(([key, v]) => (
          <div key={key}>
            <span>{key}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <details>
        <summary>{l("math")}</summary>
        <p>
          {l("bulk")} = {g.worn.bulk} + {g.main.bulk} + {g.secondary?.bulk ?? 0} + {g.spare}
        </p>
        <p>
          {l("move")} = {g.base} + {Math.floor(g.runB / 2)} (Correr {g.runB}B) −{" "}
          {Math.floor(g.bulk / 2)} ({l("bulk")}) ≥ 1 m
        </p>
        <p>
          {l("run")} = 4 × {g.movement} − {g.bulk} ≥ 4 m
        </p>
        <p>
          {l("defensive")} · +{g.defense}
        </p>
        <p>
          {l("defense")} = {sheet.skills.Agilidade} + {sheet.skills.Atletismo} +{" "}
          {sheet.skills.Percepção} + {g.defense} − {g.worn.penalty}
        </p>
        <p>Agilidade · −{g.worn.penalty}</p>
        <p>{l("guardHint")}</p>
      </details>
      {set && (
        <>
          <h4>
            <Swords />
            {l("action")}
          </h4>
          <div className="lord-grid">
            {weaponSelect("main", g.main)}
            {weaponSelect("secondary", g.secondary)}
          </div>
          <div className="lord-row">
            <label>
              {l("mode")}
              <select
                value={k.attack}
                onChange={(e) => change({ attack: e.target.value as Kit["attack"] })}
              >
                <option value="main">
                  {l("action")} · {g.main.name}
                </option>
                {g.secondary && (
                  <option value="secondary">
                    {l("action")} · {g.secondary.name}
                  </option>
                )}
                {!!g.secondary?.off && !g.main.ranged && <option value="dual">{l("dual")}</option>}
                <option value="guard">{l("guard")}</option>
              </select>
            </label>
            <label className="lord-check">
              <input
                type="checkbox"
                checked={k.mounted}
                onChange={(e) => change({ mounted: e.target.checked })}
              />
              {l("mount")}
            </label>
            {!g.secondary && g.main.traits.includes("Adaptável") && (
              <label className="lord-check">
                <input
                  type="checkbox"
                  checked={k.twoHands}
                  onChange={(e) => change({ twoHands: e.target.checked })}
                />
                {l("grip")}
              </label>
            )}
          </div>
        </>
      )}
      {g.guard ? (
        <div className="lord-hit">
          <strong>
            {l("guard")} · +{g.defense}
          </strong>
        </div>
      ) : (
        <div className="lord-hit">
          <div className="lord-row">
            <strong>
              {w.name} · {a.skill} {attackRoll(a, rangeCost)}
            </strong>
            <strong>
              {l("damage")} · {a.damage}
            </strong>
          </div>
          {!set && w.traits && <p>{w.traits}</p>}
          <small>
            {w.specialty} {a.trained}B − {w.training}B · {w.basis}
            {w.basis !== "Nenhum" && " " + sheet.skills[w.basis]}
            {w.damage !== 0 && " " + (w.damage > 0 ? "+" : "") + w.damage}
            {a.force > 0 && " + " + a.force + " (Força)"}
            {a.grip > 0 && " + 1 (Adaptável)"}
            {a.off > 0 && " + " + a.off + " (Mão Inábil)"}
            {a.quality === "Extraordinária" && " + 1 (Extraordinária)"}
          </small>
          {a.penalty + rangeCost > 0 && (
            <p className="lord-limits">
              {[
                a.missing > 0 && l("training") + " −" + a.missing + "D",
                a.quality === "Baixa" && l("quality") + " −1D",
                g.secondary && w.traits.includes("Duas Mãos") && "Duas Mãos −2D",
                k.mounted && w.traits.includes("Desajeitada") && "Desajeitada −2D",
                !k.mounted && w.traits.includes("Montada") && "Montada −2D",
                rangeCost > 0 && l("distance") + " −" + rangeCost + "D",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          )}
          <details open={simulating} onToggle={(e) => simulate(e.currentTarget.open)}>
            <summary>{l("hit")}</summary>
            <div className="lord-grid">
              <label>
                {l("degree")}
                <select value={degree} onChange={(e) => success(Number(e.target.value))}>
                  {[1, 2, 3, 4].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <label>
                {l("target")}
                <input
                  type="number"
                  min={0}
                  value={va}
                  onChange={(e) => protect(Math.max(0, Math.floor(Number(e.target.value))))}
                />
              </label>
              {(w.ranged || w.traits.includes("Comprida")) && (
                <label>
                  {l("distance")}
                  <input
                    type="number"
                    min={0}
                    value={distance}
                    onChange={(e) => range(Math.max(0, Number(e.target.value)))}
                  />
                </label>
              )}
            </div>
            {tooFar ? (
              <p role="alert">{l("reach")} · 3 m</p>
            ) : (
              <output>
                {l("after")} · {a.damage} × {degree} − {hit.va} VA = <b>{hit.damage}</b>
              </output>
            )}
            {w.pierce > 0 && (
              <p>
                Perfurante {w.pierce} · VA {va} → {hit.va}
              </p>
            )}
          </details>
        </div>
      )}
      {set && (
        <details className="lord-stash">
          <summary>
            <Backpack />
            {l("stash")} ({k.possessions.length})
          </summary>
          <small>{l("loadHint")}</small>
          <div className="lord-row">
            <label>
              {l("item")}
              <select value={choice} onChange={(e) => choose(e.target.value)}>
                <option value="">{l("choose")}</option>
                {items.map((x) => (
                  <option key={x.name} value={x.name}>
                    {x.name} · {x.cost}
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              disabled={!cargo}
              onClick={() => {
                if (!cargo) return;
                const i = k.possessions.findIndex((x) => x.name === choice);
                if (i >= 0) adjust(i, { quantity: k.possessions[i]!.quantity + 1 });
                else
                  change({
                    possessions: [
                      ...k.possessions,
                      { name: choice, bulk: cargo.bulk, quantity: 1, carried: false },
                    ],
                  });
              }}
            >
              <Plus />
              {l("add")}
            </Button>
          </div>
          {k.possessions.map((x, i) => (
            <div className="lord-row lord-item" key={x.name}>
              <b>{x.name}</b>
              <label>
                {l("quantity")}
                <input
                  type="number"
                  min={1}
                  value={x.quantity}
                  onChange={(e) =>
                    adjust(i, { quantity: Math.max(1, Math.floor(Number(e.target.value))) })
                  }
                />
              </label>
              <label className="lord-check">
                <input
                  type="checkbox"
                  checked={x.carried}
                  onChange={(e) => adjust(i, { carried: e.target.checked })}
                />
                {l("carry")} · {l("bulk")} {x.quantity * x.bulk}
              </label>
              <Button
                type="button"
                variant="outline"
                aria-label={l("remove") + " " + x.name}
                onClick={() => change({ possessions: k.possessions.filter((_, j) => i !== j) })}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </details>
      )}
    </div>
  );
}
