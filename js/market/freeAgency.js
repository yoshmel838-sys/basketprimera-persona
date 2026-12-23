window.CD = window.CD || {};
CD.market = CD.market || {};

// Fase 6: Agencia Libre, contratos de 10 días y ofertas para el usuario.
CD.market.freeAgency = (function () {
  // Bolsa inicial de agentes libres ficticios (originales, verified: false)
  var FICTIONAL_FA = [
    { id: "fa_orig_01", name: "Mateo Valdés", pos: "PG", age: 26, h: 190, w: 86, ovr: 75, pot: 78, arch: "Creador de juego", sal: 4.5 },
    { id: "fa_orig_02", name: "Dante Brooks", pos: "SG", age: 28, h: 196, w: 92, ovr: 74, pot: 74, arch: "Anotador puro", sal: 3.8 },
    { id: "fa_orig_03", name: "Carlos Mendoza", pos: "SF", age: 27, h: 201, w: 99, ovr: 73, pot: 75, arch: "Dos vías", sal: 3.2 },
    { id: "fa_orig_04", name: "Andre Coleman", pos: "PF", age: 29, h: 206, w: 108, ovr: 73, pot: 73, arch: "Fuerza interior", sal: 3.4 },
    { id: "fa_orig_05", name: "Luka Horvat", pos: "C", age: 25, h: 213, w: 115, ovr: 72, pot: 78, arch: "Fuerza interior", sal: 2.8 },
    { id: "fa_orig_06", name: "Devon Harper", pos: "PG", age: 24, h: 185, w: 83, ovr: 71, pot: 77, arch: "Creador de juego", sal: 2.2 },
    { id: "fa_orig_07", name: "Kofi Mensah", pos: "PF", age: 24, h: 204, w: 104, ovr: 71, pot: 79, arch: "Finalizador explosivo", sal: 2.2 },
    { id: "fa_orig_08", name: "Tomasz Nowak", pos: "SG", age: 30, h: 198, w: 94, ovr: 72, pot: 72, arch: "Anotador puro", sal: 2.6 },
    { id: "fa_orig_09", name: "Julian Reid", pos: "SF", age: 31, h: 200, w: 98, ovr: 70, pot: 70, arch: "Dos vías", sal: 2.1 },
    { id: "fa_orig_10", name: "Rafael Silva", pos: "C", age: 27, h: 211, w: 112, ovr: 70, pot: 72, arch: "Fuerza interior", sal: 2.1 },
    { id: "fa_orig_11", name: "Malik Foster", pos: "SG", age: 23, h: 193, w: 89, ovr: 69, pot: 78, arch: "Finalizador explosivo", sal: 1.9 },
    { id: "fa_orig_12", name: "Henrik Lind", pos: "PF", age: 26, h: 207, w: 106, ovr: 69, pot: 73, arch: "Dos vías", sal: 1.9 }
  ];

  function buildAttr(ovr) {
    var base = Math.max(50, Math.min(82, ovr - 2));
    return {
      closeShot: base, layup: base, dunk: base - 2, post: base - 6,
      mid: base, three: base - 2, ft: base + 2,
      handle: base - 2, pass: base - 3, offBall: base,
      offReb: base - 8, defReb: base - 3,
      perimeterD: base - 2, interiorD: base - 5, steal: base - 3, block: base - 8,
      speed: base, strength: base - 2, vertical: base - 2, stamina: 80,
      durability: 82, clutch: base - 2, iq: base
    };
  }

  function ensurePool() {
    if (!CD.state.overrides) CD.state.overrides = { players: {}, customPlayers: [] };
    var customs = CD.state.overrides.customPlayers;
    var existing = {};
    for (var i = 0; i < customs.length; i++) existing[customs[i].id] = true;
    var added = 0;
    for (var j = 0; j < FICTIONAL_FA.length; j++) {
      var f = FICTIONAL_FA[j];
      if (existing[f.id]) continue;
      var sals = {};
      sals[CD.market.contracts.getSeasonLabel()] = f.sal;
      customs.push({
        id: f.id,
        name: f.name,
        teamId: "FA",
        pos: f.pos,
        pos2: null,
        age: f.age,
        heightCm: f.h,
        weightKg: f.w,
        number: null,
        ovr: f.ovr,
        potential: f.pot,
        archetype: f.arch,
        attr: buildAttr(f.ovr),
        tendencies: { drive: 45, three: 40, mid: 40, post: 25, pass: 45, foul: 28, gamble: 28 },
        badges: [],
        contract: {
          salaries: sals,
          option: null,
          guaranteed: false,
          tenDay: false,
          birdYears: 0,
          noTrade: false,
          tradeEligibleFrom: "2027-02-12"
        },
        verified: false
      });
      added++;
    }
    return added;
  }

  function listFreeAgents() {
    ensurePool();
    var all = CD.getAllPlayers();
    var fas = [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].teamId === "FA") fas.push(all[i]);
    }
    fas.sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
    return fas;
  }

  function signPlayer(playerId, teamId, contractType) {
    ensurePool();
    var C = CD.market.contracts;
    var p = C.getPlayerById(playerId);
    if (!p || p.teamId !== "FA") return { ok: false, error: "El jugador no está disponible como agente libre." };
    var roster = CD.getTeamRoster(teamId);
    if (roster.length >= C.MAX_ROSTER) {
      return { ok: false, error: teamId + " ya alcanzó el límite de " + C.MAX_ROSTER + " jugadores." };
    }
    var type = contractType === "tenDay" ? "tenDay" : "standard";
    var capSt = C.getTeamCapStatus(teamId);
    var lbl = C.getSeasonLabel();
    var date = C.getCurrentDate();
    var sal = 0;
    var tenDay = false;
    var guaranteed = false;
    var tradeEligible = "2026-12-15";

    if (type === "tenDay") {
      if (!C.canSignTenDay()) {
        return { ok: false, error: "Los contratos de 10 días se habilitan a partir del 5 de enero de 2027." };
      }
      sal = 0.12;
      tenDay = true;
      guaranteed = false;
      tradeEligible = "2027-06-30";
    } else {
      var mktSal = C.getMarketSalary(p);
      // Sobre 2.º apron o sobre el tope: solo permite excepción de mínimo (<= $2.5M)
      if ((capSt.overSecondApron || capSt.overCap) && mktSal > 2.5) {
        sal = 2.5;
      } else if (!capSt.overCap && mktSal > capSt.capSpace) {
        sal = Math.max(2.0, capSt.capSpace);
      } else {
        sal = mktSal;
      }
      guaranteed = date >= "2027-01-10";
      tradeEligible = date < "2026-10-20" ? "2026-12-15" : "2027-02-12";
    }

    var sals = {};
    sals[lbl] = Math.round(sal * 100) / 100;
    C.updatePlayerRecord(playerId, {
      teamId: teamId,
      contract: {
        salaries: sals,
        option: null,
        guaranteed: guaranteed,
        tenDay: tenDay,
        noTrade: false,
        tradeEligibleFrom: tradeEligible
      }
    });

    // Sacar de waivers si seguía allí
    var m = C.ensureMarket();
    m.waivers = m.waivers.filter(function (w) { return w.playerId !== playerId; });

    if (CD.career && CD.career.journal) {
      CD.career.journal.add({
        category: "Hitos",
        title: (tenDay ? "Firma 10 días: " : "Fichaje FA: ") + p.name,
        detail: teamId + " firma a " + p.name + " por $" + sals[lbl].toFixed(2) + "M" + (tenDay ? " (no traspasable)." : ".")
      });
    }
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, salary: sals[lbl], contractType: type };
  }

  function generateUserFaOffers() {
    var C = CD.market.contracts;
    var m = C.ensureMarket();
    var c = CD.state.career;
    var p = CD.getMyPlayer();
    if (!c || !p) return [];

    var teams = (CD.data && CD.data.teams) || [];
    var pool = teams.slice();
    // Barajar determinísticamente
    for (var i = pool.length - 1; i > 0; i--) {
      var k = Math.floor(CD.rng.next() * (i + 1));
      var tmp = pool[i]; pool[i] = pool[k]; pool[k] = tmp;
    }

    var agArch = (c.agent && c.agent.archetypeId) || "local";
    var agMult = agArch === "mega" ? 1.12 : (agArch === "boutique" ? 1.06 : 1.0);
    var fansVal = (CD.career && CD.career.relations) ? CD.career.relations.get("fans") : 45;
    var mkt = C.getMarketSalary(p);

    var offers = [];
    for (var j = 0; j < pool.length && offers.length < 4; j++) {
      var t = pool[j];
      var mult = agMult * (t.strategy === "contend" ? 0.96 : 1.06) * (fansVal >= 75 ? 1.04 : 1.0);
      var annual = Math.round(Math.max(2.0, mkt * mult) * 100) / 100;
      var years = t.strategy === "rebuild" ? 4 : 3;
      offers.push({
        id: "fao_" + t.id + "_" + j,
        teamId: t.id,
        teamName: t.city + " " + t.name,
        strategy: t.strategy,
        years: years,
        annualSalary: annual,
        option: j === 0 ? "player" : (j === 3 ? "team" : null)
      });
    }
    m.freeAgencyOffers = offers;
    return offers;
  }

  function acceptUserFaOffer(offerId) {
    var C = CD.market.contracts;
    var m = C.ensureMarket();
    var c = CD.state.career;
    var p = CD.getMyPlayer();
    if (!c || !p) return { ok: false, error: "Sin carrera activa." };
    var idx = -1;
    for (var i = 0; i < m.freeAgencyOffers.length; i++) {
      if (m.freeAgencyOffers[i].id === offerId) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: "Oferta no encontrada." };
    var off = m.freeAgencyOffers[idx];

    var startYear = 2026 + ((CD.state.season && CD.state.season.number ? CD.state.season.number - 1 : 0));
    var sals = {};
    for (var y = 0; y < off.years; y++) {
      var y1 = startYear + y;
      var y2 = String((y1 + 1) % 100);
      if (y2.length < 2) y2 = "0" + y2;
      sals[y1 + "-" + y2] = Math.round(off.annualSalary * Math.pow(1.05, y) * 100) / 100;
    }

    C.updatePlayerRecord(p.id, {
      teamId: off.teamId,
      contract: {
        salaries: sals,
        option: off.option,
        guaranteed: true,
        tenDay: false,
        noTrade: false,
        tradeEligibleFrom: startYear + "-12-15"
      }
    });
    c.teamId = off.teamId;
    m.freeAgencyOffers = [];
    CD.applyTeamTheme(CD.getTeamById(off.teamId));
    if (CD.career && CD.career.journal) {
      CD.career.journal.add({
        category: "Hitos",
        title: "Firma en Agencia Libre: " + off.teamName,
        detail: off.years + " años · $" + off.annualSalary.toFixed(2) + "M/año" +
          (off.option === "player" ? " · Opción de jugador." : (off.option === "team" ? " · Opción de equipo." : "."))
      });
    }
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, offer: off };
  }

  return {
    ensurePool: ensurePool,
    listFreeAgents: listFreeAgents,
    signPlayer: signPlayer,
    generateUserFaOffers: generateUserFaOffers,
    acceptUserFaOffer: acceptUserFaOffer
  };
})();
