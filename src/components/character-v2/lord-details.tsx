import { useTranslation } from "@/lib/i18n/context";
import { lordDetails } from "@/lib/character-v2/lord";
import type { ChronicleSheet } from "@/lib/house/character-sheet";
import "./lord.css";

export function LordDetails({ sheet }: { sheet: ChronicleSheet }) {
  const { t } = useTranslation();
  return (
    <dl className="lord-details">
      {lordDetails(sheet)
        .filter(
          ([key]) =>
            ![
              "health",
              "calm",
              "total",
              "workspace.player.movement",
              ...(sheet.kit && !sheet.kit.manual
                ? ["penalty", "bulk", "run", "action", "shield"]
                : []),
            ].includes(key),
        )
        .map(([key, value]) => (
          <div key={key} className={value.length > 50 ? "lord-wide" : ""}>
            <dt>{t(key.includes(".") ? key : "lord." + key)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
    </dl>
  );
}
