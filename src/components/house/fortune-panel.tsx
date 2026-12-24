import { useTranslation } from "@/lib/i18n/context";
import { useEffect, useState } from "react";
import { balances, maxHouseStatus } from "@/lib/house/engine";
import { purchasedFortuneDice, pendingIntrigueBonuses } from "@/lib/house/resource-transactions";
import { Button } from "@/components/ui/button";
import { campaignMonth } from "@/lib/house/regions";
import { rollPreview, availableConversions, conversionRate } from "@/lib/house/fortune";
import { SingleFortune } from "./fortune-board";
import { FortuneResult } from "./fortune-result";
import type { FortuneRecord } from "@/lib/house/fortune-stewards";
import { fortuneRequired } from "@/lib/house/engine";
import {
  RESOURCE_KEYS,
  RESOURCE_NAMES,
  zeroResources,
  type HouseState,
  type Resource,
} from "@/lib/house/types";
type Run = (
  action: "fortune" | "convert" | "alternative" | "action" | "spend_influence" | "redeem_intrigue",
  args: Record<string, unknown>,
  explanation?: string,
) => Promise<boolean>;
export function FortunePanel({
  records = [],
  state,
  admin,
  canEdit,
  busy,
  run,
}: {
  records?: Omit<FortuneRecord, "kind">[];
  state: HouseState;
  admin: boolean;
  canEdit: boolean;
  busy: boolean;
  run: Run;
}) {
  const { t } = useTranslation();
  const maxStatus = maxHouseStatus(balances(state).total.influence);
  const [resource, setResource] = useState<Resource>("wealth"),
    [status, setStatus] = useState(maxStatus),
    [dice, setDice] = useState(""),
    [bonus, setBonus] = useState(""),
    [modifier, setModifier] = useState(0),
    [fortuneStack, setFortuneStack] = useState(""),
    [resourceStack, setResourceStack] = useState<Partial<Record<Resource, string>>>({}),
    [changes, setChanges] = useState(zeroResources()),
    [justification, setJustification] = useState(""),
    [from, setFrom] = useState<Resource>("wealth"),
    [to, setTo] = useState<Resource>("defense"),
    [amount, setAmount] = useState(1),
    [rushed, setRushed] = useState(false),
    [intrigueReason, setIntrigueReason] = useState("");
  useEffect(() => {
    setStatus(maxStatus);
  }, [state.houseId, maxStatus]);
  const parse = (s: string) =>
    s
      .split(/[ ,;]+/)
      .filter(Boolean)
      .map(Number);
  const routes = availableConversions(state),
    monthly = state.actions.filter((a) => a.month === state.month);
  let preview;
  try {
    preview = rollPreview(state, {
      status,
      testDice: parse(dice),
      bonusDice: parse(bonus),
      modifier,
      fortuneStackDice: parse(fortuneStack),
    });
  } catch {
    preview = null;
  }
  const current = state.fortunes.find((f) => f.month === state.month);
  const older = state.fortunes.filter((f) => f.month !== state.month).reverse();
  return (
    <section>
      <h3>
        {t("luck.title")} · {campaignMonth(state.month)}
      </h3>
      {current ? (
        <FortuneResult value={current} />
      ) : state.phase !== "active" ? (
        <p>{t("luck.inactive")}</p>
      ) : (
        <>
          {admin ? (
            <SingleFortune
              state={state}
              busy={busy}
              records={records.map((r) => ({ kind: "character", ...r }))}
              submit={(args) =>
                run("fortune", args, "Sorte da Casa · " + campaignMonth(state.month))
              }
            />
          ) : (
            <p role="status">{t("luck.wait")}</p>
          )}
          {fortuneRequired(state) ? (
            <p>{t("luck.required")}</p>
          ) : (
            <details className="house-ledger">
              <summary>{t("luck.alternative")}</summary>
              <label>
                Recurso pretendido
                <select value={resource} onChange={(e) => setResource(e.target.value as Resource)}>
                  {RESOURCE_KEYS.map((r) => (
                    <option value={r} key={r}>
                      {RESOURCE_NAMES[r]}
                    </option>
                  ))}
                </select>
              </label>
              <p>A alternativa concede +1 sem bônus exclusivos de rolagem.</p>
              <Button
                disabled={
                  busy ||
                  !canEdit ||
                  state.phase !== "active" ||
                  state.fortunes.some((f) => f.month === state.month)
                }
                onClick={() => run("alternative", { resource })}
              >
                Confirmar +1 sem rolagem
              </Button>
            </details>
          )}
        </>
      )}
      <details className="house-ledger">
        <summary>Investir Influência — Sorte ou Intriga</summary>
        <p>
          <strong>Influência disponível:</strong> {balances(state).available.influence}. Os gastos
          são permanentes e registrados no histórico.
        </p>
        <p>
          <strong>Sorte:</strong> pagar 5 Influência por +1D de teste, antes da Sorte do mês.
          Comprados neste mês: <strong>{purchasedFortuneDice(state)}D</strong>.
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={
            busy ||
            !canEdit ||
            state.phase !== "active" ||
            balances(state).available.influence < 5 ||
            state.fortunes.some((f) => f.month === state.month)
          }
          onClick={() =>
            run(
              "spend_influence",
              { kind: "fortune" },
              "5 Influência investidas em +1D na Sorte da Casa antes da rolagem.",
            )
          }
        >
          Comprar +1D na Sorte (−5 Influência)
        </Button>
        <p>
          <strong>Intriga:</strong> pagar 2 Influência por +1B em um teste de Intriga. Bônus
          pendentes: <strong>{pendingIntrigueBonuses(state)}B</strong>.
        </p>
        <Button
          type="button"
          variant="outline"
          disabled={
            busy || !canEdit || state.phase !== "active" || balances(state).available.influence < 2
          }
          onClick={() =>
            run(
              "spend_influence",
              { kind: "intrigue" },
              "2 Influência investidas em +1B para um teste de Intriga.",
            )
          }
        >
          Comprar +1B de Intriga (−2 Influência)
        </Button>
        {(state.influenceBenefits ?? [])
          .filter((b) => b.kind === "intrigue" && !b.redeemed)
          .map((b) => (
            <div key={b.id} className="house-ledger">
              <p>Bônus de Intriga +1B pendente (registro {b.id.slice(0, 8)}).</p>
              <label>
                Em qual Intriga foi utilizado?
                <textarea
                  value={intrigueReason}
                  onChange={(e) => setIntrigueReason(e.target.value)}
                  placeholder="Identifique o teste e o resultado narrativo."
                />
              </label>
              <Button
                type="button"
                disabled={busy || !canEdit || intrigueReason.trim().length < 10}
                onClick={async () => {
                  if (await run("redeem_intrigue", { benefitId: b.id }, intrigueReason.trim()))
                    setIntrigueReason("");
                }}
              >
                Marcar +1B como utilizado
              </Button>
            </div>
          ))}
      </details>
      {admin && !current && state.phase === "active" && (
        <details className="house-ledger">
          <summary>{t("luck.manual")}</summary>
          <p>
            Dados de teste e dados de bônus são separados. Lei e População modificam a Sorte, não os
            atributos. Registre{" "}
            <strong>
              {status +
                (state.vassals ?? []).filter((v) => v.status === "approved").length +
                purchasedFortuneDice(state)}
            </strong>{" "}
            dados de teste: Status, brasões vassalos e +{purchasedFortuneDice(state)}D comprados por
            Influência.
          </p>
          {admin ? (
            <form
              className="campaign-form"
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  "fortune",
                  {
                    status,
                    testDice: parse(dice),
                    bonusDice: parse(bonus),
                    modifier,
                    resource: RESOURCE_KEYS.find((k) => changes[k] !== 0) ?? resource,
                    changes,
                    justification,
                    fortuneStackDice: parse(fortuneStack),
                    resourceStackDice: Object.fromEntries(
                      Object.entries(resourceStack).map(([r, v]) => [r, parse(v)]),
                    ),
                  },
                  justification,
                );
              }}
            >
              <label>
                Responsável / decisão
                <input
                  value={justification}
                  required
                  onChange={(e) => setJustification(e.target.value)}
                />
              </label>
              <p>
                Status máximo do Lorde pela Influência total (Tabela 6-5):{" "}
                <strong>{maxStatus}</strong>. O campo é editável pelo Narrador para representar o
                Status efetivo do responsável.
              </p>
              {status > maxStatus && (
                <p role="alert" className="house-warning">
                  {t("workspace.house.status")}
                </p>
              )}
              <div className="house-input-grid">
                <label>
                  Status
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={status}
                    onChange={(e) => setStatus(Number(e.target.value))}
                  />
                </label>
                <label>
                  Modificador temporário
                  <input
                    type="number"
                    value={modifier}
                    onChange={(e) => setModifier(Number(e.target.value))}
                  />
                </label>
              </div>
              <label>
                Dados de teste (valores de 1 a 6)
                <input
                  value={dice}
                  placeholder="6, 4, 3"
                  onChange={(e) => setDice(e.target.value)}
                />
              </label>
              <label>
                Dados de bônus (Administração)
                <input
                  value={bonus}
                  placeholder="5, 2"
                  onChange={(e) => setBonus(e.target.value)}
                />
              </label>
              <label>
                Dados de acumulação dos bônus de Sorte das posses
                <input
                  value={fortuneStack}
                  placeholder="Ex.: 4, 5 para 2d6"
                  onChange={(e) => setFortuneStack(e.target.value)}
                />
              </label>
              {preview && (
                <div className="house-price-review">
                  <strong>
                    {preview.total} · {preview.outcome}
                  </strong>
                  <small>
                    Dados mantidos {preview.kept.join(", ")} · modificador {preview.modifier}
                  </small>
                </div>
              )}
              <details>
                <summary>Consequências escolhidas pelo Narrador</summary>
                <div className="house-input-grid">
                  {RESOURCE_KEYS.map((r) => (
                    <label key={r}>
                      {RESOURCE_NAMES[r]}
                      <input
                        type="number"
                        value={changes[r]}
                        onChange={(e) => setChanges({ ...changes, [r]: Number(e.target.value) })}
                      />
                    </label>
                  ))}
                </div>
                <h4>Dados de acumulação por recurso</h4>
                {RESOURCE_KEYS.filter((r) => changes[r] !== 0).map((r) => (
                  <label key={r}>
                    {RESOURCE_NAMES[r]} — dados de ganho ou mitigação
                    <input
                      value={resourceStack[r] ?? ""}
                      onChange={(e) => setResourceStack({ ...resourceStack, [r]: e.target.value })}
                    />
                  </label>
                ))}
              </details>
              <p className="house-caption">{t("workspace.house.fortune")}</p>
              <Button disabled={busy || !preview || state.phase !== "active"}>
                Confirmar Sorte e consequências
              </Button>
            </form>
          ) : (
            <p>O Narrador registra e confirma as consequências.</p>
          )}
        </details>
      )}
      <details className="house-ledger">
        <summary>Gerenciar recursos · tabela 6-19</summary>
        <form
          className="campaign-form"
          onSubmit={(e) => {
            e.preventDefault();
            run("convert", { from, to, amount, rushed });
          }}
        >
          <label>
            Origem
            <select
              value={from}
              onChange={(e) => {
                const value = e.target.value as Resource;
                setFrom(value);
                setTo(routes[value]?.[0] ?? "law");
              }}
            >
              {Object.keys(routes).map((r) => (
                <option value={r} key={r}>
                  {RESOURCE_NAMES[r as Resource]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Destino
            <select value={to} onChange={(e) => setTo(e.target.value as Resource)}>
              {routes[from]?.map((r) => (
                <option value={r} key={r}>
                  {RESOURCE_NAMES[r]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Quantidade a receber
            <input
              type="number"
              min={1}
              step={1}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />
          </label>
          <label className="campaign-check">
            <input type="checkbox" checked={rushed} onChange={(e) => setRushed(e.target.checked)} />
            Conversão apressada
          </label>
          <p>
            {routes[from]?.includes(to) ? conversionRate(state, from, to, rushed) : "—"} pontos de{" "}
            {RESOURCE_NAMES[from]} por 1 {RESOURCE_NAMES[to]}. Custos permanentes.
          </p>
          <Button
            disabled={
              busy ||
              !canEdit ||
              state.phase !== "active" ||
              monthly.some((a) => !a.type.startsWith("convert:")) ||
              monthly.length >= 2 ||
              (monthly.length === 0 && rushed) ||
              (monthly.length === 1 && !rushed)
            }
          >
            Confirmar conversão
          </Button>
        </form>
      </details>
      {older.length > 0 && (
        <details className="house-ledger">
          <summary>
            {t("luck.history")} ({older.length})
          </summary>
          {older.map((f, i) => (
            <article key={i}>
              <h4>{campaignMonth(f.month)}</h4>
              <FortuneResult value={f} />
            </article>
          ))}
        </details>
      )}
    </section>
  );
}
