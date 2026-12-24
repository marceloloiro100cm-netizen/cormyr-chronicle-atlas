import { it, describe, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { armor, weapons } from "@/lib/character-v2/arsenal";
import { newKit, resolveKit, resolveHit, attackRoll } from "@/lib/character-v2/loadout";
import {
  blankChronicleSheet,
  serializeChronicleSheet,
  parseChronicleSheet,
  chronicleStats,
} from "@/lib/house/character-sheet";
import { LordGear } from "@/components/character-v2/lord-gear";
import { SPECIALTY_REGISTRY } from "@/lib/character-v2/creation";
const sample = () => ({ ...blankChronicleSheet(), name: "Teste", kit: newKit() });
describe("Equipamento pessoal", () => {
  it("cobre as linhas da tabela 9-3, incluindo modos de arremesso distintos", () => {
    expect(armor.length).toBe(15);
    expect(new Set(weapons.map((w) => w.id)).size).toBe(58);
    for (const w of weapons) {
      expect(
        SPECIALTY_REGISTRY[w.ranged ? "marksmanship" : "fighting"].some(
          (x) => x.name === w.specialty,
        ),
      ).toBe(true);
      const s = sample();
      s.kit.main = w.id;
      expect(resolveKit(s).attack.weapon.id).toBe(w.id);
    }
  });
  it("placas e 2B em Correr reproduzem o exemplo da página 194", () => {
    const s = sample();
    s.kit.armor = "Placas";
    s.training = [{ skillId: "athletics", specialtyId: "correr", bonusDice: 2, verified: true }];
    expect(resolveKit(s)).toMatchObject({
      bulk: 3,
      movement: 4,
      running: 13,
      worn: { va: 10, penalty: 6 },
    });
  });
  it("aplica Atletismo 1, sua exceção e os mínimos de deslocamento", () => {
    const s = sample();
    s.skills.Atletismo = 1;
    expect(resolveKit(s).movement).toBe(3);
    s.training = [{ skillId: "athletics", specialtyId: "correr", bonusDice: 1, verified: true }];
    expect(resolveKit(s).movement).toBe(4);
    s.kit.possessions = [{ name: "Placas", bulk: 3, quantity: 4, carried: false }];
    expect(resolveKit(s).bulk).toBe(0);
    s.kit.possessions[0]!.carried = true;
    expect(resolveKit(s)).toMatchObject({ movement: 1, running: 4 });
  });
  it("arco longo, dois graus e VA 4 reproduzem os 7 pontos de dano da página 204", () => {
    const s = sample();
    s.kit.main = "Arcos/Arco Longo";
    s.skills.Agilidade = 3;
    s.skills.Pontaria = 4;
    s.training = [{ skillId: "marksmanship", specialtyId: "arcos", bonusDice: 2, verified: true }];
    const a = resolveKit(s).attack;
    expect(a.damage).toBe(5);
    expect(resolveHit(a, 2, 4, 100)).toMatchObject({ damage: 7, rangePenalty: 0 });
    expect(resolveHit(a, 2, 4, 101).rangePenalty).toBe(1);
  });
  it("duas armas trocam a defesa da adaga por dano como na página 205", () => {
    const s = sample();
    s.skills.Agilidade = 4;
    s.kit.main = "Esgrima/Lâmina Braavosi";
    s.kit.secondary = "Lâminas Curtas/Adaga";
    expect(resolveKit(s).defense).toBe(1);
    s.kit.attack = "dual";
    const g = resolveKit(s);
    expect(g.defense).toBe(0);
    expect(resolveHit(g.attack, 3, 0, 1).damage).toBe(15);
  });
  it("aplica penalidade de treinamento, escudo e montaria", () => {
    const s = sample();
    s.kit.main = "Briga/Chicote";
    expect(attackRoll(resolveKit(s).attack)).toBe("2D − 2D");
    s.kit.main = "Lâminas Longas/Montante";
    s.kit.secondary = "Escudos/Escudo Grande";
    s.kit.mounted = true;
    expect(resolveKit(s).attack.penalty).toBe(4);
    expect(chronicleStats(s).combatDefense).toBe(10);
    s.kit.attack = "secondary";
    expect(chronicleStats(s).combatDefense).toBe(6);
  });
  it("aplica Adaptável, qualidade, Poderosa e rede sem dano", () => {
    const s = sample();
    s.kit.main = "Lâminas Longas/Espada Bastarda";
    s.kit.twoHands = true;
    s.kit.mainQuality = 3;
    expect(resolveKit(s).attack).toMatchObject({ damage: 5, modifier: 1 });
    s.kit.main = "Lâminas Longas/Montante";
    s.training = [{ skillId: "athletics", specialtyId: "forca", bonusDice: 2, verified: true }];
    expect(resolveKit(s).attack.damage).toBe(8);
    s.kit.main = "Armas Arremessadas/Rede";
    expect(resolveKit(s).attack.damage).toBe(0);
  });
  it("não altera a ficha manual após ida e volta ao catálogo", () => {
    const s = sample();
    s.shield = 2;
    s.movement = 7;
    s.armorPenalty = 1;
    s.kit.armor = "Placas";
    s.kit.manual = true;
    const saved = parseChronicleSheet(serializeChronicleSheet(s))!;
    expect(chronicleStats(saved)).toMatchObject({ movement: 7, combatDefense: 7 });
    expect(saved.kit?.armor).toBe("Placas");
  });
  it("troca armadura e inclui uma reserva sem somar Volume antes de carregar", () => {
    function Form() {
      const [sheet, update] = useState(sample());
      return <LordGear sheet={sheet} set={(p) => update({ ...sheet, ...p })} />;
    }
    render(<Form />);
    fireEvent.change(screen.getByLabelText("Armadura"), { target: { value: "Placas" } });
    expect(screen.getByText("9 m")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Item"), {
      target: { value: "Escudo Grande · Escudos" },
    });
    fireEvent.click(screen.getByText("Adicionar"));
    expect(screen.getByText("9 m")).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Carregar/));
    expect(screen.getByText("4 m")).toBeInTheDocument();
  });
});
