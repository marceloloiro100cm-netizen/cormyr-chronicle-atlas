(function () {
  const Q =
    typeof module !== "undefined" && module.exports
      ? require("../../js/conquistas.js")
      : CONQUISTAS;
  const id = "cerco-de-hillmarch";
  const fins = {
    F03: "A cidade sobreviveu ao senhor",
    F06: "Justiça sem senhor",
    F08: "O reino por baixo da terra",
    F10: "Um pacto de cobre",
    F12: "O leão rompe as correntes",
    F14: "O preço das profundezas",
    F01: "O leão permanece de pé",
    F02: "A dança dos estandartes",
    F04: "O preço de um portão aberto",
    F05: "A coroa chega tarde",
    F07: "A cidade vazia",
    F09: "O pão das profundezas",
    F11: "A paz antes do amanhecer",
    F13: "A cidade sem muralhas",
  };
  Q.registrar({
    id,
    nome: "O Cerco de Hillmarch",
    epoca: "Helmlands, 1520 CV",
    generais: { percival: "Percival Evenhand" },
    dificuldades: { veterano: "Veterano" },
    limites: {
      vitoria: { meses: 1 },
      teto: {
        meses: 1,
        ano: 1520,
        baixas: 3000,
        recuperados: 3000,
        decretos: 30,
      },
    },
    pontos: {
      base: 1000,
      tempo: { rapido: 1, lento: 2, vale: 0 },
      nomes: { teto: 3000, vale: 1000 },
      derrota: { teto: 0, cada: 0 },
      dificuldade: { veterano: 1 },
    },
    marcas: {
      ...fins,
      palavra: "Cumpriu a promessa da praça",
      socorro: "Resistiu até Ches 11",
    },
    exclusivas: [Object.keys(fins)],
    conquistas: [
      ['F08','Uma estrada sem céu','espiar','Conclua a retirada pelas galerias.'],
      ['F10','O valor do cobre','conselho','Mantenha o pacto subterrâneo até o auxílio.'],
      ['F11','O fim das hostilidades','bandeira','Confirme uma paz sem aliança.'],
      ['F12','Estrada livre','muralha','Rompa o bloqueio antes da chegada do rei.'],
      [
        "socorro",
        "Trinta noites",
        "muralha",
        "Mantenha Hillmarch até a chegada do auxílio.",
      ],
      [
        "palavra",
        "A palavra e o pão",
        "conselho",
        "Cumpra uma promessa pública de distribuição.",
      ],
      [
        "F02",
        "Dois estandartes",
        "bandeira",
        "Conclua a aliança com Quendolin.",
      ],
    ].map(([valor, nome, icone, dica]) => ({
      id: "hillmarch-" + valor.toLowerCase(),
      nome,
      icone,
      escopo: id,
      dica,
      texto: dica,
      todos: [{ campo: "marcas", op: "tem", valor }],
    })),
  });
})();
