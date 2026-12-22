window.CD = window.CD || {};
CD.engine = CD.engine || {};

// Pack 3 (P3.1-P3.3): Expansión 4/12/30 equipos, calendario exacto 82 (41H/41A),
// economía separada (salaryAnnual vs contractGameStipend), progresión/declive anti-inflación,
// retiros, Salón de la Fama, camisetas retiradas, Draft, Trade Deadline y poda de historial.
CD.engine.franchise = (function () {
  var TEAM_SALARY_CAP = 120000000;
  var MAX_SALARY = 45000000;
  var MIN_ROSTER = 10;
  var MAX_ROSTER = 16;
  var REGULAR_DAYS = 174;

  // 8 franquicias ficticias originales (sin marcas registradas ni siglas repetidas)
  var EXPANSION_TEAMS = [
    // Este (3)
    { id: "VLD", city: "Valdar", name: "Condors", conference: "East", division: "Expansion", arena: "Condor Dome", colors: { primary: "#1e3a5f", secondary: "#38bdf8" }, strategy: "retool", market: 0.62, pace: 99, fictional: true },
    { id: "MRD", city: "Maridia", name: "Waves", conference: "East", division: "Expansion", arena: "Maridia Arena", colors: { primary: "#0f766e", secondary: "#5eead4" }, strategy: "rebuild", market: 0.58, pace: 101, fictional: true },
    { id: "KST", city: "Kestrel", name: "Knights", conference: "East", division: "Expansion", arena: "Citadel Court", colors: { primary: "#4c1d95", secondary: "#c084fc" }, strategy: "contend", market: 0.68, pace: 98, fictional: true },
    // Oeste (5)
    { id: "SLV", city: "Solvara", name: "Blaze", conference: "West", division: "Expansion", arena: "Suncrest Center", colors: { primary: "#b45309", secondary: "#fbbf24" }, strategy: "contend", market: 0.65, pace: 100, fictional: true },
    { id: "NVA", city: "Novaterra", name: "Lynx", conference: "West", division: "Expansion", arena: "Nova Pavilion", colors: { primary: "#334155", secondary: "#94a3b8" }, strategy: "retool", market: 0.60, pace: 99, fictional: true },
    { id: "CRV", city: "Corvus", name: "Ravens", conference: "West", division: "Expansion", arena: "Shadow Arena", colors: { primary: "#312e81", secondary: "#818cf8" }, strategy: "rebuild", market: 0.55, pace: 98, fictional: true },
    { id: "PCO", city: "Pacifica", name: "Sharks", conference: "West", division: "Expansion", arena: "Tidehouse Arena", colors: { primary: "#0369a1", secondary: "#22d3ee" }, strategy: "retool", market: 0.64, pace: 100, fictional: true },
    { id: "ARC", city: "Arcadia", name: "Titans", conference: "West", division: "Expansion", arena: "Titan Coliseum", colors: { primary: "#7f1d1d", secondary: "#fca5a5" }, strategy: "contend", market: 0.70, pace: 97, fictional: true }
  ];

  var FIRST_NAMES = ["Mateo", "Lucas", "Gabriel", "Adrián", "Diego", "Jalen", "Marcus", "Isaiah", "Caleb", "Tariq", "Luka", "Nikola", "Tomás", "Marco", "Kofi", "Devon", "Rylan", "Noah", "Julian", "Malik", "Henrik", "Rafael", "Dante", "Xavier", "Owen", "Kieran", "Soren", "Kenji", "Aarón", "Samuel"];
  var LAST_NAMES = ["Valdés", "Mendoza", "Brooks", "Cole", "Navarro", "Horvat", "Mensah", "Lind", "Silva", "Morales", "Keller", "Reyes", "Harper", "Foster", "Nowak", "Reid", "Vargas", "Sato", "Diallo", "Costa", "Mercer", "Ortega", "Vega", "Grant", "Benítez", "Paredes", "Serrano", "Hayes", "Bennett", "Tavares"];
  var POS_ORDER = ["PG", "SG", "SF", "PF", "C"];
  var ARCH_LIST = ["Creador de juego", "Anotador puro", "Finalizador explosivo", "Dos vías", "Fuerza interior"];

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function addDays(isoDate, days) {
    var parts = String(isoDate).split("-");
    var d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    d.setUTCDate(d.getUTCDate() + days);
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    return d.getUTCFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  function getBaseTeamById(id) {
    var teams = (CD.data && CD.data.teams) || [];
    for (var i = 0; i < teams.length; i++) if (teams[i].id === id) return teams[i];
    for (var j = 0; j < EXPANSION_TEAMS.length; j++) if (EXPANSION_TEAMS[j].id === id) return EXPANSION_TEAMS[j];
    return null;
  }

  function getLeagueTeams(leagueSize) {
    var size = Number(leagueSize);
    if (size === 4) {
      return ["MIA", "PHI", "BOS", "LAL"].map(getBaseTeamById).filter(Boolean);
    }
    if (size === 12) {
      var coreEast = ["MIA", "PHI", "BOS"].map(getBaseTeamById).filter(Boolean);
      var coreWest = ["LAL"].map(getBaseTeamById).filter(Boolean);
      var expEast = EXPANSION_TEAMS.filter(function (t) { return t.conference === "East"; });
      var expWest = EXPANSION_TEAMS.filter(function (t) { return t.conference === "West"; });
      return coreEast.concat(expEast).concat(coreWest).concat(expWest);
    }
    return ((CD.data && CD.data.teams) || []).slice();
  }

  // --- Economía separada: salaryAnnual vs contractGameStipend ---
  function calcGameStipend(salaryAnnual) {
    var sal = Number(salaryAnnual) || 3000000;
    return Math.round(clamp(sal / 20000, 150, 2200));
  }

  function getSalaryTierBase(ovr) {
    var o = Number(ovr) || 70;
    if (o >= 90) return { min: 36000000, max: 45000000, mid: 40000000, years: 4 };
    if (o >= 85) return { min: 24000000, max: 34000000, mid: 28000000, years: 3 };
    if (o >= 79) return { min: 12000000, max: 22000000, mid: 16000000, years: 3 };
    if (o >= 72) return { min: 5000000, max: 11000000, mid: 7500000, years: 2 };
    return { min: 1800000, max: 3500000, mid: 2600000, years: 2 };
  }

  function getAgentNegotiationBonus(agentArchId) {
    if (agentArchId === "boutique") return 0.18;
    if (agentArchId === "mega") return 0.12;
    return 0;
  }

  function calcContractOffer(ovr, agentArchId, gmRel, baseOverride) {
    var tier = getSalaryTierBase(ovr);
    var base = Number(baseOverride) > 0 ? Number(baseOverride) : tier.mid;
    var bonus = getAgentNegotiationBonus(agentArchId);
    var gmMod = 0;
    if (typeof gmRel === "number") {
      if (gmRel >= 80) gmMod = 0.05;
      else if (gmRel <= 24) gmMod = -0.08;
    }
    var raw = Math.round(base * (1 + bonus) * (1 + gmMod));
    var salaryAnnual = Math.min(MAX_SALARY, Math.max(1800000, raw));
    return {
      salaryAnnual: salaryAnnual,
      yearsLeft: tier.years,
      gameStipend: calcGameStipend(salaryAnnual)
    };
  }

  // Inversiones de veterano (salidas para career.funds altos)
  function runVeteranInvestment(id, opts) {
    var c = CD.state.career;
    if (!c) return { ok: false, error: "Sin carrera activa." };
    if (id === "summer_camp") {
      var cost = 12000;
      if ((c.funds || 0) < cost) return { ok: false, error: "Requiere $" + cost.toLocaleString("en-US") };
      var myP = CD.getMyPlayer && CD.getMyPlayer();
      if (!myP || !myP.attr) return { ok: false, error: "Jugador no encontrado." };
      var chosen = (opts && Array.isArray(opts.attrs) && opts.attrs.length) ? opts.attrs.slice(0, 2) : ["three", "iq"];
      c.funds -= cost;
      var boosted = [];
      var nextAttr = Object.assign({}, myP.attr);
      for (var i = 0; i < chosen.length; i++) {
        var ak = chosen[i];
        if (typeof nextAttr[ak] === "number" && nextAttr[ak] < 96) {
          nextAttr[ak] = Math.min(99, nextAttr[ak] + 1);
          boosted.push(ak);
        }
      }
      var newOvr = (CD.engine && CD.engine.ratings && CD.engine.ratings.calcOvr)
        ? CD.engine.ratings.calcOvr({ pos: myP.pos, attr: nextAttr, badges: myP.badges })
        : myP.ovr;
      if (CD.market && CD.market.contracts && CD.market.contracts.updatePlayerRecord) {
        CD.market.contracts.updatePlayerRecord(myP.id, { attr: nextAttr, ovr: newOvr });
      }
      c.ovr = newOvr;
      if (CD.career && CD.career.training) {
        var tr = CD.career.training.ensureTraining();
        tr.badgeXp._summerBonus = (tr.badgeXp._summerBonus || 0) + 80;
      }
      if (CD.career && CD.career.journal) {
        CD.career.journal.add({ category: "Entrenamiento", title: "Campamento de Verano Élite", detail: "+1 en [" + boosted.join(", ") + "] y +80 XP insignia (-$12,000)." });
      }
      return { ok: true, boosted: boosted, ovr: newOvr };
    }
    if (id === "foundation") {
      var fCost = 18000;
      if ((c.funds || 0) < fCost) return { ok: false, error: "Requiere $" + fCost.toLocaleString("en-US") };
      c.funds -= fCost;
      c.followers = (c.followers || 0) + 15000;
      if (CD.career && CD.career.relations) {
        CD.career.relations.adjust("fans", 10, "Fundación Comunitaria", { log: false });
        CD.career.relations.adjust("media", 8, "Fundación Comunitaria", { log: false });
      }
      if (CD.career && CD.career.journal) {
        CD.career.journal.add({ category: "Hitos", title: "Fundación Comunitaria", detail: "+10 Afición, +8 Medios, +15,000 seguidores (-$18,000)." });
      }
      return { ok: true, followersGain: 15000 };
    }
    return { ok: false, error: "Inversión desconocida." };
  }

  // --- Generación determinista de jugadores ficticios ---
  function buildGeneratedAttr(ovr, pos) {
    var b = clamp(ovr - 2, 48, 86);
    var big = pos === "C" || pos === "PF";
    return {
      closeShot: clamp(b + (big ? 5 : 0), 25, 99),
      layup: clamp(b + (big ? 1 : 4), 25, 99),
      dunk: clamp(b + 2, 25, 99),
      post: clamp(b + (big ? 6 : -7), 25, 99),
      mid: clamp(b, 25, 99),
      three: clamp(b + (big ? -6 : 4), 25, 99),
      ft: clamp(b + (big ? -4 : 3), 25, 99),
      handle: clamp(b + (big ? -10 : 5), 25, 99),
      pass: clamp(b + (pos === "PG" ? 7 : (big ? -5 : 1)), 25, 99),
      offBall: clamp(b, 25, 99),
      offReb: clamp(b + (big ? 6 : -9), 25, 99),
      defReb: clamp(b + (big ? 8 : -3), 25, 99),
      perimeterD: clamp(b + (big ? -5 : 3), 25, 99),
      interiorD: clamp(b + (big ? 7 : -6), 25, 99),
      steal: clamp(b + (big ? -6 : 2), 25, 99),
      block: clamp(b + (big ? 8 : -9), 25, 99),
      speed: clamp(b + (big ? -7 : 4), 25, 99),
      strength: clamp(b + (big ? 6 : -3), 25, 99),
      vertical: clamp(b + 2, 25, 99),
      stamina: clamp(b + 3, 55, 96),
      durability: CD.rng.int(72, 92),
      clutch: clamp(b - 1, 25, 99),
      iq: clamp(b + CD.rng.int(-3, 4), 45, 95)
    };
  }

  function makeFictionalPlayer(id, teamId, pos, ovr, age, pot, yearLabel) {
    var tier = getSalaryTierBase(ovr);
    var salAnnual = Math.round(tier.min + CD.rng.next() * (tier.max - tier.min));
    var salM = Math.round((salAnnual / 1000000) * 10) / 10;
    var sals = {};
    sals[yearLabel || "2026-27"] = salM;
    var name = CD.rng.pick(FIRST_NAMES) + " " + CD.rng.pick(LAST_NAMES);
    return {
      id: id,
      name: name,
      teamId: teamId,
      pos: pos,
      pos2: null,
      age: age,
      yearsPro: Math.max(0, age - 19),
      heightCm: pos === "C" ? CD.rng.int(208, 217) : (pos === "PF" ? CD.rng.int(201, 209) : (pos === "SF" ? CD.rng.int(195, 203) : CD.rng.int(184, 197))),
      weightKg: pos === "C" ? CD.rng.int(108, 122) : CD.rng.int(82, 105),
      number: CD.rng.int(0, 55),
      ovr: ovr,
      potential: Math.max(ovr, pot),
      archetype: CD.rng.pick(ARCH_LIST),
      attr: buildGeneratedAttr(ovr, pos),
      tendencies: { drive: CD.rng.int(20, 45), three: CD.rng.int(20, 45), mid: CD.rng.int(15, 30), post: CD.rng.int(10, 25), pass: CD.rng.int(15, 35), foul: CD.rng.int(22, 36), gamble: CD.rng.int(20, 36) },
      badges: ovr >= 80 ? [{ id: pos === "PG" ? "dimer" : (pos === "C" ? "rim_protector" : "sharpshooter"), tier: ovr >= 84 ? 2 : 1 }] : [],
      contract: {
        salaries: sals,
        salaryAnnual: salAnnual,
        yearsLeft: tier.years,
        option: null,
        guaranteed: true,
        birdYears: 1,
        noTrade: false,
        tradeEligibleFrom: "2026-12-15"
      },
      verified: false
    };
  }

  function ensureExpansionRosters(leagueSize, targetCustomList) {
    if (Number(leagueSize) !== 12) return 0;
    var list = targetCustomList || (CD.state.overrides && CD.state.overrides.customPlayers);
    if (!Array.isArray(list)) {
      if (!CD.state.overrides) CD.state.overrides = { players: {}, customPlayers: [] };
      list = CD.state.overrides.customPlayers;
    }
    var existingByTeam = {};
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      if (p && p.teamId) existingByTeam[p.teamId] = (existingByTeam[p.teamId] || 0) + 1;
    }
    var added = 0;
    for (var t = 0; t < EXPANSION_TEAMS.length; t++) {
      var tm = EXPANSION_TEAMS[t];
      if ((existingByTeam[tm.id] || 0) >= 12) continue;
      for (var slot = 0; slot < 12; slot++) {
        var pos = POS_ORDER[slot % 5];
        var ovr = slot < 3 ? CD.rng.int(78, 86) : (slot < 8 ? CD.rng.int(70, 77) : CD.rng.int(64, 70));
        var age = CD.rng.int(19, 34);
        var pot = Math.min(94, ovr + (age <= 24 ? CD.rng.int(4, 12) : CD.rng.int(0, 3)));
        list.push(makeFictionalPlayer("exp_" + tm.id + "_" + (slot + 1), tm.id, pos, ovr, age, pot, "2026-27"));
        added++;
      }
    }
    return added;
  }

  // --- Calendario exacto de 12 equipos: 492 partidos, 41 H / 41 A, 0 doble-partido el mismo día ---
  function buildConfRounds6(ids) {
    // Método círculo para N=6 -> 5 rondas de 3 partidos
    var arr = ids.slice();
    var rounds = [];
    for (var r = 0; r < 5; r++) {
      var games = [];
      for (var i = 0; i < 3; i++) {
        games.push([arr[i], arr[5 - i]]);
      }
      rounds.push(games);
      // Rotar todos excepto arr[0]
      var last = arr.pop();
      arr.splice(1, 0, last);
    }
    return rounds;
  }

  function generateSchedule12(teams, startYear) {
    var east = teams.filter(function (t) { return t.conference === "East"; }).map(function (t) { return t.id; });
    var west = teams.filter(function (t) { return t.conference === "West"; }).map(function (t) { return t.id; });
    var rounds = []; // cada entrada: array de 6 juegos { homeId, awayId }
    var r, i, j, rep;

    // 1. Intra-conferencia: 8 repeticiones de 5 rondas = 40 rondas (4 H / 4 A vs cada rival)
    var eastBase = buildConfRounds6(east);
    var westBase = buildConfRounds6(west);
    for (rep = 0; rep < 8; rep++) {
      var flip = rep % 2 === 1;
      for (r = 0; r < 5; r++) {
        var rg = [];
        for (i = 0; i < 3; i++) {
          var eg = eastBase[r][i];
          var wg = westBase[r][i];
          rg.push({ homeId: flip ? eg[1] : eg[0], awayId: flip ? eg[0] : eg[1] });
          rg.push({ homeId: flip ? wg[1] : wg[0], awayId: flip ? wg[0] : wg[1] });
        }
        rounds.push(rg);
      }
    }

    // 2. Inter-conferencia: 6 shifts x 6 repeticiones = 36 rondas (3 H / 3 A cada par)
    for (rep = 0; rep < 6; rep++) {
      var cFlip = rep % 2 === 1;
      for (var shift = 0; shift < 6; shift++) {
        var cg = [];
        for (i = 0; i < 6; i++) {
          j = (i + shift) % 6;
          cg.push({ homeId: cFlip ? west[j] : east[i], awayId: cFlip ? east[i] : west[j] });
        }
        rounds.push(cg);
      }
    }

    // 3. 7.º partido inter-conferencia (6 rondas finales): simetría exacta (i+j)%2 === 0 -> Este local
    for (var s7 = 0; s7 < 6; s7++) {
      var fg = [];
      for (i = 0; i < 6; i++) {
        j = (i + s7) % 6;
        var eastHome = ((i + j) % 2 === 0);
        fg.push({ homeId: eastHome ? east[i] : west[j], awayId: eastHome ? west[j] : east[i] });
      }
      rounds.push(fg);
    }

    // Barajar el orden de las 82 rondas (mantiene 1 partido exacto por equipo por día!)
    for (i = rounds.length - 1; i > 0; i--) {
      var k = Math.floor(CD.rng.next() * (i + 1));
      var tmp = rounds[i]; rounds[i] = rounds[k]; rounds[k] = tmp;
    }

    var startDate = (startYear || 2026) + "-10-20";
    var schedule = [];
    var gid = 1;
    for (r = 0; r < rounds.length; r++) {
      var dayIdx = Math.floor((r * REGULAR_DAYS) / rounds.length);
      var dateStr = addDays(startDate, dayIdx);
      for (var g = 0; g < rounds[r].length; g++) {
        var gm = rounds[r][g];
        schedule.push({
          id: "g_" + (gid++),
          date: dateStr,
          dayIndex: dayIdx,
          homeId: gm.homeId,
          awayId: gm.awayId,
          played: false,
          homeScore: 0,
          awayScore: 0,
          ot: 0
        });
      }
    }
    return schedule;
  }

  function generateSchedule4(teams, startYear) {
    // 4 equipos: 3 rivales -> 27/28 juegos para 82 exactos (41H/41A) en 174 días
    var ids = teams.map(function (t) { return t.id; });
    var rounds = [];
    // Circle method N=4 -> 3 rounds of 2 games
    var arr = ids.slice();
    var base = [];
    for (var r = 0; r < 3; r++) {
      base.push([[arr[0], arr[3]], [arr[1], arr[2]]]);
      var last = arr.pop(); arr.splice(1, 0, last);
    }
    for (var rep = 0; rep < 27; rep++) {
      var fl = rep % 2 === 1;
      for (var rr = 0; rr < 3; rr++) {
        rounds.push(base[rr].map(function (pair) { return { homeId: fl ? pair[1] : pair[0], awayId: fl ? pair[0] : pair[1] }; }));
      }
    }
    // 81 rondas + 1 ronda extra con localía invertida = 82 exactas
    rounds.push(base[0].map(function (pair) { return { homeId: pair[1], awayId: pair[0] }; }));
    var startDate = (startYear || 2026) + "-10-20";
    var schedule = [];
    var gid = 1;
    for (var idx = 0; idx < rounds.length; idx++) {
      var dIdx = Math.floor((idx * REGULAR_DAYS) / rounds.length);
      var dStr = addDays(startDate, dIdx);
      for (var g = 0; g < rounds[idx].length; g++) {
        schedule.push({ id: "g_" + (gid++), date: dStr, dayIndex: dIdx, homeId: rounds[idx][g].homeId, awayId: rounds[idx][g].awayId, played: false, homeScore: 0, awayScore: 0, ot: 0 });
      }
    }
    return schedule;
  }

  // --- Progresión / Declive anual (anti-inflación 99 OVR) ---
  function calcAnnualDelta(age, ovr, potential, compression, noiseVal) {
    var base = age <= 21 ? 2 : (age <= 24 ? 1 : (age <= 30 ? 0 : (age <= 33 ? -1 : (age <= 36 ? -2 : -3))));
    var bonus = age <= 24 ? Math.round(Math.max(0, potential - ovr) * 0.20) : 0;
    var comp = (compression && ovr >= 85) ? -1 : 0;
    var noise = typeof noiseVal === "number" ? noiseVal : CD.rng.int(-1, 1);
    return clamp(base + bonus + comp + noise, -4, 5);
  }

  function runAnnualProgression(players, opts) {
    var options = opts || {};
    var userPid = options.userPlayerId || (CD.state.career && CD.state.career.playerId);
    var active = players.filter(function (p) { return p && p.teamId && p.teamId !== "FA"; });
    var eliteCount = active.filter(function (p) { return (p.ovr || 0) >= 90; }).length;
    var compression = active.length > 0 && (eliteCount / active.length) > 0.10;
    var updated = 0;

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (!p) continue;
      p.age = (Number(p.age) || 24) + 1;
      p.yearsPro = (Number(p.yearsPro) || 0) + 1;

      if (p.id === userPid) {
        // MyPlayer: no pisa subidas de XP/entrenamiento; solo declive físico suave en >= 31
        if (p.age >= 31 && p.attr) {
          ["speed", "vertical", "stamina"].forEach(function (k) {
            if (typeof p.attr[k] === "number" && CD.rng.chance(0.5)) {
              p.attr[k] = clamp(p.attr[k] - 1, 25, 99);
            }
          });
        }
        updated++;
        continue;
      }

      var noise = options.zeroNoise ? 0 : CD.rng.int(-1, 1);
      var delta = calcAnnualDelta(p.age - 1, Number(p.ovr) || 70, Number(p.potential) || 75, compression, noise);
      if (p.attr && delta !== 0) {
        var keys = Object.keys(p.attr);
        for (var k = 0; k < keys.length; k++) {
          var ak = keys[k];
          if (ak === "durability") continue;
          p.attr[ak] = clamp(p.attr[ak] + delta, 25, 99);
        }
      }
      var newOvr = clamp((Number(p.ovr) || 70) + delta, 50, 99);
      p.ovr = newOvr;
      updated++;
    }
    return { updated: updated, compressionApplied: compression, eliteRatio: active.length ? (eliteCount / active.length) : 0 };
  }

  // --- Retiros, Salón de la Fama y Camisetas Retiradas ---
  function calcHofScore(acc) {
    var a = acc || {};
    return (a.championships || 0) * 25 + (a.mvps || 0) * 35 + (a.allStarSeasons || 0) * 8 + Math.floor((a.careerPts || 0) / 1000);
  }

  function getRetirementProb(age, ovr) {
    var base = 0;
    if (age >= 40) base = 1.0;
    else if (age === 39) base = 0.82;
    else if (age === 38) base = 0.62;
    else if (age === 37) base = 0.40;
    else if (age === 36) base = 0.22;
    else if (age === 35) base = 0.10;
    else if (age >= 33 && ovr < 56) base = 0.15;
    else return 0;
    if (ovr >= 85) base -= 0.10;
    if (ovr < 68) base += 0.15;
    return clamp(base, 0, 1);
  }

  function runRetirementsAndHof(players, seasonNumber, career, leagueTeamIds) {
    var retired = [];
    var inducted = [];
    var userPid = career && career.playerId;
    if (career) {
      if (!Array.isArray(career.hallOfFame)) career.hallOfFame = [];
      if (!career.teamRetiredJerseys || typeof career.teamRetiredJerseys !== "object") career.teamRetiredJerseys = {};
    }

    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      if (!p || !p.teamId || p.teamId === "FA") continue;
      if (leagueTeamIds && leagueTeamIds.indexOf(p.teamId) < 0) continue;
      if (p.id === userPid) {
        if (p.age >= 38 && career) career.retirementPrompt = true;
        continue;
      }
      var prob = getRetirementProb(p.age || 25, p.ovr || 70);
      if (prob > 0 && CD.rng.chance(prob)) {
        var oldTeam = p.teamId;
        p.teamId = "FA";
        retired.push({ id: p.id, name: p.name, age: p.age, ovr: p.ovr, teamId: oldTeam });
        var estPts = Math.max(2000, Math.round((p.yearsPro || 12) * Math.max(5, (p.ovr || 72) - 58) * 75));
        var hofScore = calcHofScore({
          championships: p.ovr >= 88 ? 1 : 0,
          mvps: p.ovr >= 92 ? 1 : 0,
          allStarSeasons: p.ovr >= 85 ? Math.min(8, Math.floor((p.yearsPro || 8) / 2)) : 0,
          careerPts: estPts
        });
        if (career && hofScore >= 100) {
          career.hallOfFame.push({ playerId: p.id, name: p.name, teamId: oldTeam, year: 2026 + (seasonNumber || 1), score: hofScore });
          inducted.push(p.name);
        }
        if (career && ((p.yearsPro || 0) >= 3 && (p.ovr >= 86 || hofScore >= 50))) {
          if (!career.teamRetiredJerseys[oldTeam]) career.teamRetiredJerseys[oldTeam] = [];
          career.teamRetiredJerseys[oldTeam].push({ name: p.name, number: p.number || 0, year: 2026 + (seasonNumber || 1) });
        }
      }
    }
    return { retired: retired, inducted: inducted };
  }

  // --- Draft de novatos (2 * numTeams) + reposición hasta 12 ---
  function runOffseasonDraft(leagueTeams, seasonNumber, standings, playersList) {
    var numTeams = leagueTeams.length;
    var totalPicks = numTeams * 2;
    var year = 2026 + (seasonNumber || 1);
    var yearLbl = year + "-" + ((year + 1) % 100 < 10 ? "0" : "") + ((year + 1) % 100);

    var order = leagueTeams.map(function (t) {
      var st = standings && standings[t.id];
      return { id: t.id, pct: st && st.gp > 0 ? st.w / st.gp : CD.rng.next() };
    }).sort(function (a, b) { return a.pct - b.pct; }).map(function (x) { return x.id; });

    var drafted = [];
    for (var round = 1; round <= 2; round++) {
      for (var slot = 0; slot < order.length; slot++) {
        var tid = order[slot];
        var pickNum = (round - 1) * numTeams + slot + 1;
        var ovr, pot;
        if (round === 1 && slot < 4) {
          ovr = CD.rng.chance(0.12) ? CD.rng.int(78, 80) : CD.rng.int(70, 77);
          pot = CD.rng.int(82, 94);
        } else if (round === 1) {
          ovr = CD.rng.int(65, 72);
          pot = CD.rng.int(76, 87);
        } else {
          ovr = CD.rng.int(58, 66);
          pot = CD.rng.int(68, 80);
        }
        var rook = makeFictionalPlayer("rk_" + year + "_" + pickNum + "_" + tid, tid, POS_ORDER[pickNum % 5], ovr, CD.rng.int(19, 22), pot, yearLbl);
        rook.yearsPro = 0;
        playersList.push(rook);
        drafted.push({ pick: pickNum, round: round, teamId: tid, playerId: rook.id, name: rook.name, pos: rook.pos, ovr: rook.ovr, potential: rook.potential });
      }
    }

    // Reposición hasta 12 jugadores por equipo (nunca bajar de 12 en Offseason)
    var counts = {};
    var i;
    for (i = 0; i < playersList.length; i++) {
      var pl = playersList[i];
      if (pl && pl.teamId && pl.teamId !== "FA") counts[pl.teamId] = (counts[pl.teamId] || 0) + 1;
    }
    var refilled = 0;
    for (i = 0; i < leagueTeams.length; i++) {
      var tmId = leagueTeams[i].id;
      while ((counts[tmId] || 0) < 12) {
        var fa = makeFictionalPlayer("fa_fill_" + year + "_" + tmId + "_" + (counts[tmId] + 1), tmId, POS_ORDER[counts[tmId] % 5], CD.rng.int(60, 68), CD.rng.int(22, 29), CD.rng.int(65, 74), yearLbl);
        playersList.push(fa);
        counts[tmId] = (counts[tmId] || 0) + 1;
        refilled++;
      }
    }
    return { year: year, count: drafted.length, drafted: drafted, refilled: refilled };
  }

  // --- Trade Deadline IA (~día 113 de 174) ---
  function runTradeDeadline(leagueTeams, season, playersList, userPid) {
    if (!season || season.tradeDeadlineDone) return { done: 0, trades: [] };
    season.tradeDeadlineDone = true;
    var tradesTarget = CD.rng.int(2, 5);
    var trades = [];
    var pool = playersList || CD.getAllPlayers();
    var teamIds = leagueTeams.map(function (t) { return t.id; });

    for (var attempt = 0; attempt < 25 && trades.length < tradesTarget; attempt++) {
      var tA = CD.rng.pick(teamIds);
      var tB = CD.rng.pick(teamIds);
      if (!tA || !tB || tA === tB) continue;
      var rA = pool.filter(function (p) { return p.teamId === tA && p.id !== userPid && p.ovr >= 68 && p.ovr <= 84; });
      var rB = pool.filter(function (p) { return p.teamId === tB && p.id !== userPid && p.ovr >= 68 && p.ovr <= 84; });
      if (rA.length <= MIN_ROSTER || rB.length <= MIN_ROSTER) continue;
      var pA = CD.rng.pick(rA);
      var pB = CD.rng.pick(rB);
      var sA = (pA.contract && pA.contract.salaryAnnual) || getSalaryTierBase(pA.ovr).mid;
      var sB = (pB.contract && pB.contract.salaryAnnual) || getSalaryTierBase(pB.ovr).mid;
      if (Math.abs(sA - sB) <= Math.max(sA, sB) * 0.25 + 5000000) {
        pA.teamId = tB;
        pB.teamId = tA;
        if (!playersList && CD.market && CD.market.contracts && CD.market.contracts.updatePlayerRecord) {
          CD.market.contracts.updatePlayerRecord(pA.id, { teamId: tB });
          CD.market.contracts.updatePlayerRecord(pB.id, { teamId: tA });
        }
        trades.push({ teamA: tA, outA: pA.name, teamB: tB, outB: pB.name });
      }
    }
    if (season.recentNews && trades.length) {
      season.recentNews.unshift({ date: season.date, text: "Trade Deadline: " + trades.length + " traspaso(s) cerrados en la liga." });
    }
    if (CD.state && CD.state.career && CD.career && CD.career.tactics && trades.length) {
      for (var ti = 0; ti < Math.min(3, trades.length); ti++) {
        CD.career.tactics.pushLeagueFeed(CD.state.career, {
          date: season.date,
          tag: "Traspaso",
          text: trades[ti].teamA + " (" + trades[ti].outA + ") ↔ " + trades[ti].teamB + " (" + trades[ti].outB + ")."
        });
      }
    }
    return { done: trades.length, trades: trades };
  }

  // --- Historial compacto y poda de localStorage ---
  function archiveSeasonAndPrune(season, career) {
    if (!season || !career) return null;
    if (!Array.isArray(career.leagueHistory)) career.leagueHistory = [];
    var uSt = season.standings && season.standings[career.teamId];
    var uLine = season.playerStats && season.playerStats[career.playerId];
    var uPg = (uLine && CD.engine && CD.engine.stats) ? CD.engine.stats.perGame(uLine) : null;
    var summary = {
      season: season.label,
      championTeamId: season.champion || null,
      runnerUpTeamId: season.runnerUp || null,
      finalsScore: (season.playoffs && season.playoffs.finals) ? (season.playoffs.finals.highWins + "-" + season.playoffs.finals.lowWins) : "-",
      finalsMvpId: (season.awards && season.awards.finalsMvp && season.awards.finalsMvp.playerId) || null,
      finalsMvpName: (season.awards && season.awards.finalsMvp && season.awards.finalsMvp.name) || "-",
      mvpId: (season.awards && season.awards.mvp && season.awards.mvp.playerId) || null,
      mvpName: (season.awards && season.awards.mvp && season.awards.mvp.name) || "-",
      royId: (season.awards && season.awards.roy && season.awards.roy.playerId) || null,
      royName: (season.awards && season.awards.roy && season.awards.roy.name) || "-",
      dpoyId: (season.awards && season.awards.dpoy && season.awards.dpoy.playerId) || null,
      dpoyName: (season.awards && season.awards.dpoy && season.awards.dpoy.name) || "-",
      userTeamId: career.teamId,
      userRecord: uSt ? (uSt.w + "-" + uSt.l) : ((career.wins || 0) + "-" + (career.losses || 0)),
      userOvr: career.ovr || 75,
      allStarMvpName: (season.allStarSummary && season.allStarSummary.mvp && season.allStarSummary.mvp.name) || "-",
      allLeague1: (season.awards && season.awards.allLeague && season.awards.allLeague[0]) ? season.awards.allLeague[0].map(function (p) { return p.name; }) : [],
      allLeague2: (season.awards && season.awards.allLeague && season.awards.allLeague[1]) ? season.awards.allLeague[1].map(function (p) { return p.name; }) : [],
      cupChampionId: (season.midSeasonCup && season.midSeasonCup.championId) || null,
      cupMvpName: (season.midSeasonCup && season.midSeasonCup.mvp && season.midSeasonCup.mvp.name) || "-",
      userAge: (CD.getMyPlayer && CD.getMyPlayer() && CD.getMyPlayer().age) || 20,
      userStatsAvg: uPg ? {
        gp: uPg.gp, pts: Number(uPg.ppg.toFixed(1)), reb: Number(uPg.rpg.toFixed(1)),
        ast: Number(uPg.apg.toFixed(1)), stl: Number(uPg.spg.toFixed(1)), blk: Number(uPg.bpg.toFixed(1)),
        fgPct: Number(uPg.fgPct.toFixed(1)), threePct: Number(uPg.tpPct.toFixed(1)), ftPct: Number(uPg.ftPct.toFixed(1))
      } : null
    };
    career.leagueHistory.unshift(summary);
    if (career.leagueHistory.length > 30) career.leagueHistory.pop();

    // Poda de pendingConsequences resueltas antiguas y journal
    if (Array.isArray(career.pendingConsequences)) {
      career.pendingConsequences = career.pendingConsequences.filter(function (pc) { return pc && !pc.resolved; });
    }
    if (CD.career && CD.career.journal && typeof CD.career.journal.prune === "function") {
      CD.career.journal.prune();
    }
    if (CD.career && CD.career.rivalries && typeof CD.career.rivalries.applyOffseasonCooldown === "function") {
      CD.career.rivalries.applyOffseasonCooldown((season.number || 1) + 1);
    }
    if (CD.career && CD.career.tactics && typeof CD.career.tactics.resetLineupChemistryForNewSeason === "function") {
      CD.career.tactics.resetLineupChemistryForNewSeason(career);
    }
    career.seriesAdjustment = null;
    return summary;
  }

  return {
    TEAM_SALARY_CAP: TEAM_SALARY_CAP,
    MAX_SALARY: MAX_SALARY,
    MIN_ROSTER: MIN_ROSTER,
    MAX_ROSTER: MAX_ROSTER,
    EXPANSION_TEAMS: EXPANSION_TEAMS,
    getBaseTeamById: getBaseTeamById,
    getLeagueTeams: getLeagueTeams,
    calcGameStipend: calcGameStipend,
    getSalaryTierBase: getSalaryTierBase,
    calcContractOffer: calcContractOffer,
    runVeteranInvestment: runVeteranInvestment,
    ensureExpansionRosters: ensureExpansionRosters,
    generateSchedule12: generateSchedule12,
    generateSchedule4: generateSchedule4,
    calcAnnualDelta: calcAnnualDelta,
    runAnnualProgression: runAnnualProgression,
    calcHofScore: calcHofScore,
    getRetirementProb: getRetirementProb,
    runRetirementsAndHof: runRetirementsAndHof,
    runOffseasonDraft: runOffseasonDraft,
    runTradeDeadline: runTradeDeadline,
    archiveSeasonAndPrune: archiveSeasonAndPrune
  };
})();
