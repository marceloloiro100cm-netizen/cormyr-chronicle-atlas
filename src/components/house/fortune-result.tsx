import { useTranslation } from "@/lib/i18n/context";
import { RESOURCE_NAMES, type Fortune, type Resource } from "@/lib/house/types";
import "./fortune.css";
export const signed = (n: number) => (n > 0 ? "+" + n : String(n));
export const faces = (dice: number[]) => (dice.length ? "[" + dice.join(" · ") + "]" : "");
export function FortuneResult({ value: f }: { value: Fortune }) {
  const { t } = useTranslation();
  const d = f.detail;
  return (
    <div className="luck-result">
      <div className="luck-line">
        <strong>
          {f.outcome}
          {f.mode === "roll" && " · " + f.result}
        </strong>
        {Object.entries(f.changes).map(([key, n]) => (
          <b className={n < 0 ? "luck-loss" : "luck-gain"} key={key}>
            {RESOURCE_NAMES[key as Resource]} {signed(n)}
          </b>
        ))}
      </div>
      {f.mode === "roll" && (
        <details>
          <summary>{t("luck.details")}</summary>
          <p>
            {t("luck.test")} {faces(f.dice)} · {t("luck.admin")} {f.bonusDice.length}B{" "}
            {faces(f.bonusDice)}
          </p>
          {d && (
            <>
              <p>
                {t("luck.status")} {d.status}D · {t("luck.vassals")} {d.vassalDice}D ·{" "}
                {t("luck.influence")} {d.influenceDice}D
              </p>
              <p>
                {RESOURCE_NAMES.law} {signed(d.law)} · {RESOURCE_NAMES.population}{" "}
                {signed(d.population)}{" "}
                {d.relief > 0 && "(" + t("luck.loss") + " +" + d.relief + ")"} · {t("luck.hold")}{" "}
                {signed(d.holdings)} {faces(d.stack)} · {t("luck.extra")} {signed(d.temporary)}{" "}
                {d.math > 0 && " · " + t("luck.math") + " +" + d.math}
              </p>
              <p>
                {t("luck.kept")} {faces(d.kept)} {signed(f.modifier)} = <strong>{f.result}</strong>
              </p>
              {d.sources?.length > 0 && (
                <small>
                  {t("luck.hold")} · {d.sources.join(", ")}
                </small>
              )}
              {d.effects.map((e) => (
                <p key={e.resource}>
                  <strong>{RESOURCE_NAMES[e.resource]}</strong> · {t("luck.base")} {signed(e.base)}{" "}
                  {e.die > 0 && faces([e.die])} · {t(e.base > 0 ? "luck.gain" : "luck.loss")}{" "}
                  {signed(e.adjustment)} {faces(e.stack)} {e.penalty > 0 && " − " + e.penalty} →{" "}
                  <strong>{signed(f.changes[e.resource] ?? 0)}</strong>
                </p>
              ))}
            </>
          )}
          {!d && (
            <p>
              {t("luck.extra")} {signed(f.modifier)}
            </p>
          )}
          <small>{f.source?.split(" · dados de efeitos:")[0]}</small>
        </details>
      )}
    </div>
  );
}
