window.CD = window.CD || {};
CD.market = CD.market || {};

// Fase 6: Valoración exacta, validación de traspasos (deadline, 10d, elegibilidad,
// noTrade, igualación 4 tramos, Stepien, límites plantilla), IA 29 equipos y petición de traspaso.
CD.market.trades = (function () {
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function round1(n) {
    return Math.round((Number(n) || 0) * 10) / 10;
  }

  function getPickOwner(pick) {
    var m = CD.market.contracts.ensureMarket();
    return (m.pickOwners && m.pickOwners[pick.id]) || pick.owner || pick.originalTeam;
  }

  function getTeamPicks(teamId) {
    var all = (CD.data && CD.data.picks) || [];
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var pk = all[i];
      if (getPickOwner(pk) === teamId) {
        out.push(Object.assign({}, pk, { owner: teamId }));
      }
    }
    return out;
  }

  function getPickById(pickId) {
    var all = (CD.data && CD.data.picks) || [];
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === pickId) return Object.assign({}, all[i], { owner: getPickOwner(all[i]) });
    }
    return null;
  }

  // Valor de jugador (Sección 8 Prompt Maestro)
  function calcPlayerValue(player) {
    if (!player) return 0;
    var C = CD.market.contracts;
    var ovr = Number(player.ovr) || 65;
    var age = Number(player.age) || 25;
    var pot = Number(player.potential) || ovr;
    var sal = C.getPlayerSalary(player);
    var mkt = C.getMarketSalary(player);

    var talent = Math.pow(Math.max(ovr - 60, 0), 2.2) / 10;
    var ageF = age <= 23 ? 1.25 : (age <= 29 ? 1.10 : (age <= 32 ? 0.90 : 0.65));
    var contractF = clamp(1 + 0.6 * (mkt - sal) / Math.max(1, mkt), 0.4, 1.4);
    var potF = age <= 24 ? (1 + Math.max(0, pot - ovr) * 0.02) : 1;
    return round1(talent * ageF * contractF * potF);
  }

  function estimateTeamPickSlot(originalTeamId) {
    var s = CD.state.season;
    if (!s || !s.standings || !s.standings[originalTeamId]) return 15;
    var rows = [];
    for (var tid in s.standings) {
      if (Object.prototype.hasOwnProperty.call(s.standings, tid)) {
        var st = s.standings[tid];
        rows.push({ id: tid, pct: st.gp > 0 ? st.w / st.gp : 0.5 });
      }
    }
    rows.sort(function (a, b) { return a.pct - b.pct; }); // peor equipo = pick 1
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].id === originalTeamId) return i + 1;
    }
    return 15;
  }

  // Valor de pick (Sección 8 Prompt Maestro)
  function calcPickValue(pick) {
    if (!pick) return 0;
    var curYear = 2026 + ((CD.state.season && CD.state.season.number ? CD.state.season.number : 1) - 1);
    var yearsAway = Math.max(0, (pick.year || 2027) - (curYear + 1));
    var expPos = estimateTeamPickSlot(pick.originalTeam);
    var base = pick.round === 1 ? (40 + 260 * Math.exp(-(expPos - 1) / 7)) : 12;
    return round1(base * Math.pow(0.9, yearsAway));
  }

  function getNeedFit(teamId, asset) {
    var team = CD.getTeamById(teamId);
    var strat = (team && team.strategy) || "retool";
    if (asset.type === "pick") {
      if (strat === "rebuild") return 1.15;
      if (strat === "contend") return 0.90;
      return 1.00;
    }
    var p = asset.player;
    var fit = 1.0;
    if (strat === "rebuild" && (p.age || 25) <= 24) fit += 0.08;
    if (strat === "rebuild" && (p.age || 25) >= 31) fit -= 0.12;
    if (strat === "contend" && (p.ovr || 70) >= 84) fit += 0.10;
    // Necesidad posicional
    var roster = CD.getTeamRoster(teamId);
    var samePos = 0;
    for (var i = 0; i < roster.length; i++) {
      if (roster[i].pos === p.pos && (roster[i].ovr || 0) >= 75) samePos++;
    }
    if (samePos === 0) fit += 0.08;
    else if (samePos >= 3) fit -= 0.08;
    return clamp(fit, 0.85, 1.15);
  }

  function getAttachment(player) {
    var ovr = Number(player && player.ovr) || 70;
    if (ovr >= 92) return 0.28;
    if (ovr >= 85) return 0.15;
    return 0.06;
  }

  // Regla Stepien: no quedarse sin 1.ª ronda en años consecutivos
  function checkStepien(teamId, outPickIds, inPickIds) {
    var years = (CD.data && CD.data.draftYears) || [2027, 2028, 2029];
    var owned = getTeamPicks(teamId).filter(function (pk) { return pk.round === 1; });
    var keepIds = {};
    var i;
    for (i = 0; i < owned.length; i++) {
      if (outPickIds.indexOf(owned[i].id) < 0) keepIds[owned[i].id] = owned[i].year;
    }
    for (i = 0; i < inPickIds.length; i++) {
      var ipk = getPickById(inPickIds[i]);
      if (ipk && ipk.round === 1) keepIds[ipk.id] = ipk.year;
    }
    var countByYear = {};
    for (var id in keepIds) {
      if (Object.prototype.hasOwnProperty.call(keepIds, id)) {
        var yr = keepIds[id];
        countByYear[yr] = (countByYear[yr] || 0) + 1;
      }
    }
    for (var y = 0; y < years.length - 1; y++) {
      var a = years[y];
      var b = years[y + 1];
      if (!countByYear[a] && !countByYear[b]) {
        return { ok: false, reason: "Regla Stepien: " + teamId + " se quedaría sin 1.ª ronda en " + a + " y " + b + " consecutivos." };
      }
    }
    return { ok: true, reason: null };
  }

  // Validación integral de traspaso (propuesta bilateral)
  function evaluateTrade(proposal) {
    var C = CD.market.contracts;
    var teamA = proposal.teamA;
    var teamB = proposal.teamB;
    var outAIds = proposal.fromAPlayers || [];
    var outBIds = proposal.fromBPlayers || [];
    var picksAIds = proposal.fromAPicks || [];
    var picksBIds = proposal.fromBPicks || [];
    var cashA = Number(proposal.cashFromA) || 0;
    var cashB = Number(proposal.cashFromB) || 0;
    var reasons = [];

    if (!teamA || !teamB || teamA === teamB) {
      return { ok: false, aiAccepts: false, reasons: ["Debes elegir dos equipos distintos."] };
    }
    if (C.isTradeDeadlinePassed() && !proposal.ignoreDeadline) {
      return { ok: false, aiAccepts: false, reasons: ["Trade Deadline superado (11 feb 2027): los traspasos están cerrados esta temporada."] };
    }
    if (!outAIds.length && !picksAIds.length) reasons.push(teamA + " debe enviar al menos un jugador o una ronda.");
    if (!outBIds.length && !picksBIds.length) reasons.push(teamB + " debe enviar al menos un jugador o una ronda.");

    var date = C.getCurrentDate();
    var outA = [];
    var outB = [];
    var salA = 0;
    var salB = 0;
    var i, p;

    for (i = 0; i < outAIds.length; i++) {
      p = C.getPlayerById(outAIds[i]);
      if (!p || p.teamId !== teamA) { reasons.push("Jugador " + outAIds[i] + " no pertenece a " + teamA + "."); continue; }
      if (p.contract && p.contract.tenDay) reasons.push(p.name + " tiene contrato de 10 días (no traspasable).");
      if (p.contract && p.contract.tradeEligibleFrom && p.contract.tradeEligibleFrom > date) {
        reasons.push(p.name + " no es traspasable hasta el " + p.contract.tradeEligibleFrom + ".");
      }
      if (p.contract && p.contract.noTrade && !proposal.allowNoTrade) {
        reasons.push(p.name + " posee cláusula anti-traspaso (noTrade).");
      }
      outA.push(p);
      salA += C.getPlayerSalary(p);
    }

    for (i = 0; i < outBIds.length; i++) {
      p = C.getPlayerById(outBIds[i]);
      if (!p || p.teamId !== teamB) { reasons.push("Jugador " + outBIds[i] + " no pertenece a " + teamB + "."); continue; }
      if (p.contract && p.contract.tenDay) reasons.push(p.name + " tiene contrato de 10 días (no traspasable).");
      if (p.contract && p.contract.tradeEligibleFrom && p.contract.tradeEligibleFrom > date) {
        reasons.push(p.name + " no es traspasable hasta el " + p.contract.tradeEligibleFrom + ".");
      }
      if (p.contract && p.contract.noTrade && !proposal.allowNoTrade) {
        reasons.push(p.name + " posee cláusula anti-traspaso (noTrade).");
      }
      outB.push(p);
      salB += C.getPlayerSalary(p);
    }

    var picksA = [];
    var picksB = [];
    for (i = 0; i < picksAIds.length; i++) {
      var pka = getPickById(picksAIds[i]);
      if (!pka || pka.owner !== teamA) reasons.push("La ronda " + picksAIds[i] + " no pertenece a " + teamA + ".");
      else picksA.push(pka);
    }
    for (i = 0; i < picksBIds.length; i++) {
      var pkb = getPickById(picksBIds[i]);
      if (!pkb || pkb.owner !== teamB) reasons.push("La ronda " + picksBIds[i] + " no pertenece a " + teamB + ".");
      else picksB.push(pkb);
    }

    // Límites de plantilla post-traspaso
    var sizeA = CD.getTeamRoster(teamA).length - outA.length + outB.length;
    var sizeB = CD.getTeamRoster(teamB).length - outB.length + outA.length;
    if (sizeA > C.MAX_ROSTER) reasons.push(teamA + " superaría el máximo de " + C.MAX_ROSTER + " jugadores (" + sizeA + ").");
    if (sizeA < C.MIN_ROSTER) reasons.push(teamA + " bajaría del mínimo de " + C.MIN_ROSTER + " jugadores (" + sizeA + ").");
    if (sizeB > C.MAX_ROSTER) reasons.push(teamB + " superaría el máximo de " + C.MAX_ROSTER + " jugadores (" + sizeB + ").");
    if (sizeB < C.MIN_ROSTER) reasons.push(teamB + " bajaría del mínimo de " + C.MIN_ROSTER + " jugadores (" + sizeB + ").");

    // Regla Stepien
    var stA = checkStepien(teamA, picksAIds, picksBIds);
    var stB = checkStepien(teamB, picksBIds, picksAIds);
    if (!stA.ok) reasons.push(stA.reason);
    if (!stB.ok) reasons.push(stB.reason);

    // Igualación salarial (4 tramos)
    var mA = C.checkSalaryMatching(teamA, salA, salB, outA.length, cashA);
    var mB = C.checkSalaryMatching(teamB, salB, salA, outB.length, cashB);
    if (!mA.ok) reasons.push(mA.reason);
    if (!mB.ok) reasons.push(mB.reason);

    // Valoración IA para ambos lados
    var valOutA = 0;
    var valInB = 0;
    var attachB = 0.06;
    for (i = 0; i < outA.length; i++) {
      var va = calcPlayerValue(outA[i]);
      valOutA += va;
      valInB += va * getNeedFit(teamB, { type: "player", player: outA[i] });
    }
    for (i = 0; i < picksA.length; i++) {
      var pva = calcPickValue(picksA[i]);
      valOutA += pva;
      valInB += pva * getNeedFit(teamB, { type: "pick", pick: picksA[i] });
    }

    var valOutB = 0;
    var valInA = 0;
    for (i = 0; i < outB.length; i++) {
      var vb = calcPlayerValue(outB[i]);
      valOutB += vb;
      valInA += vb * getNeedFit(teamA, { type: "player", player: outB[i] });
      var at = getAttachment(outB[i]);
      if (at > attachB) attachB = at;
    }
    for (i = 0; i < picksB.length; i++) {
      var pvb = calcPickValue(picksB[i]);
      valOutB += pvb;
      valInA += pvb * getNeedFit(teamA, { type: "pick", pick: picksB[i] });
    }

    var thresholdB = valOutB * (1 + attachB);
    var aiAcceptsB = valInB >= thresholdB;
    var rulesOk = reasons.length === 0;
    if (rulesOk && !aiAcceptsB) {
      reasons.push(teamB + " rechaza por valor deportivo (ofreces " + round1(valInB) + " ajustado vs mínimo " + round1(thresholdB) + ").");
    }

    return {
      ok: rulesOk && (proposal.forceAi || aiAcceptsB),
      rulesOk: rulesOk,
      aiAccepts: aiAcceptsB,
      salA: Math.round(salA * 100) / 100,
      salB: Math.round(salB * 100) / 100,
      valOutA: round1(valOutA),
      valOutB: round1(valOutB),
      valInA: round1(valInA),
      valInB: round1(valInB),
      thresholdB: round1(thresholdB),
      reasons: reasons
    };
  }

  function executeTrade(proposal) {
    var evalRes = evaluateTrade(proposal);
    if (!evalRes.ok) return { ok: false, reasons: evalRes.reasons, eval: evalRes };

    var C = CD.market.contracts;
    var m = C.ensureMarket();
    var teamA = proposal.teamA;
    var teamB = proposal.teamB;
    var outAIds = proposal.fromAPlayers || [];
    var outBIds = proposal.fromBPlayers || [];
    var picksAIds = proposal.fromAPicks || [];
    var picksBIds = proposal.fromBPicks || [];
    var namesA = [];
    var namesB = [];
    var i, p;

    for (i = 0; i < outAIds.length; i++) {
      p = C.getPlayerById(outAIds[i]);
      if (p) {
        namesA.push(p.name);
        C.updatePlayerRecord(p.id, { teamId: teamB });
      }
    }
    for (i = 0; i < outBIds.length; i++) {
      p = C.getPlayerById(outBIds[i]);
      if (p) {
        namesB.push(p.name);
        C.updatePlayerRecord(p.id, { teamId: teamA });
      }
    }
    for (i = 0; i < picksAIds.length; i++) {
      m.pickOwners[picksAIds[i]] = teamB;
      namesA.push(picksAIds[i]);
    }
    for (i = 0; i < picksBIds.length; i++) {
      m.pickOwners[picksBIds[i]] = teamA;
      namesB.push(picksBIds[i]);
    }

    // Actualizar equipo del usuario si el propio jugador fue traspasado
    if (CD.state.career) {
      if (outAIds.indexOf(CD.state.career.playerId) >= 0) {
        CD.state.career.teamId = teamB;
        CD.applyTeamTheme(CD.getTeamById(teamB));
      } else if (outBIds.indexOf(CD.state.career.playerId) >= 0) {
        CD.state.career.teamId = teamA;
        CD.applyTeamTheme(CD.getTeamById(teamA));
      }
    }

    var wk = (CD.state.career && CD.state.career.week) || 1;
    m.recentTeamTrades[teamA] = wk;
    m.recentTeamTrades[teamB] = wk;
    var record = {
      id: "tr_" + Date.now() + "_" + Math.floor(CD.rng.next() * 1000),
      date: C.getCurrentDate(),
      week: wk,
      teamA: teamA,
      teamB: teamB,
      fromA: namesA,
      fromB: namesB
    };
    m.tradeLog.unshift(record);
    if (m.tradeLog.length > 40) m.tradeLog.pop();

    var summary = teamA + " envía [" + namesA.join(", ") + "] ↔ " + teamB + " envía [" + namesB.join(", ") + "].";
    if (CD.state.season && Array.isArray(CD.state.season.recentNews)) {
      CD.state.season.recentNews.unshift({ date: record.date, text: "TRASPASO: " + summary });
    }
    if (CD.career && CD.career.journal && CD.state.career && (teamA === CD.state.career.teamId || teamB === CD.state.career.teamId || outAIds.indexOf(CD.state.career.playerId) >= 0 || outBIds.indexOf(CD.state.career.playerId) >= 0)) {
      CD.career.journal.add({ category: "Hitos", title: "Traspaso cerrado: " + teamA + " ↔ " + teamB, detail: summary });
    }
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, trade: record, eval: evalRes };
  }

  function requestUserTrade(preferredTeamIds) {
    var c = CD.state.career;
    var C = CD.market.contracts;
    var m = C.ensureMarket();
    if (!c) return { ok: false, error: "Sin carrera activa." };
    var p = CD.getMyPlayer();
    if (!p) return { ok: false, error: "Jugador no encontrado." };
    if (C.isTradeDeadlinePassed()) return { ok: false, error: "Trade Deadline cerrado por esta temporada." };
    var dests = Array.isArray(preferredTeamIds) ? preferredTeamIds.filter(function (tid) { return tid && tid !== c.teamId; }).slice(0, 3) : [];
    if (!dests.length) return { ok: false, error: "Elige al menos 1 equipo destino (máximo 3)." };

    m.pendingUserRequest = {
      fromTeam: c.teamId,
      preferredTeams: dests,
      week: c.week || 1,
      status: "pending"
    };
    if (CD.career && CD.career.relations) {
      CD.career.relations.adjust("gm", -10, "Petición formal de traspaso", { log: false });
      CD.career.relations.adjust("fans", -4, "Petición formal de traspaso", { log: false });
    }
    if (CD.career && CD.career.rumors) {
      CD.career.rumors.spawnRumor(CD.career.rumors.POOL[1]);
    }
    if (CD.career && CD.career.journal) {
      CD.career.journal.add({ category: "Decisiones", title: "Petición de traspaso enviada", detail: "Destinos preferidos: " + dests.join(", ") + " (-10 GM, -4 Afición)." });
    }
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, request: m.pendingUserRequest };
  }

  // Actividad semanal IA de los otros 29 equipos (evita deshacer traspasos recientes y mover superestrellas)
  function runAiWeek(weekNumber) {
    var C = CD.market.contracts;
    var m = C.ensureMarket();
    if (m.lastAiMarketWeek === weekNumber || C.isTradeDeadlinePassed()) return null;
    m.lastAiMarketWeek = weekNumber;
    var date = C.getCurrentDate();
    var nearDeadline = date >= "2027-01-25" && date <= "2027-02-11";
    if (!CD.rng.chance(nearDeadline ? 0.45 : 0.15)) return null;

    var userTeamId = (CD.state.career && CD.state.career.teamId) || null;
    var teams = ((CD.data && CD.data.teams) || []).filter(function (t) {
      return t.id !== userTeamId && (weekNumber - (m.recentTeamTrades[t.id] || -99)) >= 3;
    });
    if (teams.length < 2) return null;

    for (var tries = 0; tries < 6; tries++) {
      var tA = CD.rng.pick(teams);
      var tB = CD.rng.pick(teams);
      if (!tA || !tB || tA.id === tB.id) continue;
      var rA = CD.getTeamRoster(tA.id).filter(function (pl) { return pl.ovr >= 70 && pl.ovr <= 83 && !pl.contract.tenDay && !pl.contract.noTrade; });
      var rB = CD.getTeamRoster(tB.id).filter(function (pl) { return pl.ovr >= 70 && pl.ovr <= 83 && !pl.contract.tenDay && !pl.contract.noTrade; });
      if (!rA.length || !rB.length) continue;
      var pA = CD.rng.pick(rA);
      var pB = CD.rng.pick(rB);
      if (CD.market && CD.market.organic && CD.market.organic.checkProposalGates) {
        var gateRes = CD.market.organic.checkProposalGates(tA.id, tB.id, pA, pB);
        if (!gateRes.ok) continue;
      }
      var prop = { teamA: tA.id, teamB: tB.id, fromAPlayers: [pA.id], fromBPlayers: [pB.id], fromAPicks: [], fromBPicks: [] };
      var ev = evaluateTrade(prop);
      if (ev.rulesOk && ev.aiAccepts) {
        return executeTrade(prop);
      }
    }
    return null;
  }

  return {
    getPickOwner: getPickOwner,
    getTeamPicks: getTeamPicks,
    getPickById: getPickById,
    calcPlayerValue: calcPlayerValue,
    calcPickValue: calcPickValue,
    getNeedFit: getNeedFit,
    checkStepien: checkStepien,
    evaluateTrade: evaluateTrade,
    executeTrade: executeTrade,
    requestUserTrade: requestUserTrade,
    runAiWeek: runAiWeek
  };
})();
