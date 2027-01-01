CAMPANHAS.parte("cerco-de-hillmarch", {
  ajustar(D) {
    D.criarCerco = function (D) {
      "use strict";
      const { cards, laws } = D.CERCO;
      const jobs = {
        well: ["Poços", 80, "+3.400 água"],
        cook: ["Cozinhas", 100, "Servir até 3.000 porções"],
        search: ["Vasculhar imóveis", 80, "+450 alimentos"],
        coal: ["Recuperar carvão", 100, "+200 combustível"],
        demo: [
          "Desmontar casa vazia",
          100,
          "+350 combustível e 10 madeira • 1 lote",
        ],
        rubble: ["Recolher entulho", 60, "+15 pedra, 1 metal e 3 madeira no motor contínuo • fonte finita"],
        heal: ["Enfermaria", 100, "Até 40 tratamentos • 1 remédio cada"],
        repair: [
          "Reparar muralha",
          150,
          "+1,5 global • 15 pedra, 5 madeira, 2 metal",
        ],
        ammo: ["Fabricar munição", 40, "+40 munição • 1 madeira, 1 metal"],
        heat: ["Aquecimento coletivo", 40, "Poupa 20% de combustível"],
        audit: [
          "Auditar Southgate",
          50,
          "4 dias • 5 agentes • localizar 12.000 porções",
        ],
        a: ["Depósito da praça", 50, "4 dias • 9.000 porções"],
        b: ["Depósito das forjas", 50, "5 dias • 8.000 porções"],
        garden: [
          "Cultivo protegido",
          150,
          "5 dias • 40 pedra, 30 madeira, 10 metal • depois +750 por dia por 150 água",
        ],
        deep: [
          "Galerias",
          180,
          "7 dias • 60 pedra, 30 madeira, 20 metal • depois +750 por dia ou +1.450 com EX02 por 100 água e 30 combustível",
        ],
        trade: [
          "Comboio de trégua",
          100,
          "+1.100 por 50 cobre • até 13 entregas",
        ],
        shield: [
          "Barreira arcana",
          0,
          "−1 de desgaste • 10 componentes e 20 magos",
        ],
      };
      const segments = [
          "Muralha Norte",
          "Ameias de Southgate",
          "Muralha Leste",
          "Muralha Oeste",
          "Portão do Cobre",
          "Bastião de Lioncourt",
          "Torre do Machado",
        ],
        weights = [0.15, 0.15, 0.15, 0.15, 0.2, 0.1, 0.1];
      const base = ["AL01", "TR01", "SA01", "JU01", "AU01"],
        clamp = (x) => Math.max(0, Math.min(100, x));
      function fresh() {
        return {
          version: 1,
          resultVersion: 5,
          day: 1,
          clockMinute: 0,
          clockWork: {},
          clockStaff: {},
          clockEffort: {},
          support: [42, 44, 48, 48, 48, 52, 50, 50],
          coercion: 0,
          unrest: 0,
          pressure: 60,
          p: 0,
          pop: 3000,
          dead: 0,
          evac: 0,
          food: 9000,
          water: 16500,
          fuel: 800,
          wood: 100,
          stone: 180,
          metal: 110,
          copper: 700,
          med: 100,
          ammo: 3500,
          magic: 300,
          morale: 18,
          hope: 25,
          anger: 65,
          trust: 55,
          military: 42,
          fatigue: 20,
          sick: 35,
          hunger: 15,
          walls: [70, 75, 65, 80, 65, 80, 75],
          tasks: [
            "well",
            "cook",
            "search",
            "coal",
            "rubble",
            "heal",
            "repair",
            "ammo",
            "heat",
            "a",
          ],
          qty: {
            search: 30,
            coal: 30,
            demo: 12,
            rubble: 30,
            trade: 13,
            garden: 22,
            deep: 23,
          },
          progress: { audit: 0, a: 0, b: 0, garden: 0, deep: 0 },
          active: [...base],
          known: [...base],
          change: {},
          signed: 0,
          choices: {},
          log: [],
          lost: 0,
          breach: 0,
          treated: 0,
          found: 0,
          below: 0,
          kept: 0,
          broken: 0,
          target: -1,
          end: "",
        };
      }
      // Estado urbano migrável. A estrada externa não constitui um décimo bairro.
      const resource = {
        food: "Alimentos",
        water: "Água",
        fuel: "Combustível",
        wood: "Madeira",
        stone: "Pedra",
        metal: "Metal",
        copper: "Cobre",
        med: "Remédios",
        ammo: "Munição",
        magic: "Componentes",
        horses: "Cavalos",
        coins: "Tesouro",
      };
      const home = {
        well: 5,
        cook: 2,
        search: 5,
        coal: 3,
        demo: 3,
        rubble: 1,
        heal: 6,
        repair: 1,
        ammo: 4,
        heat: 4,
        audit: 2,
        a: 5,
        b: 4,
        garden: 5,
        deep: 7,
        trade: 8,
        shield: 0,
      };
      const beds = [420, 0, 530, 610, 330, 1020, 230, 0, 210];
      const streets = [
        [0, 5],
        [0, 6],
        [6, 5],
        [5, 3],
        [5, 4],
        [5, 2],
        [3, 4],
        [2, 8],
        [4, 8],
        [3, 7],
        [8, 9],
      ];
      const gates = [5, 0, 5, 6, 2, 1, 2, 4, 4, 6, 4];
      const sum = (a) => a.reduce((x, y) => x + y, 0);
      const cohortNames = [
        "Famílias",
        "Mineiros",
        "Comerciantes",
        "Curandeiros",
        "Milícia",
        "Guarnição",
        "Magos",
        "Agentes",
      ];
      function upgrade(z) {
        const c = z.city;
        if (!z.schema) {
          if (z.accord && !c.treaty)
            c.treaty = {
              signed: z.accord - 1,
              due: z.accord,
              stage: "assinado",
              terms: "legado",
            };
          if (z.theft && z.choices.H13 === undefined)
            c.cases = { roubo: "aberto" };
          if (z.choices.H07 === 0 && z.choices.H23 === undefined)
            c.cases = { ...c.cases, hale: "aberto" };
        }
        z.resultVersion ??= z.finalReceipt?.versao || (c.revision22 ? 4 : 3);
        z.schema = 3;
        c.cargo ??= [];
        c.mined ??= Math.max(0, z.below - 500 * (z.deals || 0));
        c.bought ??= 500 * (z.deals || 0);
        c.dealsDelivered ??= Math.min(z.deals || 0, Math.floor(c.bought / 500));
        c.deferred ??= [];
        c.production ??= [];
        // Só novas campanhas recebem o estoque extra de balanceamento.
        c.searchReserve ??= z.day === 1 && z.p === 0 ? 16500 : 0;
        c.searchIntensive ??= false;
        c.deliveries ??= [];
        c.savedRations ??= 0;
        c.demolished ??= [];
        if (!c.revision22) {
          c.revision22 = true;
          if (z.safe) {
            c.passRequest = z.day;
            z.safe = false;
          }
          if (z.choices.H36 < 2 && z.choices.H37 === undefined)
            c.parley = { day: z.day - 1, stage: "proposta" };
          if ([0, 2].includes(z.choices.H37) && z.choices.H38 === undefined)
            c.parley = { day: z.day - 1, stage: "termos" };
          if (z.accord && !z.end && c.treaty)
            c.treaty.due = z.accord = Math.max(z.day, z.accord);
        }
        c.loads ??= streets.map(() => 0);
        if (typeof c.order === "number")
          c.order = { n: c.order, deep: !!z.route };
        c.accounts ??= [];
        c.losses ??= [];
        c.clinic ??= 0;
        c.buildings ??= {};
        c.wells ??= 3400 * 30;
        c.water ??= c.people.map(() => 0);
        c.fuel ??= c.people.map(() => 0);
        c.cases ??= {};
        c.convoys ??= [];
        c.shelter ??= 3000;
        if (!c.groups) {
          const pool = [550, 400, 150, 100, 1000, 700, 30, 70];
          c.groups = c.people.map((n, i) => {
            let row = pool.map(() => 0);
            for (let j of [
              { 0: 5, 2: 2, 3: 1, 4: 4, 5: 0, 6: 3, 8: 7 }[i],
              6,
              4,
              5,
              0,
              1,
              2,
              3,
              7,
            ]) {
              if (!n) break;
              let take = Math.min(n, pool[j]);
              row[j] += take;
              pool[j] -= take;
              n -= take;
            }
            return row;
          });
        }
        c.ill ??= c.people.map(() => 0);
        illness(z);
      }
      function illness(z) {
        let c = z.city;
        c.ill = c.ill.map((n, i) => Math.min(n, c.people[i]));
        let diff = z.sick - sum(c.ill);
        for (let i of [6, 5, 3, 2, 4, 0, 8]) {
          let delta = Math.max(
            -c.ill[i],
            Math.min(diff, c.people[i] - c.ill[i]),
          );
          c.ill[i] += delta;
          diff -= delta;
        }
      }
      function relocate(a, n, b, reason) {
        const c = s.city,
          row = c.groups[a],
          parts = row.map(() => 0);
        if (n > c.people[a]) throw Error("Origem insuficiente");
        let sick = Math.min(n, c.ill[a]);
        c.ill[a] -= sick;
        if (b != null) c.ill[b] += sick;
        else s.sick -= sick;
        c.people[a] -= n;
        if (b != null) c.people[b] += n;
        for (let g of ["ausentes", "roubo"].includes(reason)
          ? [5]
          : [0, 1, 2, 3, 4, 5, 7, 6]) {
          let take = Math.min(n, row[g]);
          row[g] -= take;
          parts[g] = take;
          n -= take;
          if (b != null) c.groups[b][g] += take;
        }
        if (n) throw Error("Coortes inconsistentes");
        c.losses.push({ day: s.day, a, b, reason, parts, sick });
      }
      function removeResidents(n, reason) {
        const c = s.city;
        for (const i of c.people
          .map((_, i) => i)
          .sort((a, b) =>
            ["ausentes", "roubo"].includes(reason)
              ? c.groups[b][5] - c.groups[a][5]
              : c.ill[b] - c.ill[a] || c.chill[b] - c.chill[a],
          )) {
          let take = Math.min(
            n,
            ["ausentes", "roubo"].includes(reason)
              ? c.groups[i][5]
              : c.people[i],
          );
          if (take) relocate(i, take, null, reason);
          n -= take;
          if (!n) break;
        }
      }
      function ship(path, amount, unit = 1) {
        if (!path) return 0;
        const c = s.city;
        const flow=s.resultVersion>=7&&c.flow;
        let n = Math.min(amount,...path.map(i=>flow?(route(i).cap*40-flow[i])*unit/40:(route(i).cap-c.loads[i])*unit));
        n = Math.max(0, Math.floor(n));
        for(let i of path){if(flow){flow[i]+=Math.ceil(n*40/unit);c.loads[i]=Math.ceil(flow[i]/40);}else c.loads[i]+=Math.ceil(n/unit);}
        return n;
      }
      function careForPatients(active, hour = null) {
        const c = s.city,
          record = { total: 0, medicine: 0, relic: 0, arcane: 0, sites: {} };
        function treat(i, limit, type) {
          if (c.health[i] <= 0) return;
          if(hour!==null)limit=Math.floor(limit*(hour+1)/24)-Math.floor(limit*hour/24);
          const available = c.ill.map((_, j) => j).filter((j) => pathTo(i, j));
          if (has("SA02") || s.triage)
            available.sort((a, b) => c.ill[b] - c.ill[a]);
          for (const j of available) {
            const n = Math.min(
              limit,
              c.ill[j],
              type === "medicine" ? s.med : Infinity,
            );
            if (!n) continue;
            if (type === "medicine") s.med -= n;
            c.ill[j] -= n;
            limit -= n;
            record[type] += n;
            record.total += n;
            record.sites[i] = (record.sites[i] || 0) + n;
          }
        }
        if (active) {
          if (has("SA05") && c.troops[5] + c.troops[6] >= 4) treat(6, 20, "relic");
          treat(0, 15, "medicine");
          treat(3, 12, "medicine");
          treat(5, 13 + (s.care ? 12 : 0) + (has("SA03") ? 8 : 0), "medicine");
          const b = facility("B21");
          if (b?.on && !b.left && ready("B21")) treat(b.i, 12, "medicine");
        }
        if (s.arcane) treat(0, 8, "arcane");
        return record;
      }
      function deliverCargo() {
        const c = s.city;
        for (const x of c.cargo) {
          const key = x.key || "food";
          const room=key==="water"?Math.max(0,30000+(ready("B23")?2000:0)-s.water):Infinity;
          const n=sendCargo(x.origin,5,Math.min(x.n,room));
          if(!n)continue;
          s[key] += n;
          if (key === "food") s.found += n;
          x.n -= n;
          c.deliveries.push({ day: s.day, origin: x.origin, key, amount: n, source: x.source });
          if (x.source === "deep") s.below += n;
          if (x.source === "exchange") {
            c.bought += n;
            if (!x.n) c.dealsDelivered = (c.dealsDelivered || 0) + 1;
          }
        }
        c.cargo = c.cargo.filter((x) => x.n > 0);
      }
      function incoming(origin, n, source, key = "food") {
        if (!Number.isSafeInteger(n) || n <= 0 || !Object.hasOwn(resource, key)) return;
        s.city.cargo.push({ origin, n, source, key, day: s.day });
        s.city.production.push({ origin, key, amount: n, source, day: s.day });
        deliverCargo();
      }
      function pendingEvac(z = s) {
        return (z.city?.convoys || []).filter(x => x.stage === "em trânsito").reduce((n,x) => n+x.n,0);
      }
      function confirmConvoys() {
        for (const x of s.city.convoys) {
          if (x.stage !== "em trânsito" || x.due > s.day) continue;
          const deep = x.to === "Galeria";
          const open = deep ? s.route && !s.collapse && !s.discard && has("EX01")
            : s.safe && route(10).cap && s.city.passAccepted;
          const path = open && pathTo(x.from, deep ? 7 : 9);
          if (!path) { x.waiting = true; note("Chegada ainda não confirmada • " + x.n + " pessoas"); continue; }
          // O transporte foi reservado na partida; a chegada apenas verifica a passagem.
          x.waiting = false; x.stage = "chegada confirmada"; x.arrival = s.day;
          s.evac += x.n;
          note(x.n + " pessoas chegaram a " + x.destination);
        }
      }
      function depart(n, deep) {
        const c = s.city;
        if (
          (deep && (!s.route || s.collapse || s.discard || !has("EX01"))) ||
          !has("EX06") ||
          (!deep && (!s.safe || !route(10).cap || !c.passAccepted))
        )
          return;
        n = Math.min(n, s.food, s.water, c.shelter);
        for (let i of [2, 8, 3, 4, 5, 0, 6]) {
          let path = pathTo(i, deep ? 7 : 9, 1);
          let take = ship(
            path,

            Math.min(n, c.people[i]),
            12,
          );
          if (!take) continue;
          let entry = {
            day: s.day,
            from: i,
            to: deep ? "Galeria" : "Dragon Trail",
            path: [...path],
            destination: deep ? "Refúgio subterrâneo" : "Acampamento protegido",
            n: take,
            stage: "em trânsito",
            due: s.day + 1,
          };
          c.convoys.push(entry);
          relocate(i, take, null, "evacuados");
          s.food -= take;
          s.water -= take;
          s.pop -= take;
          c.shelter -= take;
          n -= take;
          note(take + " pessoas partiram por " + entry.to + " • chegada a confirmar.");
          if (!n) break;
        }
      }
      // Recibo de pão por coorte: primeiro a prioridade legal, depois o rateio.
      // A soma das porções atribuídas deve ser exatamente a entrega do setor.
      function foodReceipt(row, amount, need = null) {
        const portions = row.map(() => 0);
        const preferred = s.fair ? [] : has("AL04") ? [0] : has("AL05") ? [5, 4] : [];
        for (const g of preferred) {
          const n = Math.min(amount, Math.ceil(row[g] * (need===null?ration():need/Math.max(1,sum(row)))));
          portions[g] += n;
          amount -= n;
        }
        const rest = row.map((n, g) => Math.max(0, n - portions[g]));
        let weight = sum(rest);
        for (let g = 0; g < row.length && weight; g++) {
          const n = Math.round(amount * rest[g] / weight);
          portions[g] += n;
          amount -= n;
          weight -= rest[g];
        }
        return portions;
      }
      function distribute(key, demand, enabled, quota = Infinity, hourly = false) {
        const c = s.city,
          local = key === "food" ? c.stock : c[key],
          total = sum(c.people);
        const priority = (i) =>
          key === "food" && !s.fair
            ? has("AL04")
              ? c.groups[i][0] + c.ill[i]
              : has("AL05")
                ? (c.groups[i][5] + c.groups[i][4]) / Math.max(1, c.people[i])
                : 0
            : key === "fuel"
              ? has("HA02")
                ? c.chill[i] + c.ill[i]
                : has("HA07") && [2, 4, 0].includes(i)
                  ? 100
                  : 0
              : 0;
        const order = c.people
          .map((_, i) => i)
          .sort((a, b) => priority(b) - priority(a));
        let remaining = demand,
          pop = total,
          served = 0;
        for (let i of order) {
          let need = pop ? Math.round((remaining * c.people[i]) / pop) : 0;
          remaining -= need;
          pop -= c.people[i];
          const own = Math.min(local[i], need);
          local[i] -= own;
          const delivery = enabled
            ? sendCargo(5, i, Math.min(need - own, s[key], quota), 40)
            : 0;
          quota -= delivery;
          s[key] -= delivery;
          served += own + delivery;
          c.service[i][key] = {
            need,
            own,
            delivery,
            coverage: need ? (own + delivery) / need : 1,
            people: c.people[i],
          };
          if (key === "food") {
            c.service[i][key].cohorts = foodReceipt(c.groups[i], own + delivery, hourly?need:null);
          }
          if (
            s.promise &&
            i === (s.promise.sector ?? 5) &&
            key === (s.promise.metric ?? "food")
          ) {
            const g = s.promise.group === "Mineiros" ? 1 : 0,
              n = c.groups[i][g],
              servedHere = own + delivery;
            const amount = key === "food" ? c.service[i][key].cohorts[g] :
              c.people[i] ? (servedHere * n) / c.people[i] : 0;
            c.service[i][key].proof = {
              group: cohortNames[g],
              beneficiaries: n,
              amount,
              coverage: n
                ? Math.min(
                    1,
                    key === "fuel"
                      ? servedHere / Math.max(1, need)
                      : amount / n,
                  )
                : 0,
              status: n ? "apurado" : "sem beneficiários",
            };
          }
        }
        return served;
      }
      function journal(action, fn) {
        const before = inventory(),
          result = fn(),
          delta = {};
        for (const k in before)
          if (s[k] !== before[k]) delta[k] = s[k] - before[k];
        if (Object.keys(delta).length)
          s.city.accounts.push({ day: s.day, action, delta });
        return result;
      }
      function choose(i) {
        return journal(event(), () => decide(i));
      }
      function build(i) {
        return journal("Obra " + i, () => construct(i));
      }
      function sign(i) {
        return journal(i, () => decree(i));
      }

      function migrate(z) {
        z.clockMinute = Number.isInteger(z.clockMinute) && z.clockMinute >= 0 && z.clockMinute < 1440 ? z.clockMinute : 0;
        z.clockWork = Object.fromEntries(Object.entries(z.clockWork || {}).filter(([k,n]) =>
          Object.hasOwn(jobs,k) && Number.isSafeInteger(n) && n >= 0 && n <= 600));
        z.clockStaff ??= {};
        z.clockEffort ??= {};
        z.horses ??= 2;
        z.coins ??= 12000;
        z.city ??= {
          people: [350, 0, 480, 560, 300, 950, 180, 0, 180],
          health: Array(9).fill(100),
          chill: Array(9).fill(0),
          stock: Array(9).fill(0),
          troops: Array(7).fill(150),
          draft: 0,
          guardFatigue: 0,
          mageFatigue: 0,
          transit: [],
          projects: {},
          balance: [],
          unrest: 0,
          damage: [],
          history: [],
          fear: 35,
        };
        z.city.days ??= [];
        z.city.level ??= Array(9).fill(0);
        z.city.lots ??= Array.from({ length: 12 }, (_, i) => i >= z.qty.demo);
        z.city.warnings ??= [];
        syncPeople(z);
        upgrade(z);
        return z;
      }
      function syncPeople(z) {
        const p = z.city.people;
        let diff = sum(p) - z.pop;
        if (diff > 0) {
          const total = sum(p);
          for (let i = 0; i < 9; i++) {
            const n = Math.floor((p[i] * (total - z.pop)) / total);
            p[i] -= n;
            diff -= n;
          }
          while (diff-- > 0) p[p.indexOf(Math.max(...p))]--;
        }
        if (diff < 0 && sum(p) < z.pop) p[5] += z.pop - sum(p);
      }
      const space = (i) =>
        Math.max(
          0,
          Math.floor(
            (beds[i] +
              s.city.level[i] * 50 +
              (s.city.sheltered === i ? 100 : 0)) *
              (s.city.health[i] / 100),
          ) - (i === 5 && s.converted ? 30 : 0),
        );
      function route(i) {
        const [a, b] = streets[i];
        const external = b === 9,
          deep = b === 7;
        const blocked = external
          ? (!s.truce && s.city.treaty?.stage !== "contrassinado" && s.city.treaty?.stage !== "retirada confirmada") || !has("EX04") || s.walls[4] <= 0
          : deep
            ? s.collapse || s.discard || !has("EX01")
            : s.walls[gates[i]] <= 0 || (s.fire && b === 4);
        const cap = blocked
          ? 0
          : Math.round(
              (s.walls[gates[i]] < 30 ? 50 : 150) * (external ? 2 : 1),
            );
        return {
          id: "R" + String(i + 1).padStart(2, "0"),
          a,
          b,
          cap,
          type: external ? "Externa" : deep ? "Subsolo" : "Urbana",
          status: blocked ? "Bloqueada" : cap < 100 ? "Restrita" : "Livre",
        };
      }
      function pathTo(a, b, minLoad = 0, loads = s.city.loads) {
        if (a === 1) a = 0;
        if (b === 1) b = 0;
        const queue = [[a, []]],
          seen = new Set([a]);
        for (const [v, path] of queue) {
          if (v === b) return path;
          for (let i = 0; i < streets.length; i++) {
            const r = route(i),
              n = v === r.a ? r.b : v === r.b ? r.a : -1;
            if (
              n < 0 ||
              !r.cap ||
              r.cap - loads[i] < minLoad ||
              seen.has(n) ||
              (n === 9 && b !== 9)
            )
              continue;
            seen.add(n);
            queue.push([n, [...path, i]]);
          }
        }
        return null;
      }
      // Capacidade residual máxima; em empate, o percurso mais curto.
      function bestPath(a, b, limit = 300, loads = s.city.loads) {
        let low = 1, high = Math.max(1, Math.min(300, limit)), best = null;
        while (low <= high) {
          const mid = Math.floor((low + high) / 2), path = pathTo(a, b, mid, loads);
          if (path) { best = path; low = mid + 1; }
          else high = mid - 1;
        }
        return best;
      }
      function sendCargo(a, b, n, unit = 40) {
        let sent = 0;
        while (sent < n) {
          const loads=s.resultVersion>=7&&s.city.flow?s.city.flow.map(x=>x/40):s.city.loads;
          const path=bestPath(a,b,Math.ceil((n-sent)/unit),loads)||pathTo(a,b,1/40,loads);
          const moved = ship(path, n - sent, unit);
          if (!moved) break;
          sent += moved;
        }
        return sent;
      }
      function moveLimit(a, b) {
        if (a === b || !beds[b] || !beds[a]) return 0;
        const list = s.city.transit,
          loads = streets.map((_, i) =>
            sum(list.filter((x) => x.path.includes(i)).map((x) => x.n)),
          ),
          path = bestPath(a, b, 100, loads);

        if (!path) return 0;
        return Math.max(
          0,
          Math.min(
            100,
            s.city.people[a] -
              sum(list.filter((x) => x.a === a).map((x) => x.n)),
            space(b) -
              s.city.people[b] -
              sum(list.filter((x) => x.b === b).map((x) => x.n)),
            ...path.map(
              (i) =>
                route(i).cap -
                sum(list.filter((x) => x.path.includes(i)).map((x) => x.n)),
            ),
          ),
        );
      }
      function move(a, b) {
        if (s.end || s.p < 5) return false;
        const n = moveLimit(a, b);
        if (!n) return false;
        s.city.transit.push({
          a,
          b,
          n,
          path: pathTo(
            a,
            b,
            n,
            streets.map((_, i) =>
              sum(
                s.city.transit
                  .filter((x) => x.path.includes(i))
                  .map((x) => x.n),
              ),
            ),
          ),
        });
        note(n + " moradores aguardam transferência para " + D.NOS[b].nome);
        return true;
      }
      function site(i) {
        if (s.city.projects[i]) return "Em obras";
        if (i === 4 && s.fire) return "Em chamas";
        if (s.city.health[i] <= 0) return "Destruído";
        if (!pathTo(5, i)) return "Isolado";
        if (beds[i] && !s.city.people[i]) return "Desocupado";
        if (s.city.health[i] < 75) return "Danificado";
        return Object.keys(home).some((k) => home[k] === i && working(k))
          ? "Em operação"
          : "Disponível";
      }
      function projectWhy(i) {
        if (!beds[i]) return "Sem lotes residenciais";
        if (s.city.projects[i]) return "Em obras";
        if (s.city.level[i] && s.city.health[i] === 100)
          return "Melhoria concluída";
        if (!pathTo(5, i)) return "Rota bloqueada";
        if (s.wood < 8 || s.stone < 12 || s.metal < 2)
          return "Faltam materiais";
        if (used() + 60 > capacity()) return "Faltam trabalhadores";
        return "";
      }
      function construct(i) {
        if (
          s.end ||
          s.p < 5 ||
          projectWhy(i) ||
          !pay({ wood: 8, stone: 12, metal: 2 })
        )
          return false;
        s.city.projects[i] = 2;
        (s.city.projectMinutes ??= {})[i]=0;
        note(
          D.NOS[i].nome +
            " • Obras iniciadas. 8 madeira, 12 pedra e 2 metal mobilizados.",
        );
        return true;
      }
      function draft(n) {
        if (s.end || s.p < 5 || ![-100, 0, 100, 200].includes(n)) return;
        s.city.draft = n;
        while (sum(s.city.troops) > defense())
          s.city.troops[s.city.troops.indexOf(Math.max(...s.city.troops))]--;
      }
      function defense() {
        return Math.max(
          0,
          Math.min(
            Math.max(0, s.pop - s.sick - (s.escape ? Math.min(650, s.pop) : 0)),
            Math.min(1200,s.resultVersion>=7?countGroups()[4]+countGroups()[5]:1200) -
              s.city.draft -
              (s.missing || 0) -
              Math.ceil((s.dead + s.sick) * 0.25),
          ),
        );
      }
      function assign(i, n) {
        if (s.end || s.p < 5 || i < 0 || i > 6 || ![50, -50].includes(n))
          return;
        const a = s.city.troops;
        if (a[i] + n >= 0 && (n < 0 || sum(a) + n <= defense())) a[i] += n;
      }
      function transport(continuous = false) {
        const c = s.city;
        c.loads.fill(0);
        if(c.flow)c.flow.fill(0);
        illness(s);

        if (c.tradeDue === s.day) {
          if (has("EX04") && s.walls[4] > 0) {
            s.truce = true;
            s.qty.trade = c.tradeQuota;
            note("Trégua comercial confirmada");
          } else note("Trégua suspensa por bloqueio");
        }
        if (
          c.passRequest &&
          s.day > c.passRequest &&
          has("EX04") &&
          route(10).cap &&
          !has("EX07")
        ) {
          c.passAccepted = s.day;
          s.safe = true;
          delete c.passRequest;
          note("Garantias recebidas. A Dragon Trail está aberta.");
        }
        if (!route(10).cap || has("EX07")) s.safe = false;
        else if (c.passAccepted) s.safe = true;
        confirmConvoys();
        if (c.order) {
          const before = s.pop;
          depart(c.order.n, c.order.deep);
          c.order.n -= before - s.pop;
          if (!c.order.n) delete c.order;
          else note("À espera de passagem • " + c.order.n);
        }
        const pending = [];
        for (const x of c.transit) {
          const path = pathTo(x.a, x.b, x.n);
          if (
            !path ||
            c.people[x.a] < x.n ||
            space(x.b) - c.people[x.b] < x.n
          ) {
            pending.push(x);
            note("Transferência suspensa • " + D.NOS[x.b].nome);
            continue;
          }
          ship(path, x.n);
          relocate(x.a, x.n, x.b, "transferência");
          note(x.n + " moradores chegaram a " + D.NOS[x.b].nome);
        }
        c.transit = pending;
        if (!s.escape) deliverCargo();

        for (let i = 0; !continuous && i < 9; i++) {
          if (!pathTo(5, i)) continue;

          if (c.projects[i] && !--c.projects[i]) {
            c.level[i] = 1;
            c.health[i] = 100;
            delete c.projects[i];
            if(c.projectMinutes)delete c.projectMinutes[i];
            note("Obra concluída em " + D.NOS[i].nome);
          }
        }
      }
      function urbanNight(cold, ratio, cured, shield) {
        const c = s.city;
        syncPeople(s);
        c.fear = clamp(
          c.fear +
            (s.pressure > 70 ? 3 : -1) +
            (s.fire ? 4 : 0) +
            (ratio < 0.55 ? 3 : 0),
        );
        c.mageFatigue = clamp(c.mageFatigue + (shield ? 6 : -10));
        c.guardFatigue = clamp(
          c.guardFatigue + (defense() - sum(c.troops) < 80 ? 6 : -3),
        );
        for (let i = 0; i < 9; i++) {
          const isolated = !pathTo(5, i),
            crowded = Math.max(0, c.people[i] - space(i));
          const harm =
            (i === 4 && s.fire ? 10 : 0) +
            (s.walls[[5, 0, 1, 6, 2, 3, 5, 6, 4][i]] <= 0 ? 6 : 0);
          c.health[i] = clamp(
            c.health[i] -
              Math.max(
                0,
                harm - (ready("B28") && facility("B28").i === i ? 3 : 0),
              ),
          );
          if (harm) c.damage.push({ day: s.day, i, harm });
          c.chill[i] = c.people[i]
            ? clamp(
                c.chill[i] +
                  Math.ceil((1 - c.service[i].fuel.coverage) * 15) +
                  (isolated ? 10 : 0) +
                  (crowded ? 6 : 0) -
                  (c.service[i].fuel.coverage > 0.8 ? 8 : 0),
              )
            : 0;
          if (isolated && c.service[i].food.coverage < 1)
            s.anger = clamp(s.anger + 1);
        }
        while (sum(c.troops) > defense())
          c.troops[c.troops.indexOf(Math.max(...c.troops))]--;
        c.days.push({
          day: s.day,
          served: ratio,
          heat: 1 - cold,
          cured,
          relic: c.care.relic,
          alive: s.pop,
          dead: s.dead,
          wall: wall(),
          occupied: sum(c.people),
        });
      }
      // Motor original de turnos: tarefas produtivas acumulam uma jornada
      // de dez horas. Os serviços essenciais mantêm a escala diária existente.
      const timedJobs = new Set(["well","search","coal","demo","rubble","audit","a","b","garden","deep","trade","ammo","repair"]);
      function shiftBounds() {
        return has("TR03") ? [0,1440] : has("TR02") ? [360,1320] : [360,1080];
      }
      function projectedWork(from, to) {
        const [begin,end] = shiftBounds();
        const elapsed = Math.max(0,Math.min(to,end)-Math.max(from,begin));
        const work = {...s.clockWork};
        if (elapsed) for (const k of timedJobs)
          if (working(k)) work[k] = Math.min(600,(work[k]||0)+elapsed);
        return work;
      }
      function earnedWork(work) {
        return new Set([...timedJobs].filter(k => (work[k]||0)>=600 && !lock(k)));
      }
      function advanceClockLegacy(minutes) {
        if (!Number.isSafeInteger(minutes) || minutes <= 0 || s.end || s.p < 5 ||
            event() || (s.pop && used() > capacity())) return "blocked";
        const from = s.clockMinute || 0, to = Math.min(1440,from+minutes), day = s.day;
        const work = projectedWork(from,to);
        if (to < 1440) {
          if (s.resultVersion !== 6) { s.clockMigrated = day > 1; s.resultVersion = 6; }
          s.clockWork=work; s.clockMinute=to; return "tick";
        }
        const earned = earnedWork(work);
        if (!night(day,earned)) return "blocked";
        if (s.resultVersion !== 6) { s.clockMigrated = day > 1; s.resultVersion = 6; }
        for (const k of earned) work[k]=0;
        s.clockWork=work; s.clockMinute=0;
        return "day";
      }

      function emptyServices(){
        return s.city.people.map(n=>Object.fromEntries(["food","water","fuel"].map(k=>[k,{need:0,own:0,delivery:0,coverage:1,people:n,...(k==="food"?{cohorts:Array(8).fill(0)}:{})}])));
      }
      function newClockDay(){
        return {day:s.day,hour:0,completed:[],residue:{food:0,water:0,fuel:0,kitchen:0},service:emptyServices(),care:{total:0,medicine:0,relic:0,arcane:0,sites:{}},populationHours:0,extra:0,opened:false};
      }
      function workersPool(){
        const groups=countGroups(),pool=groups.map((n,g)=>[1,2,3,4].includes(g)?n:0);
        pool[4]=Math.max(0,pool[4]-Math.max(0,sum(s.city.troops)-groups[5]));
        let sick=Math.min(s.sick,sum(pool));
        for(const g of [4,1,2,3]){const n=Math.min(pool[g],sick);pool[g]-=n;sick-=n;}
        return pool;
      }
      function workforcePlan(){
        const requests=[...new Set(s.tasks)].filter(working).map(k=>({id:k,number:workersFor(k),priority:k==="heal"?[3]:["deep","coal","rubble","demo"].includes(k)?[1]:[4]}));
        for(const [id,b] of Object.entries(s.city.buildings))if(b.left||ready(id)&&staff(id))requests.push({id,number:b.left?b.team:staff(id),priority:[1]});
        for(const i of Object.keys(s.city.projects))requests.push({id:"obra:"+i,number:60,priority:[1]});
        const clinic=s.city.clinic?45:s.city.expanded?30:0;
        if(clinic)requests.push({id:"enfermaria",number:clinic,priority:[3]});
        return MOTOR_CERCO.allocate(workersPool(),requests);
      }
      function adjustStaff(k,delta){
        if(!timedJobs.has(k)||!s.tasks.includes(k)||lock(k)||!Number.isSafeInteger(delta))return false;
        const n=Math.max(1,Math.min(teamSize(k),workersFor(k)+delta));
        if(n>workersFor(k)&&used()+n-workersFor(k)>capacity())return false;
        s.clockStaff[k]=n;return true;
      }
      function accumulateClockWork(from,to){
        const [begin,end]=shiftBounds(),elapsed=Math.max(0,Math.min(to,end)-Math.max(from,begin));
        if(!elapsed)return;
        const plan=workforcePlan().assignments;
        for(const k of timedJobs){
          if(!working(k)||s.clockDay.completed.includes(k))continue;
          const actual=workersFor(k)-(plan[k]?.missing||0),team=teamSize(k),effort=(s.clockEffort[k]||0)+elapsed*actual;
          s.clockWork[k]=Math.min(600,(s.clockWork[k]||0)+Math.floor(effort/team));
          s.clockEffort[k]=s.clockWork[k]===600?0:effort%team;
        }
        for(const [id,b] of Object.entries(s.city.buildings)){
          if(!b.left||!b.on||!pathTo(5,b.i)||plan[id]?.missing)continue;
          b.minutes=(b.minutes||0)+elapsed;
          while(b.minutes>=600&&b.left){b.minutes-=600;b.left--;if(!b.left){b.minutes=0;if(id==="B24")s.city.health[b.i]=100;note(id+" • obra concluída");}}
        }
        const pm=s.city.projectMinutes??={};
        for(const i of Object.keys(s.city.projects)){
          if(!pathTo(5,+i)||plan["obra:"+i]?.missing)continue;
          pm[i]=(pm[i]||0)+elapsed;
          while(pm[i]>=600&&s.city.projects[i]){pm[i]-=600;if(!--s.city.projects[i]){s.city.level[i]=1;s.city.health[i]=100;delete s.city.projects[i];delete pm[i];note("Obra concluída em "+D.NOS[i].nome);break;}}
        }
      }
      function hourlyService(hour){
        const day=s.clockDay,c=s.city;
        if(!day.opened){day.extra=ready("B19")&&s.food&&pay({fuel:10})?600:0;c.sheltered=ready("B20")&&pay({fuel:10})?facility("B20").i:null;day.opened=true;}
        function quota(key,total){const r=MOTOR_CERCO.rate(Math.max(0,Math.ceil(total)),day.residue[key]);day.residue[key]=r.residue;return r.amount;}
        day.populationHours+=s.pop;c.service=emptyServices();
        const food=quota("food",s.pop*ration()),kitchen=quota("kitchen",(working("cook")?3000:0)+day.extra);
        let heat=Math.ceil([350,420,520][phase()]*(working("heat")?(has("HA03")?.7:.8):1)-(s.warm?60:0));
        if(working("heat")&&ready("B25"))heat-=Math.ceil(Math.min(100,c.people[facility("B25").i])/20);
        distribute("food",food,kitchen>0,kitchen,true);distribute("water",quota("water",s.pop),true,Infinity,true);distribute("fuel",quota("fuel",heat),true,Infinity,true);
        for(let i=0;i<c.people.length;i++)for(const k of ["food","water","fuel"]){
          const next=c.service[i][k],prev=day.service[i][k];
          prev.need+=next.need;prev.own+=next.own;prev.delivery+=next.delivery;prev.coverage=prev.need?(prev.own+prev.delivery)/prev.need:1;prev.people=next.people;
          if(k==="food")prev.cohorts=prev.cohorts.map((n,g)=>n+next.cohorts[g]);
          if(next.proof){const amount=(prev.proof?.amount||0)+next.proof.amount,beneficiaries=next.proof.beneficiaries;prev.proof={...next.proof,amount,coverage:beneficiaries?Math.min(1,k==="fuel"?prev.coverage:amount/beneficiaries):0};}
        }
        c.service=day.service;
        const care=careForPatients(working("heal"),hour);s.sick-=care.total;s.treated+=care.total;
        for(const key of ["total","medicine","relic","arcane"])day.care[key]+=care[key];
        for(const [key,n] of Object.entries(care.sites))day.care.sites[key]=(day.care.sites[key]||0)+n;
        c.care=day.care;
        if(hour%6===5&&s.pop){
          const coverage=k=>{const rows=day.service.map(x=>x[k]),need=sum(rows.map(x=>x.need));return need?sum(rows.map(x=>x.own+x.delivery))/need:1;};
          const deprived=coverage("food")<.65||coverage("water")<.8||coverage("fuel")<.6;
          s.hope=clamp(s.hope+(deprived?-1:1));s.anger=clamp(s.anger+(deprived?1:-1));
        }
      }
      // Guarda a última jornada em detalhe e as anteriores em totais.
      function compactHours(rows){
        const totals={};
        for(const row of rows||[])for(const [key,x] of Object.entries(row.changes)){
          const a=totals[key]??={open:x.open,in:0,out:0,external:0,close:x.open};
          a.external+=x.open-a.close;a.in+=x.in;a.out+=x.out;a.close=x.close;
        }
        return {hours:rows?.length||0,totals};
      }
      function hourlyTick(hour){
        const day=s.clockDay,before=inventory(),report=[],gross={};
        for(const k of Object.keys(resource))gross[k]={in:0,out:0};
        const target=s;
        s=new Proxy(target,{set(o,k,v){if(Object.hasOwn(gross,k)){if(!Number.isFinite(v)||v<0)throw Error("Saldo inválido "+k);const n=v-o[k];gross[k][n>=0?"in":"out"]+=Math.abs(n);}o[k]=v;return true;}});
        try {
        const completed=[...timedJobs].filter(k=>(s.clockWork[k]||0)>=600&&!day.completed.includes(k)&&!lock(k)),t=k=>completed.includes(k);
        wellCycle(t,true);productionCycle(t,s.day,report);tradeCycle(t,report);repairAndAmmo(t,report);
        for(const k of completed){day.completed.push(k);s.clockWork[k]=0;s.clockEffort[k]=0;}
        if(!s.escape)deliverCargo();
        hourlyService(hour);day.hour=hour+1;
        const delta={};
        for(const k of Object.keys(resource)){if(!Number.isFinite(s[k])||s[k]<0)throw Error("Saldo horário inválido: "+k);if(s[k]!==before[k])delta[k]=s[k]-before[k];}
        for(const k of Object.keys(resource))if(before[k]+gross[k].in-gross[k].out!==s[k])throw Error("Conciliação horária "+k);
        // As operações automáticas já constam no livro horário; contas guarda só ordens.
        day.hourlyLedger??=[];day.hourlyLedger.push({hour:hour+1,changes:Object.fromEntries(Object.keys(resource).filter(k=>gross[k].in||gross[k].out).map(k=>[k,{open:before[k],in:gross[k].in,out:gross[k].out,close:s[k]}]))});
        for(const line of report)note(line);
        return !event()&&(!s.pop||used()<=capacity());
        }finally{s=target;}
      }
      function advanceClock(minutes){
        if(!Number.isSafeInteger(minutes)||minutes<=0||s.end||s.p<5||event()||(s.pop&&used()>capacity()))return "blocked";
        // V6 em meio a um dia completa a jornada antiga. V7 inicia no dia seguinte.
        if(s.resultVersion<7&&s.clockMinute>0)return advanceClockLegacy(minutes);
        const old=s,copy=JSON.parse(JSON.stringify(s));s=copy;
        try{
          if(s.resultVersion!==7){s.clockMigrated=!!s.clockMigrated||s.day>1;s.resultVersion=7;}
          if(!s.clockDay||s.clockDay.day!==s.day){s.clockDay=newClockDay();s.city.flow=s.city.loads.map(n=>n*40);}
          s.city.flow??=s.city.loads.map(n=>n*40);
          const to=MOTOR_CERCO.advance(s.clockMinute||0,minutes,{work:accumulateClockWork,hour:hourlyTick});
          if(to<1440){s.clockMinute=to;const status=event()?"event":s.pop&&used()>capacity()?"staff":"tick";MOTOR_CERCO.commit(old,s);return status;}
          const earned=new Set(s.clockDay.completed);
          if(!night(s.day,earned,true))return "blocked";
          s.clockMinute=0;delete s.clockDay;MOTOR_CERCO.commit(old,s);return "day";
        }finally{s=old;}
      }
      function inventory() {
        return Object.fromEntries(Object.keys(resource).map((k) => [k, s[k]]));
      }
      function night(expected = s.day, earned = null, continuous = false) {
        if (expected !== s.day || s.end || (!continuous && (event() || (s.pop && used() > capacity()))))
          return false;
        const old = s,
          copy = JSON.parse(JSON.stringify(s)),
          opening = inventory(),
          ledger = {};
        for (const k in resource)
          ledger[k] = { open: opening[k], in: 0, out: 0 };
        s = new Proxy(copy, {
          set(o, k, v) {
            if (Object.hasOwn(ledger, k)) {
              if (!Number.isFinite(v) || v < 0)
                throw Error("Saldo inválido • " + k);
              const delta = v - o[k];
              ledger[k][delta >= 0 ? "in" : "out"] += Math.abs(delta);
            }
            o[k] = v;
            return true;
          },
        });
        try {
          transport(continuous);
          if (!resolveNight(earned,continuous)) return false;
          syncPeople(s);
          if (s.pop + s.dead + s.evac + pendingEvac() + (s.missing || 0) !== 3000)
            throw Error("Censo inconsistente");
          if (
            s.city.groups.some((row, i) => sum(row) !== s.city.people[i]) ||
            sum(s.city.ill) !== s.sick
          )
            throw Error("Censo local inconsistente");
          if (s.end)
            s.city.snapshot = {
              day: expected,
              end: s.end,
              walls: [...s.walls],
              people: [...s.city.people],
              held: held(),
              consequences: consequences(),
              stock: inventory(),
            };
          for (let k in ledger) {
            let a = ledger[k];
            const pending = (city) => sum(city.cargo.filter(x => (x.key || "food") === k).map(x => x.n));
            a.pendingOpen = pending(old.city);
            a.pendingClose = pending(s.city);
            a.pendingProduced = sum(s.city.production.slice(old.city.production.length).filter(x => x.key === k).map(x => x.amount));
            a.pendingReceived = sum(s.city.deliveries.slice(old.city.deliveries.length).filter(x => x.key === k).map(x => x.amount));
            if (a.pendingOpen + a.pendingProduced - a.pendingReceived !== a.pendingClose)
              throw Error("Carga em trânsito inconsistente • " + k);
            a.close = s[k];
            if (a.open + a.in - a.out !== a.close) throw Error(k);
          }
          for (const k of ["food", "water", "fuel"]) {
            const field = k === "food" ? "stock" : k,
              a = ledger[k];
            a.localOpen = sum(old.city[field]);
            a.localClose = sum(s.city[field]);
            a.localUsed =
              !continuous && (s.pop || s.end !== "F08")
                ? sum(s.city.service.map((x) => x[k].own))
                : 0;
            a.transfer = a.localClose - a.localOpen + a.localUsed;
            if (a.transfer < 0 || a.transfer > a.out)
              throw Error("Transferência inválida");
          }
          if(continuous)s.city.lastHourly={day:expected,rows:s.clockDay.hourlyLedger};
          s.city.balance.push({
            day: expected,
            phase:continuous?"fechamento":"diária",
            ...(continuous?{hourly:compactHours(s.clockDay.hourlyLedger)}:{}),
            ledger,
            local: s.city.service,
            loads: [...s.city.loads],
          });
          if(continuous)MOTOR_CERCO.commit(old,copy);else Object.assign(old,copy);
          return true;
        } finally {
          s = old;
        }
      }

      const catalog = [
        ["B01", "Conselho de Lioncourt"],
        ["B02", "Tesouro e cunhagem"],
        ["B03", "Depósitos centrais", 15, 20, 5, 2, 40],
        ["B04", "Hospital militar"],
        ["B05", "Celeiro de Southgate"],
        ["B06", "Cozinhas existentes"],
        ["B07", "Poços e cisternas"],
        ["B08", "Oficinas de munição"],
        ["B09", "Pátio de carvão"],
        ["B10", "Pátios de entulho"],
        ["B11", "Casas e alojamentos"],
        ["B12", "Casas abandonadas"],
        ["B13", "Arsenal e postos"],
        ["B14", "Enfermarias civis"],
        ["B15", "Mão de Santo Lou"],
        ["B16", "Entrada de mina"],
        ["B17", "Pouso do Cobre"],
        ["B18", "Pátio de distribuição"],
        ["B19", "Cozinha emergencial", 10, 10, 3, 2, 35],
        ["B20", "Abrigo coletivo", 12, 10, 2, 2, 40],
        ["B21", "Enfermaria de bairro", 15, 15, 5, 3, 45],
        ["B22", "Posto de quarentena assistida", 12, 12, 2, 2, 35],
        ["B23", "Cisterna auxiliar", 8, 20, 3, 3, 40],
        ["B24", "Reparo de poço", 8, 12, 3, 2, 30],
        ["B25", "Aquecimento coletivo", 10, 8, 2, 2, 40],
        ["B26", "Oficina emergencial", 15, 15, 5, 3, 45],
        ["B27", "Reforço defensivo"],
        ["B28", "Barricada urbana/refúgio de setor", 10, 8, 2, 1, 40],
        ["B29", "Cultivo protegido", 30, 40, 10, 5, 150],
        ["B30", "Base de reconhecimento subterrâneo", 30, 60, 20, 7, 180],
        ["B31", "Entreposto de troca", 8, 8, 2, 2, 30],
        ["B32", "Posto de distribuição adicional", 8, 5, 2, 2, 25],
        ["B33", "Galeria de refúgio"],
        ["B34", "Saneamento de emergência", 5, 8, 1, 2, 25],
        ["B35", "Centro comunitário", 8, 6, 1, 2, 25],
        ["B36", "Posto de informação", 5, 5, 1, 1, 20],
      ];
      const addresses = [
        [0],
        [0],
        [0],
        [0],
        [2],
        [2, 3, 5],
        [2, 3, 5],
        [4],
        [4],
        [1, 4],
        [0, 2, 3, 4, 5, 6, 8],
        [3, 4, 5],
        [0, 1],
        [3, 5],
        [6],
        [3, 7],
        [8],
        [2, 5],
        [2, 3, 5],
        [2, 3, 4, 5],
        [3, 5, 6],
        [3, 5, 6],
        [2, 3, 5],
        [2, 3, 5],
        [0, 2, 3, 4, 5, 6, 8],
        [4],
        [1],
        [0, 2, 3, 4, 5, 6, 8],
        [5],
        [7],
        [8],
        [2, 3, 5],
        [7],
        [2, 3, 5],
        [3, 5, 6],
        [0, 2, 8],
      ];
      const benefits = {
        B03: "Depósito local ampliado em 10%",
        B19: "Até 600 refeições de emergência • 20 operadores e 10 cargas",
        B20: "Mais 100 vagas • 10 cargas por noite",
        B21: "Mais 12 atendimentos • 30 operadores e um remédio por paciente",
        B22: "Até 60 isolados • 30 água e 5 cargas",
        B23: "Mais 2.000 de capacidade, sem produzir água",
        B24: "Recupera a vazão do poço danificado",
        B25: "Até 100 moradores aquecidos pela equipe de calor",
        B26: "Lote extra de 40 munições • 40 operadores, 1 madeira e 1 metal",
        B28: "Reduz o dano de brechas no setor",
        B31: "Mantém o comércio em estrada restrita",
        B32: "Mais 500 unidades de distribuição local • 25 operadores",
        B34: "Saneamento para 100 moradores • 10 água",
        B35: "Assistência ao cumprir promessa • 5 porções",
        B36: "Boletim das rotas e das equipes locais",
      };
      const facility = (key) => s.city.buildings[key];
      const ready = (key) => {
        const b = facility(key);
        return (
          b && b.left === 0 && b.on && pathTo(5, b.i) && s.city.health[b.i] > 0
        );
      };
      const staff = (key) => ({ B19: 20, B21: 30, B26: 40, B32: 25 })[key] || 0;
      function worksLabor() {
        return sum(
          Object.entries(s.city.buildings).map(([key, b]) =>
            b.left ? b.team : ready(key) ? staff(key) : 0,
          ),
        );
      }
      function worksWhy(key, i) {
        const row = catalog.find((x) => x[0] === key);
        if (
          !row ||
          !benefits[key] ||
          !addresses[catalog.indexOf(row)].includes(i) ||
          !pathTo(5, i)
        )
          return "Sem acesso";
        if (
          facility(key) ||
          (key === "B21" && (s.city.clinic || s.city.expanded))
        )
          return "Projeto já registrado";
        if (key === "B24" && s.city.health[i] === 100) return "Poço intacto";
        if (key === "B31" && !s.truce) return "Exige contrato comercial";
        if (key === "B20" && !has("HA01")) return "Exige abrigos coletivos";
        if (used() + row[6] > capacity()) return "Faltam trabalhadores";
        if (s.wood < row[2] || s.stone < row[3] || s.metal < row[4])
          return "Faltam materiais";
        return "";
      }
      function commission(key, i) {
        if (s.end || s.p < 5 || worksWhy(key, i)) return false;
        const [, name, wood, stone, metal, left, team] = catalog.find(
          (x) => x[0] === key,
        );
        return journal(key, () => {
          if (!pay({ wood, stone, metal })) return false;
          s.city.buildings[key] = { i, left, team, on: true };
          note(name + " • obra iniciada em " + D.NOS[i].nome);
          return true;
        });
      }
      function completeWorks() {
        for (const [key, b] of Object.entries(s.city.buildings)) {
          if (!b.left || !pathTo(5, b.i) || --b.left) continue;
          if (key === "B24") s.city.health[b.i] = 100;
          note(key + " • obra concluída. Operação a partir de amanhã");
        }
      }
      function worksPanel(i) {
        return (
          "<details><summary>Instalações e projetos do setor</summary>" +
          catalog
            .map(([key, name, w, p, m, days, team], idx) => {
              if (!addresses[idx].includes(i)) return "";
              const b = facility(key),
                why = worksWhy(key, i),
                label = key + " • " + name;
              if (!benefits[key])
                return tip(
                  label +
                    ({
                      B27: " • escala de reparo",
                      B29: " • escala de cultivo",
                      B30: " • escala das galerias",
                      B33: s.route
                        ? " • saída confirmada"
                        : " • aguarda reconhecimento",
                    }[key] || " • existente"),
                );
              if (b)
                return (
                  tip(
                    label +
                      " • " +
                      D.NOS[b.i].nome +
                      " • " +
                      (b.left
                        ? Math.ceil((b.left*600-(b.minutes||0))/60) + " horas de trabalho restantes"
                        : ready(key)
                          ? "em operação"
                          : "parada"),
                  ) +
                  tip(benefits[key]) +
                  (!b.left && b.i === i && key !== "B24"
                    ? btn(
                        "operate:" + key,
                        b.on ? "Suspender" : "Reativar",
                        "card",
                        !!s.end,
                      )
                    : "")
                );
              return btn(
                "works:" + key,
                label +
                  tip(benefits[key]) +
                  tip(
                    w +
                      " madeira • " +
                      p +
                      " pedra • " +
                      m +
                      " metal • " +
                      days +
                      " noite(s) • " +
                      team +
                      " trabalhadores",
                  ) +
                  (why ? tip(why) : ""),
                "card",
                !!why || !!s.end,
              );
            })
            .join("") +
          "</details>"
        );
      }

      let s = migrate(fresh()),
        corrupt = false;
      const has = (k) => s.active.includes(k),
        wall = () => s.walls.reduce((a, v, i) => a + weights[i] * v, 0),
        weak = () => s.walls.indexOf(Math.min(...s.walls)),
        phase = () => Math.min(2, Math.floor((s.day - 1) / 10)),
        ration = () => (has("AL03") ? 0.55 : has("AL02") ? 0.75 : 1);
      function date() {
        return s.p < 5
          ? "1519 CV"
          : (s.day <= 20
              ? "Alturiak " + (10 + s.day)
              : "Ches " + (s.day - 20)) + " · 1520 CV";
      }
      function note(t) {
        s.log.unshift([date(), t]);
      }
      function capacity() {
        return Math.min(
          Math.max(
            0,
            s.pop -
              s.sick -
              sum(s.city.troops) -
              (working("shield") ? 20 : 0) -
              (working("audit") ? 5 : 0) -
              (s.protect ? 4 : s.conserve || s.arcane ? 3 : 0),
          ),
          s.escape ? Math.max(180, labor()) : labor(),
          s.resultVersion>=7 ? sum(workersPool()) : Infinity,
        );
      }
      function labor() {
        return Math.max(
          0,
          Math.floor(
            (1150 +
              s.city.draft -
              Math.max(0, Math.floor(s.hunger - 30)) -
              Math.floor(sum(s.city.chill) / 12) +
              (has("TR05") && s.morale >= 25 ? 40 : 0) +
              (has("TR06") ? 80 : 0) -
              (has("TR04") || s.rest ? 80 : 0) -
              Math.ceil((s.sick + s.dead + s.evac) * 0.4)) *
              (has("TR03") ? 1.3 : has("TR02") ? 1.15 : 1) *
              (1 - s.fatigue / 200),
          ),
        );
      }
      const days = { audit: 4, a: 4, b: 5, garden: 5, deep: 7 };
      function lock(k) {
        if (k === "audit" && countGroups()[7] < 5)
          return "Faltam cinco agentes";
        if (
          k === "shield" &&
          countGroups()[6] < (s.arcane || s.conserve || s.protect ? 24 : 20)
        )
          return "Magos insuficientes";
        if (k === "shield" && (s.city.mageFatigue >= 85 || s.magic < 10))
          return s.magic < 10 ? "Faltam componentes" : "Magos em repouso";
        if (k === "ammo" && s.fire) return "Forja em chamas";
        if (k === "well" && s.close) return "Poços fechados hoje";
        if (k === "deep" && s.pauseMine) return "Expedição suspensa hoje";

        if (k === "trade" && s.pauseTrade) return "Entrega suspensa hoje";
        if (
          !pathTo(5, home[k]) &&
          !["deep", "heal", "b", "search", "garden", "coal", "demo", "rubble"].includes(k)
        )
          return "Rota interrompida";
        if (k === "trade" && !route(10).cap) return "Dragon Trail bloqueada";
        if (k === "heal" && ![0, 3, 5, 6].some((i) => s.city.health[i] > 0))
          return "Sem instalação acessível";
        if (s.city.health[home[k]] === 0 && k !== "repair" && k !== "heal")
          return "Reconstrua o setor";

        if (
          s.qty[k] === 0 ||
          (["audit", "a", "b"].includes(k) && s.progress[k] >= days[k])
        )
          return "Concluído";
        if (k === "audit" && s.choices.H02 === undefined)
          return "Aguarde a denúncia";
        if (k === "trade" && s.walls[4] < 30 && !ready("B31"))
          return "Estrada restrita • construa B31";
        if (k === "deep" && !pathTo(5, 3)) return "Mineiros isolados";
        if (k === "deep" && s.collapse) return "Aguarda reparo da galeria";
        if (k === "deep" && s.discard) return "Galeria fechada";
        if (k === "deep" && !has("EX01")) return "Exige EX01";
        if (k === "trade" && (!has("EX04") || !has("EX05") || !s.truce))
          return "Exige EX05 e trégua comercial";
        if (k === "demo" && (!has("HA04") || !s.city.lots.includes(false)))
          return "Exige HA04 e lote livre";
        if (k === "b" && s.day < 11) return "Abre no dia 11";
        return "";
      }
      const teamSize=k=>jobs[k][1]+(k==="search"&&s.city.searchIntensive&&s.city.searchReserve>0?20:0);
      const workersFor=k=>Math.min(teamSize(k),s.clockStaff?.[k]??teamSize(k));
      const working=(k)=>s.tasks.includes(k)&&!lock(k)&&(!timedJobs.has(k)||workersFor(k)>0),
        used = () =>
          worksLabor() +
          (s.city.clinic ? 45 : s.city.expanded ? 30 : 0) +
          Object.keys(s.city.projects).length * 60 +
          [...new Set(s.tasks)].reduce(
            (a,k)=>a+(working(k)?workersFor(k):0),
            0,
          );
      // Grupos exclusivos do censo inicial. O apoio reflete as entregas de cada noite.
      const groups = [
        "Famílias",
        "Mineiros",
        "Comerciantes",
        "Curandeiros",
        "Milícia",
        "Guarnição",
        "Magos",
        "Agentes",
      ];
      const counts = [550, 400, 150, 100, 1000, 700, 30, 70];
      const requirements = {
        AL03: "Menos de três dias de alimento",
        AL06: "Ative a cozinha",
        AL07: "Conclua a auditoria",
        TR03: "Muralha abaixo de 40 ou menos de três dias de comida",
        TR04: "Fadiga acima de 60",
        TR06: "Trabalhadores insuficientes",
        TR07: "A partir do dia 15",
        SA04: "Ao menos 50 doentes",
        SA06: "Amostra encontrada nas galerias",
        SA07: "Óbitos registrados",
        HA03: "Exige AL06 ou HA01",
        HA04: "É preciso ao menos um lote desocupado",
        HA05: "Sem lotes e com abrigos ativos",
        JU02: "Insatisfação de 70 ou auditoria concluída",
        JU04: "Auditoria em curso",
        JU05: "Insatisfação de 70",
        JU07: "Insatisfação de 85 e JU02 ativa",
        AU03: "A partir do dia 11",
        AU05: "Insatisfação de 70",
        AU06: "Insatisfação de 70",
        AU07: "Insatisfação de 85 e AU03 ativa",
        FE03: "Esperança abaixo de 30",
        EX02: "Valide a coleta com EX01 ativa",
        EX03: "Contato nas galerias e EX01 ativa",
        EX05: "Acordo comercial e EX04 ativa",
        EX06: "Confirme o corredor ou a saída das minas",
      };
      const restrictions = {
        AL03: () => s.food < 3 * s.pop,
        AL06: () => working("cook"),
        AL07: () => s.progress.audit === 4,
        TR03: () => wall() < 40 || s.food < 3 * s.pop,
        TR04: () => s.fatigue > 60,
        TR06: () => used() > capacity(),
        TR07: () => s.day >= 15,
        SA04: () => s.sick >= 50,
        SA06: () => !!s.validate,
        SA07: () => s.dead > 0,
        HA03: () => has("AL06") || has("HA01"),
        HA04: () => s.qty.demo > 0,
        HA05: () => has("HA01") && s.qty.demo === 0,
        JU02: () => s.anger >= 70 || s.progress.audit === 4,
        JU04: () => s.progress.audit > 0,
        JU05: () => s.anger >= 70,
        JU07: () => s.anger >= 85 && has("JU02"),
        AU03: () => s.day >= 11,
        AU05: () => s.anger >= 70,
        AU06: () => s.anger >= 70,
        AU07: () => has("AU03") && s.anger >= 85,
        FE03: () => s.hope < 30,
        EX02: () => s.validate <= s.day && has("EX01"),
        EX03: () => s.contact && has("EX01"),
        EX05: () => s.truce && has("EX04"),
        EX06: () => s.safe || s.route,
      };
      function revoltPopulation() {
        const present = countGroups();
        return s.support.reduce((a, n, i) => a + (n < 35 ? present[i] : 0), 0);
      }
      function social(ratio, cold, thirst, deaths, cured) {
        const need = ratio < 0.75,
          crisis = cold > 0.2 || thirst > 0.2;
        let drift = [
          need ? -3 : 1,
          s.fatigue > 45 ? -3 : 1,
          s.food < s.pop ? -2 : 1,
          s.sick > 80 ? -3 : 1,
          need ? -2 : 1,
          s.ammo < 160 ? -3 : 1,
          s.magic < 30 ? -2 : 1,
          s.anger > 80 ? -2 : 1,
        ];
        if (crisis) drift[0] -= 4;
        if (!s.fair && has("AL04") && need) {
          drift[0] += 2;
          drift[5] -= 2;
        }
        if (!s.fair && has("AL05") && need) {
          drift[0] -= 2;
          drift[5] += 2;
        }
        if (has("TR06") && used() > capacity() - 80) {
          drift[1] -= 4;
          s.trust -= 2;
        }
        if (!s.triage && has("SA02") && cured) {
          drift[5]++;
          drift[3]--;
        }
        if (has("SA07") && deaths && pay({ wood: 1 })) drift[0] += 2;
        if (has("HA02") && cold) {
          drift[0] += 2;
          drift[4]--;
        }
        if (has("HA07") && cold) {
          drift[5] += 2;
          drift[0] -= 2;
        }
        if (has("HA06") && s.qty.demo === 0) drift[0]++;
        if (has("JU03") && s.choices.H21 === 0) drift[2]++;
        if (has("JU04") && s.choices.H21 === 2) drift[2]++;
        if (has("JU05") && s.progress.audit === 4) {
          drift[0] -= 3;
          drift[7]++;
        }
        if (has("JU06") && working("audit")) drift[2]++;
        if (has("AU02") && s.promise) drift[0]++;
        if (has("AU04") && s.intel) drift[7]++;
        if (has("AU06") && s.anger > 70) {
          s.anger--;
          drift[0]--;
        }
        if (has("AU05")) {
          s.anger--;
          s.trust -= 2;
          drift[2] -= 3;
        }
        if (has("AU07") || has("JU07")) {
          s.coercion++;
          s.trust -= 5;
          s.anger += 3;
          drift[0] -= 4;
          drift[1] -= 4;
          drift[4] -= 3;
        }
        if (has("FE01") && deaths && pay({ fuel: 5 })) s.hope++;
        if (has("FE03") && s.city.history.some((h) => h.day === s.day && h.promise))
          s.hope += s.promiseResult === "cumprida" ? 1 : -1;
        if (has("FE07") && cured) drift[3]++;
        if (has("FE06") && !working("shield") && !s.intel && pay({ magic: 3 }))
          s.intel = 1;
        s.support = s.support.map((n, i) => clamp(n + drift[i]));
        s.unrest =
          s.anger >= 90 &&
          s.trust <= 25 &&
          s.pop > 0 &&
           revoltPopulation() >= Math.ceil(s.pop * 0.35)
            ? s.unrest + 1
            : 0;
        if (s.unrest < 2) delete s.ultimatum;
      }

      function reason(k) {
        const [, slot, pre] = laws[k];
        if (has(k) && base.includes(k)) return "Regime inicial";
        if (s.signed === s.day) return "Conselho já encerrado hoje";
        if ((s.change[slot] || -9) > s.day - 2 && !["AL03", "TR03"].includes(k))
          return "Reforma após dois dias";
        if (has(k)) return "";
        if (restrictions[k] && !restrictions[k]())
          return requirements[k] || "Condição ainda não atendida";
        if (pre !== "—" && !s.known.includes(pre)) return "Requer " + pre;
        if (k === "EX07" && s.accord) return "Retirada já acordada";
        if (k === "AL02" && s.food >= 8 * s.pop)
          return "Reserva de oito dias ou mais";
        return "";
      }
      function decree(k) {
        if (reason(k) || s.end || s.p < 5) return;
        const slot = laws[k][1],
          old = s.active.find((x) => laws[x][1] === slot),
          next = old === k ? base.find((x) => laws[x][1] === slot) : k;
        s.active = s.active.filter((x) => x !== old);
        if (next) {
          s.active.push(next);
          if (!s.known.includes(next)) s.known.push(next);
        }
        s.city.history.push({ day: s.day, minute:s.clockMinute||0, law: k, old, next });
        s.decrees = (s.decrees || 0) + 1;
        s.signed = s.change[slot] = s.day;
        if (next === "AL03") s.until = s.day + 3;
        note((old === k ? "Revogada • " : "Promulgada • ") + laws[k][0]);
      }
      const fixed = {
        1: "H01",
        2: "H02",
        3: "H03",
        4: "H10",
        6: "H04",
        5: "H19",
        7: "H05",
        8: "H09",
        9: "H11",
        10: "H12",
        11: "H20",
        12: "H14",
        13: "H16",
        14: "H24",
        15: "H27",
        16: "H28",
        17: "H34",
        18: "H29",
        19: "H30",
        20: "H31",
        21: "H39",
        22: "H36",
        25: "H33",
        27: "H42",
        29: "H43",
        30: "S18",
      };
      function secondary(q, d) {
        const tests = {
          L02: has("AL03") && s.until === d + 1,
          L03: (has("TR02") || has("TR03")) && s.fatigue > 60,
          H07: s.missing > 0 && d <= 12,
          H23: s.city.cases.hale === "aberto",
          H08: q.H07 !== undefined && d <= 15,
          H13: s.city.cases.roubo === "aberto" && d <= 17,
          H45: d >= 21 && Object.values(s.city.cases).includes("pendente"),
          H35: Math.min(...s.walls) === 0,
          L01: s.unequal >= 2 && (has("AL04") || has("AL05")),
          L04: has("TR05") && s.promise,
          L05: has("SA02") && s.sick > 40,
          L06: has("SA04") && s.shortage,
          L07: has("SA05") && s.sick > 20,
          L08: (has("HA04") || has("HA05")) && s.qty.demo < 12,
          L09: s.unevenHeat >= 2,
          L10: ["JU02", "JU05", "JU07"].some(has) && q.H21 !== undefined,
          L11: s.debt && has("AL07"),
          L12: ["AU05", "AU06", "AU07"].some(has) && s.anger >= 75,
          L13: (has("AU02") || has("AU03")) && s.fatigue > 50 && wall() < 65,
          L14: (has("FE04") || has("FE05")) && s.magic >= 5 && s.magic < 15,
          L15:
            (s.truce && has("EX05") && s.qty.trade > 0) ||
            (s.pact && has("EX03")),
          L16: (has("EX06") || has("EX07")) && Math.min(...s.walls) < 30,
          S01: has("EX01") && d <= 23 && s.progress.deep < 3,
          S02: q.S01 < 2 && s.progress.deep >= 3 && s.progress.deep < 7,
          H06: d <= 12 && s.magic < 260,
          H15: d >= 8 && d <= 24 && s.sick > 40,
          H17: d >= 8 && d <= 24 && s.fuel < 120,
          H18: d >= 8 && d <= 26 && s.dead > 0,
          H25: d >= 11 && d <= 25 && working("deep") && s.walls[2] < 46,
          H26: d >= 12 && d <= 26 && q.H20 === 1 && !s.intel,
          S14: has("AL06") && s.food < s.pop * 2,
          S15:
            has("FE04") &&
            s.magic >= 5 &&
            s.magic < 80 &&
            s.shortage &&
            countGroups()[6] >= 4,
        };
        return Object.keys(tests).find((k) => tests[k] && q[k] === undefined);
      }

      function event() {
        if (s.end || !s.pop) return "";
        if (s.p < 5) return "P0" + (s.p + 1);
        if (s.done === s.day) return "";
        let q = s.choices,
          d = s.day;
        if (s.unrest >= 2 && !s.ultimatum && q.H41 === undefined) return "H41";
        if (s.collapse && !s.discard && q.S07 === undefined) return "S07";
        if (s.fire && q.H32 === undefined) return "H32";
        const meeting = s.city.parley;
        if (
          meeting &&
          has("EX04") &&
          !has("EX07") &&
          pathTo(5, 8) &&
          s.walls[4] > 0
        ) {
          if (meeting.stage === "aceita" && q.H37 === undefined) return "H37";
          if (meeting.stage === "garantias" && q.H38 === undefined)
            return "H38";
        }
        if (d === 30 && q.S18 === undefined) return "S18";
        const deferred = s.city.deferred.find(id => q[id] === undefined);
        if (deferred) return deferred;
        if ([1, 2, 11, 18, 20, 21, 22, 29].includes(d) && q[fixed[d]] === undefined) return fixed[d];

        if (s.progress.audit === 4 && q.H21 === undefined && pathTo(5, 2))
          return "H21";
        if (s.progress.deep >= 7 && has("EX01") && q.S03 === undefined)
          return "S03";

        if (
          has("EX01") &&
          s.validate <= d &&
          has("EX02") &&
          q.S04 === undefined
        )
          return "S04";
        if (has("EX01") && s.below >= 2900 && !s.discard && q.S05 === undefined)
          return "S05";
        if (s.contact && has("EX01") && has("EX03") && q.S06 === undefined)
          return "S06";
        if (has("EX01") && s.below >= 5800 && !s.discard && q.S08 === undefined)
          return "S08";
        if (d >= 6 && d < 22 && has("EX04") && q.S09 === undefined)
          return "S09";
        if (has("EX04") && q.S09 === 1 && q.S10 === undefined) return "S10";
        if (q.S09 === 2 && q.S11 === undefined) return "S11";
        if (q.S11 === 1 && q.S12 === undefined) return "S12";
        if (d >= 9 && s.safe && has("EX06") && q.S16 === undefined)
          return "S16";
        if (d >= 15 && s.promiseResult && q.H40 === undefined) return "H40";
        if (s.route && has("EX06") && wall() <= 40 && q.S17 === undefined)
          return "S17";
        if (d >= 23 && s.pressure <= 30 && q.S13 === undefined) return "S13";

        if (d >= 23 && Math.min(...s.walls) < 22 && q.H44 === undefined)
          return "H44";
        if (s.qty.demo < 12 && q.H22 === undefined) return "H22";
        if (q.H24 === undefined && s.city.days.at(-1)?.relic > 0) return "H24";
        const timed = fixed[d];
        return (
          secondary(q, d) ||
          (timed !== "H24" && q[timed] === undefined ? timed : "") ||
          ""
        );
      }
      // Cada consequência exibida é derivada dos mesmos campos usados na resolução.
      const effects = {
        L01: [{ fair: 1 }, { trust: 1 }, { searchNow: 1 }],
        L02: [{ normal: 1 }, { renew: 1 }, { hope: 1 }],
        L03: [{ rest: 1 }, { fatigue: -4 }, { anger: 2 }],
        L04: [{ kitchen: 1 }, { promise: 55 }, { trust: -3 }],
        L05: [{ triage: 1 }, { care: 1 }, { military: 1 }],
        L06: [{ water: -50, warm: 1 }, { care: 1 }, { anger: 3 }],
        L07: [{ care: 1 }, { trust: 1 }, { anger: 2 }],
        L08: [{ hope: 1 }, { copper: -40, trust: 4 }, { anger: 1 }],
        L09: [{ warm: 1 }, { military: 1 }, { heatNow: 1 }],
        L10: [{ trust: 4 }, { trust: -1 }, { anger: -1 }],
        L11: [{ copper: -80, paid: 1 }, { trust: -1 }, { trust: -4 }],
        L12: [{ trust: 3 }, { intel: 1 }, { anger: 2 }],
        L13: [{ promise: 55 }, { guard: 1 }, { hope: -2 }],
        L14: [{ magic: -10, guard: 1 }, { magic: -5, care: 1 }, {}],
        L15: [{ honor: 1 }, { pauseTrade: 1 }, { cancelTrade: 1 }],
        L16: [{ guard: 1 }, { warm: 1 }, { corridor: 1, leave: 200 }],
        H06: [{ magic: -3, intel: 1 }, { guard: 1, magic: -10 }, {}],
        H07: [{ trust: 2 }, { trust: -4 }, { hope: 1 }],
        H08: [{ food: -300, military: 3 }, { trust: 1 }, { anger: 1 }],
        H10: [{ fuel: -10, hope: 2 }, { anger: 1 }, { food: -150, morale: 2 }],
        H13: [{ anger: 2 }, { trust: 2 }, { trust: -2, military: 1 }],
        H15: [
          { wood: -15, stone: -15, metal: -5 },
          { water: -50, care: 1 },
          {},
        ],
        H17: [{ fuel: -30, metal: 3 }, { fuel: -10, metal: 1 }, {}],
        H18: [{ hope: 1 }, { anger: 1 }, { wood: -2, hope: 2 }],
        H23: [{ trust: 3 }, { military: 1 }, {}],
        H25: [{ stone: -10, brace: 1 }, { pauseMine: 1 }, { limit: 1 }],
        H26: [{ magic: -3, intel: 1 }, {}, { trust: 1 }],
        H35: [{ warm: 1 }, { guard: 1 }, { hope: 1 }],
        H45: [{ trust: 2 }, { anger: -2 }, {}],
        S01: [{ startMine: 1 }, { hope: 1 }, { discard: 1 }],
        S02: [{ stone: -5, brace: 1 }, { trust: 1 }, { pauseMine: 1 }],
        S14: [{ kitchen: 1 }, { startGarden: 1 }, {}],
        S15: [
          { magic: -8, protect: 1 },
          { magic: -4, conserve: 1 },
          { magic: -5, arcane: 1 },
        ],

        H41: [{ promise: 75 }, { trust: 8 }, { military: 2 }],
        H32: [{ sick: 4 }, { wood: -5 }, { morale: -2 }],
        S04: [{ farm: 1 }, { limit: 1 }, { discard: 1 }],
        S05: [{ contact: 1 }, { hope: 1 }, {}],
        S06: [{ pact: 1 }, { trust: 1 }, {}],
        S07: [{ delay: 2 }, { delay: 1, stone: -15, wood: -5 }, { discard: 1 }],
        S08: [{ route: 1 }, { hope: 1 }, { route: 1 }],
        S11: [{ trust: 2 }, { hope: 1 }, {}],
        S12: [{ accord: 1 }, { trust: 1 }, {}],
        S13: [{ hope: 2 }, { withdraw: 1 }, {}],
        S17: [{ warm: 1 }, { guard: 1 }, { escape: 1 }],
        H01: [{ hope: 3 }, { hope: 1 }, {}],
        H02: [{ audit: 1 }, { trust: 1 }, {}],
        H03: [
          { trust: 1 },
          { military: 3, morale: -1 },
          { morale: 3, military: -1 },
        ],
        H04: [{ warm: 1 }, { military: 2 }, {}],
        H05: [{ salvage: 1 }, { warm: 1 }, { trust: 2 }],
        H09: [{ military: 2 }, { request: 1 }, { request: 1 }],
        H11: [{ water: -300, trust: 2 }, { close: 1 }, { sick: 8 }],
        H12: [{ fatigue: -8 }, { fatigue: 8 }, { hope: 1 }],
        H14: [{ care: 1 }, { military: 2 }, { trust: 1 }],
        H16: [{ trust: 1 }, { copper: -50, metal: 10 }, {}],
        H19: [{ promise: 75 }, { promise: 55 }, { trust: -1 }],
        H20: [{ hope: 3 }, { magic: -3, hope: 1 }, {}],
        H21: [
          { food: 12000, trust: 3 },
          { food: 12000, anger: 4 },
          { food: 10000, anger: -3 },
        ],
        H22: [{ hope: 1 }, { trust: 1 }, { anger: 1 }],
        H24: [{ care: 1 }, { triage: 1 }, { trust: -1 }],
        H27: [{ hope: 1 }, { trust: 1 }, { fatigue: 2 }],
        H28: [{ trust: 3 }, { military: 3, trust: -2 }, { anger: -2 }],
        H29: [{ trust: 2 }, { anger: -3 }, {}],
        H30: [{ fatigue: -8 }, { guard: 1 }, { stone: 0 }],
        H31: [{ guard: 1 }, { warm: 1 }, { hope: 2 }],
        H33: [
          { repairNow: 1 },
          { rebuild: 1, stone: -30, wood: -10, metal: -4 },
          { military: -2 },
        ],
        H34: [
          { guard: 1, magic: -10 },
          { care: 1, magic: -8 },
          { fatigue: -4 },
        ],
        H36: [{ hope: 2 }, { trust: 2 }, { military: 3 }],
        H37: [{ hope: 2 }, { military: 3 }, { trust: 1 }],
        H38: [{ accord: 1 }, { trust: 2 }, { military: 2 }],
        H39: [{ hope: 1 }, { guard: 1 }, { trust: 1 }],
        H40: [{ trust: 2 }, { promise: 55 }, {}],
        H42: [{ warm: 1 }, { guard: 1 }, {}],
        H43: [{ hope: 2 }, { guard: 1 }, { care: 1 }],
        H44: [{ warm: 1 }, { surrender: 1 }, { guard: 1 }],
        S03: [{ validate: 1 }, { validate: 2 }, { discard: 1 }],
        S09: [{ hope: 1 }, { trust: 1 }, { hope: 2 }],
        S10: [{ truce: 1 }, { truce: 2 }, {}],
        S16: [{ leave: 200 }, { leave: 400 }, {}],
        S18: [{ warm: 1 }, { care: 1 }, { guard: 1 }],
      };
      const labels = {
        hope: "Esperança",
        anger: "Insatisfação",
        military: "Moral militar",
        morale: "Moral civil",
        trust: "Legitimidade",
        water: "Água",
        food: "Alimentos",
        copper: "Cobre",
        metal: "Metal",
        magic: "Componentes",
        sick: "Doentes",
        fatigue: "Fadiga",
        stone: "Pedra",
        wood: "Madeira",
        fuel: "Combustível",
      };
      const flags = {
        repairNow: "Escalar reparo no trecho mais frágil",
        rebuild: "Restaurar 12 pontos em duas noites",
        fair: "Repartir a ração disponível hoje",
        normal: "Voltar à ração reduzida",
        renew: "Renovar por três noites • usa a assinatura",
        rest: "Descansar 80 trabalhadores",
        kitchen: "Ativar cozinhas",
        triage: "Triagem clínica hoje",
        paid: "Quitar dívida",
        honor: "Escalar a equipe do contrato",
        pauseTrade: "Suspender troca hoje",
        cancelTrade: "Encerrar contrato",
        corridor: "Exige corredor confirmado",
        brace: "Reforçar a galeria",
        pauseMine: "Pausar a coleta hoje",
        startMine: "Alocar 180 trabalhadores",
        searchNow: "Alocar equipe de busca",
        heatNow: "Alocar equipe de calor",
        startGarden: "Alocar equipe de cultivo",
        protect: "Evitar contaminação nos poços hoje",
        arcane: "Tratar até oito pacientes",
        conserve: "Evitar perda de até 100 porções no incêndio",
        farm: "Produção integral com EX02",
        limit: "Coleta limitada a 750 por dia",
        contact: "Abrir negociação subterrânea",
        pact: "Trocar 40 de cobre e 1 metal por 500 porções por noite de coleta",
        delay: "Reabrir após obras",
        route: "Confirmar destino dentro de duas noites",
        withdraw: "Buscar retirada em duas noites",
        escape: "Retirar até 600 pessoas por noite pelas galerias",
        audit: "Inicia a escala da auditoria",
        warm: "Poupa 60 cargas hoje",
        guard: "Reduz desgaste hoje",
        care: "Até 12 tratamentos extras hoje",
        safe: "Abre negociação de corredor",
        close: "Poços fechados hoje",
        intel: "Confirmar sinais",
        accord: "Aguardar assinatura e verificação do campo por batedores",
        surrender: "Pedir rendição e aguardar entrega das chaves",
        discard: "Fecha a coleta",
        request: "Solicitar garantias • exige trégua e passagem livre",
        salvage: "Marcar lote desocupado com HA04",
      };
      function describe(e) {
        return (
          Object.entries(e)
            .map(
              ([k, v]) =>
                flags[k] ||
                {
                  promise: "Entregar " + v + "% por três noites",
                  leave: "Evacuar até " + v + " pessoas",
                  validate: "Coleta disponível em " + v + " dia(s)",
                  truce: v === 1 ? "Até 13 entregas" : "Até 6 entregas",
                }[k] ||
                labels[k] + " " + (v > 0 ? "+" : "") + v,
            )
            .join(" · ") || "Registrar no livro"
        );
      }
      function allowed(e) {
        if (e.salvage && lock("demo")) return false;
        if (
          (e.surrender || e.accord) &&
          (!has("EX04") || !pathTo(5, 8) || !s.walls[4])
        )
          return false;
        if (e.leave && s.city.order) return false;
        for (const [key, job] of Object.entries({
          startMine: "deep",
          startGarden: "garden",
          searchNow: "search",
          heatNow: "heat",
          kitchen: "cook",
          honor: s.truce ? "trade" : "deep",
          repairNow: "repair",
        }))
          if (e[key] && lock(job)) return false;
        if ((e.accord || e.surrender) && has("EX07")) return false;
        if (
          e.leave &&
          (!has("EX06") ||
            !(s.safe || s.route) ||
            s.food < Math.min(s.pop - 1, e.leave) ||
            s.water < Math.min(s.pop - 1, e.leave))
        )
          return false;
        if (e.promise && s.promise) return false;
        if (
          e.stone === -15 &&
          e.wood === -15 &&
          (facility("B21") || used() + 45 > capacity())
        )
          return false;
        if (e.corridor && (!has("EX06") || !(s.route || s.safe))) return false;
        if (e.renew && s.signed === s.day) return false;
        return Object.entries(e).every(
          ([k, v]) =>
            v >= 0 ||
            ![
              "water",
              "magic",
              "copper",
              "wood",
              "metal",
              "stone",
              "food",
              "fuel",
            ].includes(k) ||
            s[k] >= -v,
        );
      }
      function decide(i) {
        let id = event();
        if (!id || !cards[id][2][i]) return;
        let e = effects[id]?.[i] || {};
        if (!allowed(e)) return;
        s.choices[id] = i;
        if (id === "H05" && i === 0 && !s.tasks.includes("demo"))
          s.tasks.push("demo");
        const cases = s.city.cases;
        if (id === "H07" && i === 0) cases.hale = "aberto";
        if (id === "H13") cases.roubo = i === 0 ? "pendente" : "encerrado";
        if (id === "H23") cases.hale = i === 2 ? "pendente" : "encerrado";
        if (id === "H45" && i === 0)
          cases[Object.keys(cases).find((k) => cases[k] === "pendente")] =
            "encerrado";
        if (id === "H15" && i === 0) s.city.clinic = 3;
        note(
          cards[id][0] +
            " • " +
            cards[id][2][i][0] +
            " — " +
            cards[id][2][i][1],
        );
        if (s.p < 5) {
          s.p++;
          return;
        }
        s.done = s.day;
        const scheduled = [1,2,11,18,20,21,22,29].includes(s.day) ? fixed[s.day] : null;
        if (scheduled && scheduled !== id && s.choices[scheduled] === undefined && !s.city.deferred.includes(scheduled))
          s.city.deferred.push(scheduled);
        s.city.deferred = s.city.deferred.filter(x => x !== id);
        if (id === "H09" && i) s.city.passRequest = s.day;
        if (id === "H36" && i < 2)
          s.city.parley = { day: s.day, stage: "proposta" };
        if (id === "H37")
          s.city.parley = {
            day: s.day,
            stage: i === 1 ? "recusada" : "termos",
          };
        if (id === "H44" && i === 1)
          s.city.capitulation = { day: s.day, stage: "proposta" };
        if (id === "H21" && i === 1) s.debt = true;
        if (
          id === "L02" &&
          i === 2 &&
          !s.tasks.includes("search") &&
          !lock("search")
        )
          s.tasks.push("search");
        if (id === "L11" && i === 2) s.city.defaulted = s.day;
        if (id === "H41") s.ultimatum = s.day + 1;
        if (id === "H33" && i === 1)
          s.construction = { index: weak(), due: s.day + 1 };
        if (id === "H33" && i === 0) {
          s.target = weak();
          if (!s.tasks.includes("repair")) s.tasks.push("repair");
        }
        if (id === "H32" && !has("TR07") && i !== 1) {
          s.fire = true;
          s.fuel = Math.max(0, s.fuel - 100);
        }
        if (id === "S09" && i === 0) s.cease = s.day + 3;
        for (let [k, v] of Object.entries(e)) {
          if (labels[k]) {
            if (k === "food" && id === "H21") {
              s.city.cargo.push({
                origin: 2,
                n: v,
                source: "Southgate",
                day: s.day,
              });
              note(
                "Southgate • " +
                  v +
                  " porções separadas. Transporte sujeito à capacidade das vias.",
              );
            } else {
              s[k] = Math.max(0, s[k] + v);
              if (k === "food") s.found += v;
            }
          } else if (
            [
              "startMine",
              "startGarden",
              "searchNow",
              "heatNow",
              "kitchen",
              "honor",
            ].includes(k)
          ) {
            const job = {
              startMine: "deep",
              startGarden: "garden",
              searchNow: "search",
              heatNow: "heat",
              kitchen: "cook",
              honor: s.truce ? "trade" : "deep",
            }[k];
            if (!lock(job) && !s.tasks.includes(job)) s.tasks.push(job);
          } else if (k === "cancelTrade") {
            s.truce = false;
            s.pact = false;
          } else if (k === "renew") {
            s.until = s.day + 3;
            s.signed = s.day;
            s.decrees = (s.decrees || 0) + 1;
          } else if (k === "normal") {
            s.active = s.active.filter((x) => x !== "AL03");
            if (!has("AL02")) s.active.push("AL02");
          } else if (k === "promise") {
            s.promise = {
              metric: id === "L13" ? "fuel" : "food",
              sector: id === "L13" ? 3 : 5,
              target: v,
              left: 3,
              ok: true,
              due: s.day + 2,
              group: id === "L13" ? "Mineiros" : "Famílias",
              proof: [],
            };
          } else if (k === "leave") {
            s.city.order = {
              n: Math.min(s.pop - 1, v),
              deep: !!s.route && !s.safe,
            };
          } else if (k === "audit") {
            if (!s.tasks.includes(k)) s.tasks.push(k);
          } else if (k === "accord") {
            s.accord = s.day + 1;
            s.city.treaty = {
              signed: s.day,
              due: s.accord,
              stage: "assinado",
              terms: id,
            };
          } else if (k === "route") s.verify = s.day + 1;
          else if (k === "delay") s.reopen = s.day + v - 1;
          else if (k === "withdraw") s.withdraw = s.day + 1;
          else if (k === "validate") s.validate = s.day + (has("SA06") ? 1 : v);
          else if (k === "truce") {
            s.city.tradeDue = s.day + 1;
            s.city.tradeQuota = v === 1 ? 13 : 6;
          } else s[k] = v;
        }
        normalize();
      }
      const clampCount = (v, max) => Math.min(max, Math.max(0, v));
      function normalize() {
        for (let k of [
          "hope",
          "anger",
          "trust",
          "morale",
          "military",
          "fatigue",
          "hunger",
        ])
          s[k] = clamp(s[k]);
        s.sick = clampCount(s.sick, s.pop);
      }
      function pay(cost) {
        if (Object.keys(cost).some((k) => s[k] < cost[k])) return false;
        for (let k in cost) s[k] -= cost[k];
        return true;
      }
      function diplomacy(d) {
        const c = s.city,
          m = c.parley,
          open =
            has("EX04") &&
            !has("EX07") &&
            s.walls[4] > 0 &&
            pathTo(5, 8) &&
            !s.breach;
        if (m && m.day <= d && open && s.pressure < 90) {
          if (m.stage === "proposta") m.stage = "aceita";
          else if (m.stage === "termos") m.stage = "garantias";
        }
        const t = c.treaty;
        if (
          t &&
          t.stage === "assinado" &&
          open &&
          ((t.terms === "H38" && m?.stage === "garantias") ||
            (t.terms === "S12" && s.choices.S11 === 1))
        ) {
          t.accepted = d;
          t.stage = "contrassinado";
          note("Quendolin devolveu o acordo selado.");
        }
        if (t && t.stage === "contrassinado" && d >= t.due && t.accepted < d) {
          const path = pathTo(5, 9, 2);
          if (
            open &&
            path &&
            !s.surrender &&
            countGroups()[7] >= 2 &&
            s.pressure < 90
          ) {
            ship(path, 2);
            t.scouts = { day: d, route: path, agents: 2 };
            t.stage = "retirada confirmada";
            note("Dois batedores confirmaram a retirada pela Dragon Trail.");
          } else note("Sem confirmação da retirada. O cerco continua.");
        }
        const cap = c.capitulation;
        if (cap && open) {
          if (cap.stage === "proposta") {
            cap.stage = "aceita";
            cap.accepted = d;
          } else if (
            cap.stage === "aceita" &&
            cap.accepted < d &&
            pathTo(5, 8, 1)
          ) {
            ship(pathTo(5, 8, 1), 1);
            cap.stage = "entregue";
            note("Os oficiais entregaram as chaves no Pouso do Cobre.");
          }
        }
      }
      function wellCycle(t, continuous=false){
        if(continuous){
          if(!t("well")||s.close)return;
          for(const i of [5,2,3]){
            if(!s.city.health[i])continue;
            const pending=sum(s.city.cargo.filter(x=>x.key==="water").map(x=>x.n));
            const n=Math.min(i===5?1400:1000,s.city.wells,Math.max(0,30000+(ready("B23")?2000:0)-s.water-pending));
            s.city.wells-=n;incoming(i,n,"poço","water");
          }return;
        }
        if (t("well") && !s.close) {
          let n = Math.min(
            [2, 3, 5].reduce(
              (a, i) =>
                a + (s.city.health[i] > 0 ? (i === 5 ? 1400 : 1000) : 0),
              0,
            ),
            s.city.wells,
            Math.max(0, 30000 + (ready("B23") ? 2000 : 0) - s.water),
          );
          s.city.wells -= n;
          s.water += n;
        }
      }
      function productionCycle(t,d,report){
        for (let k of ["search", "coal", "demo", "rubble"])
          if (t(k)) {
            s.qty[k]--;
            if (k === "search") {
               const bonus = s.city.searchIntensive && s.city.searchReserve > 0 && pay({ fuel: 5 }) ? Math.min(550, s.city.searchReserve) : 0;
               s.city.searchReserve -= bonus;
               incoming(5, 450 + bonus, k);
             }
            if (k === "coal") incoming(home.coal, 200, "coal", "fuel");
            if (k === "demo") {
              const lot = s.city.lots.indexOf(false);
              s.city.lots[lot] = true;
              s.city.demolished.push({ lot, day: d, law: "HA04" });
              incoming(home.demo, 350, "demo", "fuel");
              incoming(home.demo, 10, "demo", "wood");
            }
            if (k === "rubble") {
              incoming(home.rubble, 15, "rubble", "stone");
              incoming(home.rubble, 1, "rubble", "metal");
              // Madeira reaproveitada dos 30 lotes finitos de entulho, sem novo estoque inicial.
              if(s.resultVersion>=7)incoming(home.rubble,3,"rubble","wood");
            }
          }
        for (let k in days)
          if (t(k)) {
            let n = s.progress[k];
            if (
              !n &&
              ["garden", "deep"].includes(k) &&
              !pay(
                k === "garden"
                  ? { stone: 40, wood: 30, metal: 10 }
                  : { stone: 60, wood: 30, metal: 20 },
              )
            ) {
              report.push(jobs[k][0] + " sem materiais");
              continue;
            }
            if (n < days[k]) {
              if (
                (s.progress[k] = Math.min(
                  days[k],
                  s.progress[k] + (k === "audit" && has("JU02") ? 2 : 1),
                )) === days[k]
              ) {
                report.push(jobs[k][0] + " • concluído");
                if (k === "a" || k === "b")
                  incoming(home[k], k === "a" ? 9000 : 8000, k);
              }
            } else if (k === "garden" && pay({ water: 150 })) {
              incoming(5, 750, "garden");
              s.qty.garden--;
            } else if (
              k === "deep" &&
              s.validate <= d &&
              pay({ water: 100, fuel: 30 })
            ) {
              const n = Math.min(
                s.limit || !has("EX02") ? 750 : 1450,
                33350 - s.city.mined,
              );
              s.city.mined += n;
              incoming(7, n, "deep");
              if (
                !s.pauseTrade &&
                s.pact &&
                has("EX03") &&
                pay({ metal: 1, copper: 40 })
              ) {
                incoming(7, 500, "exchange");
                s.deals = (s.deals || 0) + 1;
              }

              s.qty.deep--;
              if (s.farm && has("EX02")) s.fuel += 10;
            } else report.push(jobs[k][0] + " sem produção");
          }
      }
      function tradeCycle(t,report){
        const convoy = t("trade") && pathTo(9, 5, 28);
        if (!s.pauseTrade && convoy && pay({ copper: 50 })) {
          incoming(9, 1100, "convoy");

          s.qty.trade--;
          report.push("Comboio recebido • 1.100 porções por 50 de cobre");
        }
      }
      function repairAndAmmo(t,report){
        let repaired = t("repair") && pay({ wood: 5, stone: 15, metal: 2 });
        if (repaired) {
          let i = s.target < 0 ? weak() : s.target;
          s.walls[i] = clamp(s.walls[i] + 1.5 / weights[i]);
        } else if (t("repair")) report.push("Faltaram materiais para o reparo");
        if (t("ammo") && !s.fire && pay({ wood: 1, metal: 1 })) {
          s.ammo += 40;
          if (ready("B26") && pay({ wood: 1, metal: 1 })) s.ammo += 40;
        }
      }
      function resolveNight(earned = null, continuous = false) {
        // No tempo contínuo, somente tarefas com jornada efetiva produzem.
        const t = (k) => (earned && timedJobs.has(k) ? earned.has(k) && !lock(k) : working(k)) &&
          !(k === "deep" && s.pauseMine),
          d = s.day,
          f = phase(),
          before = s.food,
          report = [];

        if (!continuous) wellCycle(t);
        if (s.reopen === d) {
          s.collapse = false;
          report.push("Galeria reparada");
        }
        if (s.verify === d) {
          s.route = true;
          report.push("Destino subterrâneo confirmado");
        }
        if (
          s.escape &&
          s.route &&
          has("EX06") &&
          (t("deep") || s.pop - s.sick < 180)
        )
          depart(600, true);
        if (!s.pop) {
          s.sick = 0;
          s.tasks = [];
          s.city.service = s.city.people.map(() => Object.fromEntries(["food","water","fuel"].map(k => [k,{need:0,own:0,delivery:0,coverage:1,people:0}])));
          if (!pendingEvac()) {
            s.end = s.evac ? "F08" : "F07";
            note("Noite " + d + " • Destinos da retirada verificados.");
            note(cards[s.end][0]);
          } else if (d >= 30) {
            s.end = s.city.convoys.some(x => x.stage === "em trânsito" && x.to === "Galeria") ? "F14" : "F05";
            note("Noite " + d + " • Há pessoas sem chegada confirmada.");
          } else {
            note("Noite " + d + " • Aguardando confirmação de " + pendingEvac() + " pessoas.");
            s.day++;
          }
          return true;
        }
        if (s.escape) deliverCargo();
        if (
          has("HA05") &&
          has("HA01") &&
          !s.converted &&
          !s.qty.demo &&
          s.copper >= 40 &&
          s.city.people[5] >= 30
        ) {
          const dst = [0, 2, 3, 4, 6, 8].find(
            (i) => space(i) - s.city.people[i] >= 30 && pathTo(5, i, 30),
          );
          if (dst != null) {
            ship(pathTo(5, dst, 30), 30);
            relocate(5, 30, dst, "indenização");
            s.copper -= 40;
            s.converted = true;
            s.fuel += 350;
            s.city.demolished.push({
              lot: "D06-ocupado",
              day: d,
              dst,
              people: 30,
              copper: 40,
            });
            report.push(
              "Trinta moradores indenizados e alojados em " + D.NOS[dst].nome,
            );
          }
        }

        if (!continuous) productionCycle(t,d,report);
        if (
          !s.fire &&
          d >= 20 &&
          s.walls[2] === 0 &&
          s.choices.H32 === undefined &&
          !has("TR07")
        ) {
          s.fire = true;
          report.push("A brecha atingiu as forjas");
        } else if (s.fire && t("repair") && pay({ wood: 5 })) {
          s.fire = false;
          report.push("Oficina restaurada");
        }
        if (!continuous) tradeCycle(t,report);
        if (s.construction?.due === d) {
          let i = s.construction.index;
          s.walls[i] = clamp(s.walls[i] + 12);
          report.push(segments[i] + " • reconstrução");
          delete s.construction;
        }
        if (!continuous) repairAndAmmo(t,report);
        let cost = [80, 110, 160][f],
          protection = t("shield") && pay({ magic: 10 });
        s.pressure = clamp(
          s.pressure + (wall() >= 60 && s.ammo >= cost ? -2 : 1),
        );
        let wear = Math.max(
          0,
          (s.cease >= d ? -1 : 0) -
            (has("AU03") ? 0.3 : 0) -
            (has("EX07") ? 0.3 : 0) +
            [1.5, 2.5, 4.5][f] +
            (s.ammo < cost ? 2 : 0) -
            (protection ? 1 : 0) -
            (s.guard ? 1 : 0) -
            (has("FE05") && protection ? 0.4 : 0),
        );
        s.ammo = Math.max(0, s.ammo - cost);
        const troops = s.city.troops;
        const strain =
          1 +
          s.city.guardFatigue / 250 +
          Math.max(0, 1 - defense() / Math.max(1, sum(troops)));
        s.walls = s.walls.map((v, i) =>
          clamp(
            v - wear * strain * Math.max(0.55, 1 + (150 - troops[i]) / 300),
          ),
        );
        if (
          t("deep") &&
          s.below > 0 &&
          s.walls[2] < (s.brace ? 15 : 30) &&
          !s.reopen &&
          !s.discard
        ) {
          s.collapse = true;
          report.push("Desabamento na galeria leste");
        }
        syncPeople(s);
        if (s.fire && !s.conserve) s.food -= Math.min(100, s.food);
        if (s.fire && !s.protect) s.water -= Math.min(150, s.water);
        let need,served,ratio,water,demand,burn,cold,thirst;
        if(continuous){
          const rows=s.clockDay.service;s.city.service=rows;
          const totals=k=>rows.reduce((a,row)=>({need:a.need+row[k].need,served:a.served+row[k].own+row[k].delivery}),{need:0,served:0});
          const f=totals("food"),w=totals("water"),h=totals("fuel");
          need=f.need;served=f.served;water=w.served;demand=h.need;burn=h.served;
          const normal=s.clockDay.populationHours/24;
          ratio=normal?Math.min(1,served/normal):1;cold=demand?1-burn/demand:0;thirst=w.need?1-water/w.need:0;
        }else{
        s.city.service = s.city.people.map(() => ({}));
        const extra = ready("B19") && s.food && pay({ fuel: 10 }) ? 600 : 0;
        s.city.sheltered =
          ready("B20") && pay({ fuel: 10 }) ? facility("B20").i : null;
        need = Math.ceil(s.pop * ration()),
          served = distribute(
            "food",
            need,
            t("cook") || extra > 0,
            t("cook") ? 3000 + extra : extra,
          ),
          ratio = served / s.pop;
        water = distribute("water", s.pop, true);
        demand = Math.ceil(
          [350, 420, 520][f] * (t("heat") ? (has("HA03") ? 0.7 : 0.8) : 1) -
            (s.warm ? 60 : 0),
        );
        if (t("heat") && ready("B25"))
          demand -= Math.ceil(
            Math.min(100, s.city.people[facility("B25").i]) / 20,
          );
        burn = distribute("fuel", demand, true);
        cold = 1 - burn / demand,
          thirst = 1 - water / s.pop;
        }
        if (s.city.cache != null) {
          const i = s.city.cache;
          for (const [k, n] of [
            ["food", 100],
            ["water", 100],
            ["fuel", 20],
          ]) {
            const x = sendCargo(5, i, Math.min(cacheSize(i, n), s[k]), 40);
            s[k] -= x;
            s.city[k === "food" ? "stock" : k][i] += x;
            if (x < n)
              report.push(
                "Reserva parcial • " + resource[k] + " " + x + "/" + n,
              );
          }
          delete s.city.cache;
        }
        s.hunger += 4 * (1 - ratio) - (ratio >= 1 ? 2 : 0);
        if (has("AL06") && t("cook") && served === need && cold > 0) s.morale++;
        if (s.paid) s.debt = false;
        let cases = Math.floor(
          (s.pop - s.sick) *
            (0.003 +
              cold * 0.016 +
              thirst * 0.03 +
              Math.max(0, s.hunger - 25) * 0.0002),
        );
        if (has("SA04") && t("heal") && pay({ water: 50, fuel: 10 }))
          cases = Math.floor(cases * 0.7);
        const c = s.city;
        if (
          ready("B22") &&
          c.ill[facility("B22").i] &&
          pay({ water: 30, fuel: 5 })
        )
          cases = Math.max(
            0,
            cases - Math.ceil(Math.min(60, c.ill[facility("B22").i]) / 10),
          );
        if (ready("B34") && c.people[facility("B34").i] && pay({ water: 10 }))
          cases = Math.max(0, cases - 1);
        const care=continuous?s.clockDay.care:careForPatients(t("heal"));
        const cured=care.total;
        c.care = care;

        s.sick+=cases-(continuous?0:cured);
        if(!continuous)s.treated+=cured;
        illness(s);
        s.unequal =
          ratio < 0.75 && (has("AL04") || has("AL05"))
            ? (s.unequal || 0) + 1
            : 0;
        s.unevenHeat =
          cold > 0.1 && (has("HA02") || has("HA07"))
            ? (s.unevenHeat || 0) + 1
            : 0;
        s.shortage = ratio < 0.55 || cold > 0.2 || thirst > 0.2;
        if (
          d >= 3 &&
          d <= 11 &&
          s.military < 38 &&
          ratio < 0.55 &&
          !s.missing
        ) {
          if (countGroups()[5] >= 5) {
            removeResidents(5, "ausentes");
            s.missing = 5;
            s.pop -= 5;
            report.push("Cinco guardas deixaram os postos");
          }
        }

        if (
          d >= 7 &&
          d < 17 &&
          s.hunger > 32 &&
          !s.theft &&
          ratio < 0.55 &&
          countGroups()[5]
        ) {
          s.theft = true;
          s.city.cases.roubo = "aberto";
          removeResidents(1, "roubo");
          s.pop--;
          s.dead++;
          report.push("Um soldado morreu no roubo de pão");
        }
        let deaths = Math.min(
          s.pop,
          Math.floor(
            s.sick * 0.018 + thirst * 24 + cold * 6 + (ratio < 0.3 ? 12 : 0),
          ),
        );
        let remainingDeaths = deaths;
        for (const [reason, weight, rank] of [
          ["doença", Math.floor(s.sick * 0.018), (i) => c.ill[i]],
          [
            "sede",
            Math.floor(thirst * 24),
            (i) => 1 - c.service[i].water.coverage,
          ],
          ["frio", Math.floor(cold * 6), (i) => 1 - c.service[i].fuel.coverage],
          ["fome", ratio < 0.3 ? 12 : 0, (i) => 1 - c.service[i].food.coverage],
        ]) {
          let need = Math.min(weight, remainingDeaths);
          for (const i of c.people
            .map((_, i) => i)
            .sort((a, b) => rank(b) - rank(a))) {
            if (!need) break;
            const n = Math.min(
              need,
              reason === "doença" ? c.ill[i] : c.people[i],
            );
            if (n) {
              relocate(i, n, null, reason);
              need -= n;
              remainingDeaths -= n;
            }
          }
        }
        if (remainingDeaths) removeResidents(remainingDeaths, "complicações");
        s.dead += deaths;
        s.pop -= deaths;
        illness(s);
        if (has("TR04") || s.rest) s.fatigue -= 12;
        s.fatigue += has("TR03") ? 15 : has("TR02") ? 8 : -3;
        s.morale +=
          (ratio >= 0.75 ? 2 : ratio >= 0.55 ? 0 : -5) -
          Math.ceil(cold * 2 + thirst * 3);
        s.anger +=
          (ratio >= 0.75 ? -1 : ratio >= 0.55 ? 1 : 5) +
          Math.ceil(cold * 2 + thirst * 3);
        s.military += s.ammo > 0 && ratio >= 0.55 ? 1 : -3;
        if (s.promise) {
          let p = s.promise;
          const receipt = s.city.service[p.sector ?? 5][p.metric ?? "food"];
          const proof=receipt.proof||{group:p.group,beneficiaries:0,amount:0,coverage:0,status:"sem entrega"},
            score=proof.coverage;
          (p.proof ??= []).push({ day: d, ratio: score, ...proof });
          p.ok =
            p.ok && proof.beneficiaries > 0 && score * 100 + 1e-6 >= p.target;

          if (!--p.left) {
            s.promiseResult = p.ok ? "cumprida" : "rompida";
            s[p.ok ? "kept" : "broken"]++;
            s.trust += p.ok ? 6 : -9;
            if (p.ok && ready("B35") && pay({ food: 5 })) s.hope += 2;
            report.push("Promessa " + s.promiseResult);
            s.city.history.push({ day: d, promise: p });
            delete s.promise;
          }
        }
        urbanNight(cold, ratio, cured, protection);
        if (c.clinic > 0 && pathTo(5, 6) && !--c.clinic) {
          c.buildings.B21 = { i: 6, left: 0, on: true, team: 45 };
          note("Enfermaria ampliada");
        }
        if(!continuous)completeWorks();
        social(ratio, cold, thirst, deaths, cured);
        s.lost = ratio < 0.3 || thirst > 0.7 ? s.lost + 1 : 0;
        s.breach =
          wall() < 5 || s.walls.filter((x) => x === 0).length >= 3
            ? s.breach + 1
            : 0;
        normalize();
        note(
          "Noite " +
            d +
            " • " +
            served +
            " porções servidas • saldo " +
            (s.food - before) +
            " • " +
            burn +
            "/" +
            demand +
            " cargas • " +
            cured +
            " atendimentos • " +
            deaths +
            " mortes • muralhas " +
            wall().toFixed(1) +
            "%. " +
            report.join(" • "),
        );
        diplomacy(d);

        s.end =
          s.lost >= 4
            ? s.collapse && s.below > 5000
              ? "F14"
              : "F07"
            : s.pop < 900 && !s.escape
              ? "F07"
              : s.ultimatum === d && s.unrest >= 2
                ? "F06"
                : s.withdraw === d && s.pressure <= 30
                  ? "F12"
                  : s.breach >= 2
                    ? "F05"
                    : s.city.capitulation?.stage === "entregue"
                      ? "F04"
                      : s.city.treaty?.stage === "retirada confirmada"
                        ? s.choices.H37 === 0
                          ? "F02"
                          : "F11"
                        : "";
        if (!s.end) {
          s.day++;
          if (s.day === 31)
            s.end =
              s.coercion >= 6 && s.trust <= 25
                ? "F03"
                : s.pact && s.city.dealsDelivered >= 3 && s.city.bought >= 1500 && has("EX03")
                  ? "F10"
                  : wall() <= 25
                    ? "F13"
                    : s.below >= 18000
                      ? "F09"
                      : "F01";
        }
        if (has("TR03")) {
          s.city.history.push({ day: d, expired: "TR03" });
          s.active = s.active.filter((x) => x !== "TR03");
          s.active.push("TR02");
          note("Fim da jornada de emergência");
        }
        if (has("JU02") && s.day >= s.change.justice + 3) {
          s.active = s.active.filter((x) => x !== "JU02");
          s.active.push("JU01");
          s.city.history.push({ day: d, expired: "JU02" });
          note("Fim dos tribunais de emergência");
        }
        if (s.day === s.until && has("AL03")) {
          s.city.history.push({ day: d, expired: "AL03" });
          s.active = s.active.filter((x) => x !== "AL03");
          s.active.push("AL02");
          note("Fim da ração de emergência");
        }
        for (let k of [
          "guard",
          "care",
          "warm",
          "close",
          "salvage",
          "rest",
          "pauseMine",
          "pauseTrade",
          "fair",
          "triage",
          "conserve",
          "protect",
          "arcane",
        ])
          delete s[k];
        s.tasks = s.tasks.filter((k) => !lock(k));
        if (s.end) note(cards[s.end][0]);
        return true;
      }
      function narrative(id) {
        const n = 12 - s.qty.demo,
          v = {
            desertores: s.missing || 0,
            casos_pendentes:
              Object.values(s.city.cases).filter((x) => x === "pendente")
                .length + " processo(s) sem decisão",
            bairro: "Forjas e Fundições",
            galeria: "U2",
            vagas_refugio: Math.min(600, s.city.shelter),
            lotes_demolidos: n,
            combustível_confirmado: 350 * n,
            madeira_confirmada: 10 * n,
            porções_localizadas: s.progress.audit === 4 ? "12.000" : "nenhuma",
            autonomia_comida: s.pop ? (s.food / (s.pop * ration())).toFixed(1) : "não aplicável",
            curas_confirmadas: s.treated,
            comida_recuperada: s.found,
            promessas_cumpridas: s.kept,
            promessas_rompidas: s.broken,
            moral_civil: s.morale,
            segmento: segments[weak()],
            integridade: s.walls[weak()].toFixed(1),
            componentes: s.magic,
            magos_ativos: s.city.mageFatigue >= 85 ? 0 : countGroups()[6],
            status_promessa: s.promiseResult,
            comida: s.food,
            combustível: s.fuel,
            pessoas_presentes: s.pop,
            sobreviventes_confirmados: s.pop + s.evac,
            evacuados_confirmados: s.evac,
            mortos_confirmados: s.dead,
          };
        return cards[id][1]
          .replace(
            "{se desertores identificados: Entre as figuras, reconhecem alguns dos ausentes.}",
            s.missing && s.intel
              ? "Entre as figuras, reconhecem alguns dos ausentes."
              : "",
          )
          .replace(/\{se pessoas isoladas:.*?confirmado.\}/, "")
          .replace(/\{se houve mortes:.*?nomes.\}/, () => {
            const n = sum(s.city.losses.filter((x) => x.reason === "frio").map((x) => sum(x.parts)));
            return n ? "O registro traz " + n + " nomes." : "";
          })
          .replace(
            /\{se investigação confirmou trajetória histórica: (.*?)\}/,
            s.intel && s.progress.audit === 4 ? "$1" : "",
          )
          .replace(
            /\{se inteligência confirmou sinais: (.*?)\} \{senão: (.*?)\}/,
            s.intel ? "$1" : "$2",
          )
          .replace(
            "{se tocável: ecoa sobre as ruas}{senão: permanece mudo}",
            s.end === "F05" ? "permanece mudo" : "ecoa sobre as ruas",
          )
          .replace(/\{(.*?)\}/g, (_, k) => v[k] ?? "—");
      }
      function held() {
        return s.city.people.filter(
          (n, i) =>
            n &&
            s.city.health[i] &&
            pathTo(5, i) &&
            !["F04", "F05", "F08"].includes(s.end),
        ).length;
      }
      function consequences() {
        return [
          s.walls.some((x) => !x) && "Muralhas rompidas",
          s.coercion && "Coerção",
          s.evac && "Evacuação",
          s.dead && "Luto",
          s.broken && "Promessas rompidas",
          s.below && "Coleta subterrânea",
        ].filter(Boolean);
      }
      function legacy() {
        const stories = {
          "Muralhas rompidas":
            "Ao amanhecer, os pedreiros contaram " +
            s.walls.filter((x) => !x).length +
            " brecha(s). Antes de erguer uma torre, teriam de abrir passagem entre os escombros.",
          Coerção:
            "No arquivo da guarda ficaram as ordens de repressão. As famílias guardaram outra lista, com os nomes de quem as cumpriu.",
          Evacuação:
            "Os mensageiros trouxeram recibos de chegada de " +
            s.evac +
            " moradores. Maria mandou copiar os nomes para quem ainda buscava parentes.",
          Luto:
            "Na Mão de Santo Lou, a leitura dos " +
            s.dead +
            " nomes atravessou a troca da guarda.",
          "Promessas rompidas":
            "O conselho deixou " +
            s.broken +
            " compromisso(s) sem cumprir. Ninguém assinou a ata que os dava por encerrados.",
          "Coleta subterrânea":
            "Os mineiros registraram " +
            s.below.toLocaleString("pt-BR") +
            " porções entregues pelas galerias. As compras ficaram em outra coluna.",
        };
        return consequences()
          .map((key) => "<p>" + stories[key] + "</p>")
          .join("");
      }
      function resumoFinal() {
        if (!s.end) return null;
        const venceu = [
          "F01",
          "F02",
          "F03",
          "F08",
          "F09",
          "F10",
          "F11",
          "F12",
          "F13",
        ].includes(s.end);
        return {
          campanha: D.ID,
          versao: s.resultVersion || 4,
          cerco: {
            legado: consequences(),
            ...(s.resultVersion >= 6 ? { migrada: !!s.clockMigrated } : {}),
            dias: Math.min(30, s.day),
            presentes: s.pop,
            evacuados: s.evac,
            transito: pendingEvac(),
            ausentes: s.missing || 0,
            integridade: Math.round(wall()),
            final: s.end,
            leis: s.known.filter((k) => !base.includes(k)),
            cumpridas: s.kept,
            rompidas: s.broken,
          },
          geral: "percival",
          dif: "veterano",
          venceu,
          motivo: venceu ? null : s.end,
          titulo: cards[s.end][0],
          meses: 1,
          ano: 1520,
          batalhas: 0,
          vitorias: 0,
          derrotas: 0,
          batalhasAMao: 0,
          baixas: s.dead,
          recuperados: s.treated,
          abatidos: 0,
          incursoes: 0,
          lugares: held(),
          lugaresTotal: 9,
          decretos: s.decrees || 0,
          valas: 0,
          marcas: [
            s.end,
            ...(s.kept ? ["palavra"] : []),
            ...(s.day === 31 ? ["socorro"] : []),
          ],
          decisoes: Object.entries(s.choices).map(
            ([id, i]) => id + ".op" + (i + 1),
          ),
          unicas: [],
          unicasPerdidas: [],
        };
      }

      const style =
        '\n*{box-sizing:border-box}:host{margin:0;background:#100f15;color:#f2e7d0;font:16px Georgia,serif;--gold:#e3bd76;--line:#584735;--ink:#181921}button,select{cursor:pointer;background:#26252d;color:#f6e6c9;border:1px solid var(--line);padding:11px 13px;font:inherit;border-radius:3px}button:hover,button.active,button:focus-visible{border-color:var(--gold);color:#ffdb96;background:#39302c}button:disabled{cursor:default;opacity:.57}button.gold{background:#e7c281;color:#281d12;font-weight:bold}small,.tag,header,nav,footer,.stats,.tools,.num,summary{font:13px system-ui,sans-serif}small{display:block;color:#c4bba9;line-height:1.55;margin-top:5px}.tag,summary{color:var(--gold);letter-spacing:2px;font-size:11px;text-transform:uppercase;font-weight:600}h1,h2,h3,p{margin:0 0 16px}h1,h2{font-weight:400;line-height:1.1}h2{font-size:30px;margin-top:10px}h3{font-size:19px;color:var(--gold)}p{line-height:1.55}header,footer,nav,.stats,.tools,.row{display:flex;align-items:center;gap:10px}header,footer{background:linear-gradient(105deg,#2e2033,#151722);padding:12px 20px;justify-content:space-between;border-bottom:1px solid var(--line)}header strong{display:block;font:25px Georgia;margin-top:3px}.stats{gap:19px;overflow:auto}.stats div{white-space:nowrap}.stats b{display:block;font-size:17px;color:#ffdfaa}.warn,.warn b{color:#ff9981}#app{display:grid;grid-template-rows:auto 1fr auto;height:100dvh}.main{display:grid;grid-template-columns:minmax(0,1fr) clamp(345px,30vw,476px);min-height:0}aside{overflow:auto;background:linear-gradient(125deg,#24222a,#15151b);border-left:1px solid var(--line);padding:22px;scrollbar-color:#796044 #16141b}section{position:relative;min-height:0;display:flex;flex-direction:column;background:#11141b}.view{overflow:auto;flex:1;min-height:0;display:flex;align-items:safe center;justify-content:safe center;background:radial-gradient(ellipse,#35333b,#0e1016)}.map{flex:none;position:relative;aspect-ratio:1.6;background:url(campanhas/cerco-de-hillmarch/mapa.webp) center/100% 100%;box-shadow:0 0 32px #000}.pin,.node{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;padding:6px 9px;color:#ffe1a3;background:#11141be8;border:1px solid #ac8b58;box-shadow:0 2px 9px #000b;font:600 12px system-ui}.pin.active,.node.active{background:#edc989;color:#271e19}.pin em{display:none}.tools{padding:8px 12px;justify-content:space-between;flex-wrap:wrap}.tools button{padding:6px 10px}.row{justify-content:space-between}.card,details{display:block;width:100%;padding:14px;text-align:left;margin:9px 0;background:#171821d9;border:1px solid var(--line);line-height:1.35}.card b{color:var(--gold)}.card small{font-size:12px}.num{color:#f6d59e;float:right}summary{cursor:pointer}details p{margin:12px 0 0}footer{border-top:1px solid var(--line)}nav{flex-wrap:wrap;gap:5px}nav button{background:transparent;border-color:transparent}.ring{position:relative;aspect-ratio:1;flex:none;background:repeating-radial-gradient(circle,transparent 0 4.8%,#8b755233 5% 5.2%,transparent 5.4% 7.25%)}.node{width:5.2%;aspect-ratio:1;padding:0;border-radius:50%;font-size:12px}.node.sel{outline:2px solid white;outline-offset:3px}.branch{position:absolute;transform:translate(-50%,-50%);font-size:14px;color:var(--gold)}.center{position:absolute;inset:44%;display:grid;place-items:center;border:1px solid var(--gold);border-radius:50%;font-size:26px;color:var(--gold)}.bar{height:5px;background:#464048;margin:8px 0}.bar i{background:#d2aa64;height:100%;display:block}.cover{height:100dvh;background:linear-gradient(90deg,#10121afc,#11131cd9 30%,#14121a11 85%),url(campanhas/cerco-de-hillmarch/mapa.webp) center/cover;display:flex;align-items:center;padding:8%;overflow:auto}.cover>div{max-width:450px;margin:auto 0}.cover h1{font-size:clamp(51px,6vw,103px);margin:22px 0;color:#ffe4ae}.cover p{font-size:20px;text-shadow:0 1px 5px black}.cover button{margin:6px 5px 0 0}.full{width:100%}.muted{color:#c8bba7}.scroll{overflow:auto}.seal{color:#f5c784;margin-bottom:16px}.lawline{position:absolute;left:50%;top:50%;height:1px;width:41%;background:#927651;transform-origin:left}#save{font-size:11px;color:#ccc1ae}\n@media(max-width:950px){header{flex-wrap:wrap;gap:8px}.stats{width:100%;gap:15px}.main{grid-template-columns:minmax(0,1fr) 330px}footer{flex-wrap:wrap}nav button{padding:8px}.pin span{display:none}.pin em{display:inline}.pin{padding:5px}aside{padding:15px}}\n@media(max-width:760px){#app{height:auto;min-height:100dvh;display:block}.main{display:block}header,footer{padding:9px 12px}header strong{font-size:18px}header .tag{font-size:9px}.stats b{font-size:14px}.stats{font-size:11px}.view{height:64vw;flex:none}.view.law{height:55dvh}aside{border:0;padding:18px;min-height:42dvh}footer{position:sticky;bottom:0;z-index:3;gap:5px}nav{flex-wrap:nowrap;overflow:auto;width:100%}nav button{white-space:nowrap}footer>.row{width:100%}footer .gold{padding:9px}.cover{background:linear-gradient(0deg,#10121afa,#11131cb0 70%,#11131c33),url(campanhas/cerco-de-hillmarch/mapa.webp) center/cover}.tools{font-size:11px}.tools button{padding:5px}.tools .tag{letter-spacing:1px}.cover p{font-size:17px}h2{font-size:25px}}\n.scene{position:relative;overflow:hidden;aspect-ratio:16/9;width:100%;margin:10px 0 16px;border:1px solid #876a43;background:#111522}.scene img{display:block;max-width:none;max-height:none}.tiny{width:144px;max-width:100%}.brand{width:85%;max-height:80px;object-fit:contain;object-position:left;margin-bottom:28px}.road,.roads,.snow{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.roads line{stroke-width:.28;opacity:.83}.live{stroke-dasharray:1 1;animation:flow 7s linear infinite}.closed{stroke-dasharray:2 2;stroke-width:.5!important}@keyframes flow{to{stroke-dashoffset:-20}}.map{isolation:isolate}.map.dark:before,.map.night:before{content:"";position:absolute;inset:0;background:#0b132975}.map.night:before{background:#070d23a6}.smoke,.work,.flame,.enemy,.ruin,.tower{position:absolute;z-index:1}.work,.flame,.ruin,.enemy,.smoke{pointer-events:none}.smoke{background:#cbc1ad88;left:72%;top:48%;width:3%;height:7%;border-radius:50%;filter:blur(7px);animation:smoke 3s infinite}.flame{left:68%;top:54%;font-size:30px;animation:smoke 1.3s infinite}.ruin{background:#291e1bc9;color:#f19371;border-radius:50%;font-size:19px;padding:1px 5px}.enemy{bottom:7%;left:7%;background:#4b1724ef;color:#ffd2a2;padding:5px}.work{color:#ffd796;background:#202532;padding:2px;transform:translateY(75%)}@keyframes smoke{to{transform:translateY(-75%);opacity:.12}}.snow{background:radial-gradient(1px 1px at 6% 20%,#fff,transparent),radial-gradient(1.6px 1.6px at 70% 60%,#fff,transparent);background-size:47px 60px;animation:fall 7s linear infinite}@keyframes fall{to{background-position:47px 120px}}.pin{z-index:2}.pin small{font-size:11px;margin:0;color:inherit}.tower{z-index:3;padding:6px;transform:translate(-50%,-50%);font-size:13px;background:#253334;color:#fbdb98}.danger{background:#692e27}.layers,.legend{display:flex;flex-wrap:wrap;padding:6px 10px;gap:4px;justify-content:center}.legend{font:12px system-ui;color:#dcc9ab}.layers button{padding:7px;font:13px system-ui}.center{z-index:2;background:#211e27}.center img{width:76%;max-height:65px;object-fit:contain}.lawline i{display:block;background:#f0c975;height:3px}.deep{width:100%}.caves{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.deep .scene{margin:0}.card input{display:block;width:100%;accent-color:#cfaa70}.stock p{font:14px system-ui}table{font:12px system-ui;width:100%;text-align:right}td:first-child,th:first-child{text-align:left}summary{letter-spacing:1px;line-height:1.5}aside{overflow-wrap:anywhere}nav,header,.stats{min-width:0}.stats{flex-wrap:wrap;gap:9px 17px}footer nav{flex-wrap:wrap;overflow:visible}footer button{font-size:14px}section{min-width:0}.view{overscroll-behavior:contain}.deep .caves button{padding:7px}.lawline{pointer-events:none}.card:disabled{opacity:.8}.cover{background-image:linear-gradient(90deg,#11121beb,#101322ba 36%,#1314190a),url(campanhas/cerco-de-hillmarch/mapa.webp)}@media(max-width:760px){.stats{gap:5px 12px}.layers button,nav button{font-size:12px;padding:8px 6px;min-height:34px}.pin small{display:none}.pin{min-width:28px;min-height:28px}.view{height:66vw}.legend{padding:2px 10px}.tools{padding:4px 10px}footer{position:sticky;z-index:8}footer nav{justify-content:center}footer>.row{gap:4px}aside{padding-bottom:25px}.tower{padding:4px;font-size:11px}.caves button{font-size:12px}.deep .scene{max-height:43vw}.deep .scene img{object-fit:cover}.tag{letter-spacing:1px}.card{font-size:16px}.card small{font-size:14px}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}\n.camp,.queue{position:absolute;pointer-events:none;color:#ffd78c;background:#211822e6;padding:2px 6px}.queue{left:30%;top:72%;letter-spacing:4px}.large aside,.large aside button{font-size:20px}.large aside small{font-size:16px}.large .tag{font-size:13px}.view{cursor:grab}.view:active{cursor:grabbing}.view button{cursor:pointer}.pin.active small{color:#382315}.pin{font-size:13px}figure{background:#16141b}.card small:empty{display:none}.card{overflow-wrap:anywhere}button:focus-visible{outline:2px solid #ffdfa4;outline-offset:2px}@media(max-width:760px){.view{cursor:auto}.pin{font-size:12px}.stats{justify-content:space-between}.branch{font-size:12px}.view.law{min-height:320px}.large aside button{font-size:18px}}\n.walker{position:absolute;width:5px;height:5px;border-radius:50%;background:#f8e1a0;pointer-events:none;box-shadow:0 0 5px #eeb364;animation:walk 5s ease-in-out infinite alternate}\n@keyframes walk{to{transform:translate(13px,8px)}}.view{touch-action:pan-x pan-y}.row{flex-wrap:wrap}small{overflow-wrap:anywhere}\n@media(max-width:760px){.pin small{display:block;font-size:9px;line-height:1.1;max-width:54px;white-space:normal}.pin{padding:3px 4px}.view .map{min-width:460px}.view{justify-content:safe center}.layers button{flex:auto}#app{width:100%}.main,aside,.tools,section{max-width:100vw}.caves{background:#121219;gap:2px}.deep{min-width:100%}.deep .scene{max-height:34vw}.legend{font-size:11px}}\n';
      const sharedVisual = "\n/* Hillmarch usa o kit oficial em vez de uma identidade paralela. */\n:host{color:var(--k-ouro-palido,#F1E4C4);font-family:var(--k-texto,Alegreya,serif);background:var(--k-noite,#1E0F29)}\n#app.hillmarch-shell{height:100dvh;width:100%;display:grid;grid-template-rows:auto minmax(0,1fr) auto;overflow:hidden;background:var(--k-noite)}\nheader.k-painel,footer.k-painel{--e:.18;position:relative;padding:10px 16px;gap:8px;border-radius:0;z-index:5;flex-wrap:wrap;font-family:var(--k-sans)}\nheader strong,h2,h3,.tag{font-family:var(--k-titulo,Cinzel,serif)}\nheader strong{font-size:clamp(17px,1.5vw,23px)}.tag{letter-spacing:.035em}\n.stats{flex:1;justify-content:center;overflow:visible;gap:6px 14px;width:auto}.stats div{font-size:12px}.stats b{font-size:16px}\n.clockbox{text-align:center;display:grid;grid-template-columns:auto auto;align-items:center;gap:0 8px}.clockbox b{font:700 22px var(--k-titulo);color:var(--k-ouro-claro);font-variant-numeric:tabular-nums}.clockbox small{margin:0}.clockcontrols{grid-column:1/-1;display:flex;gap:3px;justify-content:center}\n.main{display:block;position:relative;min-height:0;overflow:hidden}.main>section{position:absolute;inset:0;background:var(--k-noite);display:flex;min-width:0}\n.view{container-type:size;flex:1;min-height:0;height:auto;display:flex;overflow:auto;scrollbar-width:none;background:#191323;touch-action:pan-x pan-y}.view::-webkit-scrollbar{display:none}\n.view .map{width:calc(min(100cqw,160cqh)*var(--zoom,1));min-width:0;aspect-ratio:1.6;max-width:none;flex:none;align-self:safe center;margin:auto;box-shadow:0 0 12px #000}\n.view.law .ring{width:min(86cqw,90cqh)!important;min-width:280px;margin:auto;flex:none}\n.layers,.tools,.legend{background:var(--k-noite-2,#2A1638);flex:none;gap:3px;padding:3px 8px;justify-content:center}.tools{justify-content:space-between}.legend{color:var(--k-ouro-palido)}\nbutton.k-botao{font-family:var(--k-titulo,Cinzel,serif);background:none;border:1px solid transparent;border-image:var(--b) 46 82 fill / 20px 36px stretch;border-radius:24px;color:var(--k-ouro-palido);text-shadow:0 1px 2px #211325;min-height:42px;padding:8px 18px}\nbutton.k-botao.forte{color:#FFF1CC}button.k-botao.active{--b:url(assets/ui/botao-ativo.webp);color:var(--k-ouro-claro)}button.k-botao:disabled{opacity:.55}\n.clockcontrols button.k-botao,.layers button.k-botao,.tools button.k-botao{font-size:12px;min-height:34px;padding:5px 12px;border-image-width:14px 22px}\nfooter nav{flex-wrap:wrap;justify-content:center;overflow:visible;width:auto;gap:3px}footer nav button.k-botao{min-height:40px;font-size:14px;padding:6px 15px}footer .row{width:auto}\naside.hillmarch-panel{position:absolute;z-index:4;left:50%;top:50%;transform:translate(-50%,-50%);width:min(760px,calc(100% - 30px));max-height:calc(100% - 28px);min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:18px 26px;color:var(--k-tinta,#221C16);font-family:var(--k-texto,Alegreya,serif);background:var(--k-papel,#F1DBB6) url(assets/ui/pergaminho.webp) center/420px;box-shadow:0 0 0 100vmax #100b1850,0 8px 28px #120d20b0;--e:.24}\naside.hillmarch-panel[hidden]{display:none!important}.panel-actions{display:flex;justify-content:flex-end;flex:none}.panel-content{overflow:auto;min-height:0;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#9E782B transparent;padding:2px 5px 8px}\naside.papel .k-titulo,aside.papel h2,aside.papel h3,aside.papel .tag,aside.papel small,aside.papel summary,aside.papel .num,aside.papel .card b{color:var(--k-tinta,#221C16);text-shadow:none}aside.papel .warn,aside.papel .warn b{color:#982E24}aside.papel p{font-size:18px;line-height:1.38;margin:8px 0 12px}aside.papel .scene{max-height:27vh;aspect-ratio:16/9;margin:8px auto 13px;width:min(100%,540px);border:2px solid #9E782B}\naside.papel .card:not(button),aside.papel details{background:#F4E3C3b0;border:1px solid #AE8953;color:var(--k-tinta);margin:5px 0;padding:9px}aside.papel button.card.k-botao{margin:4px 0;display:flex;flex-direction:column;text-align:left;align-items:flex-start;min-height:40px;line-height:1.2;color:var(--k-tinta);text-shadow:none;border-image:none;background:#F8E9CE;border:1px solid #A98754;border-radius:3px;font-family:var(--k-texto);font-size:16px}\naside.papel button.card.active{outline:2px solid #9E782B;background:#E3C48B}aside.papel button.card small{color:var(--k-tinta-2);text-shadow:none}aside.papel .k-opcao{display:grid;background:none;color:var(--k-tinta);font-family:var(--k-texto);font-size:18px;text-shadow:none;border:0;border-top:1px solid #9E782B;border-radius:0;padding:10px 12px 10px 34px;margin:0;min-height:44px}aside.papel .k-opcao:hover{background:#6b2fa016}aside.papel .k-opcao small{color:var(--k-tinta-2)}\n.cover{overflow:hidden;background:linear-gradient(90deg,#1E0F29ed,#1E0F29b0 40%,#1E0F291a),url(campanhas/cerco-de-hillmarch/mapa.webp) center/cover}.cover>div{max-width:min(540px,100%);padding:30px;background:var(--k-noite,#1E0F29) url(assets/ui/couro-noite.webp) center/360px;border:2px solid var(--k-ouro,#D4AF5A)}.cover h1{font:700 clamp(30px,4vw,58px)/1.08 var(--k-titulo);margin:12px 0}.cover p{font-family:var(--k-texto);font-size:19px}.cover .brand{margin-bottom:14px}\n.pin{font-family:var(--k-titulo);border-color:var(--k-ouro);background:#1E0F29db}.pin.active{color:#221C16;background:#E6C581}\n@media(max-width:760px){header.k-painel,footer.k-painel{padding:5px 8px}header strong{font-size:16px}.stats{order:3;flex-basis:100%;gap:2px 8px;justify-content:space-around}.stats b{font-size:13px}.stats div{font-size:10px}.clockbox b{font-size:17px}.clockbox small{font-size:10px}.clockcontrols button.k-botao{min-height:30px;padding:3px 8px}.layers button.k-botao,.tools button.k-botao,footer nav button.k-botao{min-height:32px;padding:4px 9px;font-size:11px}.layers{gap:2px}footer nav{width:100%}footer>.row{width:100%;justify-content:space-between}.view .map{min-width:0}.view.law{min-height:0;height:auto}.pin small{display:none}.pin{min-width:22px;min-height:22px;padding:3px}.tools .tag{font-size:10px}.cover{padding:4%;overflow:auto}.cover>div{padding:18px}.cover p{font-size:16px}aside.hillmarch-panel{width:calc(100% - 12px);max-height:calc(100% - 12px);padding:8px 13px}aside.papel p{font-size:16px}aside.papel .scene{max-height:19vh}aside.papel .k-opcao{font-size:16px;min-height:42px}}\n\n/* Livro das Leis: diagrama e carta de detalhes sem sobreposição. */\n.main.is-law>section{right:clamp(320px,30vw,420px)}.main.is-law aside.law-card{left:auto;right:12px;top:12px;transform:none;width:calc(clamp(320px,30vw,420px) - 24px);max-height:calc(100% - 24px);box-shadow:0 4px 12px #170f28a0}.main.is-law .view{background:var(--k-noite-2)}.main.is-law .view .ring{width:min(96cqw,96cqh)!important}.main:not(.is-law) .view{background:linear-gradient(#1E0F2990,#1E0F2990),url(campanhas/cerco-de-hillmarch/mapa.webp) center/cover}.main:not(.is-law) .view .map{margin:auto}.map.fora-turno .walker{opacity:0}.clockcontrols button.k-botao.active{outline:1px solid #D4AF5A}.cover .cover-card{border-color:transparent}.panel-content [data-job-clock]{font-weight:700;color:var(--k-roxo)}aside.papel .k-opcao.active{background:#E3C48B}aside.papel .k-opcao.active::before{background:var(--k-roxo)}\n@media(max-width:760px){.main.is-law>section{right:0;bottom:42%}.main.is-law aside.law-card{top:auto;bottom:4px;right:4px;left:4px;width:auto;max-height:40%;padding:8px 12px}.main.is-law .view .ring{min-width:0;width:min(96cqw,96cqh)!important}.main.is-law .branch{font-size:9px}.main.is-law .node{font-size:10px}}\n\n/* Moldura da carta de decisão, seleção e confirmação iguais às demais campanhas. */\naside.carta-evento{--e:.29;padding:20px 32px 22px;border:0;background:url(assets/ui/pergaminho.webp) center/420px;width:min(980px,calc(100% - 30px));}\naside.carta-evento .panel-actions:empty{display:none}\naside.carta-evento .panel-content{display:grid;grid-template-columns:minmax(0,36%) minmax(0,1fr);gap:18px;align-items:center;padding:6px 5px 10px}\naside.carta-evento .scene{max-height:none;width:100%;margin:0;align-self:center}\naside.carta-evento .carta-t{min-width:0;padding:3px 6px}\naside.carta-evento .carta-t .tag,aside.carta-evento .carta-t .k-titulo{text-align:center}\naside.carta-evento .carta-t .k-divisor{margin:7px 0}\naside.carta-evento .pe-carta{position:relative;display:flex;justify-content:center;gap:8px;padding-top:5px;flex:none;z-index:4}\naside.carta-evento .k-opcao[aria-checked=true]{background:#6B2FA024}\naside.carta-evento .k-opcao[aria-checked=true]::before{background:var(--k-roxo)}\n@media(max-width:760px){aside.carta-evento{--e:.2;padding:12px 16px;width:calc(100% - 12px)}aside.carta-evento .panel-content{display:block;gap:8px}aside.carta-evento .scene{width:min(100%,calc(18dvh * 1.77778));margin:3px auto 7px}aside.carta-evento .carta-t .k-titulo{font-size:20px}aside.carta-evento .pe-carta .k-botao{min-height:40px}}\n";
      const folder = "campanhas/cerco-de-hillmarch/media/";
      const scenes = [
        "O sino de Lioncourt",
        "Rotina da cidade",
        "Fome",
        "Conselho dividido",
        "Profundezas",
        "Parley",
        "Revolta",
        "Ofensiva",
        "Colapso",
        "Última dezdia",
        "Auxílio",
        "Luto",
      ];
      let audioCtx,
        tracks = {},
        loads = {},
        mix = {},
        audioEpoch = 0,
        controls = { musica: 40, ambiente: 35, efeitos: 55, interface: 40 },
        lastCue = "",
        lastBeat = 0;
      function track() {
        if (s.end)
          return ["F01", "F02", "F09", "F10", "F11", "F12"].includes(s.end)
            ? 10
            : 11;
        if (s.p < 5) return 0;
        if (s.lost >= 2 || s.breach || wall() < 15) return 8;
        if (s.ultimatum || s.anger >= 90) return 6;
        if (["H36", "H37", "H38", "S09", "S10", "S11", "S12"].includes(event()))
          return 5;
        if (selected === 7 || layer === 6) return 4;
        if (s.day >= 28) return 9;
        if (s.pressure > 80 || s.fire || s.day > 20) return 7;
        if (s.food < s.pop || s.hunger > 35) return 2;
        if (tab === 2 || s.trust < 35) return 3;
        return 1;
      }
      function district() {
        if (s.p===5 && !s.end && selected>=0 && selected<=8 && (!s.city.health[selected] || (!s.city.people[selected]&&selected!==1&&selected!==7)))return 8;
        if(selected===4&&((s.clockMinute||0)<shiftBounds()[0]||(s.clockMinute||0)>=shiftBounds()[1]||s.clockDay?.completed.includes("ammo")))return 8;
        if (selected === 9) return 8;
        if (selected < 0) return 5;
        if (selected === 4 && (s.fire || !working("ammo"))) return 8;
        if (beds[selected] && !s.city.people[selected]) return 8;
        return selected;
      }
      function unlock() {
        if (!window.AudioContext) return;
        try {
          if (!audioCtx) {
            audioCtx = new AudioContext();
            for (let k of Object.keys(controls)) {
              let g = audioCtx.createGain();
              g.connect(audioCtx.destination);
              mix[k] = g;
            }
            try {
              let p = JSON.parse(
                localStorage.getItem("hillmarch.audio") || "{}",
              );
              for (let k in controls)
                if (Number.isFinite(p[k])) controls[k] = clamp(p[k]);
            } catch {}
            applyVolume();
          }
          if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        } catch {}
      }
      function applyVolume() {
        if (!audioCtx) return;
        for (let k in controls)
          mix[k].gain.setTargetAtTime(
            controls[k] / 100,
            audioCtx.currentTime,
            0.06,
          );
      }
      async function sample(file) {
        if (!loads[file])
          loads[file] = fetch(file)
            .then((r) => {
              if (!r.ok) throw Error();
              return r.arrayBuffer();
            })
            .then((b) => audioCtx.decodeAudioData(b))
            .catch(() => {
              delete loads[file];
              return null;
            });
        return loads[file];
      }
      function stopTrack(name) {
        const a = tracks[name];
        delete tracks[name];
        if (!a || !audioCtx) return;
        const now = audioCtx.currentTime;
        a.g.gain.cancelScheduledValues(now);
        a.g.gain.setTargetAtTime(0, now, 0.25);
        a.src.stop(now + 1.4);
      }
      let fullTheme;
      async function theme() {
        if (!fullTheme)
          fullTheme = Promise.all(
            [0, 1].map((i) => sample(folder + "tema" + i + ".mp3")),
          ).then(([a, b]) => {
            if (!a || !b) {
              fullTheme = null;
              return a || b;
            }
            const buf = audioCtx.createBuffer(
              a.numberOfChannels,
              a.length + b.length,
              a.sampleRate,
            );
            for (let i = 0; i < a.numberOfChannels; i++) {
              buf.copyToChannel(a.getChannelData(i), i);
              buf.copyToChannel(b.getChannelData(i), i, a.length);
            }
            return buf;
          });
        return fullTheme;
      }
      function musicState() {
        const n = track();
        return n === 10
          ? 10
          : n === 11
            ? 11
            : [6, 7].includes(n)
              ? 7
              : [2, 8].includes(n)
                ? 2
                : 1;
      }
      function musicFor(n) {
        const file = { 7: "battle", 2: "hunger", 11: "grief", 10: "relief" }[n];
        return file ? sample(folder + file + ".mp3") : theme();
      }
      let musicTimer;
      function playMusic(n, epoch) {
        clearTimeout(musicTimer);
        const last = tracks.musica,
          ms =
            last && !s.end
              ? Math.max(0, 6000 - (audioCtx.currentTime - last.since) * 1000)
              : 0;
        if (ms > 0 && last.n !== n)
          musicTimer = setTimeout(() => {
            if (epoch === audioEpoch && audioCtx && !document.hidden)
              loop("musica", n, epoch).catch(() => {});
          }, ms);
        else loop("musica", n, epoch).catch(() => {});
      }
      async function loop(name, n, epoch) {
        if (
          tracks[name]?.n === n &&
          (n !== 7 || name === "musica" || tracks[name].depth === depth)
        )
          return;
        const music = name === "musica",
          buffer = music
            ? await musicFor(n)
            : await sample(folder + "ambiente.mp3"),
          offset = music ? 0 : n * 6,
          length = music ? buffer?.duration : 6;
        if (
          !buffer ||
          epoch !== audioEpoch ||
          !host?.isConnected ||
          document.hidden ||
          (tracks[name]?.n === n &&
            (n !== 7 || name === "musica" || tracks[name].depth === depth))
        )
          return;
        stopTrack(name);
        const src = audioCtx.createBufferSource(),
          g = audioCtx.createGain(),
          now = audioCtx.currentTime;
        src.buffer = buffer;
        src.playbackRate.value = music
          ? s.end && ["F03", "F13"].includes(s.end)
            ? 0.91
            : s.end === "F08"
              ? 0.84
              : 1
          : n === 7
            ? 1 - depth * 0.11
            : 1;
        src.loop = true;
        src.loopStart = music ? 0 : offset + 0.05;
        src.loopEnd = music ? length : offset + length - 0.08;
        src.connect(g);
        g.connect(mix[name]);
        g.gain.value = 0;
        g.gain.linearRampToValueAtTime(music ? 0.69 : 0.45, now + 1.3);
        src.start(now, offset + 0.05);
        tracks[name] = { src, g, n, depth, since: now };
      }
      async function sound(name, channel = "efeitos") {
        if (
          !audioCtx ||
          !controls[channel] ||
          document.hidden ||
          !host?.isConnected
        )
          return;
        const now = Date.now();
        if (lastCue === name && now - lastBeat < 450) return;
        lastCue = name;
        lastBeat = now;
        const b = await sample("assets/audio/" + name + ".mp3");
        if (!b || !audioCtx || !host?.isConnected || document.hidden) return;
        const src = audioCtx.createBufferSource();
        src.buffer = b;
        src.playbackRate.value = 0.96 + Math.random() * 0.08;
        src.connect(mix[channel]);
        src.start();
      }
      function score() {
        if (!audioCtx) return;
        let epoch = ++audioEpoch;
        dynamics();
        for (const [name, n] of [
          ["musica", musicState()],
          ["ambiente", district()],
        ]) {
          if (
            !controls[name] ||
            document.hidden ||
            (name === "ambiente" &&
              (s.end ||
                (selected === 4 && !working("ammo")) ||
                (beds[selected] && !s.city.people[selected])))
          )
            stopTrack(name);
          else if (name === "musica") playMusic(n, epoch);
          else loop(name, n, epoch).catch(() => {});
        }
      }
      function hush() {
        clearTimeout(returnTimer);
        clearTimeout(musicTimer);
        clearTimeout(ambienceTimer);ambienceTimer=null;
        lastMoment = "";
        quietUntil = 0;
        audioEpoch++;
        if (audioCtx) {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
        tracks = {};
        loads = {};
        fullTheme = null;
        mix = {};
        document.removeEventListener("visibilitychange", visibility);
        window.SOM?.tema("musica-mapa");
      }
      function visibility() {
        if (document.hidden) audioCtx?.suspend().catch(() => {});
        else {
          unlock();
          score();
        }
      }
      function soundsPanel() {
        return (
          title("Som do cerco") +
          tip("Tema atual • " + scenes[track()]) +
          Object.keys(controls)
            .map(
              (k, i) =>
                '<label class="card">' +
                ["Música", "Ambiente", "Efeitos", "Interface"][i] +
                '<input type="range" min="0" max="100" data-mix="' +
                k +
                '" value="' +
                controls[k] +
                '"></label>',
            )
            .join("") +
          btn("mute", "Silenciar tudo", "full") +
          tip(
            "As preferências ficam neste aparelho. Todos os alertas também aparecem por escrito.",
          )
        );
      }
      function cue(a) {
        if (a === "commit") {
          const c = s.city.days.at(-1);
          sound(
            s.end
              ? ["F01", "F02", "F09", "F10", "F11", "F12"].includes(s.end)
                ? "trompa-vitoria"
                : "turno-sino"
              : s.collapse
                ? "pedra-arremesso"
                : s.fire
                  ? "fogo"
                  : s.breach
                    ? "explosao"
                    : s.anger > 85
                      ? "tambores-guerra"
                      : c?.served < 0.55
                        ? "turno-sino"
                        : s.day >= 21
                          ? "trovao"
                          : "selecionar",
          );
        } else if (a === "choice")
          sound(s.validate === s.day + 1 ? "magia-sagrada" : "turno-sino");
        else if (a === "sign") sound("bau");
        else sound("clique", "interface");
      }

      let lastMoment = "",
        quietUntil = 0,
        returnTimer,
        ambienceTimer;
      function dynamics() {
        if (!audioCtx) return;
        const current = event() || s.end;
        if (
          current !== lastMoment &&
          ["H20", "H37", "H44", "S18", s.end || "-"].includes(current)
        ) {
          quietUntil = Date.now() + 1700;
          clearTimeout(returnTimer);
          returnTimer = setTimeout(() => {
            if (host?.isConnected) score();
          }, 1750);
        }
        lastMoment = current;
        const level = Math.min(
          1,
          (s.pressure + 100 - s.trust + 100 - s.morale + s.city.fear) / 300,
        );
        const g = mix.musica.gain;
        g.setTargetAtTime(
          Date.now() < quietUntil
            ? 0
            : (controls.musica * (0.56 + 0.44 * level)) / 100,
          audioCtx.currentTime,
          0.32,
        );
        if (s.end || document.hidden || !controls.efeitos) {clearTimeout(ambienceTimer);ambienceTimer=null;return;}
        if(ambienceTimer!=null)return;
        const id = s.day;
        ambienceTimer = setTimeout(
          () => {
            ambienceTimer=null;
            if (!host?.isConnected || !audioCtx || s.end || document.hidden)return;
            const choices = s.fire
              ? ["fogo", "pedra-arremesso"]
              : s.breach
                ? ["trovao", "pedra-arremesso", "tambores-guerra"]
                : s.anger >= 88
                  ? ["humano-dor-1", "tambores-guerra"]
                  : s.day >= 20
                    ? ["cavalo-galope", "trovao", "rajada-vento"]
                    : ["rajada-vento"];
            sound(choices[Math.floor(Math.random() * choices.length)]);
            dynamics();
          },
          14000 + Math.random() * 22000,
        );
      }
      let layer = 0,
        depth = 0,
        muted = false,
        previousVolume = null,
        revision = 0,
        conflict = false;
      const layers = [
        "Cidade",
        "Calor",
        "Abastecimento",
        "Saúde",
        "Defesa",
        "Apoio",
        "Subsolo",
      ];
      const legend = [
        "Selecione um bairro ou uma torre. Linhas vermelhas indicam bloqueios.",
        "Cobertura térmica por bairro",
        "Capacidade das rotas por turno",
        "Estimativa de doentes por bairro",
        "Integridade dos trechos e guarnição",
        "Apoio do grupo predominante",
        "Galerias reconhecidas pela expedição",
      ];
      const ids = Object.keys(cards)
        .concat(
          Array.from({ length: 9 }, (_, i) => "D0" + (i + 1)),
          ["UI01", "UI02", "ENV01", "ENV02", "ENV03", "ENV04", "ENV05"],
        )
        .sort();
      function art(id, alt = "", thumb = false) {
        const m = id.match(/^([A-Z]+)(\d+)$/);
        if (!m) return "";
        const [, key, number] = m,
          idx = +number - 1,
          n = { P: 5, H: 46, S: 18, F: 14, D: 9, ENV: 5, UI: 2, L: 16 }[key];
        if (!(idx >= 0 && idx < n)) return "";
        let page = Math.floor(idx / 5),
          size = Math.min(5, n - page * 5),
          src = folder + key + page + ".webp",
          w = 100,
          h = 100 * size,
          y = (-(idx % 5) * 100) / size,
          x = 0;
        if (thumb) {
          const pos = ids.indexOf(id);
          src = folder + "mini.webp";
          w = 1200;
          h = 1000;
          y = -Math.floor(pos / 12) * 10;
          x = (-(pos % 12) * 100) / 12;
        }
        return (
          '<figure class="scene ' +
          (thumb ? "tiny" : "") +
          '"><img alt="' +
          safe(alt) +
          '" loading="lazy" src="' +
          src +
          '" style="width:' +
          w +
          "%;height:" +
          h +
          "%;transform:translate(" +
          x +
          "%," +
          y +
          '%)"></figure>'
        );
      }
      const towers = [
        [58, 9],
        [41, 76],
        [84, 45],
        [19, 55],
        [57, 83],
        [27, 13],
        [72, 17],
      ];
      function segmentButtons() {
        return towers
          .map(
            ([x, y], i) =>
              '<button class="tower ' +
              (s.walls[i] < 25 ? "danger" : "") +
              '" data-act="tower:' +
              i +
              '" style="left:' +
              x +
              "%;top:" +
              y +
              '%" aria-label="' +
              segments[i] +
              '">' +
              Math.round(s.walls[i]) +
              "%</button>",
          )
          .join("");
      }
      function layerTools() {
        if (tab === 2 || s.p < 5) return "";
        return (
          '<div class="layers">' +
          layers
            .map((n, i) => btn("layer:" + i, n, layer === i ? "active" : ""))
            .join("") +
          '</div><div class="legend">' +
          legend[layer] +
          "</div>"
        );
      }
      function under() {
        return (
          '<div class="deep">' +
          art("ENV0" + (depth + 3), "Galeria " + (depth + 1)) +
          '<div class="caves">' +
          tip(
            [
              "Poço dos mineiros • acesso inicial",
              "Passagem de escoramento • fronteira das escavações",
              "Posto de coleta • travessia " +
                (s.route ? "confirmada" : "incerta"),
            ][depth],
          ) +
          ["U1 • Entrada", "U2 • Fronteira", "U3 • Profundezas"]
            .slice(0, s.validate <= s.day ? 3 : s.progress.deep >= 3 ? 2 : 1)
            .map((n, i) =>
              btn(
                "depth:" + i,
                n,
                depth === i ? "active" : "",
                i > 0 &&
                  (i === 1 ? s.progress.deep < 3 : !(s.validate <= s.day)),
              ),
            )
            .join("") +
          btn("place:7", "Gerir expedição") +
          "</div></div>"
        );
      }
      function districts() {
        const outlines = [
          "32,5 54,3 62,14 50,23 41,14",
          "12,25 24,19 20,44 24,59 13,54",
          "21,56 42,56 47,72 36,78 26,73",
          "54,19 76,22 82,39 62,46 51,36",
          "51,45 81,41 81,61 64,70 51,62",
          "23,32 47,28 53,46 45,56 23,55",
          "24,16 41,14 48,24 23,32",
          "76,7 94,5 93,23 77,22",
          "45,66 63,68 64,81 50,85 43,78",
        ];
        return outlines
          .map(
            (p, i) =>
              '<polygon class="zone" data-act="place:' +
              i +
              '" points="' +
              p +
              '" fill="' +
              (selected === i
                ? "#ffd88155"
                : s.city.health[i] < 40
                  ? "#b7414155"
                  : s.city.chill[i] > 50
                    ? "#718eca44"
                    : "transparent") +
              '"><title>' +
              D.NOS[i].nome +
              "</title></polygon>",
          )
          .join("");
      }
      function overlay() {
        let lines = streets
          .map(([i, j], index) => {
            let a = D.NOS[i],
              b = D.NOS[j],
              r = route(index);
            return (
              '<line x1="' +
              a.x +
              '" y1="' +
              a.y +
              '" x2="' +
              b.x +
              '" y2="' +
              b.y +
              '" stroke="' +
              (!r.cap ? "#f68372" : r.cap < 100 ? "#ffbe66" : "#f7dda0") +
              '" class="' +
              (r.cap ? "live" : "closed") +
              '"><title>' +
              r.id +
              " • " +
              r.status +
              "</title></line>"
            );
          })
          .join("");
        const marks = s.city.lots
          .map((lost, i) =>
            lost
              ? '<i class="ruin" style="left:' +
                (60 + (i % 4) * 4) +
                "%;top:" +
                (26 + Math.floor(i / 4) * 5) +
                '%">×</i>'
              : "",
          )
          .join("");
        return (
          markerEffects() +
          '<svg class="roads" viewBox="0 0 100 100" preserveAspectRatio="none">' +
          districts() +
          (layer === 2 || layer === 0 ? lines : "") +
          "</svg>" +
          marks +
          (s.fire
            ? '<i class="flame">🔥</i>'
            : working("ammo") && (s.clockMinute||0)>=shiftBounds()[0] && (s.clockMinute||0)<shiftBounds()[1] && !s.clockDay?.completed.includes("ammo")
              ? '<i class="smoke"></i>'
              : "") +
          (layer === 4 || tab === 3 ? segmentButtons() : "") +
          (working("repair")
            ? '<i class="work" style="left:' +
              towers[s.target < 0 ? weak() : s.target][0] +
              "%;top:" +
              towers[s.target < 0 ? weak() : s.target][1] +
              '%">⚒</i>'
            : "") +
          (s.pressure >= 60
            ? '<i class="enemy">⚑ ' + s.pressure + "</i>"
            : "") +
          (s.day > 10 ? '<div class="snow"></div>' : "")
        );
      }
      function measure(i) {
        if (i === 9) return route(10).status;
        const p = s.city.people[i];
        return [
          s.city.projects[i] ? "Obra • "+Math.ceil((s.city.projects[i]*600-(s.city.projectMinutes?.[i]||0))/60)+"h de trabalho" : site(i),
          p ? 100 - s.city.chill[i] + "%" : "—",
          pathTo(5, i) ? "Ligado" : "Isolado",
          s.city.ill[i] + " doentes",
          Math.round(s.city.health[i]) + "%",
          s.support[[7, 5, 2, 1, 4, 0, 3, 6, 2][i]] + "/100",
        ][layer];
      }
      function cacheSize(i, n) {
        return (
          Math.ceil(n * (ready("B03") ? 1.1 : 1)) +
          (ready("B32") && facility("B32").i === i ? (n === 20 ? 100 : 200) : 0)
        );
      }
      function reserve(i) {
        const c = s.city;
        if (!beds[i] || i === 5 || s.end || s.p < 5 || !pathTo(5, i)) return;
        c.cache = c.cache === i ? null : i;
      }
      function services(i, readOnly = false) {
        const c = s.city,
          row = c.service?.[i];
        return (
          (ready("B36")
            ? tip(
                "Boletim • " +
                  streets
                    .map(
                      (_, j) =>
                        route(j).id +
                        " " +
                        s.city.loads[j] +
                        "/" +
                        route(j).cap,
                    )
                    .join(" • "),
              )
            : "") +
          (!readOnly && beds[i] && i !== 5
            ? tip(
                "Reserva local • " +
                  c.stock[i] +
                  " porções, " +
                  c.water[i] +
                  " água, " +
                  c.fuel[i] +
                  " cargas",
              ) +
              btn(
                "reserve:" + i,
                c.cache === i
                  ? "Cancelar remessa"
                  : "Reservar para amanhã • " +
                      cacheSize(i, 100) +
                      " porções, " +
                      cacheSize(i, 100) +
                      " água e " +
                      cacheSize(i, 20) +
                      " cargas",
                "card",
                !pathTo(5, i) || !!s.end,
              )
            : "") +
          (row
            ? tip(
                "Última noite • " +
                  Object.entries(row)
                    .map(
                      ([k, v]) =>
                        resource[k] + " " + (v.own + v.delivery) + "/" + v.need,
                    )
                    .join(" • "),
              )
            : "") +
          tip(
            c.ill[i] +
              " doentes • " +
              c.groups[i]
                .map((n, j) => (n ? cohortNames[j] + " " + n : ""))
                .filter(Boolean)
                .join(" • "),
          )
        );
      }
      function sectorPanel(i) {
        if (i === 9)
          return (
            art("D09", "Dragon Trail") +
            tip("Acesso externo • " + route(10).status)
          );
        const p = s.city.people[i],
          why = projectWhy(i);
        return (
          services(i) +
          worksPanel(i) +
          (s.city.projects[i]
            ? btn(
                "cancelwork:" + i,
                "Cancelar • sem devolução dos insumos",
                "card",
              ) +
              tip(
                s.city.projects[i] +
                  " noite(s) • 60 trabalhadores • já pagos 8 madeira, 12 pedra, 2 metal",
              )
            : "") +
          art("D0" + (i + 1), D.NOS[i].nome) +
          tag(site(i)) +
          tip(
            p +
              " moradores / " +
              space(i) +
              " vagas • " +
              s.city.stock[i] +
              " porções locais",
          ) +
          bar("Estruturas", s.city.health[i]) +
          (i === 7
            ? tip(
                "Reconhecimento " +
                  s.progress.deep +
                  "/7 • " +
                  (s.collapse
                    ? "Desabamento"
                    : s.route
                      ? "Saída verificada"
                      : s.validate <= s.day
                        ? "Coleta liberada"
                        : "Exploração"),
              )
            : "") +
          (beds[i]
            ? "<details><summary>Obras e alojamento</summary>" +
              tip(
                "Reparar e ampliar • 50 vagas adicionais na primeira obra. 60 trabalhadores por dois dias, 8 madeira, 12 pedra e 2 metal.",
              ) +
              btn("build:" + i, why || "Iniciar obras", "card", !!why) +
              tag("Transferir moradores") +
              beds
                .map((n, b) =>
                  n && i !== b
                    ? btn(
                        "move:" + b,
                        D.NOS[b].nome + " • " + moveLimit(i, b),
                        "card",
                        !moveLimit(i, b),
                      )
                    : "",
                )
                .join("") +
              "</details>"
            : "") +
          "<details><summary>Rotas e capacidade</summary>" +
          streets
            .map((e, j) =>
              e.includes(i)
                ? tip(
                    route(j).id +
                      " • " +
                      D.NOS[e.find((x) => x !== i)].nome +
                      " • " +
                      route(j).status +
                      " • " +
                      route(j).cap +
                      " pessoas",
                  )
                : "",
            )
            .join("") +
          "</details>"
        );
      }
      function barracks() {
        return (
          '<div class="card">' +
          tag("Guarnição") +
          tip(
            sum(s.city.troops) +
              " em postos • " +
              (defense() - sum(s.city.troops)) +
              " em reserva • " +
              defense() +
              " aptos",
          ) +
          bar("Fadiga da guarda", s.city.guardFatigue) +
          bar("Fadiga dos magos", s.city.mageFatigue) +
          tip("Milicianos deslocados para a economia • " + s.city.draft) +
          [-100, 0, 100, 200]
            .map((n) =>
              btn(
                "draft:" + n,
                (n > 0 ? "+" : "") + n,
                s.city.draft === n ? "active" : "",
              ),
            )
            .join("") +
          "</div>"
        );
      }
      function supply() {
        const c = s.city;
        return (
          (c.clinic
            ? tip(
                "Ampliação da enfermaria • " +
                  c.clinic +
                  " noites restantes • 45 trabalhadores",
              )
            : c.expanded
              ? tip("Enfermaria ampliada • 12 vagas extras")
              : "") +
          (c.treaty ? tip("Acordo • " + safe(c.treaty.stage)) : "") +
          '<details class="stock"><summary>Estoques e autonomia</summary>' +
          Object.entries(resource)
            .map(([k, n]) => {
              let rate = {
                food: Math.ceil(s.pop * ration()),
                water: s.pop,
                fuel: [350, 420, 520][phase()],
                ammo: [80, 110, 160][phase()],
              }[k];
              return (
                '<p class="row">' +
                n +
                "<b>" +
                s[k] +
                (rate ? " · " + (s[k] / rate).toFixed(1) + " d" : "") +
                "</b></p>"
              );
            })
            .join("") +
          tip(
            "Autonomia bruta sem novas entradas. A previsão considera as ordens do dia.",
          ) +
          "</details>" +
          (c.transit.length
            ? btn(
                "cancelmoves",
                "Cancelar transferências • " +
                  sum(c.transit.map((x) => x.n)) +
                  " em trânsito",
                "card",
              )
            : "") +
          (s.promise
            ? tip(
                "Prazo • noite " +
                  (s.promise.due || s.day + s.promise.left - 1) +
                  (s.promise.metric === "fuel"
                    ? " • calor de "
                    : " • ração de ") +
                  s.promise.target +
                  "% • " +
                  (s.promise.ok ? "em dia" : "meta descumprida"),
              )
            : "")
        );
      }
      function balance(b) {
        if (!b) return "";
        return (
          "<details><summary>Noite " +
          b.day +
          (b.hourly?" • Fechamento diário":" • Estoques")+"</summary>"+(b.hourly?tip(b.hourly.hours+" horas conciliadas")+Object.entries(b.hourly.totals).map(([k,x])=>tip(resource[k]+" • "+x.open+" +"+x.in+" −"+x.out+(x.external?" • ordens "+(x.external>0?"+":"")+x.external:"")+" = "+x.close)).join(""):"")+"<table><thead><tr><th>Recurso</th><th>Antes</th><th>+</th><th>−</th><th>Após</th></tr></thead><tbody>" +
          Object.entries(b.ledger)
            .map(
              ([k, l]) =>
                "<tr><td>" +
                resource[k] +
                "</td><td>" +
                l.open +
                "</td><td>" +
                l.in +
                "</td><td>" +
                l.out +
                "</td><td>" +
                l.close +
                "</td></tr>",
            )
            .join("") +
          "</tbody></table></details>"
        );
      }
      function ending() {
        return (
          art(s.end, cards[s.end][0]) +
          title(cards[s.end][0]) +
          tip(
            held() +
              " bairros habitados sob controle • " +
              consequences().join(" • "),
          ) +
          tip(
            date() +
              " • " +
              s.pop +
              " na cidade • " +
              s.evac +
              " evacuados confirmados • " + pendingEvac() + " em trânsito • " +
              s.dead +
              " mortos • " +
              (s.missing || 0) +
              " ausentes",
          ) +
          "<details><summary>Vista da cidade</summary>" +
          art(wall() <= 25 ? "ENV02" : "ENV01", "Hillmarch sob cerco") +
          "</details>" +
          bar("Defesas", wall()) +
          tip(
            "Promessas • " + s.kept + " cumpridas, " + s.broken + " rompidas",
          ) +
          tip("Leis em vigor • " + s.active.map((k) => laws[k][0]).join(", ")) +
          "<details><summary>Destino dos bairros</summary>" +
          s.city.people
            .map((n, i) =>
              tip(D.NOS[i].nome + " • " + site(i) + " • " + n + " moradores"),
            )
            .join("") +
          "</details>" +
          progressPanel() +
          tip("Hall • " + (s.sync || "Aguardando registro")) +
          (s.sync === "Pendente" || !saved
            ? btn("retry", "Salvar e reenviar resultado")
            : "")
        );
      }
      function whyChoice(e) {
        if (allowed(e)) return "";
        if (e.salvage) return lock("demo");
        if (
          e.startMine ||
          e.startGarden ||
          e.searchNow ||
          e.heatNow ||
          e.kitchen ||
          e.honor ||
          e.repairNow
        ) {
          const job = e.startMine
            ? "deep"
            : e.startGarden
              ? "garden"
              : e.searchNow
                ? "search"
                : e.heatNow
                  ? "heat"
                  : e.kitchen
                    ? "cook"
                    : e.repairNow
                      ? "repair"
                      : s.truce
                        ? "trade"
                        : "deep";
          return lock(job) || "Confira a escala de trabalho.";
        }
        if (e.leave) return "Exige corredor, EX06 e provisões para a saída.";
        if (e.promise) return "Já existe uma promessa em andamento.";
        if (e.renew) return "A assinatura de hoje já foi usada.";
        if (e.accord || e.surrender)
          return has("EX07")
            ? "Revogue EX07 antes de negociar a retirada."
            : !has("EX04")
              ? "O conselho precisa conceder o mandato EX04."
              : "Restabeleça o acesso ao Pouso do Cobre e ao portão.";

        return "Estoque insuficiente para esta ordem.";
      }
      // A sugestão não promulga leis, não avança o tempo e não gasta recursos.
      function recommendWork() {
        if (s.end || s.p < 5) return false;
        const priority = ["well", "cook", "search", "coal", "heat", "audit", "a",
          ...(has("EX01") ? ["deep"] : []), ...(has("EX05") ? ["trade"] : []),
          "garden", "b", "heal", "repair", "ammo", "rubble", "demo"];
        s.tasks = [];
        for (const key of new Set(priority)) {
          if (lock(key)) continue;
          s.tasks.push(key);
          if (used() > capacity()) s.tasks.pop();
        }
        note("Escala sugerida aplicada • revise as ordens antes da noite");
        return true;
      }
      function intensiveSearch() {
        if (s.end || s.p < 5 || (!s.city.searchIntensive && (!s.city.searchReserve || !s.qty.search))) return false;
        const previous = s.city.searchIntensive;
        s.city.searchIntensive = !previous;
        if (used() > capacity()) { s.city.searchIntensive = previous; return false; }
        note("Busca " + (s.city.searchIntensive ? "intensiva • até +550 porções por noite, 20 trabalhadores e 5 combustível adicionais" : "normal"));
        return true;
      }
      function planningAdvice() {
        const advice = [];
        if (!has("AL02") && !has("AL03") && s.food < s.pop * 8)
          advice.push("Ração reduzida (AL02) prolonga o estoque; avalie os efeitos sociais.");
        if (s.progress.audit < 4 && s.choices.H02 !== undefined)
          advice.push("Audite Southgate antes de depender do estoque oculto.");
        if(s.wood<30)advice.push("Madeira crítica: recupere os entulhos e, se aprovar HA04, desmonte imóveis vazios. Reserve madeira para as muralhas.");
        if (s.progress.garden < 5)
          advice.push("Cultivo protegido: cinco noites de preparação e materiais; não é alimento imediato.");
        if (s.day >= 11 && s.progress.b < 5)
          advice.push("O depósito das forjas é fonte de uso único.");
        if (has("EX01") && s.progress.deep < 7)
          advice.push("A coleta subterrânea exige sete noites e validação.");
        if (has("EX05"))
          advice.push("Trocas exigem cobre, trégua, equipe e estrada; conte apenas entregas recebidas.");
        return "<details open><summary>Planejamento de sobrevivência</summary>" +
          advice.map(tip).join("") + tip("A escala sugerida preserva a decisão do jogador. Revise defesa, saúde e rotas.") +
          (s.city.searchReserve && s.qty.search ? tip("Busca intensiva: reserva finita adicional de " + s.city.searchReserve + " porções • +20 trabalhadores e 5 combustível por noite de busca.") +
          btn("intensive", s.city.searchIntensive ? "Voltar à busca normal" : "Intensificar busca de provisões", "card") : "") +
          btn("recommend", "Aplicar escala sugerida", "card") + "</details>";
      }
      function help() {
        return (
          title("Como governar") +
          planningAdvice() + art("UI01", "Referência visual do mapa") +
          "<p>Decida no conselho, distribua equipes e acompanhe o relógio. Pause ou acelere em 1×, 2× e 4×. O tempo para durante decisões obrigatórias e ao consultar o relatório. A escala normal vai das 06h às 18h; leis alteram o turno. Cada atividade produtiva acumula dez horas de trabalho, com progresso preservado. Produção e obras concluem durante a jornada; pão, água, calor e tratamentos são distribuídos a cada hora. O conselho, a guerra e os efeitos demográficos fecham à meia-noite. O socorro chega em Ches 11.</p><p>As linhas vermelhas marcam rotas bloqueadas. Selecione um bairro para ampliar abrigos ou transferir moradores. A reserva de Southgate exige investigação.</p>" +
          art("UI02", "Referência visual do conselho") +
          "<p>Escolha um ramo do livro. Ouro indica uma lei em vigor. Você pode alternar entre os oito caminhos, com uma assinatura por dia. Uma reforma geralmente requer duas noites.</p>" +
          tip(
            "Quatro noites seguidas de privação crítica ou duas de colapso defensivo podem encerrar a partida. O Livro registra decisões e saldos.",
          )
        );
      }
      function handleUrban(a, k, i) {
        if (a === "layer") {
          layer = i;
          depth = 0;
          zoom = 1;
        } else if (a === "depth") {
          depth = i;
        } else if (a === "tower") {
          tab = 3;
          s.target = i;
        } else if (a === "sound") { tab = 5; panelOpen = true; }
        else if (a === "mute") {
          muted = !muted;
          if (muted) {
            previousVolume = { ...controls };
            for (const key in controls) controls[key] = 0;
          } else Object.assign(controls, previousVolume || { musica: 40, ambiente: 35, efeitos: 55, interface: 40 });
          audioPref();
        } else if (a === "retry") {
          storeGame();
          if (saved && !conflict) sendResult();
          return true;
        } else if (s.end || s.p < 5) return false;
        else if (a === "recommend") recommendWork();
        else if (a === "intensive") intensiveSearch();
        else if (a === "cancelwork") {
          delete s.city.projects[i];
          if(s.city.projectMinutes)delete s.city.projectMinutes[i];
          note("Obra cancelada em " + D.NOS[i].nome);
        } else if (a === "works") commission(k, selected);
        else if (a === "operate" && facility(k))
          facility(k).on = !facility(k).on;
        else if (a === "reserve") reserve(i);
        else if (a === "build") build(selected);
        else if (a === "move") move(selected, i);
        else if (a === "cancelmoves") s.city.transit = [];
        else if (a === "draft") draft(i);
        else if (a === "plusGuard" || a === "minusGuard")
          assign(i, a === "plusGuard" ? 50 : -50);
        else return false;
        return true;
      }
      function audioPref() {
        try {
          localStorage.setItem("hillmarch.audio", JSON.stringify(controls));
        } catch {}
        applyVolume();
        score();
      }
      function onExternalSave(e) {
        if (e.key !== D.ID + ":1" || !host?.isConnected) return;
        conflict = true;
        saved = false;
        if (root.querySelector("aside")) render(true);
        else
          root.innerHTML =
            '<div class="cover"><div>' +
            title("Partida atualizada em outra aba") +
            "<p>Recarregue o jogo para usar o salvamento mais recente.</p>" +
            btn("exit", "Voltar ao reino") +
            "</div></div>";
      }
      async function sendResult() {
        if (
          !saved ||
          conflict ||
          !window.CONTA ||
          !s.end ||
          s.sync === "Confirmado" ||
          s.sync === "Neste aparelho" ||
          s.sync === "Enviando"
        )
          return;
        let current = s;
        current.sync = "Enviando";
        storeGame();
        if (!saved || conflict) {
          current.sync = "Pendente";
          return;
        }
        try {
          const r = await CONTA.registrarFim(
            current.finalReceipt || resumoFinal(),
            {
              partida: s.partida,
              estado: { contaHall: s.contaHall },
            },
          );
          current.sync = r.ok
            ? r.enviado
              ? "Confirmado"
              : "Neste aparelho"
            : "Pendente";
        } catch {
          current.sync = "Pendente";
        }
        if (current === s && host?.isConnected) {
          storeGame();
          render(true);
        }
      }

      function lawState(k) {
        const last = [...s.city.history]
          .reverse()
          .find((h) => h.law === k || h.old === k || h.expired === k);
        if (has(k)) {
          if (
            (k === "EX05" && (!s.truce || !has("EX04") || !s.qty.trade)) ||
            (k === "EX03" && (!has("EX01") || !s.contact)) ||
            (k === "EX02" && !has("EX01")) ||
            (k === "HA04" && !s.qty.demo) ||
            (k === "AL06" && !working("cook")) ||
            (k === "SA05" && !working("heal"))
          )
            return "Suspensa";
          return "Ativa";
        }
        if (last?.expired === k) return "Expirada";
        if (last?.old === k) return last.law === k ? "Revogada" : "Substituída";
        return reason(k) ? "Bloqueada" : "Disponível";
      }
      function countGroups() {
        return counts.map((_, g) => sum(s.city.groups.map((row) => row[g])));
      }
      function progressPanel() {
        const city = s.city;
        return (
          "<details><summary>Histórico do conselho</summary>" +
          city.history
            .map((h) =>
              h.promise
                ? tip(
                    "Noite " +
                      h.day +
                      " • " +
                      h.promise.group +
                      " • meta " +
                      h.promise.target +
                      "% • " +
                      (h.promise.ok ? "cumprida" : "rompida") +
                      " • " +
                      h.promise.proof
                        .map((x) => Math.round(x.ratio * 100) + "%")
                        .join(" / "),
                  )
                : tip(
                    "Dia " +
                      h.day +
                      " • " +
                      (h.expired
                        ? "Expirou " + h.expired
                        : h.next
                          ? "Promulgada " + h.next
                          : "Revogada " + h.law),
                  ),
            )
            .join("") +
          (s.promise
            ? tip(
                "Em aberto • meta de " +
                  s.promise.target +
                  "% por mais " +
                  s.promise.left +
                  " noite(s)",
              )
            : "") +
          "</details>"
        );
      }
      function stamp() {
        if (!s.city.days.length) return "";
        const d = s.city.days.at(-1);
        return tip(
          "Última noite • " +
            Math.round(d.served * 100) +
            "% da ração e " +
            Math.round(d.heat * 100) +
            "% de calor",
        );
      }
      function demand(k) {
        let missing = [];
        const want =
          k === "repair"
            ? { wood: 5, metal: 2, stone: 15 }
            : k === "ammo"
              ? { wood: 1, metal: 1 }
              : k === "trade"
                ? { copper: 50 }
                : k === "deep" && !s.progress.deep
                  ? { wood: 30, stone: 60, metal: 20 }
                  : k === "garden" && !s.progress.garden
                    ? { wood: 30, stone: 40, metal: 10 }
                    : null;
        if (want)
          for (let item in want)
            if (s[item] < want[item])
              missing.push(
                resource[item] + " • falta " + (want[item] - s[item]),
              );
        return missing.length
          ? "Aguardando materiais ou produção de hoje. " + missing.join(", ")
          : "";
      }
      function panControls() {
        let origin,
          suppress = false;
        root.addEventListener("pointerdown", (e) => {
          const v = e.target.closest(".view");
          if (v && e.pointerType === "mouse" && e.button === 0)
            origin = {
              v,
              x: e.clientX,
              y: e.clientY,
              l: v.scrollLeft,
              t: v.scrollTop,
            };
        });
        root.addEventListener("pointermove", (e) => {
          if (!origin || !e.buttons) return;
          const { v, x, y, l, t } = origin;
          if (Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 6) {
            suppress = true;
            v.setPointerCapture?.(e.pointerId);
            v.scrollLeft = l + x - e.clientX;
            v.scrollTop = t + y - e.clientY;
          }
        });
        const stop = () => {
          origin = null;
          setTimeout(() => (suppress = false), 0);
        };
        root.addEventListener("pointerup", stop);
        root.addEventListener("pointercancel", stop);
        root.addEventListener(
          "click",
          (e) => {
            if (suppress) e.stopImmediatePropagation();
          },
          true,
        );
        root.addEventListener("keydown", (e) => {
          if (!e.target.closest(".view")) return;
          if (e.key === "+" || e.key === "-" || e.key === "0") {
            e.preventDefault();
            act(e.key === "+" ? "plus" : e.key === "-" ? "minus" : "reset");
          }
        });
      }
      function stateValid(v) {
        if (
          !v ||
          v.version !== 1 ||
          !Array.isArray(v.support) ||
          !Array.isArray(v.tasks) ||
          !Array.isArray(v.log) ||
          !Array.isArray(v.walls)
        )
          return false;
        if (
          !Number.isInteger(v.day) ||
          v.day < 1 ||
          v.day > 31 ||
          !Number.isInteger(v.p) ||
          v.p < 0 ||
          v.p > 5 ||
          v.walls.length !== 7 ||
          v.support.length !== 8
        )
          return false;
        if (
          (v.city?.convoys != null && (!Array.isArray(v.city.convoys) || v.city.convoys.some(x=>!x || typeof x !== "object"))) ||
          v.pop + v.dead + v.evac + pendingEvac(v) + (v.missing || 0) !== 3000 ||
          !Array.isArray(v.active) ||
          !Array.isArray(v.known) ||
          !v.qty ||
          !v.progress ||
          !v.choices ||
          !v.active?.every((k) => Object.hasOwn(laws, k)) ||
          !v.tasks.every((k) => Object.hasOwn(jobs, k))
        )
          return false;
        if (v.clockMinute != null && (!Number.isSafeInteger(v.clockMinute) || v.clockMinute < 0 || v.clockMinute >= 1440)) return false;
        if (v.clockWork != null && (typeof v.clockWork !== "object" || Array.isArray(v.clockWork) ||
            Object.entries(v.clockWork).some(([k,n]) => !timedJobs.has(k) || !Number.isSafeInteger(n) || n<0 || n>600))) return false;
        if(v.clockStaff!=null&&(typeof v.clockStaff!=="object"||Array.isArray(v.clockStaff)||Object.entries(v.clockStaff).some(([k,n])=>!timedJobs.has(k)||!Number.isSafeInteger(n)||n<1||n>jobs[k][1]+20)))return false;
        if(v.clockEffort!=null&&(typeof v.clockEffort!=="object"||Array.isArray(v.clockEffort)||Object.entries(v.clockEffort).some(([k,n])=>!timedJobs.has(k)||!Number.isSafeInteger(n)||n<0||n>jobs[k][1]+20)))return false;
        if(v.resultVersion>=7&&(v.clockMinute||0)>0&&!v.clockDay)return false;
        if(v.clockDay!=null){
          const x=v.clockDay;
          if(v.resultVersion!==7||x.day!==v.day||!Number.isInteger(x.hour)||x.hour!==Math.floor((v.clockMinute||0)/60)||!Array.isArray(x.completed)||x.completed.some(k=>!timedJobs.has(k))||!x.residue||Object.values(x.residue).some(n=>!Number.isInteger(n)||n<0||n>=24)||!Array.isArray(x.service)||x.service.length!==9||x.service.some(row=>!row||["food","water","fuel"].some(k=>!row[k]||["need","own","delivery"].some(n=>!Number.isSafeInteger(row[k][n])||row[k][n]<0)||row[k].own+row[k].delivery>row[k].need))||!x.care||!Number.isSafeInteger(x.care.total)||x.care.total<0||!Number.isSafeInteger(x.populationHours)||x.populationHours<0)return false;
        }
        if (v.end && !/^F(0[1-9]|1[0-4])$/.test(v.end)) return false;
        if (!Object.keys(v.choices || {}).every((k) => Object.hasOwn(cards, k)))
          return false;
        if (
          Object.keys(resource).some(
            (k) =>
              !["horses", "coins"].includes(k) &&
              (!Number.isFinite(v[k]) || v[k] < 0),
          )
        )
          return false;
        if (
          v.city &&
          (!Array.isArray(v.city.people) ||
            v.city.people.length !== 9 ||
            sum(v.city.people) !== v.pop ||
            !Array.isArray(v.city.troops))
        )
          return false;
        if (v.schema != null && v.schema !== 3) return false;
        if (v.schema === 3) {
          const c = v.city,
            valid = (a, n) =>
              Array.isArray(a) &&
              a.length === n &&
              a.every((x) => Number.isSafeInteger(x) && x >= 0);
          if (
            !c ||
            (c.cargo != null &&
              (!Array.isArray(c.cargo) ||
                c.cargo.some(
                  (x) =>
                    !x ||
                    (x.key != null && !Object.hasOwn(resource, x.key)) ||
                    !Number.isSafeInteger(x.n) ||
                    x.n <= 0 ||
                    !Number.isInteger(x.origin) ||
                    x.origin < 0 ||
                    x.origin > 9,
                ))) ||
            !c.buildings ||
            typeof c.buildings !== "object" ||
            Object.entries(c.buildings).some(
              ([key, b]) =>
                !Object.hasOwn(benefits, key) ||
                !b ||
                !Number.isInteger(b.i) ||
                b.i < 0 ||
                b.i > 8 ||
                !Number.isInteger(b.left) ||
                b.left < 0 ||
                b.left > 7 ||
                (b.minutes!=null&&(!Number.isSafeInteger(b.minutes)||b.minutes<0||b.minutes>=600)) ||
                !Number.isInteger(b.team) ||
                b.team < 0 ||
                typeof b.on !== "boolean",
            )
          )
            return false;
          if (
            !valid(c.health, 9) ||
            !valid(c.chill, 9) ||
            !valid(c.level, 9) ||
            !valid(c.loads, streets.length) ||
            !Array.isArray(c.transit) ||
            !Array.isArray(c.accounts) ||
            !Array.isArray(c.losses) ||
            !Array.isArray(c.convoys) ||
            c.convoys.some(x => !x || !Number.isSafeInteger(x.n) || x.n <= 0 ||
              !["em trânsito","chegada confirmada"].includes(x.stage) ||
              (x.stage === "em trânsito" && (!Number.isInteger(x.due) || x.due <= x.day ||
                !Number.isInteger(x.from) || x.from < 0 || x.from > 8 ||
                !["Galeria","Dragon Trail"].includes(x.to)))) ||
            !valid(c.people, 9) ||
            !valid(c.stock, 9) ||
            !valid(c.water, 9) ||
            !valid(c.fuel, 9) ||
            !valid(c.ill, 9) || c.ill.some((n,i)=>n>c.people[i]) || sum(c.ill)!==v.sick ||
            (c.flow!=null&&(!valid(c.flow,streets.length)||c.flow.some((n,i)=>Math.ceil(n/40)!==c.loads[i]))) ||
            (c.projectMinutes!=null&&(typeof c.projectMinutes!=="object"||Array.isArray(c.projectMinutes)||Object.entries(c.projectMinutes).some(([i,n])=>!c.projects[i]||!Number.isInteger(n)||n<0||n>=600))) ||
            !valid(c.troops, 7) ||
            !Array.isArray(c.groups) ||
            c.groups.length !== 9 ||
            c.groups.some((r, i) => !valid(r, 8) || sum(r) !== c.people[i])
          )
            return false;
        }
        if (
          ![
            v.pop,
            v.sick,
            v.evac,
            v.dead,
            v.missing ?? 0,
            v.revision ?? 0,
          ].every((n) => Number.isSafeInteger(n) && n >= 0) ||
          v.sick > v.pop
        )
          return false;
        if (
          !v.walls.every((n) => Number.isFinite(n) && n >= 0 && n <= 100) ||
          !v.known.every((k) => Object.hasOwn(laws, k))
        )
          return false;
        return !JSON.stringify(v).includes("<");
      }
      function markerEffects() {
        const c = s.city, minute=s.clockMinute||0, bounds=shiftBounds(), onShift=minute>=bounds[0]&&minute<bounds[1], assignments=workforcePlan().assignments;
        const camps = D.NOS.slice(0, 9)
          .map(({ x, y }, i) => {
            const works=Object.values(c.buildings).filter(b=>b.i===i&&b.left),complete=Object.values(c.buildings).filter(b=>b.i===i&&!b.left&&b.on);
            const label = c.projects[i]||works.length
              ? "⚒"+(works.length+(c.projects[i]?1:0))
              : beds[i] && !c.people[i]
                ? "∅"
                : c.people[i] > space(i)
                  ? "⚠"
                  : c.health[i] < 60
                    ? "◆"
                    : complete.length?"+"+complete.length:"";
            return label
              ? '<b class="camp" style="left:' +
                  x +
                  "%;top:" +
                  (y + 6) +
                  '%">' +
                  label +
                  "</b>"
              : "";
          })
          .join("");
        const workers = Object.entries(home)
          .filter(([key]) => onShift&&working(key)&&!s.clockDay?.completed.includes(key)&&(workersFor(key)-(assignments[key]?.missing||0)>0))
          .map(
            ([key, i]) =>
              '<i class="walker" style="left:' +
              D.NOS[i].x +
              "%;top:" +
              (D.NOS[i].y - 4) +
              '%"></i>',
          )
          .join("");
        return (
          camps +
          workers +
          (working("cook")&&s.pop>0
            ? '<div class="queue" aria-label="Distribuição em Southgate">'+"•".repeat(Math.min(5,Math.ceil(s.pop/600)))+"</div>"
            : "")
        );
      }

      function trend(label) {
        const k = Object.keys(resource).find((k) => resource[k] === label),
          b = s.city.balance.at(-1)?.ledger[k];
        return !b ? "" : b.in > b.out ? " ↑" : b.in < b.out ? " ↓" : " →";
      }
      function preflight(old) {
        const warnings = [];
        if (!old.tasks.includes("cook"))
          warnings.push(
            "Cozinhas sem equipe. Não haverá distribuição central.",
          );
        if (old.promise)
          warnings.push(
            "Compromisso da praça • " +
              old.promise.left +
              " noite(s) • " +
              old.promise.target +
              "% de ração.",
          );
        if (s.city.days.at(-1)?.heat < 0.8)
          warnings.push("Cobertura térmica abaixo de 80%.");
        if (s.walls.some((x) => x < 20))
          warnings.push(
            "Defesa crítica em " +
              segments.filter((n, i) => s.walls[i] < 20).join(", ") +
              ".",
          );
        for (let i = 0; i < 8; i++)
          if (s.support[i] < 30)
            warnings.push(groups[i] + " • apoio abaixo de 30.");
        if (s.city.transit.length)
          warnings.push("Há transferências em trânsito.");
        if (s.end) warnings.push("Esta resolução encerra a campanha.");
        return warnings
          .map((x) => '<p class="warn">' + safe(x) + "</p>")
          .join("");
      }
      let root,
        host,
        tab,
        selected,
        law,
        zoom,
        showNames,
        saved,
        restore,
        preview;
      let panelOpen = true, clockSpeed = 1, clockTimer = null, clockDirty = false;
      let choiceId = "", choiceIndex = -1;
      const clockText = () => {
        const n = s.clockMinute || 0;
        return String(Math.floor(n / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
      };
      const clockBlocked = () => !host?.isConnected || document.hidden || conflict ||
        s.p < 5 || !!s.end || !!event() || (s.pop && used() > capacity()) || preview ||
        (panelOpen && [4,5,6].includes(tab));
      function stopClock() {
        if (clockTimer !== null) clearInterval(clockTimer);
        clockTimer = null;
      }
      function clockUI() {
        const time = root?.querySelector("[data-clock]");
        if (!time) return;
        time.textContent = clockText();
        const minute=s.clockMinute||0, bounds=shiftBounds(), map=root.querySelector(".view .map");
        for(const el of root.querySelectorAll("[data-stock]")){
          const k=el.dataset.stock,values={pop:s.pop,food:s.food,water:s.water,fuel:s.fuel,ammo:s.ammo,wall:Math.round(wall())+"%",morale:s.morale,hope:s.hope,anger:s.anger};
          if(Object.hasOwn(values,k))el.textContent=values[k].toLocaleString("pt-BR");
        }map?.classList.toggle("dark",!s.fuel);
        map?.classList.toggle("night",minute<360||minute>=1080);
        map?.classList.toggle("fora-turno",minute<bounds[0]||minute>=bounds[1]);
        for (const el of root.querySelectorAll("[data-job-clock]"))
          el.textContent = s.clockDay?.completed.includes(el.dataset.jobClock)?"Ciclo concluído":Math.min(100,Math.round((s.clockWork[el.dataset.jobClock]||0)/6))+"% da jornada";
        const status = root.querySelector("[data-clock-status]");
        if (status) status.textContent = event() ? "Conselho reunido" : clockSpeed === 0 ? "Pausado" :
          clockBlocked() ? "Tempo suspenso" : "Tempo correndo";
      }
      function clockStep() {
        if (!clockSpeed || clockBlocked()) { clockUI(); return; }
        const oldMinute = s.clockMinute || 0;
        let result;
        try { result = advanceClock(4 * clockSpeed); }
        catch { clockSpeed = 0; note("A resolução falhou. O tempo foi pausado; nenhuma noite avançou."); render(); return; }
        if (result === "blocked") { clockUI(); return; }
        clockDirty = true;
        if(result==="event"||result==="staff"){
          tab=result==="event"?0:1;selected=-1;panelOpen=true;storeGame();clockDirty=false;render();if(result==="event")sound("turno-sino");return;
        }
        if (result === "day") {
          selected = -1; tab = 0; panelOpen = !!event() || !!s.end;
          if (s.end && window.CONTA) {
            s.sync = "Pendente"; s.finalReceipt = resumoFinal();
          }
          storeGame(); clockDirty = false;
          if (saved && s.end && s.sync === "Pendente") sendResult();
          render();cue("commit");
        } else {
          if (Math.floor(oldMinute / 60) !== Math.floor(s.clockMinute / 60)) {
            storeGame(); clockDirty = false;
            if(!panelOpen)render(true);else score();
          }
          clockUI();
        }
      }
      function startClock() {
        stopClock();
        clockTimer = setInterval(clockStep, 250);
      }
      const safe = (x) =>
        String(x)
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;");
      const btn = (a, t, c = "", off = false, title = "") =>
        '<button data-act="' +
        a +
        '" class="' +
        c + ((a.startsWith("choice:") || c.includes("card")) ? " k-opcao" : " k-botao" + (c.includes("gold") ? " forte" : "")) +
        '" ' +
        (c.includes("active") ? 'aria-pressed="true" ' : "") +
        (off ? "disabled " : "") +
        'title="' +
        safe(title) +
        '">' +
        t +
        "</button>";
      const tip = (t) => "<small>" + safe(t) + "</small>",
        tag = (t) => '<div class="tag">' + t + "</div>",
        title = (t) => '<h2 class="k-titulo">' + t + "</h2>";
      const sectors = [
        ["shield"],
        ["repair", "rubble", "ammo"],
        ["audit", "cook", "trade"],
        ["coal", "demo"],
        ["ammo", "b", "heat"],
        ["well", "search", "garden", "a"],
        ["heal"],
        ["deep"],
        ["trade", "cook"],
        ["trade"],
      ];
      const branches = [
        "Alimento",
        "Trabalho",
        "Saúde",
        "Abrigo",
        "Justiça",
        "Governo",
        "Fé",
        "Exterior",
      ];
      const navs = [
        "Conselho",
        "Trabalho",
        "Leis",
        "Muralhas",
        "Livro",
        "Som",
        "Ajuda",
      ];
      const enabled = new Set(Object.keys(laws));
      function storeGame() {
        try {
          const slot = JOGO.exportar().find(
            (x) => x.campanha === D.ID && x.vaga === "1",
          )?.dados?.cerco;
          if ((slot?.revision || 0) !== revision) {
            conflict = true;
            saved = false;
            return;
          }
          s.revision = revision + 1;
          saved =
            JOGO.importar([
              {
                campanha: D.ID,
                vaga: "1",
                dados: { campanha: D.ID, pacote: D.VERSAO, cerco: s },
              },
            ]) === 1;
          if (saved) revision = s.revision;
          else s.revision = revision;
        } catch {
          s.revision = revision;
          saved = false;
        }
      }
      function iniciar() {
        if (host?.isConnected) return;
        restore = JOGO.exportar().find(
          (x) => x.campanha === D.ID && x.vaga === "1",
        )?.dados?.cerco;
        try { corrupt = restore != null && !stateValid(restore); } catch { corrupt = true; }
        if (corrupt) restore = null;
        revision = restore?.revision || 0;
        conflict = false;
        window.addEventListener("storage", onExternalSave);
        window.SOM?.tema(null);
        document.addEventListener("visibilitychange", visibility);
        host = document.createElement("dialog");
        host.setAttribute("aria-label", D.MANIFESTO.nome);
        host.style.cssText =
          "position:fixed;inset:0;width:100vw;max-width:none;height:100dvh;max-height:none;border:0;padding:0;margin:0;background:#15151b;color:#f2e7d0";
        const shadow = document.createElement("div");
        host.append(shadow);
        const dom = shadow.attachShadow({ mode: "open" }),
          css = document.createElement("style");
        css.textContent =
          style +
          ".roads .zone{pointer-events:all;cursor:pointer}.zone:hover{stroke:#f2d49b;stroke-width:.3}.roads line{pointer-events:none}@media(max-width:760px){.tools button,.layers button,nav button{min-height:44px}.pin small{font-size:11px}}";
        root = document.createElement("div");
        const kit = document.createElement("link");
        kit.rel = "stylesheet";
        kit.href = document.querySelector('link[href$="css/kit.css"]')?.href || "css/kit.css";
        const visual = document.createElement("style");
        visual.textContent = sharedVisual;
        dom.append(css, kit, visual, root);
        document.body.append(host);
        host.oncancel = (e) => {
          e.preventDefault();
          exit();
        };
        host.onkeydown = (e) => {
          e.stopPropagation();
          if (e.code === "Space" && root.querySelector("[data-clock]") &&
              !e.target?.matches?.("button,input,select,textarea")) {
            e.preventDefault(); act("clock:" + (clockSpeed ? 0 : 1));
          }
        };
        panControls();
        root.oninput = (e) => {
          let key = e.target.dataset.mix;
          if (Object.hasOwn(controls, key)) {
            controls[key] = Number(e.target.value);
            audioPref();
          }
        };
        root.onclick = (e) => {
          const b = e.target.closest("[data-act]");
          if (b && !b.disabled) act(b.dataset.act);
        };
        root.addEventListener("keydown", e => {
          const group = e.target.closest?.("[role=radiogroup]");
          const delta = {ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];
          if (!group || !delta) return;
          const choices = [...group.querySelectorAll("button:not(:disabled)")];
          if (!choices.length) return;
          e.preventDefault(); const at = choices.indexOf(e.target);
          choices[(at+delta+choices.length)%choices.length].focus();
        });
        host.showModal();
        cover();
      }
      function exit() {
        stopClock();
        if (clockDirty && !conflict) storeGame();
        clockDirty = false;
        window.removeEventListener("storage", onExternalSave);
        hush();
        host.close();
        host.remove();
      }
      function cover() {
        root.innerHTML =
          '<div class="cover"><div class="k-painel cover-card"><img class="brand" src="assets/marca/05_Logo_Horizontal_Transparente.svg" alt="Guerras Cormyrianas">' +
          tag("Guerras Cormyrianas　 /　 Helmlands") +
          "<h1>O Cerco de<br>Hillmarch</h1><p>" +
          D.MANIFESTO.resumo +
          "</p><p>Sem novas fontes, os celeiros duram três dias. Verifique Southgate e prepare o cultivo ou a exploração antes que falte pão. A primeira colheita exige cinco noites de trabalho e água no sexto dia.</p>" +
          (restore
            ? btn(
                "continue",
                restore.end
                  ? "Ver desfecho"
                  : "Continuar • dia " + safe(restore.day),
                "gold",
              )
            : "") +
          (corrupt
            ? tip(
                "Salvamento inconsistente. A vaga foi preservada. Recupere uma cópia válida na conta para continuar.",
              )
            : btn("new", "Nova campanha", restore ? "" : "gold")) +
          btn("exit", "Voltar ao reino") +
          tip("Salvamento automático neste aparelho • vaga 1 de Hillmarch") +
          "</div></div>";
      }
      function start(v) {
        s = migrate(v || fresh());
        layer = 0;
        depth = 0;
        if (s.sync === "Enviando") s.sync = "Pendente";
        if (window.CONTA) CONTA.partida(s);
        tab = 0;
        selected = -1;
        law = "AL02";
        zoom = 1;
        showNames = true;
        preview = false;
        panelOpen = !!event() || !!s.end;
        choiceId = ""; choiceIndex = -1;
        clockSpeed = 1; clockDirty = false;
        storeGame();
        startClock();
        if (saved && s.end && window.CONTA && s.sync === "Pendente")
          sendResult();
        render();
      }
      function task(k) {
        let [name, cost, desc] = jobs[k],
          why = lock(k),
          active = working(k);
        if (k === "search" && s.city.searchIntensive && s.city.searchReserve > 0) {
          cost += 20;
          desc = "Até +1.000 alimentos • 5 combustível • reserva extra " + s.city.searchReserve;
        }
        let count = days[k]
          ? " • " + s.progress[k] + "/" + days[k] + " dias"
          : "";
        if (k in s.qty)
          count +=
            " • " +
            s.qty[k] +
            " restante(s)" +
            (active && s.qty[k]
              ? " • até a noite " +
                Math.min(
                  30,
                  s.day +
                    s.qty[k] -
                    1 +
                    Math.max(0, (days[k] || 0) - (s.progress[k] || 0)),
                )
              : "");
        return btn(
          "job:" + k,
          '<span class="num">' +
            (active?workersFor(k):cost) +
            " trab.</span>" +
            (active ? "✓ " : "＋ ") +
            name +
            tip(why || desc + count) +
            (why ? "" : tip(demand(k))) +
          (timedJobs.has(k) ? '<small data-job-clock="' + k + '">' + Math.min(100,Math.round((s.clockWork[k]||0)/6)) + '% da jornada</small>' : ""),
          "card " + (active ? "active" : ""),
          !!why,
        );
      }
      function bar(name, v) {
        return (
          '<div class="row">' +
          name +
          '<span class="num">' +
          Math.round(v) +
          '/100</span></div><div class="bar"><i style="width:' +
          clamp(v) +
          '%"></i></div>'
        );
      }
      function council() {
        let id = event();
        if (s.end)
          return (
            tag("Epílogo • " + s.end) +
            ending() +
            art("H46", "O sino de Lioncourt", true) +
            "<p>" +
            narrative("H46") +
            "</p><p>" +
            narrative(s.end) +
            "</p>" +
            legacy() +
            btn("tab:4", "Ler o Livro do Cerco", "gold full")
          );
        if (id) {
          if (choiceId !== id) { choiceId = id; choiceIndex = -1; }
          return (
            art(id, cards[id][0]) +
            '<div class="carta-t">' +
            tag(s.p < 5 ? "Prólogo • " + (s.p + 1) + " / 5" : "Conselho • dia " + s.day) +
            title(cards[id][0]) + '<hr class="k-divisor">' +
            "<p>" + narrative(id) + "</p>" +
            '<div class="k-opcoes" role="radiogroup" aria-label="Escolhas">' +
            cards[id][2].map(([name], i) => {
              const e = effects[id]?.[i] || {};
              return btn("choice:" + i, '<span class="op-n">' + safe(name) + '</span>' +
                (s.p < 5 ? "" : tip(whyChoice(e) ||
                  (id === "H21" ? "Separar " + e.food + " porções para transporte" : describe(e)))),
                "card" + (choiceIndex === i ? " active" : ""), !allowed(e))
                .replace("<button ", '<button role="radio" aria-checked="' + String(choiceIndex === i) + '" ');
            }).join("") + '</div></div>'
          );
        }
        return (
          tag("Conselho de Lioncourt") +
          title("Antes da noite") +
          (s.day <= 5 || s.food < s.pop * ration() * 3
            ? tip(
                "A cozinha distribui o que já existe. A busca normal rende 450 porções; a busca intensiva usa uma reserva finita adicional e mais trabalho. O cultivo leva cinco noites e a galeria exige reconhecimento. Compare o saldo antes de confirmar.",
              )
            : "") +
          (s.city.cargo.length
            ? tip(
                "Em trânsito • " +
                  sum(s.city.cargo.filter((x) => !x.key || x.key === "food").map((x) => x.n)) +
                  " porções aguardando espaço nas vias.",
              )
            : "") +
          (s.city.order
            ? tip(
                "Evacuação pendente • " +
                  s.city.order.n +
                  " pessoas. A ordem será reavaliada ao anoitecer.",
              )
            : "") +
          (s.city.parley
            ? tip(
                "Negociação com Quendolin • " +
                  safe(s.city.parley.stage) +
                  (!has("EX04") ? " • conceda o mandato EX04" : ""),
              )
            : "") +
          (s.log.length ? "<p>" + safe(s.log[0][1]) + "</p>" : "") +
          (s.promise
            ? "<p>Compromisso de " +
              (s.promise.metric === "fuel" ? "calor" : "pão") +
              " • " +
              s.promise.group +
              " • " +
              s.promise.target +
              "% por mais " +
              s.promise.left +
              " noite(s).</p>"
            : "") +
          (s.food < s.pop * ration() * 3
            ? '<div class="card warn">Pouco pão' +
              tip(
                "Confira o racionamento e procure depósitos, cultivo ou galerias.",
              ) +
              "</div>"
            : "") +
          ["morale", "military", "hope", "anger", "trust", "fatigue"]
            .map((k) => bar(labels[k], s[k]))
            .join("") +
          tip(
            "Pressão inimiga " + s.pressure + " • Fome " + Math.round(s.hunger),
          ) +
          tip(
            "Doentes " +
              s.sick +
              " • Remédios " +
              s.med +
              " • Mortos " +
              s.dead +
              " • Evacuados " +
              s.evac,
          ) +
          "<details><summary>Apoio na cidade</summary>" +
          groups
            .map((n, i) => bar(n + " (" + countGroups()[i] + ")", s.support[i]))
            .join("") +
          "</details>"
        );
      }
      function panel() {
        if (preview) return report();
        if (tab === 5) return soundsPanel();
        if (tab === 6) return help();
        if (tab === 0)
          return (
            council() +
            (s.p === 5 && !s.end && !event()
              ? planningAdvice() + supply() + stamp() + bar("Medo", s.city.fear)
              : "")
          );
        if (tab === 1)
          return (
            tag("Escala diária") +
            title(selected < 0 ? "Trabalho" : D.NOS[selected].nome) +
            tip("Turno "+String(shiftBounds()[0]/60).padStart(2,"0")+"h–"+String(shiftBounds()[1]/60).padStart(2,"0")+"h • equipes não se sobrepõem") +
            (selected<0?'<details><summary>Distribuição por grupos</summary>'+Object.entries(workforcePlan().assignments).map(([key,x])=>tip((jobs[key]?.[0]||key)+" • "+x.row.map((n,i)=>n?cohortNames[i]+" "+n:"").filter(Boolean).join(" · ")+(x.missing?" • faltam "+x.missing:""))).join("")+"</details>":"") +
            (selected < 0 ? supply() : sectorPanel(selected)) +
            '<div class="row"><b class="' +
            (used() > capacity() ? "warn" : "") +
            '">' +
            used() +
            " / " +
            capacity() +
            " trabalhadores</b>" +
            btn("all", "Todos") +
            "</div>" +
            tip(
              "Madeira " +
                s.wood +
                " • Pedra " +
                s.stone +
                " • Metal " +
                s.metal +
                " • Cobre " +
                s.copper +
                " • Remédios " +
                s.med +
                " • Magia " +
                s.magic,
            ) +
            (selected === 9
              ? "<p>Dragon Trail bloqueada. Somente comboios autorizados podem passar.</p>"
              : "") +
            (selected === 1
              ? btn("tab:3", "Ver os sete trechos", "card")
              : "") +
            (selected < 0 ? Object.keys(jobs) : sectors[selected])
              .map(k=>task(k)+(timedJobs.has(k)&&s.tasks.includes(k)&&!lock(k)?'<div class="row staff-controls">'+btn("staffminus:"+k,"−10","",workersFor(k)<=1)+tip(workersFor(k)+" / "+teamSize(k)+" trabalhadores")+btn("staffplus:"+k,"+10","",workersFor(k)>=teamSize(k)||used()>=capacity())+"</div>":""))
              .join("")
          );
        if (tab === 2) {
          const [name, slot, pre, detail, cost] = laws[law],
            why = enabled.has(law)
              ? reason(law)
              : "Em desenvolvimento • apenas consulta";
          return (
            tag("Livro das Leis • " + law + " • " + lawState(law)) +
            title(name) +
            "<p>" +
            detail
              .replaceAll("B30", "a expedição")
              .replaceAll("B25", "Aquecimento")
              .replaceAll("B21", "da enfermaria")
              .replaceAll("B19", "da cozinha")
              .replaceAll("; ", ". ") +
            "</p><p>" +
            cost
              .split(" Eventos:")[0]
              .replace("Custo/reação: ", "")
              .replaceAll("; ", ". ") +
            "</p>" +
            (pre === "—" ? "" : tip("Antecedente • " + laws[pre][0])) +
            tip(
              why === "Condição ainda não atendida"
                ? requirements[law]
                : why ||
                    "Uma decisão por dia. Reformas no mesmo grupo após dois dias.",
            ) +
            btn(
              "sign",
              has(law) ? "Revogar" : "Promulgar",
              "gold full",
              !!why,
            ) +
            '<h3 style="margin-top:24px">Em vigor</h3>' +
            s.active
              .map((k) => btn("law:" + k, laws[k][0], "card active"))
              .join("")
          );
        }
        if (tab === 3)
          return (
            tag("Defesa da cidade") +
            title("Muralhas") +
            barracks() +
            bar("Integridade global", wall()) +
            tip(
              "A guarnição consome " +
                [80, 110, 160][phase()] +
                " munições por noite. Marque o trecho para reparos.",
            ) +
            task("repair") +
            task("shield") +
            btn(
              "target:-1",
              "Trecho mais frágil",
              "card " + (s.target === -1 ? "active" : ""),
            ) +
            segments
              .map(
                (n, i) =>
                  btn(
                    "target:" + i,
                    bar(n, s.walls[i]),
                    "card " + (s.target === i ? "active" : ""),
                  ) +
                  '<div class="row">' +
                  btn("minusGuard:" + i, "−50", "", s.city.troops[i] < 50) +
                  s.city.troops[i] +
                  " na guarda" +
                  btn(
                    "plusGuard:" + i,
                    "+50",
                    "",
                    defense() - sum(s.city.troops) < 50,
                  ) +
                  "</div>",
              )
              .join("")
          );
        return (
          tag("Memória da cidade") +
          title("Livro do Cerco") +
          progressPanel() +
          "<details><summary>Movimentos durante o dia</summary>" +
          s.city.accounts
            .map((x) =>
              tip(
                "Dia " +
                  x.day +
                  " • " +
                  safe(x.action) +
                  " • " +
                  Object.entries(x.delta)
                    .map(([k, v]) => resource[k] + " " + (v > 0 ? "+" : "") + v)
                    .join(" • "),
              ),
            )
            .join("") +
          "</details>" +
          "<details><summary>Contabilidade diária</summary>" +
          (s.city.lastHourly?tip("Última jornada • "+s.city.lastHourly.rows.length+" ciclos horários conciliados")+s.city.lastHourly.rows.map(row=>tip(String(row.hour).padStart(2,"0")+"h • "+Object.entries(row.changes).map(([k,x])=>resource[k]+" "+x.open+" +"+x.in+" −"+x.out+" = "+x.close).join(" · "))).join(""):"") +
          [...s.city.balance].reverse().map(balance).join("") +
          "</details><details><summary>Cenas vividas</summary>" +
          Object.keys(s.choices)
            .map((id) => art(id, cards[id][0], true) + tip(cards[id][0]))
            .join("") +
          "</details>" +
          tip(
            s.pop +
              " presentes • " +
              s.dead +
              " mortos • " +
              s.evac +
              " evacuados confirmados • " + pendingEvac() + " em trânsito",
          ) +
          groups
            .map((n, i) => bar(n + " (" + countGroups()[i] + ")", s.support[i]))
            .join("") +
          s.log
            .map(
              ([d, t]) =>
                '<div class="card">' +
                tag(safe(d)) +
                "<p>" +
                safe(t) +
                "</p></div>",
            )
            .join("")
        );
      }
      function forecast(old) {
        const delta = s.food - old.food,
          days = Math.floor(s.food / Math.max(1, Math.ceil(s.pop * ration())));
        const c = s.city, needs = {
          food: Math.ceil(s.pop * ration()), water: s.pop,
          fuel: Math.ceil([350, 420, 520][phase()] * (working("heat") ? (has("HA03") ? 0.7 : 0.8) : 1)),
          ammo: [80, 110, 160][phase()],
        };
        const runway = Object.entries(needs).map(([k, demand]) => {
          const local = { food: c.stock, water: c.water, fuel: c.fuel }[k];
          return tip(resource[k] + " • central " + s[k] +
            (local ? " • local " + sum(local) : "") + " • consumo de referência " + demand +
            "/noite • " + (demand ? (s[k] / demand).toFixed(1) : "—") +
            " noites de estoque central sem entradas");
        }).join("");
        return (
          tip(
            "Pão • saldo da noite " +
              (delta > 0 ? "+" : "") +
              delta +
              " • " +
              s.food +
              " porções restantes",
          ) +
          tip(
            "Sem contar entradas futuras, a reserva central de pão cobre " + days +
              " noite(s). Depósitos únicos e cargas pendentes não são renda garantida.",
          ) +
          tip(
            "Em trânsito • " +
              sum(s.city.cargo.filter((x) => !x.key || x.key === "food").map((x) => x.n)) +
              " porções. Galerias • " +
              s.city.mined +
              " coletadas, " +
              s.city.bought +
              " compradas e recebidas.",
          ) +
          runway + tip("Outras cargas em trânsito: " + (Object.keys(resource).filter(k => k !== "food").map(k => [k, sum(c.cargo.filter(x => x.key === k).map(x => x.n))]).filter(([, n]) => n).map(([k,n]) => resource[k] + " " + n).join(" • ") || "nenhuma")) + tip("Referência para as próximas 3–5 noites: estoques locais dependem de acesso e distribuição. Nenhuma carga pendente é contada como recebida.") +
          (days < 4
            ? tip(
                "Risco de fome. Confira auditoria, busca, cultivo, racionamento e comboios. Quatro noites seguidas com menos de 30% da ração normal servida ou menos de 30% da água necessária causam colapso.",
              )
            : "")
        );
      }
      function report() {
        let old = s;
        try {
          s = JSON.parse(JSON.stringify(old));
          try {
            const result=advanceClock(1440);
            if(result!=="day")return title("Previsão interrompida") + forecast(old) + tip(result==="event"?"Uma nova decisão será necessária durante a jornada.":"Ajuste a escala antes de continuar.") + btn("back","Rever ordens","card");
          } catch {
            return title("Previsão indisponível") + tip("A simulação não foi concluída. Nenhum saldo foi alterado.") + btn("back", "Rever ordens", "card");
          }
          return (
            tag("Previsão • noite " + old.day) +
            title("Previsão do fechamento diário") +
            forecast(old) +
            "<p>" +
            safe(
              s.log.find((x) =>
                x[1].startsWith("Noite " + old.day + " • "),
              )?.[1] || "",
            ) +
            "</p>" +
            preflight(old) +
            s.city.people
              .map((n, i) =>
                n && s.city.service?.[i]
                  ? tip(D.NOS[i].nome) + services(i, true)
                  : "",
              )
              .join("") +
            balance(s.city.balance.at(-1)) +
            (s.dead > old.dead
              ? '<p class="warn">' +
                (s.dead - old.dead) +
                " mortes previstas.</p>"
              : "") +
            (s.breach
              ? '<p class="warn">Defesa em colapso. Reforce os trechos críticos.</p>'
              : "") +
            ["food", "water", "fuel", "ammo", "sick", "morale"]
              .map(
                (k, i) =>
                  '<div class="card">' +
                  [
                    "Alimento",
                    "Água",
                    "Combustível",
                    "Munição",
                    "Doentes",
                    "Moral civil",
                  ][i] +
                  '<span class="num">' +
                  old[k] +
                  " → " +
                  s[k] +
                  "</span></div>",
              )
              .join("") +
            (s.lost
              ? '<p class="warn">Privação crítica • ' +
                s.lost +
                " de 4 noites.</p>"
              : "") +
            btn("clock:1", "Retomar o tempo", "gold full") +
            btn("back", "Rever ordens", "card")
          );
        } finally {
          s = old;
        }
      }
      const fork = (j) => [0, -0.19, 0.19, -0.22, 0.22, -0.17, 0.17][j],
        radius = (j) => [12, 20, 20, 29, 29, 38, 38][j];
      function links() {
        const keys = Object.keys(laws);
        function point(k) {
          const i = keys.indexOf(k),
            a = (Math.floor(i / 7) * Math.PI) / 4 - Math.PI / 2 + fork(i % 7),
            r = radius(i % 7);

          return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
        }
        return (
          '<svg class="roads" viewBox="0 0 100 100">' +
          keys
            .map((k) => {
              const parent = laws[k][2];
              if (!keys.includes(parent)) return "";
              const [x, y] = point(parent),
                [u, v] = point(k);
              return (
                '<line x1="' +
                x +
                '" y1="' +
                y +
                '" x2="' +
                u +
                '" y2="' +
                v +
                '" stroke="' +
                (has(k) && has(parent) ? "#ffdb87" : "#8f8173") +
                '"/>'
              );
            })
            .join("") +
          "</svg>"
        );
      }
      function map() {
        if (tab === 2) {
          let pos = (a, r) =>
            "left:" +
            (50 + Math.cos(a) * r) +
            "%;top:" +
            (50 + Math.sin(a) * r) +
            "%";
          return (
            '<div class="ring" style="width:' +
            Math.round(610 * zoom) +
            'px"><div class="center"><img src="campanhas/cerco-de-hillmarch/media/brasao.webp" alt="Casa Evenhand"></div>' +
            links() +
            branches
              .map((n, i) => {
                let a = (i * Math.PI) / 4 - Math.PI / 2;
                return (
                  '<div class="branch" style="' +
                  pos(a, 46) +
                  '">' +
                  n +
                  " · " +
                  Object.keys(laws)
                    .slice(i * 7, i * 7 + 7)
                    .filter(has).length +
                  "/7" +
                  "</div>" +
                  Object.keys(laws)
                    .slice(i * 7, i * 7 + 7)
                    .map(
                      (k, j) =>
                        '<button data-act="law:' +
                        k +
                        '" aria-label="' +
                        laws[k][0] +
                        '" title="' +
                        laws[k][0] +
                        '" class="node ' +
                        (has(k) ? "active " : "") +
                        (law === k ? "sel" : "") +
                        '" style="' +
                        pos(a + fork(j), radius(j)) +
                        ";opacity:" +
                        (has(k) || !reason(k) ? 1 : 0.58) +
                        '">' +
                        (has(k) ? "✓" : j + 1) +
                        "</button>",
                    )
                    .join("")
                );
              })
              .join("") +
            "</div>"
          );
        }
        if (layer === 6) return under();
        return (
          '<div class="map ' +
          (s.fuel === 0 ? "dark " : "") +
          ((s.clockMinute || 0) < 360 || (s.clockMinute || 0) >= 1080 ? "night" : "") +
          '" style="--zoom:' +
          zoom +
          '">' +
          (s.p === 5 ? overlay() : "") +
          (showNames
            ? D.NOS.map(
                ({ x, y, nome }, i) =>
                  '<button class="pin ' +
                  (selected === i ? "active" : "") +
                  '" data-act="place:' +
                  i +
                  '" title="' +
                  nome +
                  '" aria-label="' +
                  nome +
                  '" style="left:' +
                  x +
                  "%;top:" +
                  y +
                  '%"><span>' +
                  nome +
                  "</span><em>" +
                  (i + 1) +
                  "</em>" +
                  (s.p === 5 ? "<small>" + measure(i) + "</small>" : "") +
                  "</button>",
              ).join("")
            : "") +
          "</div>"
        );
      }
      function render(keep = false) {
        let aside = root.querySelector("aside"),
          view = root.querySelector(".view"),
          top = keep ? aside?.querySelector(".panel-content")?.scrollTop || 0 : 0,
          left = view?.scrollLeft || 0,
          y = view?.scrollTop || 0;
        let locked = s.p < 5 || !!s.end,
          over = s.pop > 0 && used() > capacity(),
          id = event();
        let vals = [
          ["Pessoas",s.pop,false,"pop"],["Alimentos",s.food,s.food<s.pop*ration(),"food"],["Água",s.water,s.water<s.pop,"water"],["Combustível",s.fuel,s.fuel<[350,420,520][phase()],"fuel"],["Munição",s.ammo,false,"ammo"],["Muralhas",Math.round(wall())+"%",false,"wall"],["Moral",s.morale,false,"morale"],["Esperança",s.hope,false,"hope"],["Insatisfação",s.anger,s.anger>=80,"anger"],
        ];
        root.innerHTML =
          '<div id="app" class="hillmarch-shell"><header class="k-painel"><div>' +
          tag("Helmlands　/　" + date()) +
          '<strong>O Cerco de Hillmarch</strong></div><div class="stats">' +
          (s.p < 5
            ? ""
            : vals
                .map(
                  ([k, v, w, key]) =>
                    '<div class="' +
                    (w ? "warn" : "") +
                    '">' +
                    k +
                    '<b><span data-stock="' + key + '">' + v.toLocaleString("pt-BR") + "</span>" +
                    trend(k) +
                    "</b></div>",
                )
                .join("")) +
          "</div>" +
          '<div class="clockbox"><b data-clock>' + clockText() + '</b><small data-clock-status></small><div class="clockcontrols">' +
          [0,1,2,4].map(n => btn("clock:" + n, n ? n + "×" : "Pausa", clockSpeed === n ? "active" : "", locked)).join("") +
          '</div></div>' + btn("exit", "Reino") +
          '</header><div class="main ' + (tab === 2 && panelOpen && !preview ? "is-law" : "") + '"><section>' +
          layerTools() +
          '<div tabindex="0" class="view ' +
          (tab === 2 ? "law" : "") +
          '">' +
          map() +
          '</div><div class="tools">' +
          tag(
            s.p < 5
              ? "Prólogo"
              : s.end
                ? "Fim do cerco"
                : "Dia " +
                  s.day +
                  " / 30 • " +
                  ["Frio severo", "Frio intenso", "Frio extremo"][phase()],
          ) +
          "<div>" +
          btn(
            "names",
            showNames ? "Ocultar nomes" : "Ver nomes",
            "",
            tab === 2,
          ) +
          " " +
          btn("minus", "−") +
          " " +
          btn("reset", Math.round(100 * zoom) + "%") +
          " " +
          btn("plus", "+") +
          "</div></div></section><aside class=\"papel hillmarch-panel " +
          (id && tab === 0 && !preview ? "k-cartao carta decisao carta-evento" : tab === 2 && !preview ? "k-painel law-card" : "k-painel painel-gestao") + '" ' +
          ((panelOpen || id || s.end || preview) ? "" : "hidden") + '>' +
          '<div class="panel-actions">' + (id && tab === 0 && !preview || s.end ? "" : btn("closepanel", "Fechar", "")) + '</div>' +
          '<div class="panel-content">' + panel() + '</div>' +
          (id && tab === 0 && !preview
            ? '<div class="pe-carta">' + btn("confirmchoice","Confirmar", "gold", choiceIndex < 0 || !allowed(effects[id]?.[choiceIndex] || {})) + '</div>'
            : "") +
          "</aside></div><footer class=\"k-painel\"><nav>" +
          navs
            .map((n, i) =>
              btn(
                "tab:" + i,
                n,
                tab === i ? "active" : "",
                locked && i !== 0 && i !== 4 && i < 5,
              ),
            )
            .join("") +
          '</nav><div class="row"><span id="save">' +
          (conflict
            ? "Partida aberta em outra aba. Reabra o cerco."
            : saved
              ? "Salvo no aparelho"
              : "Somente nesta sessão") +
          "</span>" +
          (locked
            ? ""
            : btn(
                id ? "tab:0" : over ? "all" : "preview",
                id ? "Abrir conselho" : over ? "Rever escala" : "Previsão de recursos",
                "gold",
              )) +
          "</div></footer></div>";
        root.querySelector(".panel-content").scrollTop = top;
        let v = root.querySelector(".view");
        v.scrollLeft = left;
        v.scrollTop = y;
        score();
        clockUI();
        if (tab === 2 && !keep && law === "AL02") {
          v.scrollLeft = (v.scrollWidth - v.clientWidth) / 2;
          v.scrollTop = (v.scrollHeight - v.clientHeight) / 2;
        }
      }
      function act(cmd) {
        let [a, k] = cmd.split(":"),
          i = Number(k);
        if (a === "exit") return exit();
        unlock();
        if (a === "clock" && [0,1,2,4].includes(i) && !conflict && s.p === 5 && !s.end) {
          clockSpeed = i; preview = false; panelOpen = !!event(); if (tab === 2) { tab=0; zoom=1; }
          storeGame(); clockDirty = false; render(true); return;
        }
        if (a === "closepanel" && !s.end) {
          if (event()) { tab = 0; panelOpen = true; }
          else { panelOpen = false; if (tab === 2) { tab=0; zoom=1; } }
          preview = false; render(true); return;
        }
        if (conflict) {
          if (a === "exit") exit();
          return;
        }
        if (
          !["continue", "yes", "new", "no"].includes(a) &&
          handleUrban(a, k, i)
        ) {
          preview = false;
          storeGame();
          render(a !== "layer" && a !== "tower");
          cue(a);
          return;
        }
        if (a === "continue") return start(restore);
        if (a === "new") {
          if (restore) {
            root.innerHTML =
              '<div class="cover"><div>' +
              title("Substituir a partida de Hillmarch?") +
              btn("yes", "Iniciar nova partida", "gold") +
              btn("no", "Cancelar") +
              "</div></div>";
            return;
          }
          return start();
        }
        if (a === "yes") return start();
        if (a === "no") return cover();
        if (a === "commit" && !preview) return;
        const slot = JOGO.exportar().find(
          (x) => x.campanha === D.ID && x.vaga === "1",
        )?.dados?.cerco;
        if ((slot?.revision || 0) !== revision) {
          conflict = true;
          render();
          return;
        }
        preview = a === "preview";
        if (preview) panelOpen = true;
        if (a === "tab" || a === "all") {
          panelOpen = true;
          if (i === 3) layer = 4;
          else if (layer === 6) layer = 0;
          selected = -1;
          tab = a === "all" ? 1 : i;
          zoom = 1;
        }
        if (a === "place" && !s.end && s.p === 5) {
          selected = i;
          panelOpen = true;
          tab = 1;
        }
        if (a === "names") showNames = !showNames;
        if (a === "plus" || a === "minus" || a === "reset")
          zoom =
            a === "reset"
              ? 1
              : Math.max(
                  0.75,
                  Math.min(3, zoom + (a === "plus" ? 0.25 : -0.25)),
                );
        if (a === "law") law = k;
        if (a === "choice") {
          const id = event();
          if (!id || !cards[id][2][i] || !allowed(effects[id]?.[i] || {})) return;
          choiceId = id; choiceIndex = i;
          render(true);
          root.querySelector('[data-act="choice:' + i + '"]')?.focus({preventScroll:true});
          return;
        }
        if (a === "confirmchoice") {
          const id = event();
          if (!id || id !== choiceId || choiceIndex < 0 || !allowed(effects[id]?.[choiceIndex] || {})) return;
          choose(choiceIndex); choiceId = ""; choiceIndex = -1; panelOpen = !!event() || !!s.end;
          a = "choice";
        }
        if (a === "target") s.target = i;
        if (a === "sign" && enabled.has(law)) sign(law);
        if(a==="staffplus"||a==="staffminus")adjustStaff(k,a==="staffplus"?10:-10);
        if (a === "job" && !lock(k))
          s.tasks = s.tasks.includes(k)
            ? s.tasks.filter((x) => x !== k)
            : [...s.tasks, k];
        let committed = false;
        if (a === "commit") {
          try { committed = night(s.day); }
          catch (error) {
            preview = false;
            note("Não foi possível resolver esta noite. Nenhum saldo foi alterado. Reveja as ordens.");
            render();
            return;
          }
        }
        if (committed) {
          tab = 0;
          selected = -1;
          zoom = 1;
          if (s.end && window.CONTA) {
            s.sync = "Pendente";
            s.finalReceipt = resumoFinal();
          }
        }
        cue(a);
        storeGame();
        if (a === "commit" && saved && s.sync === "Pendente" && s.end)
          sendResult();
        render(["job", "target", "plus", "minus", "names"].includes(a));
        if (["reset", "plus", "minus", "place"].includes(a)) {
          const v = root.querySelector(".view"),
            n = D.NOS[selected] || { x: 50, y: 50 };
          v.scrollTop = (v.scrollHeight * n.y) / 100 - v.clientHeight / 2;
          v.scrollLeft = (v.scrollWidth * n.x) / 100 - v.clientWidth / 2;
        }
        // O mapa permanece no lugar ao abrir e fechar cartas, também no celular.
      }

      return {
        iniciar,
        resumoFinal,
        nova() {
          s = migrate(fresh());
          return s;
        },
        estado: () => s,
        event,
        choose,
        night,
        advanceClock,
        adjustStaff,
        workersFor,
        workforcePlan,
        sign,
        capacity,
        used,
        wall,
        narrative,
        lock,
        reason,
        route,
        move,
        build,
        pathTo,
        draft,
        assign,
        space,
        migrate,
        catalog,
        commission,
        worksWhy,
        reserve,
        distribute,
        ship,
        relocate,
        careForPatients,
        diplomacy,
        depart,
        pendingEvac,
        incoming,
        transport,
        allowed,
        effects,
        musicState,
        stateValid,
        countGroups,
        foodReceipt,
        revoltPopulation,
        recommendWork,
        intensiveSearch,
        bestPath,
        track,
        district,
      };
    };
  },
});
