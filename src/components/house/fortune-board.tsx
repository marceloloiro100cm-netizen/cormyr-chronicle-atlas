import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Dices } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { useServerFn } from "@/lib/visual-preview/server-fn";
import { houseOperation } from "@/lib/house/house.functions";
import { workspaceDb } from "@/lib/firebase-workspace/db";
import { invalidateWorkspaceReads } from "@/lib/firebase-workspace/client";
import { useCampaignTime } from "@/lib/calendar/campaign-time";
import { calendarMonthIndex } from "@/lib/house/calendar-consistency";
import { campaignMonth } from "@/lib/house/regions";
import { fortuneFactors, type FortunePlan } from "@/lib/house/fortune";
import { fortuneRequired } from "@/lib/house/engine";
import { stewards, type FortuneRecord, type Steward } from "@/lib/house/fortune-stewards";
import { RESOURCE_KEYS, RESOURCE_NAMES, type HouseState, type Resource } from "@/lib/house/types";
import { Button } from "@/components/ui/button";
import { FortuneResult, signed } from "./fortune-result";

type House = { id: string; name: string };
type Group = { id: string; label: string; houses: House[] };
type Props = { groups: Group[]; records: FortuneRecord[]; playerIds: string[] };
type Choice = FortunePlan & { person: number };
function defaults(state: HouseState, people: Steward[]): Choice {
  const assigned = people.filter((p) => p.assigned);
  const p = assigned.length === 1 ? assigned[0] : people.length === 1 ? people[0] : undefined;
  return {
    month: state.month,
    resource: "random",
    modifier: 0,
    person: p ? people.indexOf(p) : -1,
    status: p?.status ?? fortuneFactors(state).cap,
    administration: p?.administration ?? 0,
    math: p?.math ?? 0,
  };
}
function valid(c: Choice, cap: number) {
  return (
    Number.isInteger(c.status) &&
    c.status >= 1 &&
    c.status <= cap &&
    Number.isInteger(c.administration) &&
    c.administration >= 0 &&
    c.administration <= c.status &&
    Number.isInteger(c.modifier) &&
    Math.abs(c.modifier) <= 100 &&
    Number.isInteger(c.math) &&
    Number(c.math) >= 0 &&
    Number(c.math) <= 10 &&
    (!c.math || (c.status >= 3 && c.administration >= 1))
  );
}
function payload(c: Choice) {
  const { person, secondary, ...plan } = c;
  return { ...plan, mode: "automatic", ...(secondary ? { secondary } : {}) };
}
function Fields({
  state,
  people,
  c,
  update,
}: {
  state: HouseState;
  people: Steward[];
  c: Choice;
  update: (next: Choice) => void;
}) {
  const { t } = useTranslation();
  const f = fortuneFactors(state);
  const raw = f.ledger.raw.fortune;
  const number = (
    key: "status" | "administration" | "modifier" | "math",
    min: number,
    max: number,
  ) => (
    <input
      type="number"
      min={min}
      max={max}
      value={c[key] ?? 0}
      onChange={(e) => update({ ...c, [key]: Number(e.target.value) })}
    />
  );
  return (
    <>
      <p>
        {t("luck.test")}{" "}
        <strong>
          {c.status + f.vassalDice + f.influenceDice}D + {c.administration}B
        </strong>{" "}
        · {RESOURCE_NAMES.law} {signed(f.law)} · {RESOURCE_NAMES.population}{" "}
        {signed(f.population + f.relief)} · {t("luck.hold")}{" "}
        {raw <= 1 ? signed(raw) : raw <= 3 ? "+1d3" : "+" + stackingDiceCount(raw) + "d6"}{" "}
        {f.flat !== 0 && signed(f.flat)}
      </p>
      <small>
        {t("luck.cap")} {f.cap}D · {t("luck.vassals")} +{f.vassalDice}D · {t("luck.influence")} +
        {f.influenceDice}D
      </small>
      <div className="luck-fields">
        {people.length > 0 && (
          <label>
            {t("luck.person")}
            <select
              value={c.person}
              onChange={(e) => {
                const person = Number(e.target.value),
                  p = people[person];
                update({
                  ...c,
                  person,
                  status: p?.status ?? f.cap,
                  administration: p?.administration ?? 0,
                  math: p?.math ?? 0,
                });
              }}
            >
              <option value={-1}>{t("luck.cap")}</option>
              {people.map((p, i) => (
                <option key={i} value={i}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label>
          {t("luck.status")} (D){number("status", 1, f.cap)}
        </label>
        <label>
          {t("luck.admin")} (B){number("administration", 0, c.status)}
        </label>
        <label>
          {t("luck.extra")}
          {number("modifier", -100, 100)}
        </label>
        <label>
          {t("luck.target")}
          <select
            value={c.resource}
            onChange={(e) =>
              update({ ...c, resource: e.target.value as Choice["resource"], secondary: undefined })
            }
          >
            <option value="random">{t("luck.random")}</option>
            {RESOURCE_KEYS.map((r) => (
              <option key={r} value={r}>
                {RESOURCE_NAMES[r]}
              </option>
            ))}
          </select>
        </label>
        {c.resource !== "random" && (
          <label>
            {t("luck.second")}
            <select
              value={c.secondary ?? ""}
              onChange={(e) =>
                update({ ...c, secondary: (e.target.value as Resource) || undefined })
              }
            >
              <option value="">{t("luck.none")}</option>
              {RESOURCE_KEYS.filter((r) => r !== c.resource).map((r) => (
                <option key={r} value={r}>
                  {RESOURCE_NAMES[r]}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {c.person < 0 && c.status === f.cap && <p>{t("luck.fallback")}</p>}
      <details open={!!c.math}>
        <summary>{t("luck.math")}</summary>
        <div className="luck-fields">
          <label>
            {t("luck.math")} (+1 {RESOURCE_NAMES.wealth}){number("math", 0, 10)}
          </label>
        </div>
      </details>
      {f.ledger.unreconciled.length > 0 && (
        <p role="alert">
          {t("luck.legacy")} · {f.ledger.unreconciled.map((h) => h.name).join(", ")}
        </p>
      )}
      {!valid(c, f.cap) && <p role="alert">{t("luck.check")}</p>}
    </>
  );
}

import { stackingDiceCount } from "@/lib/house/stacking";
export function SingleFortune({
  state,
  records,
  busy,
  submit,
}: {
  state: HouseState;
  records: FortuneRecord[];
  busy: boolean;
  submit: (args: Record<string, unknown>) => void;
}) {
  const { t } = useTranslation(),
    people = stewards(records, state.houseId);
  const [choice, set] = useState(() => defaults(state, people));
  return (
    <div className="luck-board">
      <Fields state={state} people={people} c={choice} update={set} />
      <Button
        type="button"
        className="luck-go"
        disabled={busy || !valid(choice, fortuneFactors(state).cap)}
        onClick={() => submit(payload(choice))}
      >
        <Dices />
        {t("luck.apply")}
      </Button>
    </div>
  );
}

export function FortuneBoard({ groups, records, playerIds }: Props) {
  const { t } = useTranslation(),
    clock = useCampaignTime(),
    qc = useQueryClient(),
    operation = useServerFn(houseOperation);
  const month = clock.data && !clock.isError ? calendarMonthIndex(clock.data) : null;
  const [choices, set] = useState<Record<string, Choice>>({});
  const [pending, setPending] = useState(""),
    [errors, setErrors] = useState<Record<string, string>>({});
  const lock = useRef(false),
    keys = useRef(new Map<string, string>()),
    [saved, save] = useState<string[]>([]);
  const sheets = useQuery({
    enabled: month !== null,
    queryKey: ["fortune-board", month],
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    queryFn: async () => {
      const { data, error } = await workspaceDb
        .from("noble_house_sheets")
        .select("house_id,state,version");
      if (error || !data) throw Error(t("luck.fail"));
      return data;
    },
  });
  const rows = useMemo(
    () =>
      groups.map((g) => ({
        ...g,
        rows: g.houses.map((h) => {
          const sheet = sheets.data?.find((s) => s.house_id === h.id);
          const state = sheet?.state as unknown as HouseState | undefined;
          const key = h.id + "-" + sheet?.version + "-" + month;
          const current = state?.fortunes?.find((f) => f.month === month);
          const ready =
            state?.schemaVersion === 1 &&
            state.houseId === h.id &&
            state.phase === "active" &&
            state.month === month &&
            Number.isInteger(sheet?.version);
          const people = ready && !current ? stewards(records, h.id) : [];
          const eligible = !!ready && !current && !saved.includes(key);
          return {
            ...h,
            state,
            version: sheet?.version,
            key,
            current,
            ready,
            eligible,
            people,
            player: playerIds.includes(h.id),
          };
        }),
      })),
    [groups, sheets.data, month, records, saved, playerIds],
  );
  const flat = rows.flatMap((g) => g.rows);
  const selected = [
    ...new Map(flat.filter((r) => r.eligible && choices[r.key]).map((r) => [r.id, r])).values(),
  ];
  const toggle = (list: typeof flat, on: boolean) =>
    set((prev) => {
      const next = { ...prev };
      for (const r of list)
        if (on && r.eligible && r.state) next[r.key] ??= defaults(r.state, r.people);
        else delete next[r.key];
      return next;
    });
  async function apply() {
    if (lock.current || !selected.length) return;
    lock.current = true;
    setErrors({});
    try {
      for (const r of selected) {
        setPending(r.name);
        try {
          const args = payload(choices[r.key]!),
            hash = JSON.stringify([r.key, args]);
          if (!keys.current.has(hash)) keys.current.set(hash, crypto.randomUUID());
          await operation({
            data: {
              action: "fortune",
              args,
              houseId: r.id,
              version: r.version!,
              key: keys.current.get(hash)!,
              explanation: "Sorte da Casa · " + campaignMonth(args.month),
            },
          });
          save((prev) => [...prev, r.key]);
        } catch (e) {
          setErrors((prev) => ({
            ...prev,
            [r.id]: e instanceof Error ? e.message : t("luck.fail"),
          }));
        }
      }
      invalidateWorkspaceReads();
      await Promise.all([
        sheets.refetch(),
        ...selected.map((r) => qc.invalidateQueries({ queryKey: ["noble-house", r.id] })),
      ]);
    } finally {
      lock.current = false;
      setPending("");
    }
  }
  if (clock.isPending || (month !== null && sheets.isPending))
    return <p role="status">{t("luck.loading")}</p>;
  if (month === null || sheets.isError)
    return (
      <p role="alert">
        {t("luck.fail")}{" "}
        <Button
          onClick={() => {
            void clock.refetch();
            void sheets.refetch();
          }}
        >
          {t("luck.refresh")}
        </Button>
      </p>
    );
  return (
    <section className="luck-board">
      <div className="luck-bar">
        <h3>
          {t("luck.title")} · {campaignMonth(month)}
        </h3>
        <Button
          variant="outline"
          disabled={!!pending || sheets.isFetching}
          onClick={() => {
            invalidateWorkspaceReads();
            void sheets.refetch();
            void clock.refetch();
          }}
        >
          {t("luck.refresh")}
        </Button>
      </div>
      <p>{t("luck.plan")}</p>
      <fieldset disabled={!!pending || sheets.isFetching}>
        {rows.map((g) => {
          const candidates = g.rows.filter((r) => r.eligible && r.player);
          const all = candidates.every((r) => choices[r.key]);
          return (
            g.rows.length > 0 && (
              <section key={g.id}>
                <div className="luck-bar">
                  <strong>{g.label}</strong>
                  {candidates.length > 0 && (
                    <Button type="button" variant="ghost" onClick={() => toggle(candidates, !all)}>
                      {t(all ? "luck.clear" : "luck.all")} ({candidates.length})
                    </Button>
                  )}
                </div>
                {g.rows.map((r) => {
                  const c = choices[r.key];
                  const factors = c && r.eligible && r.state ? fortuneFactors(r.state) : null;
                  return (
                    <article
                      key={r.key}
                      className={"luck-row" + (r.eligible && c ? " luck-picked" : "")}
                    >
                      <div className="luck-bar">
                        <label className="luck-mark">
                          <input
                            type="checkbox"
                            checked={!!c && r.eligible}
                            disabled={!r.eligible}
                            onChange={(e) => toggle([r], e.target.checked)}
                          />
                          {r.name}
                        </label>
                        {r.current ? (
                          <FortuneResult value={r.current} />
                        ) : saved.includes(r.key) ? (
                          <b>{t("luck.done")}</b>
                        ) : !r.ready ? (
                          <small>
                            {r.state?.phase === "active"
                              ? campaignMonth(r.state.month) + " · " + t("luck.checkMonth")
                              : t("luck.inactive")}
                          </small>
                        ) : r.state && fortuneRequired(r.state) ? (
                          <small>{t("luck.required")}</small>
                        ) : null}
                      </div>
                      {c && factors && r.state && (
                        <details
                          open={!valid(c, factors.cap) || !!factors.ledger.unreconciled.length}
                        >
                          <summary>
                            {r.people[c.person]?.name ?? t("luck.cap")} ·{" "}
                            {c.status + factors.vassalDice + factors.influenceDice}D +{" "}
                            {c.administration}B ·{" "}
                            {c.resource === "random"
                              ? t("luck.random")
                              : RESOURCE_NAMES[c.resource]}{" "}
                            {c.secondary && " + " + RESOURCE_NAMES[c.secondary]}{" "}
                            {c.modifier !== 0 && signed(c.modifier)}{" "}
                            {c.math ? " · " + t("luck.math") + " +" + c.math : null}
                          </summary>
                          <Fields
                            state={r.state}
                            people={r.people}
                            c={c}
                            update={(next) => set((prev) => ({ ...prev, [r.key]: next }))}
                          />
                        </details>
                      )}
                      {!r.current && errors[r.id] && <p role="alert">{errors[r.id]}</p>}
                    </article>
                  );
                })}
              </section>
            )
          );
        })}
      </fieldset>
      <div className="luck-bar luck-foot" aria-live="polite">
        <Button variant="ghost" disabled={!!pending || !selected.length} onClick={() => set({})}>
          {t("luck.clear")}
        </Button>
        <Button
          className="luck-go"
          disabled={
            !!pending ||
            sheets.isFetching ||
            !selected.length ||
            selected.some((r) => !valid(choices[r.key]!, fortuneFactors(r.state!).cap))
          }
          onClick={apply}
        >
          <Dices />
          {pending
            ? t("luck.working") + " · " + pending
            : t("luck.apply") + " (" + selected.length + ")"}
        </Button>
      </div>
    </section>
  );
}
