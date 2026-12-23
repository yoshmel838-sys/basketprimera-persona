window.CD = window.CD || {};
CD.market = CD.market || {};

// Pack Vestuario: Mercado orgánico de 3 puertas (comprador + vendedor + jugador).
// NO existe ningún interruptor de "superequipo": un Big 3 solo aparece si las 3 voluntades coinciden.
// Escala salarial única = la del repo (millones, CD.data.rules: salaryCap / luxuryTax / secondApron, NBA 2026-27).
CD.market.organic = (function () {
  var SUPERSTAR_OVR = 88;
  var MIN_ROSTER = 10;
  var MAX_ROSTER = 16;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function round1(v) { return Math.round(v * 10) / 10; }

  function hashStr(s) {
    var h = 2166136261 >>> 0;
    var str = String(s || "");
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function capRules() {
    var r = (CD.data && CD.data.rules) || {};
    return {
      salaryCap: Number(r.salaryCap) || 164.961,
      luxuryTax: Number(r.luxuryTax) || 200.428,
      firstApron: Number(r.firstApron) || 209.015,
      secondApron: Number(r.secondApron) || 221.686
    };
  }

  // Salario en millones (misma unidad que contracts.js). Respaldo: salaryAnnual en dólares / 1e6.
  function salaryM(p) {
    if (!p) return 2;
    var c = p.contract || {};
    var lbl = (CD.state && CD.state.season && CD.state.season.label) || (CD.data && CD.data.rules && CD.data.rules.season) || "2026-27";
    if (c.salaries) {
      if (Number.isFinite(Number(c.salaries[lbl]))) return Number(c.salaries[lbl]);
      var keys = Object.keys(c.salaries);
      if (keys.length && Number.isFinite(Number(c.salaries[keys[0]]))) return Number(c.salaries[keys[0]]);
    }
    if (Number.isFinite(Number(c.salaryAnnual)) && Number(c.salaryAnnual) > 0) return Number(c.salaryAnnual) / 1000000;
    return 2;
  }

  function yearsLeftOf(p) {
    var c = (p && p.contract) || {};
    if (Number.isFinite(Number(c.yearsLeft))) return Number(c.yearsLeft);
    if (c.salaries) return Math.max(1, Object.keys(c.salaries).length);
    return 2;
  }

  function yearsProOf(p) {
    if (Number.isFinite(Number(p.yearsPro))) return Number(p.yearsPro);
    return Math.max(0, (Number(p.age) || 24) - 20);
  }

  // --- Puerta 3: rasgos del jugador (deterministas por id, persistibles) ---
  function getTraits(p) {
    if (!p) return { loyalty: 50, ambition: 50, hasNoTradeClause: false };
    var h = hashStr(p.id);
    var loyalty = Number.isFinite(Number(p.loyalty)) ? clamp(Math.round(Number(p.loyalty)), 20, 95) : 20 + (h % 76);
    var ambition = Number.isFinite(Number(p.ambition)) ? clamp(Math.round(Number(p.ambition)), 20, 95) : 20 + ((h >>> 8) % 76);
    var ntc;
    if (typeof p.hasNoTradeClause === "boolean") ntc = p.hasNoTradeClause;
    else {
      var eligible = yearsProOf(p) >= 8 && (Number(p.ovr) || 0) >= 86;
      ntc = !!(p.contract && p.contract.noTrade) || (eligible && ((h >>> 16) % 2 === 0));
    }
    return { loyalty: loyalty, ambition: ambition, hasNoTradeClause: !!ntc };
  }

  function ensureTraits(p) {
    if (!p || typeof p !== "object") return p;
    if (Number.isFinite(Number(p.loyalty)) && Number.isFinite(Number(p.ambition)) && typeof p.hasNoTradeClause === "boolean") return p;
    var t = getTraits(p);
    p.loyalty = t.loyalty;
    p.ambition = t.ambition;
    p.hasNoTradeClause = t.hasNoTradeClause;
    return p;
  }

  function playerValue(p) {
    var ovr = Number(p.ovr) || 65;
    var age = Number(p.age) || 25;
    var v = Math.pow(Math.max(0, ovr - 60), 1.6);
    if (age <= 24) v += (25 - age) * 1.5;
    if (age >= 32) v -= (age - 31) * 3;
    if (Number.isFinite(Number(p.potential))) v += Math.max(0, Number(p.potential) - ovr) * 0.5;
    return Math.max(1, v);
  }

  // --- Contexto de equipo (récord, nómina, estrellas, dirección del club) ---
  function teamContext(teamId, pool, standings) {
    var roster = [];
    for (var i = 0; i < pool.length; i++) if (pool[i] && pool[i].teamId === teamId) roster.push(pool[i]);
    roster.sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
    var payroll = 0;
    var stars = 0;
    for (var j = 0; j < roster.length; j++) {
      payroll += salaryM(roster[j]);
      if ((roster[j].ovr || 0) >= SUPERSTAR_OVR) stars++;
    }
    var st = standings && standings[teamId];
    var gp = st ? (st.w || 0) + (st.l || 0) : 0;
    var winPct;
    if (gp >= 8) winPct = st.w / gp;
    else {
      var top = roster.slice(0, 5);
      var avg = top.length ? top.reduce(function (s, p) { return s + (p.ovr || 70); }, 0) / top.length : 75;
      winPct = clamp(0.5 + (avg - 80) * 0.03, 0.2, 0.8);
    }
    var rules = capRules();
    var direction = winPct >= 0.55 ? "contend" : (winPct < 0.40 ? "rebuild" : "middle");
    return {
      teamId: teamId,
      roster: roster,
      size: roster.length,
      payroll: round1(payroll),
      stars: stars,
      winPct: Math.round(winPct * 1000) / 1000,
      direction: direction,
      overTax: payroll >= rules.luxuryTax,
      overSecondApron: payroll >= rules.secondApron
    };
  }

  function bestAtPos(ctx, pos, excludeId) {
    var best = 60;
    for (var i = 0; i < ctx.roster.length; i++) {
      var p = ctx.roster[i];
      if (p.id !== excludeId && p.pos === pos && (p.ovr || 0) > best) best = p.ovr;
    }
    return best;
  }

  // --- Puerta 2: disposición del vendedor (0-100) ---
  function sellerWillingness(p, sellerCtx, opts) {
    var o = opts || {};
    var s = 30;
    var isStar = (p.ovr || 0) >= SUPERSTAR_OVR;
    if (sellerCtx.winPct >= 0.55) s -= 15;
    if (isStar) s -= 10;
    if (sellerCtx.winPct < 0.40) s += 30;
    if (yearsLeftOf(p) <= 1) s += 20;
    var pw = (o.playerWillingness !== undefined) ? o.playerWillingness : playerWillingness(p, sellerCtx, null);
    if (pw >= 70) s += 20;
    if ((p.age || 25) >= 31 && sellerCtx.winPct < 0.40) s += 10;
    if (o.overOffer) s += 15;
    return clamp(Math.round(s), 0, 100);
  }

  // --- Puerta 3: disposición del jugador (0-100). toCtx = destino concreto (opcional) ---
  function playerWillingness(p, fromCtx, toCtx) {
    var t = getTraits(p);
    var fromWin = fromCtx ? fromCtx.winPct : 0.5;
    var w = 50 - (t.loyalty - 50) * 0.6;
    w += (t.ambition - 50) * (fromWin < 0.45 ? 0.6 : -0.2);
    if (fromWin >= 0.55) w -= 12;
    else if (fromWin < 0.40) w += 10;
    if (yearsLeftOf(p) <= 1) w += 8;
    if (toCtx) w += (toCtx.winPct - 0.5) * 40 * (t.ambition / 80);
    return clamp(Math.round(w), 0, 100);
  }

  function marketLabel(p, ctx) {
    var pw = playerWillingness(p, ctx, null);
    var sw = sellerWillingness(p, ctx, { playerWillingness: pw });
    var t = getTraits(p);
    var id, label;
    if (sw <= 20) { id = "untouchable"; label = "Intocable"; }
    else if (pw >= 70) { id = "wants_out"; label = "Quiere salir"; }
    else if (sw >= 55) { id = "for_sale"; label = "En venta"; }
    else { id = "negotiable"; label = "Negociable"; }
    return { id: id, label: label, sellerWillingness: sw, playerWillingness: pw, noTrade: t.hasNoTradeClause, loyalty: t.loyalty, ambition: t.ambition };
  }

  // --- Puerta 1: comprador (necesidad + encaje + freno salarial / 2.º apron) ---
  function buyerEvaluation(buyerCtx, target, outgoing) {
    var rules = capRules();
    var outs = outgoing || [];
    var inSal = salaryM(target);
    var outSal = outs.reduce(function (s, p) { return s + salaryM(p); }, 0);
    var reasons = [];
    if (buyerCtx.overSecondApron && outs.length > 1) {
      return { ok: false, apronBlocked: true, fitScore: 0, reason: buyerCtx.teamId + " está sobre el 2.º apron: no puede juntar contratos para adquirir uno más caro." };
    }
    if (buyerCtx.overSecondApron && inSal > outSal + 0.001) {
      return { ok: false, apronBlocked: true, fitScore: 0, reason: buyerCtx.teamId + " está sobre el 2.º apron: no puede recibir más salario del que envía." };
    }
    var payrollAfter = buyerCtx.payroll - outSal + inSal;
    var need = (target.ovr || 70) - bestAtPos(buyerCtx, target.pos, null);
    var fit = 50 + need * 2.5;
    if (buyerCtx.direction === "contend") fit += 10;
    if (buyerCtx.direction === "rebuild" && (target.age || 25) >= 29) fit -= 20;
    var isStar = (target.ovr || 0) >= SUPERSTAR_OVR;
    var outStars = outs.filter(function (p) { return (p.ovr || 0) >= SUPERSTAR_OVR; }).length;
    if (isStar && buyerCtx.stars - outStars >= 2) { fit -= 35; reasons.push("3.ª estrella: coste y balón redundante"); }
    if (payrollAfter >= rules.luxuryTax) { fit -= 10; reasons.push("impuesto de lujo"); }
    if (payrollAfter >= rules.secondApron && !buyerCtx.overSecondApron) { fit -= 12; reasons.push("cruzaría el 2.º apron"); }
    if ((target.age || 25) >= 33) fit -= 8;
    fit = clamp(Math.round(fit), 0, 100);
    return {
      ok: fit >= 50,
      apronBlocked: false,
      fitScore: fit,
      payrollAfter: round1(payrollAfter),
      reason: fit >= 50 ? null : (buyerCtx.teamId + " no ve encaje suficiente (" + fit + "/100" + (reasons.length ? ": " + reasons.join(", ") : "") + ").")
    };
  }

  function salaryMatchOk(buyerCtx, inSal, outSal) {
    var rules = capRules();
    if (buyerCtx.payroll - outSal + inSal <= rules.salaryCap) return true; // espacio salarial real
    if (buyerCtx.overSecondApron) return inSal <= outSal + 0.001;
    return inSal <= outSal * 1.25 + 0.25;
  }

  // Evalúa las 3 puertas de forma independiente. Devuelve la primera que bloquea.
  function evaluateThreeGates(args) {
    var target = args.target;
    var sellerCtx = args.sellerCtx;
    var buyerCtx = args.buyerCtx;
    var outgoing = args.outgoing || [];
    var buyer = buyerEvaluation(buyerCtx, target, outgoing);
    if (!buyer.ok) return { ok: false, gate: 1, reason: buyer.reason, buyer: buyer };
    var valueOut = playerValue(target);
    var valueIn = outgoing.reduce(function (s, p) { return s + playerValue(p); }, 0);
    var pwDest = playerWillingness(target, sellerCtx, buyerCtx);
    var sw = sellerWillingness(target, sellerCtx, { overOffer: valueIn > valueOut * 1.25 });
    if (sw <= 20) return { ok: false, gate: 2, reason: sellerCtx.teamId + " declaró intocable a " + target.name + ".", sellerWillingness: sw, buyer: buyer };
    var needRatio = sw >= 65 ? 0.70 : 0.90;
    if (sw < 40 || valueIn < valueOut * needRatio) {
      return { ok: false, gate: 2, reason: sellerCtx.teamId + " no quiere soltar a " + target.name + " por ese paquete.", sellerWillingness: sw, buyer: buyer };
    }
    var t = getTraits(target);
    if (t.hasNoTradeClause && pwDest < 60) {
      return { ok: false, gate: 3, veto: true, reason: target.name + " vetó el traspaso a " + buyerCtx.teamId + " (cláusula no-trade).", playerWillingness: pwDest, buyer: buyer };
    }
    if (pwDest < 40) {
      return { ok: false, gate: 3, reason: target.name + " no quiere salir de " + sellerCtx.teamId + " (lealtad " + t.loyalty + ").", playerWillingness: pwDest, buyer: buyer };
    }
    return { ok: true, gate: 0, sellerWillingness: sw, playerWillingness: pwDest, buyer: buyer, valueIn: round1(valueIn), valueOut: round1(valueOut) };
  }

  // Paquete saliente realista del comprador (1 jugador; 2 solo si no está sobre el 2.º apron).
  function buildOutgoingPackage(buyerCtx, target, protectIds) {
    var inSal = salaryM(target);
    var cands = buyerCtx.roster.filter(function (p) {
      return protectIds.indexOf(p.id) < 0 && (p.ovr || 0) < SUPERSTAR_OVR && !(p.contract && p.contract.tenDay) && (p.ovr || 0) < (target.ovr || 0) + 3;
    });
    var best = null;
    for (var i = 0; i < cands.length; i++) {
      var s = salaryM(cands[i]);
      if (salaryMatchOk(buyerCtx, inSal, s) && (!buyerCtx.overSecondApron || s >= inSal)) {
        if (!best || playerValue(cands[i]) > playerValue(best[0])) best = [cands[i]];
      }
    }
    if (best) return best;
    if (buyerCtx.overSecondApron || buyerCtx.size - 2 + 1 < MIN_ROSTER) return null;
    for (var a = 0; a < cands.length; a++) {
      for (var b = a + 1; b < cands.length; b++) {
        var sum = salaryM(cands[a]) + salaryM(cands[b]);
        if (salaryMatchOk(buyerCtx, inSal, sum)) return [cands[a], cands[b]];
      }
    }
    return null;
  }

  function starDistribution(pool, teamIds) {
    var dist = { "0": 0, "1": 0, "2": 0, "3+": 0 };
    var byTeam = {};
    for (var i = 0; i < teamIds.length; i++) byTeam[teamIds[i]] = 0;
    for (var j = 0; j < pool.length; j++) {
      var p = pool[j];
      if (p && byTeam[p.teamId] !== undefined && (p.ovr || 0) >= SUPERSTAR_OVR) byTeam[p.teamId]++;
    }
    for (var k in byTeam) {
      var n = byTeam[k];
      dist[n >= 3 ? "3+" : String(n)]++;
    }
    return { dist: dist, byTeam: byTeam };
  }

  function pushMarketLog(career, text) {
    if (!career) return;
    if (!career.officeState || typeof career.officeState !== "object") return;
    if (!Array.isArray(career.officeState.marketLog)) career.officeState.marketLog = [];
    career.officeState.marketLog.unshift(String(text).slice(0, 200));
    if (career.officeState.marketLog.length > 12) career.officeState.marketLog.length = 12;
  }

  // --- Trade Deadline orgánico (reemplaza swaps aleatorios). playersList = pool en memoria (QA) o null (carrera real) ---
  function runOrganicDeadline(leagueTeams, season, playersList, userPid, opts) {
    var o = opts || {};
    var pool = playersList || CD.getAllPlayers();
    var isReal = !playersList;
    var teamIds = leagueTeams.map(function (t) { return t.id; });
    var standings = (season && season.standings) || {};
    var career = o.career || (isReal ? CD.state.career : null);
    var userListed = !!(isReal && career && career.officeState && career.officeState.tradeRequest && career.officeState.tradeRequest.status === "listed");
    var maxTrades = CD.rng.int(1, 4);
    var trades = [];
    var blocked = [];
    var moved = {};
    var ctxCache = {};
    function ctxOf(id) {
      if (!ctxCache[id]) ctxCache[id] = teamContext(id, pool, standings);
      return ctxCache[id];
    }
    for (var i = 0; i < pool.length; i++) ensureTraits(pool[i]);

    // Candidatos: solo jugadores que su club realmente pondría en el mercado.
    var cands = [];
    for (var t = 0; t < teamIds.length; t++) {
      var sc = ctxOf(teamIds[t]);
      for (var r = 0; r < sc.roster.length; r++) {
        var p = sc.roster[r];
        if (p.contract && p.contract.tenDay) continue;
        if (p.id === userPid && !userListed) continue;
        var pw = playerWillingness(p, sc, null);
        var sw = sellerWillingness(p, sc, { playerWillingness: pw });
        if (p.id === userPid && userListed) sw = Math.max(sw, 70);
        if (sw >= 55 && (p.ovr || 0) >= 68) cands.push({ p: p, sellerId: sc.teamId, sw: sw });
      }
    }
    cands.sort(function (a, b) { return (b.p.ovr || 0) - (a.p.ovr || 0) + (CD.rng.next() - 0.5) * 6; });

    var attempts = 0;
    for (var c = 0; c < cands.length && trades.length < maxTrades && attempts < 60; c++) {
      var cand = cands[c];
      if (moved[cand.p.id]) continue;
      var sellerCtx = ctxOf(cand.sellerId);
      var buyers = teamIds.filter(function (id) { return id !== cand.sellerId && ctxOf(id).direction !== "rebuild"; });
      buyers.sort(function (a, b) {
        return (cand.p.ovr - bestAtPos(ctxOf(b), cand.p.pos)) - (cand.p.ovr - bestAtPos(ctxOf(a), cand.p.pos));
      });
      for (var bi = 0; bi < Math.min(4, buyers.length) && trades.length < maxTrades; bi++) {
        attempts++;
        var buyerCtx = ctxOf(buyers[bi]);
        var protect = [userPid];
        var outgoing = buildOutgoingPackage(buyerCtx, cand.p, protect);
        if (!outgoing) {
          if (buyerCtx.overSecondApron && blocked.length < 4) blocked.push(buyerCtx.teamId + " (2.º apron) no pudo armar un paquete legal por " + cand.p.name + ".");
          continue;
        }
        if (outgoing.some(function (op) { return moved[op.id]; })) continue;
        var sizeBuyer = buyerCtx.size - outgoing.length + 1;
        var sizeSeller = sellerCtx.size - 1 + outgoing.length;
        if (sizeBuyer < MIN_ROSTER || sizeBuyer > MAX_ROSTER || sizeSeller < MIN_ROSTER || sizeSeller > MAX_ROSTER) continue;
        var ev = evaluateThreeGates({ target: cand.p, sellerCtx: sellerCtx, buyerCtx: buyerCtx, outgoing: outgoing });
        if (!ev.ok) {
          if (blocked.length < 4 && (cand.p.ovr || 0) >= 80) blocked.push(ev.reason);
          continue;
        }
        // Ejecutar
        var oldBuyerStars = buyerCtx.stars;
        cand.p.teamId = buyerCtx.teamId;
        moved[cand.p.id] = true;
        for (var oi = 0; oi < outgoing.length; oi++) { outgoing[oi].teamId = sellerCtx.teamId; moved[outgoing[oi].id] = true; }
        if (isReal && CD.market && CD.market.contracts && CD.market.contracts.updatePlayerRecord) {
          CD.market.contracts.updatePlayerRecord(cand.p.id, { teamId: buyerCtx.teamId });
          for (var ui = 0; ui < outgoing.length; ui++) CD.market.contracts.updatePlayerRecord(outgoing[ui].id, { teamId: sellerCtx.teamId });
        }
        if (isReal && career && cand.p.id === career.playerId) {
          var oldTeam = career.teamId;
          career.teamId = buyerCtx.teamId;
          if (career.officeState && career.officeState.tradeRequest) career.officeState.tradeRequest.status = "done";
          if (CD.applyTeamTheme && CD.getTeamById) try { CD.applyTeamTheme(CD.getTeamById(buyerCtx.teamId)); } catch (e) {}
          if (CD.career && CD.career.coachOffice && CD.career.coachOffice.onTeamChanged) CD.career.coachOffice.onTeamChanged(oldTeam, buyerCtx.teamId);
        }
        ctxCache[buyerCtx.teamId] = null;
        ctxCache[sellerCtx.teamId] = null;
        var newStars = ctxOf(buyerCtx.teamId).stars;
        var why = sellerCtx.direction === "rebuild" ? "reconstrucción" : (yearsLeftOf(cand.p) <= 1 ? "último año de contrato" : "el jugador pidió salir");
        var rec = {
          teamA: sellerCtx.teamId, outA: cand.p.name, teamB: buyerCtx.teamId,
          outB: outgoing.map(function (x) { return x.name; }).join(" + "),
          reason: sellerCtx.teamId + " (" + why + ") envía a " + cand.p.name + " a " + buyerCtx.teamId + ": él aceptó el destino.",
          superteam: (cand.p.ovr || 0) >= SUPERSTAR_OVR && newStars >= 3 && oldBuyerStars < 3
        };
        if (rec.superteam) rec.reason += " Nace un Big 3 orgánico (banca más corta y nómina " + ctxOf(buyerCtx.teamId).payroll + "M).";
        trades.push(rec);
        break;
      }
    }

    // Intentos de estrellas que NO ocurrieron (transparencia): contendientes preguntan por la mejor estrella ajena.
    var contenders = teamIds.filter(function (id) { return ctxOf(id).direction === "contend"; });
    for (var ci = 0; ci < Math.min(2, contenders.length) && blocked.length < 4; ci++) {
      var bc = ctxOf(contenders[ci]);
      var starT = null;
      for (var si = 0; si < pool.length; si++) {
        var sp = pool[si];
        if (sp.teamId !== bc.teamId && teamIds.indexOf(sp.teamId) >= 0 && sp.id !== userPid && (sp.ovr || 0) >= SUPERSTAR_OVR && !moved[sp.id]) {
          if (!starT || sp.ovr > starT.ovr) starT = sp;
        }
      }
      if (!starT) continue;
      var pk = buildOutgoingPackage(bc, starT, [userPid]) || [];
      var ev2 = evaluateThreeGates({ target: starT, sellerCtx: ctxOf(starT.teamId), buyerCtx: bc, outgoing: pk });
      if (!ev2.ok) blocked.push(bc.teamId + " intentó traer a " + starT.name + ", pero: " + ev2.reason);
    }

    if (season) {
      season.organicDeadline = { trades: trades.length, blocked: blocked.slice(0, 4) };
      if (Array.isArray(season.recentNews)) {
        season.recentNews.unshift({ date: season.date, text: "Trade Deadline orgánico: " + trades.length + " traspaso(s)." + (blocked[0] ? " " + blocked[0] : "") });
      }
    }
    if (career) {
      for (var ti = 0; ti < trades.length; ti++) pushMarketLog(career, "Traspaso: " + trades[ti].reason);
      for (var bl = 0; bl < Math.min(2, blocked.length); bl++) pushMarketLog(career, "Sin acuerdo: " + blocked[bl]);
      if (CD.career && CD.career.tactics && CD.career.tactics.pushLeagueFeed && isReal) {
        for (var fi = 0; fi < Math.min(3, trades.length); fi++) {
          CD.career.tactics.pushLeagueFeed(career, { date: season && season.date, tag: trades[fi].superteam ? "Big 3" : "Traspaso", text: trades[fi].reason });
        }
        if (blocked[0]) CD.career.tactics.pushLeagueFeed(career, { date: season && season.date, tag: "Mercado", text: blocked[0] });
      }
    }
    return { done: trades.length, trades: trades, blocked: blocked };
  }

  // Filtro para la IA semanal (liga de 30): ambas partes deben querer, y respetar NTC.
  function checkProposalGates(teamA, teamB, pA, pB) {
    var pool = CD.getAllPlayers();
    var standings = (CD.state.season && CD.state.season.standings) || {};
    var ctxA = teamContext(teamA, pool, standings);
    var ctxB = teamContext(teamB, pool, standings);
    var checks = [[pA, ctxA, ctxB], [pB, ctxB, ctxA]];
    for (var i = 0; i < checks.length; i++) {
      var p = checks[i][0], from = checks[i][1], to = checks[i][2];
      var t = getTraits(p);
      var pw = playerWillingness(p, from, to);
      var sw = sellerWillingness(p, from, { playerWillingness: pw });
      if (sw <= 20) return { ok: false, reason: from.teamId + " declaró intocable a " + p.name + "." };
      if (t.hasNoTradeClause && pw < 60) return { ok: false, reason: p.name + " vetó el traspaso (no-trade)." };
      if (pw < 30) return { ok: false, reason: p.name + " no quiere salir." };
    }
    return { ok: true };
  }

  // Búsqueda de refuerzo pedida a la Directiva: solo informa lo que el mercado real permite.
  function scoutReinforcement(teamId, need) {
    var pool = CD.getAllPlayers();
    var standings = (CD.state.season && CD.state.season.standings) || {};
    var buyerCtx = teamContext(teamId, pool, standings);
    var options = [];
    var reasons = {};
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i];
      if (!p.teamId || p.teamId === teamId || p.teamId === "FA") continue;
      if (need && need !== "any" && p.pos !== need) continue;
      if ((p.ovr || 0) < bestAtPos(buyerCtx, p.pos) + 2) continue;
      var sCtx = teamContext(p.teamId, pool, standings);
      var pk = buildOutgoingPackage(buyerCtx, p, [CD.state.career && CD.state.career.playerId]) || [];
      var ev = evaluateThreeGates({ target: p, sellerCtx: sCtx, buyerCtx: buyerCtx, outgoing: pk });
      if (ev.ok && pk.length) options.push({ id: p.id, name: p.name, teamId: p.teamId, ovr: p.ovr, pos: p.pos });
      else reasons["g" + ev.gate] = (reasons["g" + ev.gate] || 0) + 1;
      if (options.length >= 3) break;
    }
    return { options: options, blockedByGate: reasons, buyer: { payroll: buyerCtx.payroll, overSecondApron: buyerCtx.overSecondApron, stars: buyerCtx.stars } };
  }

  return {
    SUPERSTAR_OVR: SUPERSTAR_OVR,
    capRules: capRules,
    salaryM: salaryM,
    getTraits: getTraits,
    ensureTraits: ensureTraits,
    playerValue: playerValue,
    teamContext: teamContext,
    sellerWillingness: sellerWillingness,
    playerWillingness: playerWillingness,
    marketLabel: marketLabel,
    buyerEvaluation: buyerEvaluation,
    evaluateThreeGates: evaluateThreeGates,
    buildOutgoingPackage: buildOutgoingPackage,
    starDistribution: starDistribution,
    runOrganicDeadline: runOrganicDeadline,
    checkProposalGates: checkProposalGates,
    scoutReinforcement: scoutReinforcement
  };
})();
