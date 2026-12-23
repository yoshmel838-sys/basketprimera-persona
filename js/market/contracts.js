window.CD = window.CD || {};
CD.market = CD.market || {};

// Fase 6: Contratos, tope salarial 2026-27, luxury tax, 1.er/2.º apron,
// igualación salarial, waivers, garantías, opciones y extensiones.
CD.market.contracts = (function () {
  var MAX_ROSTER = 15;
  var MIN_ROSTER = 10;

  function ensureMarket() {
    if (!CD.state.market || typeof CD.state.market !== "object") {
      CD.state.market = {
        pickOwners: {},
        pickMeta: {},
        tradeLog: [],
        recentTeamTrades: {},
        waivers: [],
        contractsGuaranteed: false,
        draftDoneYears: [],
        draftClass: null,
        draftResults: [],
        pendingUserRequest: null,
        freeAgencyOffers: [],
        userOptionPending: null,
        lastAiMarketWeek: 0
      };
    } else {
      var m = CD.state.market;
      if (!m.pickOwners || typeof m.pickOwners !== "object") m.pickOwners = {};
      if (!m.pickMeta || typeof m.pickMeta !== "object") m.pickMeta = {};
      if (!Array.isArray(m.tradeLog)) m.tradeLog = [];
      if (!m.recentTeamTrades || typeof m.recentTeamTrades !== "object") m.recentTeamTrades = {};
      if (!Array.isArray(m.waivers)) m.waivers = [];
      if (!Array.isArray(m.draftDoneYears)) m.draftDoneYears = [];
      if (!Array.isArray(m.draftResults)) m.draftResults = [];
      if (!Array.isArray(m.freeAgencyOffers)) m.freeAgencyOffers = [];
      if (!Number.isFinite(Number(m.lastAiMarketWeek))) m.lastAiMarketWeek = 0;
    }
    return CD.state.market;
  }

  function getCapRules() {
    var r = (CD.data && CD.data.rules) || {};
    return {
      salaryCap: Number(r.salaryCap) || 164.961,
      luxuryTax: Number(r.luxuryTax) || 200.428,
      firstApron: Number(r.firstApron) || 209.015,
      secondApron: Number(r.secondApron) || 221.686
    };
  }

  function getSeasonLabel() {
    return (CD.state.season && CD.state.season.label) || (CD.data.rules && CD.data.rules.season) || "2026-27";
  }

  function getCurrentDate() {
    return (CD.state.season && CD.state.season.date) || "2026-10-20";
  }

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  function getPlayerById(playerId) {
    var all = CD.getAllPlayers();
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === playerId) return all[i];
    }
    return null;
  }

  function getPlayerSalary(player, seasonLabel) {
    if (!player || !player.contract || !player.contract.salaries) return 2.0;
    var lbl = seasonLabel || getSeasonLabel();
    var sals = player.contract.salaries;
    if (Number.isFinite(Number(sals[lbl]))) return Number(sals[lbl]);
    var keys = Object.keys(sals);
    if (keys.length && Number.isFinite(Number(sals[keys[0]]))) return Number(sals[keys[0]]);
    return 2.0;
  }

  function getMarketSalary(player) {
    if (!player) return 2.0;
    var ovr = Number(player.ovr) || 70;
    var age = Number(player.age) || 25;
    var base;
    if (ovr >= 94) base = 52;
    else if (ovr >= 90) base = 44;
    else if (ovr >= 86) base = 34;
    else if (ovr >= 82) base = 24;
    else if (ovr >= 78) base = 15;
    else if (ovr >= 74) base = 8.5;
    else if (ovr >= 70) base = 4.2;
    else base = 2.1;
    if (age >= 35) base *= 0.80;
    else if (age <= 22 && ovr >= 78) base *= 0.90;
    return round2(Math.max(1.8, base));
  }

  function getTeamPayroll(teamId, seasonLabel) {
    var roster = CD.getTeamRoster(teamId);
    var sum = 0;
    for (var i = 0; i < roster.length; i++) {
      sum += getPlayerSalary(roster[i], seasonLabel);
    }
    return round2(sum);
  }

  function getTeamCapStatus(teamId, seasonLabel) {
    var rules = getCapRules();
    var payroll = getTeamPayroll(teamId, seasonLabel);
    var roster = CD.getTeamRoster(teamId);
    var capSpace = round2(Math.max(0, rules.salaryCap - payroll));
    var overCap = payroll >= rules.salaryCap;
    var overTax = payroll >= rules.luxuryTax;
    var overFirstApron = payroll >= rules.firstApron;
    var overSecondApron = payroll >= rules.secondApron;
    var tier = "under_cap";
    var tierLabel = "Bajo el tope";
    if (overSecondApron) { tier = "second_apron"; tierLabel = "Sobre 2.º Apron"; }
    else if (overFirstApron) { tier = "first_apron"; tierLabel = "Sobre 1.er Apron"; }
    else if (overTax) { tier = "luxury_tax"; tierLabel = "Impuesto de Lujo"; }
    else if (overCap) { tier = "over_cap"; tierLabel = "Sobre el tope"; }
    return {
      teamId: teamId,
      payroll: payroll,
      salaryCap: rules.salaryCap,
      luxuryTax: rules.luxuryTax,
      firstApron: rules.firstApron,
      secondApron: rules.secondApron,
      capSpace: capSpace,
      overCap: overCap,
      overTax: overTax,
      overFirstApron: overFirstApron,
      overSecondApron: overSecondApron,
      tier: tier,
      tierLabel: tierLabel,
      rosterCount: roster.length
    };
  }

  // Reglas exactas de igualación salarial (Sección 8 Prompt Maestro, en $M)
  function checkSalaryMatching(teamId, outgoingSalary, incomingSalary, outgoingCount, cashIncluded) {
    var st = getTeamCapStatus(teamId);
    var out = Math.max(0, Number(outgoingSalary) || 0);
    var inc = Math.max(0, Number(incomingSalary) || 0);
    var count = Number(outgoingCount) || 0;
    var cash = Math.max(0, Number(cashIncluded) || 0);
    var tol = 0.005;
    var maxIn = 0;

    if (st.overSecondApron) {
      if (count > 1) {
        return {
          ok: false, maxIncoming: round2(out), tier: st.tier,
          reason: teamId + " está sobre el 2.º Apron ($" + st.payroll.toFixed(1) + "M): no puede combinar varios salarios salientes."
        };
      }
      if (cash > 0) {
        return {
          ok: false, maxIncoming: round2(out), tier: st.tier,
          reason: teamId + " está sobre el 2.º Apron: no puede enviar dinero en traspasos."
        };
      }
      maxIn = out;
      if (inc > maxIn + tol) {
        return {
          ok: false, maxIncoming: round2(maxIn), tier: st.tier,
          reason: teamId + " (2.º Apron) solo puede recibir hasta el 100% saliente ($" + maxIn.toFixed(2) + "M vs $" + inc.toFixed(2) + "M)."
        };
      }
      return { ok: true, maxIncoming: round2(maxIn), tier: st.tier, reason: null };
    }

    if (st.overFirstApron) {
      maxIn = out;
      if (inc > maxIn + tol) {
        return {
          ok: false, maxIncoming: round2(maxIn), tier: st.tier,
          reason: teamId + " (1.er Apron) solo puede recibir hasta el 100% saliente ($" + maxIn.toFixed(2) + "M vs $" + inc.toFixed(2) + "M)."
        };
      }
      return { ok: true, maxIncoming: round2(maxIn), tier: st.tier, reason: null };
    }

    if (st.overCap) {
      maxIn = Math.max(Math.min(2 * out + 0.25, out + 9.1), 1.25 * out + 0.25);
      if (inc > maxIn + tol) {
        return {
          ok: false, maxIncoming: round2(maxIn), tier: st.tier,
          reason: teamId + " sobre el tope solo puede recibir $" + maxIn.toFixed(2) + "M por $" + out.toFixed(2) + "M salientes (intenta recibir $" + inc.toFixed(2) + "M)."
        };
      }
      return { ok: true, maxIncoming: round2(maxIn), tier: st.tier, reason: null };
    }

    // Bajo el tope salarial
    maxIn = out + st.capSpace + 0.25;
    if (inc > maxIn + tol) {
      return {
        ok: false, maxIncoming: round2(maxIn), tier: st.tier,
        reason: teamId + " no tiene espacio suficiente (máx. $" + maxIn.toFixed(2) + "M vs $" + inc.toFixed(2) + "M)."
      };
    }
    return { ok: true, maxIncoming: round2(maxIn), tier: st.tier, reason: null };
  }

  // Mutación segura vía overrides/customPlayers (NUNCA muta CD.data.players base)
  function updatePlayerRecord(playerId, patch) {
    if (!CD.state.overrides) CD.state.overrides = { players: {}, customPlayers: [] };
    var customs = CD.state.overrides.customPlayers || [];
    for (var i = 0; i < customs.length; i++) {
      if (customs[i].id === playerId) {
        var merged = Object.assign({}, customs[i], patch);
        if (patch.contract) {
          merged.contract = Object.assign({}, customs[i].contract || {}, patch.contract);
          if (patch.contract.salaries) {
            merged.contract.salaries = Object.assign({}, (customs[i].contract && customs[i].contract.salaries) || {}, patch.contract.salaries);
          }
        }
        customs[i] = merged;
        return merged;
      }
    }
    var base = null;
    var baseList = (CD.data && CD.data.players) || [];
    for (var j = 0; j < baseList.length; j++) {
      if (baseList[j].id === playerId) { base = baseList[j]; break; }
    }
    if (!base) return null;
    var prev = CD.state.overrides.players[playerId] || {};
    var nextOv = Object.assign({}, prev, patch);
    if (patch.contract) {
      var prevC = prev.contract || base.contract || {};
      nextOv.contract = Object.assign({}, prevC, patch.contract);
      if (patch.contract.salaries) {
        nextOv.contract.salaries = Object.assign({}, prevC.salaries || {}, patch.contract.salaries);
      }
    }
    CD.state.overrides.players[playerId] = nextOv;
    return Object.assign({}, base, nextOv);
  }

  function isTradeDeadlinePassed() {
    var s = CD.state.season;
    if (!s || s.phase !== "regular") return false;
    return (s.date || "2026-10-20") > "2027-02-11";
  }

  function canSignTenDay() {
    var s = CD.state.season;
    if (!s || s.phase !== "regular") return false;
    return (s.date || "2026-10-20") >= "2027-01-05";
  }

  function addJournal(cat, title, detail) {
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({ category: cat, title: title, detail: detail });
    }
  }

  function guaranteeAllContracts() {
    var m = ensureMarket();
    if (m.contractsGuaranteed) return 0;
    var date = getCurrentDate();
    if (date < "2027-01-10") return 0;
    m.contractsGuaranteed = true;
    var all = CD.getAllPlayers();
    var count = 0;
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (!p.teamId || p.teamId === "FA") continue;
      if (p.contract && !p.contract.guaranteed && !p.contract.tenDay) {
        updatePlayerRecord(p.id, { contract: { guaranteed: true } });
        count++;
      }
    }
    if (CD.state.season && Array.isArray(CD.state.season.recentNews)) {
      CD.state.season.recentNews.unshift({ date: date, text: "Fecha límite 10 ene: todos los contratos estándar quedan garantizados." });
    }
    return count;
  }

  function waivePlayer(playerId) {
    var m = ensureMarket();
    var p = getPlayerById(playerId);
    if (!p || !p.teamId || p.teamId === "FA") return { ok: false, error: "Jugador no encontrado en plantilla." };
    if (CD.state.career && p.id === CD.state.career.playerId) {
      return { ok: false, error: "No puedes despedirte a ti mismo." };
    }
    var oldTeam = p.teamId;
    var roster = CD.getTeamRoster(oldTeam);
    if (roster.length <= MIN_ROSTER) {
      return { ok: false, error: oldTeam + " necesita al menos " + MIN_ROSTER + " jugadores en plantilla." };
    }
    var date = getCurrentDate();
    var playoffEligible = date <= "2027-03-01";
    var sal = getPlayerSalary(p);
    var isGuaranteed = !!(p.contract && p.contract.guaranteed);

    updatePlayerRecord(p.id, {
      teamId: "FA",
      contract: { tenDay: false, guaranteed: false, tradeEligibleFrom: "2027-06-30" }
    });
    m.waivers.unshift({
      playerId: p.id,
      name: p.name,
      pos: p.pos,
      ovr: p.ovr,
      fromTeam: oldTeam,
      salary: sal,
      waivedDate: date,
      playoffEligible: playoffEligible,
      deadCap: isGuaranteed ? sal : 0
    });
    if (m.waivers.length > 30) m.waivers.pop();
    addJournal("Hitos", "Jugador cortado (Waivers): " + p.name,
      oldTeam + " corta a " + p.name + " ($" + sal.toFixed(1) + "M). " +
      (playoffEligible ? "Elegible para Playoffs." : "No elegible para Playoffs (> 1 mar)."));
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, playoffEligible: playoffEligible, deadCap: isGuaranteed ? sal : 0 };
  }

  function claimWaiver(playerId, teamId) {
    var m = ensureMarket();
    var idx = -1;
    for (var i = 0; i < m.waivers.length; i++) {
      if (m.waivers[i].playerId === playerId) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: "El jugador no está en waivers." };
    var roster = CD.getTeamRoster(teamId);
    if (roster.length >= MAX_ROSTER) {
      return { ok: false, error: teamId + " ya tiene el máximo de " + MAX_ROSTER + " jugadores." };
    }
    var w = m.waivers.splice(idx, 1)[0];
    var seasonLbl = getSeasonLabel();
    var sals = {};
    sals[seasonLbl] = w.salary || 2.0;
    updatePlayerRecord(playerId, {
      teamId: teamId,
      contract: { salaries: sals, guaranteed: true, tenDay: false, tradeEligibleFrom: "2027-02-12" }
    });
    addJournal("Hitos", "Reclamo de waivers: " + w.name, teamId + " reclama a " + w.name + " ($" + (w.salary || 2.0).toFixed(1) + "M).");
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, player: w };
  }

  function negotiateUserExtension(optionType) {
    var c = CD.state.career;
    if (!c) return { ok: false, error: "Sin carrera activa." };
    var p = CD.getMyPlayer();
    if (!p) return { ok: false, error: "Jugador no encontrado." };
    var gmVal = (CD.career && CD.career.relations) ? CD.career.relations.get("gm") : 50;
    var agentVal = (CD.career && CD.career.relations) ? CD.career.relations.get("agent") : 60;
    var agArch = (c.agent && c.agent.archetypeId) || "local";
    var bonusMult = agArch === "mega" ? 1.10 : (agArch === "boutique" ? 1.05 : 1.0);
    var relMult = gmVal >= 75 ? 1.08 : (gmVal <= 30 ? 0.85 : 1.0);
    var mkt = getMarketSalary(p);

    if (gmVal < 25) {
      return { ok: false, error: "El GM no quiere abrir negociaciones ahora (relación GM < 25)." };
    }

    var years = 3;
    var opt = null;
    var noTrade = false;
    var annual = round2(Math.max(2.0, mkt * bonusMult * relMult));
    if (optionType === "player_option") {
      opt = "player";
      annual = round2(annual * 0.96);
    } else if (optionType === "team_option") {
      opt = "team";
      annual = round2(annual * 1.04);
    } else if (optionType === "short_max") {
      years = 2;
      annual = round2(annual * 1.05);
    }
    if (p.ovr >= 88 && agentVal >= 70) noTrade = true;

    var startYear = 2026 + ((CD.state.season && CD.state.season.number ? CD.state.season.number - 1 : 0));
    var salaries = {};
    for (var y = 0; y < years; y++) {
      var y1 = startYear + y;
      var y2 = String((y1 + 1) % 100);
      if (y2.length < 2) y2 = "0" + y2;
      salaries[y1 + "-" + y2] = round2(annual * Math.pow(1.05, y));
    }

    updatePlayerRecord(p.id, {
      contract: {
        salaries: salaries,
        option: opt,
        guaranteed: true,
        tenDay: false,
        noTrade: noTrade,
        tradeEligibleFrom: "2027-12-15"
      }
    });
    if (CD.career && CD.career.relations) {
      CD.career.relations.adjust("gm", 4, "Extensión de contrato", { log: false });
      CD.career.relations.adjust("agent", 3, "Extensión de contrato", { log: false });
    }
    var total = 0;
    for (var sk in salaries) if (Object.prototype.hasOwnProperty.call(salaries, sk)) total += salaries[sk];
    addJournal("Agente", "Extensión firmada con " + c.teamId,
      years + " años / $" + total.toFixed(1) + "M totales" +
      (opt === "player" ? " · Opción de jugador" : (opt === "team" ? " · Opción de equipo" : "")) +
      (noTrade ? " · Cláusula anti-traspaso" : "") + ".");
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, years: years, annual: annual, total: round2(total), option: opt, noTrade: noTrade, salaries: salaries };
  }

  function resolveUserOption(decision) {
    var m = ensureMarket();
    var c = CD.state.career;
    var p = CD.getMyPlayer();
    if (!m.userOptionPending || !c || !p) return { ok: false, error: "No hay opción de contrato pendiente." };
    var opt = m.userOptionPending;
    m.userOptionPending = null;
    if (decision === "opt_in") {
      updatePlayerRecord(p.id, { contract: { option: null, guaranteed: true } });
      addJournal("Hitos", "Opción ejecutada", "Activas tu año de opción con " + c.teamId + " ($" + opt.salary.toFixed(1) + "M).");
      if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
      return { ok: true, action: "opt_in" };
    }
    // opt_out -> Agencia Libre
    updatePlayerRecord(p.id, { teamId: "FA", contract: { option: null, guaranteed: false } });
    c.teamId = "FA";
    if (CD.market.freeAgency && CD.market.freeAgency.generateUserFaOffers) {
      CD.market.freeAgency.generateUserFaOffers();
    }
    addJournal("Hitos", "Entras en Agencia Libre", "Rechazas la opción y escucharás ofertas de mercado.");
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, action: "opt_out" };
  }

  function checkUserOptionForNewSeason() {
    var m = ensureMarket();
    var p = CD.getMyPlayer();
    if (!p || !p.contract || !p.contract.option) return null;
    var sal = getPlayerSalary(p);
    if (p.contract.option === "player") {
      m.userOptionPending = { type: "player", salary: sal, teamId: p.teamId };
      return m.userOptionPending;
    }
    if (p.contract.option === "team") {
      var mkt = getMarketSalary(p);
      var exercised = p.ovr >= 78 || sal <= mkt * 1.15;
      updatePlayerRecord(p.id, { contract: { option: null } });
      if (!exercised) {
        updatePlayerRecord(p.id, { teamId: "FA" });
        if (CD.state.career) CD.state.career.teamId = "FA";
        addJournal("Hitos", "Opción de equipo declinada", "El equipo decide dejarte libre para la agencia libre.");
      } else {
        addJournal("Hitos", "Opción de equipo ejercida", "El equipo ejerce tu opción ($" + sal.toFixed(1) + "M).");
      }
      return { type: "team", exercised: exercised, salary: sal };
    }
    return null;
  }

  function onDateCheck() {
    guaranteeAllContracts();
  }

  return {
    MAX_ROSTER: MAX_ROSTER,
    MIN_ROSTER: MIN_ROSTER,
    ensureMarket: ensureMarket,
    getCapRules: getCapRules,
    getSeasonLabel: getSeasonLabel,
    getCurrentDate: getCurrentDate,
    getPlayerById: getPlayerById,
    getPlayerSalary: getPlayerSalary,
    getMarketSalary: getMarketSalary,
    getTeamPayroll: getTeamPayroll,
    getTeamCapStatus: getTeamCapStatus,
    checkSalaryMatching: checkSalaryMatching,
    updatePlayerRecord: updatePlayerRecord,
    isTradeDeadlinePassed: isTradeDeadlinePassed,
    canSignTenDay: canSignTenDay,
    guaranteeAllContracts: guaranteeAllContracts,
    waivePlayer: waivePlayer,
    claimWaiver: claimWaiver,
    negotiateUserExtension: negotiateUserExtension,
    resolveUserOption: resolveUserOption,
    checkUserOptionForNewSeason: checkUserOptionForNewSeason,
    onDateCheck: onDateCheck
  };
})();
