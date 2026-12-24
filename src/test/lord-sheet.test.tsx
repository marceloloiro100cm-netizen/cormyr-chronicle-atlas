import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ChronicleCharacterEditor } from "@/components/house/character-editor";
import { importedRows, replaceCell } from "@/components/character-v2/imported-editor";
import {
  blankChronicleSheet,
  parseChronicleSheet,
  serializeChronicleSheet,
} from "@/lib/house/character-sheet";
import { lordBudget, lordRanks } from "@/lib/character-v2/lord";
import type { RecordRow } from "@/components/players/shared";
const { rpc, insert } = vi.hoisted(() => ({ rpc: vi.fn(), insert: vi.fn() }));
vi.mock("@/lib/firebase-workspace/db", () => ({
  workspaceDb: {
    rpc,
    from: () => ({ insert }),
    auth: { getUser: async () => ({ data: { user: { id: "actor" } } }) },
  },
}));
vi.mock("@/components/players/records", () => ({ RecordEditor: () => null }));
const props = {
  houseId: "h",
  houseName: "Casa",
  canEdit: true,
  playerId: "p",
  statusCap: 4,
  onCancel: vi.fn(),
  onSave: vi.fn(),
};
const click = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));
describe("Ficha do lorde", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rpc.mockResolvedValue({ error: null });
    insert.mockResolvedValue({ error: null });
  });
  it("preserva colunas, aspas e espaços da planilha", () => {
    const raw =
      'Nome do Personagem · Nome\r\nGraduação · Habilidade · Especialização\r\n"3" · Luta · "Briga" · nota\r\n';
    const row = importedRows(raw)[0]!;
    expect(replaceCell(raw, row.line, 0, "4")).toBe(raw.replace('"3"', '"4"'));
    expect(replaceCell(raw, row.line, 2, "Armas")).toBe(raw.replace("Briga", "Armas"));
    expect(replaceCell(raw, row.line, 2, "alterar · nota")).toBe(raw);
  });
  it("preserva Briga, campos desconhecidos e não concede XP por redução", () => {
    const s = blankChronicleSheet();
    s.name = "A";
    s.ageGroup = "adult";
    s.skills.Briga = 5;
    s.skills.Luta = 1;
    s.cunning = 4;
    const extra = { ...s, skills: { ...s.skills, regional: 4 }, custom: "campo" };
    const saved = parseChronicleSheet(serializeChronicleSheet(extra))!;
    expect(saved).toMatchObject(extra);
    expect(lordRanks(saved).fighting).toBe(1);
    expect(lordBudget(saved, 4)).toMatchObject({ spent: 40, reductions: 1 });
  });
  it("cria ficha privada com destino, especialidade e cálculos", async () => {
    render(<ChronicleCharacterEditor {...props} />);
    fireEvent.change(screen.getByLabelText("Nome do personagem"), { target: { value: "Nobre" } });
    fireEvent.change(screen.getByLabelText(/Faixa etária/), { target: { value: "adult" } });
    click(/Continuar/);
    click(/Luta: selecionar 4/);
    click(/Continuar/);
    fireEvent.click(screen.getByText(/^Luta ·/));
    click(/Briga: selecionar 2/);
    click(/Revisão/);
    expect(screen.getByText("20 / 80")).toBeInTheDocument();
    click(/Salvar ficha/);
    await waitFor(() => expect(insert).toHaveBeenCalledTimes(1));
    const row = insert.mock.calls[0]![0];
    expect(row).toMatchObject({ house_id: "h", player_id: "p", visibility: "player" });
    expect(parseChronicleSheet(row.content)).toMatchObject({
      name: "Nobre",
      destiny: 4,
      skills: { Luta: 4 },
      training: [{ bonusDice: 2, specialtyId: "briga" }],
    });
  });
  it("mantém versão aberta mesmo após atualização externa e não duplica ficha", async () => {
    const initial = { ...blankChronicleSheet(), name: "A", specialties: "Texto mantido" };
    const row = { id: "a", title: "Título original", version: 3 } as RecordRow;
    const view = render(<ChronicleCharacterEditor {...props} initial={initial} row={row} />);
    click(/Habilidades/);
    click(/Status: selecionar 5/);
    expect(screen.getByRole("button", { name: "Salvar ficha" })).toBeDisabled();
    click(/Status: selecionar 4/);
    view.rerender(
      <ChronicleCharacterEditor {...props} initial={initial} row={{ ...row, version: 4 }} />,
    );
    click(/Salvar ficha/);
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    expect(rpc.mock.calls[0]![1]).toMatchObject({ p_id: "a", p_version: 3, p_title: row.title });
    expect(insert).not.toHaveBeenCalled();
  });
  it("não abre editor sem permissão", () => {
    const v = render(<ChronicleCharacterEditor {...props} canEdit={false} />);
    expect(v.container).toBeEmptyDOMElement();
  });
});
