import { useState } from "react";
import { useTranslation } from "@/lib/i18n/context";
import { workspaceDb } from "@/lib/firebase-workspace/db";
import { Button } from "@/components/ui/button";
import type { RecordRow } from "@/components/players/shared";
import { RecordEditor } from "@/components/players/records";
import { parseFichaPersonagem } from "@/lib/ficha";

// Only replace cells deliberately changed by the player. Keep quotes, whitespace,
// extra columns, blank lines and the original line endings of the workbook.
export function importedRows(content: string) {
  const sheet = parseFichaPersonagem(content);
  const lines = content.split(/(\r?\n)/);
  const clean = (cell: string) =>
    cell
      .trim()
      .replace(/^["“]|["”]$/g, "")
      .trim();
  let cursor = 0,
    started = false;
  return lines.flatMap((line, i) => {
    const parts = line.split("·").map(clean);
    if (/^gradua[cç][aã]o$/i.test(parts[0] ?? "") && /^habilidade$/i.test(parts[1] ?? "")) {
      started = true;
      return [];
    }
    const skill = sheet.habilidades[cursor];
    if (!started || !skill || parts[1] !== skill.nome || Number(parts[0]) !== skill.graduacao)
      return [];
    cursor++;
    return [{ ...skill, line: i, hasSpecial: parts.length >= 3 }];
  });
}
export function replaceCell(content: string, line: number, index: number, value: string) {
  if (/[·\r\n]/.test(value)) return content;
  const lines = content.split(/(\r?\n)/);
  const cells = lines[line]!.split("·");
  cells[index] = cells[index]!.replace(
    /^(\s*["“]?\s*).*?(\s*["”]?\s*)$/,
    (_, a, b) => a + value + b,
  );
  lines[line] = cells.join("·");
  return lines.join("");
}
export function ImportedEditor({
  row,
  onSave,
  onCancel,
  cap,
}: {
  row: RecordRow;
  onSave: () => void;
  onCancel: () => void;
  cap: number | null;
}) {
  const { t } = useTranslation();
  const [source] = useState(row);
  const [content, update] = useState(source.content);
  const [busy, setBusy] = useState(false);
  const [error, report] = useState("");
  const skills = importedRows(source.content);
  const values = parseFichaPersonagem(content).habilidades;
  async function save() {
    setBusy(true);
    try {
      const result = await workspaceDb.rpc("save_campaign_record", {
        p_id: source.id,
        p_version: source.version,
        p_title: source.title,
        p_content: content,
      });
      if (result.error) report(result.error.message);
      else onSave();
    } catch {
      report(t("lord.saveError"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="lord-card">
      <h3>{source.title}</h3>
      {skills.length > 0 &&
        skills.length === values.length &&
        skills.every((x) => x.graduacao >= 1 && x.graduacao <= 10) && (
          <fieldset disabled={busy}>
            {skills.map((x, i) => (
              <div key={x.line} className="lord-grid">
                <label>
                  {x.nome}
                  <select
                    value={values[i]?.graduacao}
                    onChange={(e) => update(replaceCell(content, x.line, 0, e.target.value))}
                  >
                    {Array.from(
                      {
                        length: Math.max(
                          Math.min(x.graduacao, 10),
                          x.nome === "Status" ? (cap ?? 2) : 10,
                        ),
                      },
                      (_, j) => (
                        <option key={j}>{j + 1}</option>
                      ),
                    )}
                  </select>
                </label>
                {x.hasSpecial && (
                  <label>
                    {t("lord.special")} · {x.nome}
                    <input
                      value={
                        content
                          .split(/\r?\n/)
                          [x.line / 2]?.split("·")[2]
                          ?.replace(/^\s*["“]?|["”]?\s*$/g, "") ?? ""
                      }
                      onChange={(e) => update(replaceCell(content, x.line, 2, e.target.value))}
                    />
                  </label>
                )}
              </div>
            ))}
            {error && <p role="alert">{error}</p>}
            <Button disabled={source.content === content} onClick={() => void save()}>
              {t("workspace.player.save")}
            </Button>
          </fieldset>
        )}
      <Button
        disabled={busy}
        variant="outline"
        onClick={() => {
          if (content === source.content || window.confirm(t("lord.discard"))) onCancel();
        }}
      >
        {t("lord.cancel")}
      </Button>
      {source.content === content && (
        <details>
          <summary>{t("lord.original")}</summary>
          <RecordEditor row={source} canEdit onSave={onSave} />
        </details>
      )}
    </article>
  );
}
