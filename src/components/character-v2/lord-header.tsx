import type { ReactNode } from "react";
import { Shield, HeartPulse, Brain, Footprints, MessageCircle, Star } from "lucide-react";
import { HouseHeaderCrest } from "@/components/house/house-header-crest";
import { heraldicHouseKey } from "@/lib/house/heraldry";
import { isCustomImageDataUrl } from "@/lib/house/custom-images";
import { chronicleStats, type ChronicleSheet } from "@/lib/house/character-sheet";
import { useTranslation } from "@/lib/i18n/context";
import "@/components/house/heraldic-themes.css";
import "./lord.css";

export type LordHouse = {
  houseName: string;
  crest?: string | null | undefined;
  privatePath?: string | null | undefined;
};
export function LordHeader({
  houseName,
  crest,
  privatePath,
  title,
  subtitle,
  actions,
  portrait,
}: LordHouse & {
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  portrait?: string | undefined;
}) {
  const { t } = useTranslation();
  return (
    <header className="house-header lord-hero">
      {isCustomImageDataUrl(portrait) ? (
        <div className="lord-portrait">
          <img src={portrait} alt={title} />
        </div>
      ) : (
        <HouseHeaderCrest
          houseName={houseName}
          theme={heraldicHouseKey(houseName)}
          crest={crest ?? null}
          privatePath={privatePath}
        />
      )}
      <div className="lord-title">
        <p className="campaign-eyebrow">
          {houseName} · {t("lord.lord")}
        </p>
        <h2>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {actions && <div className="lord-actions">{actions}</div>}
    </header>
  );
}
export function LordStats({ sheet }: { sheet: ChronicleSheet }) {
  const { t } = useTranslation(),
    s = chronicleStats(sheet);
  const stats = [
    [Shield, "defense", s.combatDefense],
    [HeartPulse, "health", (sheet.healthNow ?? s.health) + " / " + s.health],
    [MessageCircle, "intrigue", s.intrigueDefense],
    [Brain, "calm", (sheet.calmNow ?? s.composure) + " / " + s.composure],
    [Footprints, "move", s.movement + " m"],
    [Star, "fate", sheet.destiny - sheet.spentDestiny + " / " + sheet.destiny],
  ] as const;
  return (
    <div className="military-sheet-stats lord-stats" aria-live="polite">
      {stats.map(([Icon, k, value]) => (
        <div key={k}>
          <Icon aria-hidden size={20} />
          <span>{t("lord." + k)}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
