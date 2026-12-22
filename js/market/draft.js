window.CD = window.CD || {};
CD.market = CD.market || {};

// Fase 6: Generación de clases de Draft ficticias, orden de lotería,
// ejecución de 2 rondas (60 selecciones) y progresión/retiros entre temporadas.
CD.market.draft = (function () {
  var FIRST_NAMES = [
    "Mateo", "Lucas", "Gabriel", "Adrián", "Diego", "Jalen", "Marcus", "Isaiah",
    "Caleb", "Tariq", "Luka", "Nikola", "Tomás", "Marco", "Kofi", "Devon",
    "Rylan", "Noah", "Julian", "Malik", "Henrik", "Rafael", "Dante", "Xavier",
    "Owen", "Kieran", "Soren", "Kenji", "Aarón", "Samuel"
  ];
  var LAST_NAMES = [
    "Valdés", "Mendoza", "Brooks", "Cole", "Navarro", "Horvat", "Mensah", "Lind",
    "Silva", "Morales", "Keller", "Reyes", "Harper", "Foster", "Nowak", "Reid",
    "Vargas", "Sato", "Diallo", "Costa", "Mercer", "Ortega", "Vega", "Grant",
    "Benítez", "Paredes", "Serrano", "Hayes", "Bennett", "Tavares"
  ];
  var POSITIONS = ["PG", "SG", "SF", "PF", "C"];
  var ARCHETYPES = ["Creador de juego", "Anotador puro", "Finalizador explosivo", "Dos vías", "Fuerza interior"];

  function buildAttr(ovr, pos) {
    var b = Math.max(50, Math.min(82, ovr - 3));
    var big = pos === "C" || pos === "PF";
    return {
      closeShot: b + (big ? 5 : 0),
      layup: b + (big ? 1 : 4),
      dunk: b + 2,
      post: b + (big ? 6 : -8),
      mid: b,
      three: b + (big ? -6 : 4),
      ft: b + (big ? -4 : 3),
      handle: b + (big ? -10 : 5),
      pass: b + (pos === "PG" ? 7 : (big ? -6 : 1)),
      offBall: b,
      offReb: b + (big ? 5 : -10),
      defReb: b + (big ? 8 : -4),
      perimeterD: b + (big ? -6 : 3),
      interiorD: b + (big ? 7 : -6),
      steal: b + (big ? -6 : 2),
      block: b + (big ? 8 : -10),
      speed: b + (big ? -8 : 4),
      strength: b + (big ? 6 : -4),
      vertical: b + 2,
      stamina: 78,
      durability: CD.rng.int(72, 92),
      clutch: b - 2,
      iq: CD.rng.int(64, 80)
    };
  }

  function generateDraftClass(year) {
    var C = CD.market.contracts;
    var m = C.ensureMarket();
    var yr = year || 2027;
    if (m.draftClass && m.draftClass.year === yr && Array.isArray(m.draftClass.prospects) && m.draftClass.prospects.length) {
      return m.draftClass;
    }
    var prospects = [];
    var usedNames = {};
    // Pack 6: integrar customDraftClass si el usuario importó una clase de Draft válida
    var customList = (CD.state && Array.isArray(CD.state.customDraftClass)) ? CD.state.customDraftClass : [];
    for (var ci = 0; ci < customList.length && ci < 60; ci++) {
      var cp = customList[ci];
      prospects.push(Object.assign({}, cp, {
        id: cp.id || ("dr_c_" + yr + "_" + (ci + 1)),
        rank: ci + 1,
        verified: false
      }));
      usedNames[cp.name] = true;
    }
    for (var i = prospects.length; i < 60; i++) {
      var name = "";
      for (var t = 0; t < 10; t++) {
        var cand = CD.rng.pick(FIRST_NAMES) + " " + CD.rng.pick(LAST_NAMES);
        if (!usedNames[cand]) { name = cand; usedNames[cand] = true; break; }
      }
      if (!name) name = "Prospecto " + yr + "-" + (i + 1);
      var pos = POSITIONS[i % 5];
      var rankBias = Math.max(0, 1 - i / 55);
      var ovr = Math.round(64 + rankBias * 14 + CD.rng.range(-2, 3));
      if (ovr > 81) ovr = 81;
      if (ovr < 62) ovr = 62;
      var pot = Math.min(95, Math.max(ovr + 3, ovr + Math.round(CD.rng.range(4, 15) * (0.6 + rankBias * 0.6))));
      var h = pos === "C" ? CD.rng.int(208, 218) : (pos === "PF" ? CD.rng.int(201, 210) : (pos === "SF" ? CD.rng.int(196, 204) : CD.rng.int(184, 198)));
      prospects.push({
        id: "dr_" + yr + "_" + (i + 1),
        name: name,
        pos: pos,
        age: CD.rng.int(19, 22),
        heightCm: h,
        weightKg: pos === "C" ? CD.rng.int(108, 122) : CD.rng.int(82, 106),
        ovr: ovr,
        potential: pot,
        archetype: CD.rng.pick(ARCHETYPES),
        rank: i + 1,
        attr: buildAttr(ovr, pos),
        verified: false
      });
    }
    prospects.sort(function (a, b) { return (b.ovr * 0.5 + b.potential * 0.5) - (a.ovr * 0.5 + a.potential * 0.5); });
    for (var r = 0; r < prospects.length; r++) prospects[r].rank = r + 1;
    m.draftClass = { year: yr, prospects: prospects };
    return m.draftClass;
  }

  function computeOrder() {
    var teams = (CD.data && CD.data.teams) || [];
    var s = CD.state.season;
    var rows = [];
    for (var i = 0; i < teams.length; i++) {
      var tid = teams[i].id;
      var st = (s && s.standings && s.standings[tid]) || null;
      rows.push({ teamId: tid, pct: (st && st.gp > 0) ? (st.w / st.gp) : (0.35 + CD.rng.next() * 0.3) });
    }
    rows.sort(function (a, b) { return a.pct - b.pct; }); // peores primero

    // Lotería simplificada ponderada para el Top 4 entre los 14 peores
    var lotteryPool = rows.slice(0, Math.min(14, rows.length));
    var weights = [14, 14, 14, 12, 10, 9, 7, 6, 4, 3, 2, 1, 1, 1];
    var top4 = [];
    var used = {};
    for (var pick = 0; pick < Math.min(4, lotteryPool.length); pick++) {
      var totalW = 0;
      for (var w = 0; w < lotteryPool.length; w++) {
        if (!used[lotteryPool[w].teamId]) totalW += weights[w] || 1;
      }
      var roll = CD.rng.next() * totalW;
      var acc = 0;
      var chosen = lotteryPool[0].teamId;
      for (var j = 0; j < lotteryPool.length; j++) {
        if (used[lotteryPool[j].teamId]) continue;
        acc += weights[j] || 1;
        if (roll <= acc) { chosen = lotteryPool[j].teamId; break; }
      }
      used[chosen] = true;
      top4.push(chosen);
    }
    var rest = rows.map(function (r) { return r.teamId; }).filter(function (id) { return !used[id]; });
    return top4.concat(rest);
  }

  function rookieSalary(overallPick) {
    if (overallPick <= 1) return 11.5;
    if (overallPick <= 5) return Math.round((11.5 - (overallPick - 1) * 1.1) * 100) / 100;
    if (overallPick <= 14) return Math.round((6.8 - (overallPick - 5) * 0.35) * 100) / 100;
    if (overallPick <= 30) return Math.round((3.4 - (overallPick - 14) * 0.08) * 100) / 100;
    return 1.8;
  }

  function runDraft(year) {
    var C = CD.market.contracts;
    var m = C.ensureMarket();
    var yr = year || (2027 + Math.max(0, (CD.state.season && CD.state.season.number ? CD.state.season.number - 1 : 0)));
    if (m.draftDoneYears.indexOf(yr) >= 0) {
      return { ok: false, error: "El Draft " + yr + " ya se celebró." };
    }
    var dc = generateDraftClass(yr);
    var order = computeOrder();
    var remaining = dc.prospects.slice();
    var results = [];
    var yr2 = (yr + 1) % 100;
    var seasonLbl = yr + "-" + (yr2 < 10 ? "0" : "") + yr2;
    if (!CD.state.overrides) CD.state.overrides = { players: {}, customPlayers: [] };

    for (var round = 1; round <= 2; round++) {
      for (var slot = 0; slot < order.length && remaining.length > 0; slot++) {
        var origTeam = order[slot];
        var pickId = yr + "-" + round + "-" + origTeam;
        var owner = (m.pickOwners && m.pickOwners[pickId]) || origTeam;
        var overall = (round - 1) * 30 + (slot + 1);
        var prospect = remaining.shift();
        var sal = rookieSalary(overall);
        var sals = {};
        sals[seasonLbl] = sal;

        // Solo añadir al roster si el equipo tiene < 15 jugadores (o reemplaza contrato 10-day)
        var rosterSize = CD.getTeamRoster(owner).length;
        var signedToRoster = rosterSize < C.MAX_ROSTER;
        CD.state.overrides.customPlayers.push({
          id: prospect.id,
          name: prospect.name,
          teamId: signedToRoster ? owner : "FA",
          pos: prospect.pos,
          pos2: null,
          age: prospect.age,
          heightCm: prospect.heightCm,
          weightKg: prospect.weightKg,
          number: null,
          ovr: prospect.ovr,
          potential: prospect.potential,
          archetype: prospect.archetype,
          attr: prospect.attr,
          tendencies: { drive: 45, three: 40, mid: 40, post: 25, pass: 45, foul: 28, gamble: 28 },
          badges: [],
          contract: {
            salaries: sals,
            option: round === 1 ? "team" : null,
            guaranteed: round === 1,
            tenDay: false,
            birdYears: 0,
            noTrade: false,
            tradeEligibleFrom: yr + "-12-15"
          },
          verified: false
        });
        results.push({
          year: yr,
          round: round,
          pick: overall,
          teamId: owner,
          originalTeam: origTeam,
          playerId: prospect.id,
          name: prospect.name,
          pos: prospect.pos,
          ovr: prospect.ovr,
          potential: prospect.potential,
          salary: sal,
          twoWayOrFa: !signedToRoster
        });
      }
    }

    m.draftDoneYears.push(yr);
    m.draftResults = results;
    var top3 = results.slice(0, 3).map(function (r) { return "#" + r.pick + " " + r.name + " (" + r.teamId + ")"; }).join(", ");
    if (CD.state.season && Array.isArray(CD.state.season.recentNews)) {
      CD.state.season.recentNews.unshift({ date: yr + "-06-25", text: "DRAFT " + yr + ": " + top3 });
    }
    if (CD.career && CD.career.journal) {
      CD.career.journal.add({ category: "Hitos", title: "Draft " + yr + " completado", detail: "Top 3: " + top3 + "." });
    }
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, year: yr, count: results.length, results: results };
  }

  // Progresión por edad y retiros suaves al cambiar de temporada (no retira al jugador usuario)
  function applyOffseasonProgression() {
    var C = CD.market.contracts;
    var userPid = CD.state.career && CD.state.career.playerId;
    var all = CD.getAllPlayers();
    var progressed = 0;
    var retired = [];
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (!p || p.id === userPid) continue;
      var age = (Number(p.age) || 25) + 1;
      if (age >= 40 && p.teamId && p.teamId !== "FA" && CD.getTeamRoster(p.teamId).length > C.MIN_ROSTER && CD.rng.chance(0.55)) {
        C.updatePlayerRecord(p.id, { teamId: "FA", age: age });
        retired.push(p.name);
        continue;
      }
      var delta = 0;
      if (age <= 24 && (p.potential || p.ovr) > p.ovr) delta = CD.rng.int(1, 3);
      else if (age >= 32) delta = -CD.rng.int(0, 2);
      var newOvr = Math.max(55, Math.min(99, (Number(p.ovr) || 70) + delta));
      if (newOvr !== p.ovr || age !== p.age) {
        C.updatePlayerRecord(p.id, { age: age, ovr: newOvr });
        progressed++;
      }
    }
    return { progressed: progressed, retired: retired };
  }

  return {
    generateDraftClass: generateDraftClass,
    computeOrder: computeOrder,
    runDraft: runDraft,
    applyOffseasonProgression: applyOffseasonProgression
  };
})();
