import { parseFichaPersonagem, isFichaPersonagem } from "../ficha";
import { parseChronicleSheet } from "./character-sheet";
import { isArchivedCourtNpc } from "./narrative-npc";
export type FortuneRecord = {
  house_id: string | null;
  kind: string;
  title: string;
  content: string;
};
export type Steward = {
  name: string;
  status: number;
  administration: number;
  math: number;
  assigned: boolean;
};
export function stewards(records: FortuneRecord[], houseId: string) {
  const people: Steward[] = [];
  for (const r of records) {
    if (r.house_id !== houseId || isArchivedCourtNpc(r)) continue;
    const s = parseChronicleSheet(r.content);
    if (s) {
      const administration =
        (Array.isArray(s.training) ? s.training : []).find(
          (x) => x?.verified && x.skillId === "status" && x.specialtyId === "administracao",
        )?.bonusDice ?? 0;
      const math =
        typeof s.qualities === "string" &&
        s.qualities.split(/[,;\n]/).some((x) => /^mente matemática$/i.test(x.trim()))
          ? s.cunning
          : 0;
      people.push({
        name: s.name,
        status: s.skills.Status,
        administration,
        math,
        assigned: /administrador|intend[eê]nte/i.test(s.role),
      });
    } else if (isFichaPersonagem(r.title, r.content)) {
      const stat = parseFichaPersonagem(r.content).habilidades.find((x) =>
        /^status$/i.test(x.nome.trim()),
      );
      if (stat)
        people.push({
          name: r.title,
          status: stat.graduacao,
          administration: Number(
            stat.especializacao?.match(/administra[çc][ãa]o\s*[:+(−-]?\s*(\d+)\s*B/i)?.[1] ?? 0,
          ),
          math: 0,
          assigned: false,
        });
    }
  }
  return people.filter((p) => Number.isInteger(p.status) && p.status > 0 && p.status <= 10);
}
