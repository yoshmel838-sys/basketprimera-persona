window.CD = window.CD || {};
CD.match = CD.match || {};

CD.match.core = (function () {
  var g = null;

  function makeBackupPlayer(teamId, idx) {
    var posList = ["PG", "SG", "SF", "PF", "C"];
    var pos = posList[idx % 5];
    return {
      id: "p_backup_" + teamId + "_" + (idx + 1),
      name: "Suplente " + teamId + " #" + (idx + 1),
      teamId: teamId,
      pos: pos,
      pos2: null,
      age: 24,
      heightCm: pos === "C" ? 210 : (pos === "PF" ? 204 : (pos === "SF" ? 199 : 191)),
      weightKg: 95,
      number: 30 + idx,
      ovr: 68,
      potential: 72,
      archetype: "Dos vías",
      attr: {
        closeShot: 66, layup: 68, dunk: 64, post: 60, mid: 68, three: 66, ft: 72,
        handle: 66, pass: 66, offBall: 68, offReb: 60, defReb: 66,
        perimeterD: 68, interiorD: 66, steal: 64, block: 60,
        speed: 70, strength: 68, vertical: 68, stamina: 75, durability: 82, clutch: 65, iq: 68
      },
      tendencies: { drive: 40, three: 35, mid: 35, post: 20, pass: 45, foul: 28, gamble: 25 },
      badges: [],
      contract: { salaries: { "2026-27": 1.8 }, option: null, guaranteed: false, birdYears: 0, noTrade: false, tradeEligibleFrom: "2026-12-15" },
      verified: false
    };
  }

  function ensureRoster(teamId, ensurePlayerId) {
    var roster = CD.getTeamRoster(teamId).slice();
    var added = 0;
    while (roster.length < 5) {
      roster.push(makeBackupPlayer(teamId, added++));
    }
    if (ensurePlayerId) {
      var found = false;
      for (var i = 0; i < roster.length; i++) {
        if (roster[i].id === ensurePlayerId) { found = true; break; }
      }
      if (!found) {
        var myP = CD.getMyPlayer();
        if (myP) roster.unshift(myP);
      }
    }
    return roster;
  }

  function pickFiveFromRoster(roster, ensurePlayerId) {
    var five = [];
    var used = {};
    if (ensurePlayerId) {
      for (var i = 0; i < roster.length; i++) {
        if (roster[i].id === ensurePlayerId) {
          five.push(roster[i]);
          used[roster[i].id] = true;
          break;
        }
      }
    }
    for (var j = 0; j < roster.length && five.length < 5; j++) {
      if (!used[roster[j].id]) {
        five.push(roster[j]);
        used[roster[j].id] = true;
      }
    }
    return five;
  }

  function createGame(userTeamId, oppTeamId, userPlayerId, seasonGameId, isQuickPlay) {
    var isQaRunning = !!(CD.qa && CD.qa.simulator && CD.qa.simulator.isRunning && CD.qa.simulator.isRunning());
    var isCareerMatch = !isQuickPlay && !isQaRunning && CD.state.career && userPlayerId && CD.state.career.playerId === userPlayerId;
    var qMin = isCareerMatch ? 12 : ((CD.state.settings && CD.state.settings.quarterMinutes) || 3);
    var scaled = CD.data.rules.getScaledRules(qMin);
    var homeTeam = CD.getTeamById(userTeamId);
    var awayTeam = CD.getTeamById(oppTeamId);
    var homeRoster = ensureRoster(homeTeam.id, userPlayerId);
    var awayRoster = ensureRoster(awayTeam.id, null);
    var homeLineup = pickFiveFromRoster(homeRoster, userPlayerId);
    var awayLineup = pickFiveFromRoster(awayRoster, null);

    var box = {};
    var energy = {};
    var fatigue = {};
    var foulOut = {};
    var badgeHits = {};
    var takeover = {};
    var all = homeRoster.concat(awayRoster);
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      box[p.id] = CD.engine.stats.emptyLine(p);
      energy[p.id] = 100;
      fatigue[p.id] = 0;
      foulOut[p.id] = false;
      badgeHits[p.id] = {};
      all[i].id && (takeover[all[i].id] = 0);
    }

    // Subfase 5.2: aplicar energía inicial de weeklyLoad y buffs de preparación solo para el jugador de carrera (no en QA)
    var isQaRunning = !!(CD.qa && CD.qa.simulator && CD.qa.simulator.isRunning && CD.qa.simulator.isRunning());
    var isCareerUser = !isQaRunning && CD.state.career && userPlayerId && CD.state.career.playerId === userPlayerId;
    var prepMods = (isCareerUser && CD.career && CD.career.training && CD.career.training.getNextGameModifiers)
      ? CD.career.training.getNextGameModifiers()
      : { startEnergy: 100, penalty: 0, overloaded: false, speedPenalty: 0, scoutingBonus: 0 };
    if (isCareerUser && prepMods.startEnergy < 100 && energy[userPlayerId] !== undefined) {
      energy[userPlayerId] = prepMods.startEnergy;
      fatigue[userPlayerId] = 100 - prepMods.startEnergy;
    }

    // Pack 2 (P2.1 & P2.2): arquetipo de Takeover, rivalidad principal y retos de partido
    var archId = (isCareerUser && CD.state.career && CD.state.career.takeoverArchetype)
      ? CD.state.career.takeoverArchetype
      : ((CD.data.rules && CD.data.rules.recommendTakeoverArchetype) ? CD.data.rules.recommendTakeoverArchetype(homeLineup[0]) : "sharpshooter");
    var userObj = null;
    for (var ui = 0; ui < homeRoster.length; ui++) {
      if (homeRoster[ui].id === userPlayerId) { userObj = homeRoster[ui]; break; }
    }
    var primaryRival = (isCareerUser && CD.career && CD.career.rivalries && CD.career.rivalries.findPrimaryRival)
      ? CD.career.rivalries.findPrimaryRival(awayTeam.id, userObj ? userObj.pos : "PG")
      : null;
    var rivalRec = (primaryRival && CD.career && CD.career.rivalries) ? CD.career.rivalries.getRival(primaryRival.id) : null;
    var rivalryHeat = rivalRec ? (rivalRec.heat || 0) : 0;
    var rivalryBand = (CD.career && CD.career.rivalries) ? CD.career.rivalries.getBand(rivalryHeat) : { id: "none", label: "Sin rivalidad", icon: "•", color: "#98a6bd" };
    var matchChallenges = (isCareerUser && CD.career && CD.career.rivalries && CD.career.rivalries.generateMatchChallenges)
      ? CD.career.rivalries.generateMatchChallenges({
          quarterMinutes: scaled.quarterMinutes,
          difficulty: (CD.state.settings && CD.state.settings.difficulty) || "pro",
          rival: primaryRival,
          rivalryHeat: rivalryHeat,
          pos: userObj ? userObj.pos : "PG",
          isKeyMoments: false
        })
      : [];

    g = {
      homeTeam: homeTeam,
      awayTeam: awayTeam,
      homeRoster: homeRoster,
      awayRoster: awayRoster,
      homeLineup: homeLineup,
      awayLineup: awayLineup,
      userPlayerId: userPlayerId || homeLineup[0].id,
      quarter: 1,
      quarterMinutes: scaled.quarterMinutes,
      quarterSeconds: scaled.quarterSeconds,
      otSeconds: scaled.otSeconds,
      scaledRules: scaled,
      timeLeft: scaled.quarterSeconds,
      shotClock: 24,
      possession: "home", // home = user team
      deadBall: true, // Inicio de partido permite cambios inmediatos
      score: { home: 0, away: 0 },
      teamFouls: { home: 0, away: 0 },
      teamFoulsFinal2: { home: 0, away: 0 },
      timeouts: { home: scaled.timeoutsTotales, away: scaled.timeoutsTotales },
      timeoutsUsedQ4: { home: 0, away: 0 },
      timeoutsUsedFinal3: { home: 0, away: 0 },
      timeoutsUsedOT: { home: 0, away: 0 },
      activeBoost: { home: null, away: null }, // { id, name, possessionsLeft, contestBonus, shotBonus, tovMult }
      advancedFrontcourt: false,
      pendingSubs: { home: [], away: [] }, // [{ outId, inId }]
      box: box,
      energy: energy,
      fatigue: fatigue,
      foulOut: foulOut,
      badgeHits: badgeHits,
      takeover: takeover,
      teamTakeover: { home: 0, away: 0 },
      takeoverActive: { home: false, away: false },
      takeoverPossLeft: { home: 0, away: 0 },
      takeoverCooldown: { home: 0, away: 0 },
      takeoverExtended: { home: false, away: false },
      inactivePoss: { home: 0, away: 0 },
      lastBadgeFlash: [],
      log: [],
      finished: false,
      winner: null,
      ballHolderId: userPlayerId || homeLineup[0].id,
      // Máquina de estados: setup -> call -> defenseReaction -> read -> execute -> rebound -> end
      phase: "call",
      currentPlay: null,
      defenseScheme: "man",
      currentRead: null,
      decisionsUsed: 0,
      recentUserPlays: [],
      difficulty: (CD.state.settings && CD.state.settings.difficulty) || "pro",
      userStreakPts: 0,
      playIsRead: false,
      doubleDynamic: false,
      userInGame: true,
      userEjected: false,
      seasonGameId: seasonGameId || null,
      _seasonRecorded: false,
      isCareerUserGame: !!isCareerUser,
      officeMods: (isCareerUser && CD.career && CD.career.coachOffice && CD.career.coachOffice.getMatchModifiers) ? CD.career.coachOffice.getMatchModifiers() : { posOverride: null, roleLabel: null, minDelta: 0, suspended: false },
      scoutingBonus: prepMods.scoutingBonus || 0,
      overloadSpeedPenalty: prepMods.speedPenalty || 0,
      overloadActive: !!prepMods.overloaded,
      freeThrowState: null, // { shooterId, side, total, shotIndex, remaining, isAndOne, clutch }
      possessionsPlayed: 0,
      takeoverArchetype: archId,
      primaryRival: primaryRival,
      rivalryHeat: rivalryHeat,
      rivalryBand: rivalryBand,
      challenges: matchChallenges,
      userConsecutiveMakes: 0,
      userBestStreakMakes: 0,
      q4StartTov: null,
      q4StartScore: null,
      keyMoments: { active: false, pauses: 0, maxPauses: 3, usedTriggers: {}, lastSummary: null, lastReason: null, lastLabel: null },
      lastChallengeToast: null,
      // Pack 5: Teammate Grade, Playoff context & ajuste de serie (1 partido)
      gradeScore: 50,
      gradeEvents: [],
      gradeRewardClaimed: false,
      lastGradeToast: null,
      playoffCtx: (isCareerUser && CD.career && CD.career.tactics && CD.state.season)
        ? CD.career.tactics.detectPlayoffContext(CD.state.season, homeTeam.id) : null,
      seriesAdjustment: (isCareerUser && CD.state.career && CD.state.career.seriesAdjustment)
        ? CD.state.career.seriesAdjustment : null,
      // Pack 6: Coach Mode, rachas / Momentum (unansweredRun) y tema Copa
      coachMode: !!(CD.state.settings && CD.state.settings.coachMode),
      unansweredRun: { side: null, pts: 0 },
      lastAiAutoTimeoutPoss: -99,
      homeRunBonus: 0,
      isCupKnockout: false,
      courtThemeOverride: null
    };

    if (isCareerUser && g.playoffCtx && g.playoffCtx.isGame7) {
      addLog("🔥 JUEGO 7 — TODO O NADA.", "accent");
    } else if (isCareerUser && g.playoffCtx && g.playoffCtx.isElimination) {
      addLog("⚠️ JUEGO DE ELIMINACIÓN — máxima intensidad en cancha.", "accent");
    }
    if (isCareerUser && g.seriesAdjustment && CD.career && CD.career.tactics) {
      var saObj = CD.career.tactics.getSeriesAdjustmentById(g.seriesAdjustment.id);
      if (saObj) addLog("Ajuste de serie activo: " + saObj.label + ".", "good");
    }

    if (isCareerUser && prepMods.overloaded) {
      addLog("⚠️ Sobrecarga física: empiezas con " + prepMods.startEnergy + "% de energía y -3% velocidad/timing temporal.", "bad");
    } else if (isCareerUser && prepMods.penalty > 0) {
      addLog("Carga semanal activa: empiezas con " + prepMods.startEnergy + "% de energía (-" + prepMods.penalty + ").", "normal");
    }
    if (isCareerUser && prepMods.scoutingBonus > 0) {
      addLog("Sesión de Video activa: +" + Math.round(prepMods.scoutingBonus * 100) + "% lectura/defensa rival en este partido.", "good");
    }
    if (isCareerUser && primaryRival && rivalryHeat >= 25) {
      addLog("DUELO VS " + primaryRival.name + " · " + rivalryBand.label + " (calor " + rivalryHeat + "/100).", "accent");
    }

    addLog("¡Salto inicial! " + homeTeam.city + " " + homeTeam.name + " vs " + awayTeam.city + " " + awayTeam.name +
      " (" + scaled.quarterMinutes + "m/cuarto, TO: " + scaled.timeoutsTotales + ", P≈" + scaled.estimatedPoss + ").", "accent");
    return g;
  }

  function getGame() { return g; }

  function getRoster(side) {
    if (!g) return [];
    return side === "away" ? g.awayRoster : g.homeRoster;
  }

  function getLineup(side) {
    if (!g) return [];
    return side === "away" ? g.awayLineup : g.homeLineup;
  }

  function getBench(side) {
    var roster = getRoster(side);
    var lineup = getLineup(side);
    var onIds = {};
    for (var i = 0; i < lineup.length; i++) onIds[lineup[i].id] = true;
    var bench = [];
    for (var j = 0; j < roster.length; j++) {
      if (!onIds[roster[j].id] && !g.foulOut[roster[j].id]) {
        bench.push(roster[j]);
      }
    }
    return bench;
  }

  function getPlayerById(id) {
    if (!g) return null;
    var all = g.homeRoster.concat(g.awayRoster);
    for (var i = 0; i < all.length; i++) {
      if (all[i].id === id) return all[i];
    }
    return null;
  }

  function isUserOnCourt() {
    if (!g) return false;
    for (var i = 0; i < g.homeLineup.length; i++) {
      if (g.homeLineup[i].id === g.userPlayerId) return true;
    }
    return false;
  }

  function setPlayerEnergy(id, val) {
    if (!g) return;
    var e = CD.engine.ratings.clamp(val, 0, 100);
    g.energy[id] = e;
    g.fatigue[id] = 100 - e;
  }

  function say(eventType, vars, fallback) {
    if (CD.data && CD.data.commentary && typeof CD.data.commentary.pick === "function") {
      return CD.data.commentary.pick(eventType, vars);
    }
    return fallback;
  }

  function setBanner(text, kind, shake) {
    if (!g) return;
    g.lastBanner = { id: Date.now() + Math.random(), text: text, kind: kind || "accent", shake: !!shake };
  }

  function addLog(text, kind) {
    if (!g) return;
    g.log.unshift({
      q: g.quarter,
      clock: formatClock(g.timeLeft),
      text: text,
      kind: kind || "normal"
    });
    if (g.log.length > 60) g.log.pop();
  }

  function formatClock(sec) {
    var s = Math.max(0, Math.floor(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ":" + (r < 10 ? "0" : "") + r;
  }

  function getEnergyDrain(player, usedBall, pressDefense) {
    var fCfg = CD.data.rules.fatigue;
    var stam = (player.attr && player.attr.stamina) || 75;
    var usage = usedBall ? fCfg.drainUsageBonus : 0;
    var press = pressDefense ? fCfg.drainPressBonus : 0;
    var side = player.teamId === g.awayTeam.id ? "away" : "home";
    var multTakeover = g.takeoverActive[side] ? fCfg.drainTakeoverMult : 1.0;
    var raw = (fCfg.drainBase + usage + press - (stam / 100) * fCfg.drainStaminaFactor) * g.scaledRules.escalaPos * multTakeover;
    return CD.engine.ratings.clamp(raw, fCfg.drainMin, fCfg.drainMax);
  }

  function applyPossessionFatigue(usagePlayerId, pressDefense) {
    var fCfg = CD.data.rules.fatigue;
    var onIds = {};
    var active = g.homeLineup.concat(g.awayLineup);
    for (var i = 0; i < active.length; i++) {
      var p = active[i];
      onIds[p.id] = true;
      var used = p.id === usagePlayerId;
      var isPress = pressDefense && p.teamId === (g.possession === "home" ? g.awayTeam.id : g.homeTeam.id);
      var drain = getEnergyDrain(p, used, isPress);
      setPlayerEnergy(p.id, (g.energy[p.id] !== undefined ? g.energy[p.id] : 100) - drain);
    }
    var all = g.homeRoster.concat(g.awayRoster);
    var benchRec = fCfg.benchRecoveryBase * g.scaledRules.escalaPos;
    for (var j = 0; j < all.length; j++) {
      var bp = all[j];
      if (!onIds[bp.id]) {
        setPlayerEnergy(bp.id, (g.energy[bp.id] !== undefined ? g.energy[bp.id] : 100) + benchRec);
      }
    }
  }

  function tickActiveBoost(side) {
    var b = g.activeBoost[side];
    if (!b) return;
    b.possessionsLeft--;
    if (b.possessionsLeft <= 0) {
      g.activeBoost[side] = null;
      if (side === "home") addLog("Finalizó el ajuste táctico: " + b.name + ".", "normal");
    }
  }

  function getActiveBoost(side) {
    return (g && g.activeBoost && g.activeBoost[side]) || null;
  }

  // Invariante: exactamente 5 jugadores distintos por equipo en cancha
  function assertValidLineup(side) {
    var lineup = getLineup(side);
    var seen = {};
    var clean = [];
    for (var i = 0; i < lineup.length; i++) {
      var p = lineup[i];
      if (p && !seen[p.id] && !g.foulOut[p.id]) {
        seen[p.id] = true;
        clean.push(p);
      }
    }
    if (clean.length < 5) {
      var roster = getRoster(side);
      for (var j = 0; j < roster.length && clean.length < 5; j++) {
        if (!seen[roster[j].id] && !g.foulOut[roster[j].id]) {
          seen[roster[j].id] = true;
          clean.push(roster[j]);
        }
      }
    }
    if (clean.length > 5) clean = clean.slice(0, 5);
    if (side === "away") g.awayLineup = clean;
    else g.homeLineup = clean;
  }

  function applySubImmediate(side, outId, inId) {
    var lineup = getLineup(side);
    var roster = getRoster(side);
    if (outId === inId) return { ok: false, reason: "Es el mismo jugador." };
    var outIdx = -1;
    for (var i = 0; i < lineup.length; i++) {
      if (lineup[i].id === outId) { outIdx = i; break; }
    }
    if (outIdx < 0) return { ok: false, reason: "El jugador que sale no está en cancha." };
    for (var k = 0; k < lineup.length; k++) {
      if (lineup[k].id === inId) return { ok: false, reason: "El jugador que entra ya está en cancha." };
    }
    if (g.foulOut[inId]) return { ok: false, reason: "El jugador está expulsado." };
    var inPlayer = null;
    for (var r = 0; r < roster.length; r++) {
      if (roster[r].id === inId) { inPlayer = roster[r]; break; }
    }
    if (!inPlayer) return { ok: false, reason: "Jugador no encontrado en la plantilla." };

    var outPlayer = lineup[outIdx];
    lineup[outIdx] = inPlayer;
    assertValidLineup(side);
    if (g.ballHolderId === outId) {
      g.ballHolderId = inId;
    }
    g.userInGame = isUserOnCourt();
    addLog("Cambio (" + (side === "home" ? g.homeTeam.id : g.awayTeam.id) + "): entra " + inPlayer.name + " por " + outPlayer.name + ".", "normal");
    return { ok: true, queued: false };
  }

  function requestSub(side, outId, inId) {
    if (!g || g.finished) return { ok: false, reason: "El partido ha terminado." };
    if (outId === inId) return { ok: false, reason: "Selecciona dos jugadores distintos." };
    if (g.foulOut[inId]) return { ok: false, reason: "El jugador está expulsado." };
    if (g.deadBall) {
      return applySubImmediate(side, outId, inId);
    }
    // Durante jugada viva: queda en cola y se aplica en el próximo balón muerto
    var q = g.pendingSubs[side];
    for (var i = 0; i < q.length; i++) {
      if (q[i].outId === outId) { q[i].inId = inId; addLog("Cambio en cola actualizado.", "normal"); return { ok: true, queued: true }; }
    }
    q.push({ outId: outId, inId: inId });
    var outP = getPlayerById(outId);
    var inP = getPlayerById(inId);
    addLog("Cambio en cola: " + (inP ? inP.name : inId) + " por " + (outP ? outP.name : outId) + " (en el próximo balón muerto).", "normal");
    return { ok: true, queued: true };
  }

  function applyPendingSubs() {
    var sides = ["home", "away"];
    for (var s = 0; s < sides.length; s++) {
      var side = sides[s];
      var q = g.pendingSubs[side];
      while (q && q.length > 0) {
        var req = q.shift();
        applySubImmediate(side, req.outId, req.inId);
      }
      assertValidLineup(side);
    }
  }

  function runAutoRotations() {
    if (!g || g.finished || !g.deadBall) return;
    var threshold = CD.data.rules.fatigue.autoSubEnergyThreshold; // 35
    var allowUserSub = !!(CD.state.settings && CD.state.settings.autoSubUser);
    var sides = ["home", "away"];
    for (var s = 0; s < sides.length; s++) {
      var side = sides[s];
      var lineup = getLineup(side);
      var bench = getBench(side);
      if (!bench.length) continue;
      for (var i = 0; i < lineup.length; i++) {
        var p = lineup[i];
        if (side === "home" && p.id === g.userPlayerId && !allowUserSub) continue;
        var e = g.energy[p.id] !== undefined ? g.energy[p.id] : 100;
        var fouls = (g.box[p.id] && g.box[p.id].pf) || 0;
        var foulTrouble = (g.quarter === 1 && fouls >= 2) || (g.quarter === 2 && fouls >= 3) || (g.quarter === 3 && fouls >= 4) || fouls >= 5;
        if (e < threshold || foulTrouble) {
          // Buscar mejor suplente con energía >= 60 y sin problemas graves de faltas
          var best = null;
          for (var b = 0; b < bench.length; b++) {
            var cand = bench[b];
            var ce = g.energy[cand.id] !== undefined ? g.energy[cand.id] : 100;
            if (ce < 55) continue;
            if (!best || (cand.ovr || 65) + (cand.pos === p.pos ? 6 : 0) > (best.ovr || 65) + (best.pos === p.pos ? 6 : 0)) {
              best = cand;
            }
          }
          if (best) {
            applySubImmediate(side, p.id, best.id);
            bench = getBench(side);
          }
        }
      }
    }
  }

  function canCallTimeout(side) {
    if (!g || g.finished) return { ok: false, reason: "Partido finalizado." };
    var sr = g.scaledRules;
    if ((g.timeouts[side] || 0) <= 0) return { ok: false, reason: "Sin tiempos muertos disponibles." };
    if (g.quarter === 4 && g.timeoutsUsedQ4[side] >= sr.timeoutsQ4Max) {
      return { ok: false, reason: "Tope de " + sr.timeoutsQ4Max + " tiempos muertos en Q4 alcanzado." };
    }
    if ((g.quarter === 4 && g.timeLeft <= sr.ventanaFinal3) && g.timeoutsUsedFinal3[side] >= sr.timeoutsFinal3Max) {
      return { ok: false, reason: "Tope de " + sr.timeoutsFinal3Max + " tiempos muertos en el cierre alcanzado." };
    }
    if (g.quarter > 4 && g.timeoutsUsedOT[side] >= sr.timeoutsOTMax) {
      return { ok: false, reason: "Tope de " + sr.timeoutsOTMax + " tiempos muertos en prórroga alcanzado." };
    }
    return { ok: true, reason: null };
  }

  function callTimeout(side, boostId) {
    var check = canCallTimeout(side);
    if (!check.ok) return check;
    var sr = g.scaledRules;
    g.timeouts[side]--;
    if (g.quarter === 4) g.timeoutsUsedQ4[side]++;
    if (g.quarter === 4 && g.timeLeft <= sr.ventanaFinal3) g.timeoutsUsedFinal3[side]++;
    if (g.quarter > 4) g.timeoutsUsedOT[side]++;

    g.deadBall = true;
    applyPendingSubs();

    // 1. Recupera +14 de energía (tope 100) a los 5 en cancha del equipo que lo pide
    var rec = CD.data.rules.fatigue.timeoutRecovery;
    var lineup = getLineup(side);
    for (var i = 0; i < lineup.length; i++) {
      var pid = lineup[i].id;
      setPlayerEnergy(pid, (g.energy[pid] !== undefined ? g.energy[pid] : 100) + rec);
    }

    // 2. Reduce Takeover/racha rival en -25%
    var oppSide = side === "home" ? "away" : "home";
    g.teamTakeover[oppSide] = Math.max(0, (g.teamTakeover[oppSide] || 0) * 0.75);
    var oppLineup = getLineup(oppSide);
    for (var k = 0; k < oppLineup.length; k++) {
      var oid = oppLineup[k].id;
      g.takeover[oid] = Math.max(0, (g.takeover[oid] || 0) * 0.75);
    }

    // 3. Ajuste táctico por 3 posesiones
    var boostCfg = boostId && CD.data.rules.timeoutBoosts[boostId];
    if (boostCfg) {
      g.activeBoost[side] = Object.assign({ possessionsLeft: boostCfg.possessions }, boostCfg);
    }

    // 4. Reiniciar racha sin respuesta tras tiempo muerto
    if (g.unansweredRun) { g.unansweredRun.side = null; g.unansweredRun.pts = 0; }
    g.homeRunBonus = 0;

    // 5. Avance a media cancha en ventanaFinal2 de Q4/OT sin alterar negativamente 24/14s
    var adv = false;
    if (g.quarter >= 4 && g.timeLeft <= sr.ventanaFinal2 && g.possession === side) {
      g.advancedFrontcourt = true;
      adv = true;
    }

    addLog("Tiempo muerto (" + (side === "home" ? g.homeTeam.id : g.awayTeam.id) + "): +14 EN a quinteto, -25% racha rival" +
      (boostCfg ? ", ajuste «" + boostCfg.name + "» (3 pos)" : "") +
      (adv ? ", balón avanzado a media cancha." : "."), "accent");
    return { ok: true, advanced: adv, boost: g.activeBoost[side] };
  }

  function consumeShotClock(sec) {
    g.shotClock = Math.max(0, g.shotClock - sec);
    advanceClock(sec);
    if (g.finished) return false;
    if (g.shotClock <= 0 && g.possession === "home") {
      var holder = getPlayerById(g.ballHolderId) || g.homeLineup[0];
      g.box[holder.id].tov++;
      addLog("¡Violación de 24 segundos! Pérdida de " + holder.name + ".", "bad");
      g.deadBall = true;
      applyPendingSubs();
      switchPossession();
      return false;
    }
    return true;
  }

  function getBonusLimit() {
    if (!g) return 5;
    return g.quarter > 4 ? g.scaledRules.bonusOT : g.scaledRules.bonusQuarter;
  }

  function isTeamInBonus(defSide) {
    if (!g) return false;
    var limit = getBonusLimit();
    if ((g.teamFouls[defSide] || 0) >= limit) return true;
    if (g.timeLeft <= g.scaledRules.ventanaFinal2 && (g.teamFoulsFinal2[defSide] || 0) >= (g.scaledRules.bonusFinal2 || 2)) {
      return true;
    }
    return false;
  }

  function isFoulTrouble(playerId) {
    if (!g || !g.box[playerId]) return false;
    var pf = g.box[playerId].pf || 0;
    if (g.foulOut[playerId]) return false;
    return (g.quarter === 1 && pf >= 2) ||
      (g.quarter === 2 && pf >= 3) ||
      (g.quarter === 3 && pf >= 4) ||
      pf >= 5;
  }

  function isClutchTime() {
    if (!g) return false;
    return g.quarter >= 4 && g.timeLeft <= g.scaledRules.ventanaFinal2 && Math.abs(g.score.home - g.score.away) <= 5;
  }

  function canIntentionalFoul() {
    if (!g || g.finished || g.possession !== "away") return false;
    return g.quarter >= 4 && g.timeLeft <= g.scaledRules.ventanaFinal2 && g.score.home < g.score.away;
  }

  function handleFoulOut(player, side) {
    g.foulOut[player.id] = true;
    addLog(say("ejected", { player: player.name }, "¡EXPULSADO! " + player.name + " comete su 6.ª falta personal."), "bad");
    setBanner("EXPULSADO", "bad", true);
    if (side === "home" && player.id === g.userPlayerId) {
      g.userEjected = true;
    }
    // Sustitución automática obligatoria por el mejor suplente elegible (priorizando posición)
    var bench = getBench(side);
    if (bench.length > 0) {
      var best = bench[0];
      for (var i = 1; i < bench.length; i++) {
        var scoreA = (best.ovr || 65) + (best.pos === player.pos ? 8 : 0);
        var scoreB = (bench[i].ovr || 65) + (bench[i].pos === player.pos ? 8 : 0);
        if (scoreB > scoreA) best = bench[i];
      }
      applySubImmediate(side, player.id, best.id);
    } else {
      assertValidLineup(side);
    }
  }

  function recordPersonalFoul(player, side, isOffensive) {
    if (!g || !player || !g.box[player.id]) return false;
    g.box[player.id].pf++;
    var pf = g.box[player.id].pf;
    var bonusAdded = false;
    if (!isOffensive) {
      g.teamFouls[side] = (g.teamFouls[side] || 0) + 1;
      if (g.timeLeft <= g.scaledRules.ventanaFinal2) {
        g.teamFoulsFinal2[side] = (g.teamFoulsFinal2[side] || 0) + 1;
      }
      bonusAdded = true;
    }
    if (pf >= (CD.data.rules.foulOutLimit || 6)) {
      handleFoulOut(player, side);
    } else if (isFoulTrouble(player.id)) {
      addLog("Precaución: " + player.name + " acumula " + pf + " faltas personales.", "normal");
    }
    if (bonusAdded && isTeamInBonus(side)) {
      var oppName = side === "home" ? g.awayTeam.id : g.homeTeam.id;
      addLog("¡" + oppName + " entra en BONUS!", "accent");
    }
    return bonusAdded;
  }

  function calcFoulChanceForPlay(defender, defSide, base, contact, intentional) {
    var defProf = CD.match.ai.getDefenseProfile(defender);
    var agg = CD.engine.ratings.clamp((((defender.tendencies && defender.tendencies.foul) || 30) / 100) + (defProf.foulBonus || 0), 0, 1);
    var disc = CD.engine.ratings.clamp(((defender.attr && defender.attr.iq) || 70) / 100, 0, 1);
    return CD.engine.ratings.calcFoulProbV2({
      base: base,
      contact: contact,
      aggression: agg,
      defEnergy: g.energy[defender.id],
      discipline: disc,
      intentional: !!intentional
    });
  }

  function startFreeThrows(shooter, side, count, isAndOne) {
    g.deadBall = true;
    g.freeThrowState = {
      shooterId: shooter.id,
      side: side,
      total: count,
      shotIndex: 1,
      remaining: count,
      isAndOne: !!isAndOne,
      clutch: isClutchTime()
    };
    g.phase = "free_throw";
    addLog(shooter.name + " irá a la línea de tiros libres (" + count + (isAndOne ? ", And-One" : "") + ").", "accent");
  }

  function shootFreeThrow(tRes) {
    if (!g || !g.freeThrowState) return null;
    var ft = g.freeThrowState;
    var shooter = getPlayerById(ft.shooterId);
    var isUserShooter = shooter.id === g.userPlayerId && !g.userEjected;
    var effT = tRes;
    if (!effT) {
      var ftBase = 0.72 + CD.rng.range(-0.18, 0.22);
      effT = { t: CD.engine.ratings.clamp(ftBase, 0.15, 1.0), green: ftBase > 0.90 };
    }
    var p = CD.engine.ratings.calcFreeThrowProbV2({
      ftAttr: (shooter.attr && shooter.attr.ft) || 75,
      tRes: effT,
      energy: g.energy[shooter.id],
      clutch: ft.clutch,
      hasClutchBadge: false
    });
    var made = CD.rng.chance(p);
    g.box[shooter.id].fta++;
    if (made) {
      g.box[shooter.id].ftm++;
      g.box[shooter.id].pts += 1;
      addTakeover(ft.side, CD.data.rules.takeover.gains.ftMade, false);
      syncScore();
      addLog("Tiro libre " + ft.shotIndex + "/" + ft.total + ": ¡" + shooter.name + " ANOTA!" + (effT.green ? " (¡VERDE!)" : ""), "good");
    } else {
      addLog("Tiro libre " + ft.shotIndex + "/" + ft.total + ": " + shooter.name + " falla.", "bad");
    }

    var wasLast = ft.remaining <= 1;
    ft.shotIndex++;
    ft.remaining--;

    if (!wasLast) {
      // Tiros libres intermedios no generan rebote
      return { made: made, done: false, rebound: false };
    }

    // Último tiro libre de la serie
    var offSide = ft.side;
    var offLineup = getLineup(offSide);
    var defLineup = getLineup(offSide === "home" ? "away" : "home");
    g.freeThrowState = null;

    if (made) {
      g.deadBall = true;
      switchPossession();
      return { made: true, done: true, rebound: false };
    } else {
      g.deadBall = false;
      resolveRebound(offLineup, defLineup, false, isUserShooter ? effT.t : 0.5);
      return { made: false, done: true, rebound: true };
    }
  }

  function resolveAllAiFreeThrows() {
    var guard = 0;
    while (g && g.freeThrowState && guard < 6) {
      shootFreeThrow(null);
      guard++;
    }
  }

  function getBadgeMeta(id) {
    var list = CD.data.rules.badges || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function evalBadgesForTrigger(player, triggers, isRecord) {
    if (!player || !player.badges || !player.badges.length) return { bonus: 0, names: [] };
    var tierMap = CD.data.rules.badgeTierBonus || { 1: 0.03, 2: 0.06, 3: 0.10, 4: 0.14 };
    var cap = CD.data.rules.badgeBonusCap || 0.18;
    var bonus = 0;
    var names = [];
    for (var i = 0; i < player.badges.length; i++) {
      var b = player.badges[i];
      var meta = getBadgeMeta(b.id);
      if (!meta || triggers.indexOf(meta.trigger) < 0) continue;
      bonus += tierMap[b.tier] || 0.03;
      names.push(meta.name);
      if (isRecord && g.badgeHits && g.badgeHits[player.id]) {
        g.badgeHits[player.id][b.id] = (g.badgeHits[player.id][b.id] || 0) + 1;
      }
    }
    bonus = Math.min(cap, bonus);
    if (isRecord && names.length) {
      g.lastBadgeFlash = names.slice(0, 3);
    }
    return { bonus: bonus, names: names };
  }

  function getTakeoverAttrBonus(player, attrKey, side) {
    if (!g || !player || !g.takeoverActive[side]) return 0;
    if (side === "home" && player.id === g.userPlayerId && CD.data && CD.data.rules && CD.data.rules.getTakeoverArchetype) {
      var arch = CD.data.rules.getTakeoverArchetype(g.takeoverArchetype);
      return (arch && arch.bonuses && arch.bonuses[attrKey]) || 0;
    }
    return CD.data.rules.takeover.attrBonus || 9;
  }

  function addTakeover(side, delta, isSpectacular) {
    if (!g) return;
    var cfg = CD.data.rules.takeover;
    // Pack 2 (P2.2): bonus +10% Takeover frente a Némesis (heat >= 75)
    if (side === "home" && delta > 0 && (g.rivalryHeat || 0) >= 75) {
      delta = delta * 1.10;
    }
    if (g.takeoverActive[side]) {
      // Máximo +5 una sola vez por jugada espectacular durante Takeover activo
      if (isSpectacular && delta > 0 && !g.takeoverExtended[side]) {
        g.teamTakeover[side] = Math.min(cfg.max, g.teamTakeover[side] + cfg.bonusExtendMax);
        g.takeoverExtended[side] = true;
      }
      return;
    }
    if ((g.takeoverCooldown[side] || 0) > 0 && delta > 0) return;
    var next = CD.engine.ratings.clamp((g.teamTakeover[side] || 0) + delta, 0, cfg.max);
    g.teamTakeover[side] = next;
    if (side === "home" && g.takeover) {
      g.takeover[g.userPlayerId] = next;
    }
    if (side === "away" && next >= cfg.max && !g.takeoverActive.away) {
      activateTakeover("away");
    }
  }

  function activateTakeover(side) {
    if (!g || g.takeoverActive[side]) return { ok: false, reason: "Takeover ya está activo." };
    var cfg = CD.data.rules.takeover;
    if ((g.teamTakeover[side] || 0) < cfg.max) return { ok: false, reason: "Takeover no está al 100%." };
    if ((g.takeoverCooldown[side] || 0) > 0) return { ok: false, reason: "En enfriamiento (" + g.takeoverCooldown[side] + " pos)." };
    g.takeoverActive[side] = true;
    g.takeoverPossLeft[side] = cfg.durationPossessions;
    g.takeoverExtended[side] = false;
    g.teamTakeover[side] = cfg.max;
    addLog(say("takeover", { player: side === "home" ? g.homeTeam.name : g.awayTeam.name },
      "🔥 ¡TAKEOVER activado para " + (side === "home" ? g.homeTeam.name : g.awayTeam.name) + "!"), "accent");
    setBanner("¡TAKEOVER!", "accent", true);
    return { ok: true };
  }

  function tickTakeover(side) {
    if (!g) return;
    var cfg = CD.data.rules.takeover;
    if (g.takeoverActive[side]) {
      g.takeoverPossLeft[side]--;
      g.teamTakeover[side] = Math.max(0, g.teamTakeover[side] - cfg.drainPerPossession);
      g.takeoverExtended[side] = false;
      if (g.takeoverPossLeft[side] <= 0) {
        g.takeoverActive[side] = false;
        g.teamTakeover[side] = 0;
        g.takeoverCooldown[side] = cfg.cooldownPossessions;
        if (side === "home" && g.takeover) g.takeover[g.userPlayerId] = 0;
        addLog("Takeover finalizado (" + (side === "home" ? g.homeTeam.id : g.awayTeam.id) + "). Enfriamiento: " + cfg.cooldownPossessions + " pos.", "normal");
      }
    } else if ((g.takeoverCooldown[side] || 0) > 0) {
      g.takeoverCooldown[side]--;
    }
  }

  function advanceClock(seconds) {
    g.timeLeft = Math.max(0, g.timeLeft - seconds);
    if (g.timeLeft <= 0) {
      g.deadBall = true;
      applyPendingSubs();
      if (g.quarter < 4) {
        var nextQ = g.quarter + 1;
        var isHalf = g.quarter === 2;
        var rec = isHalf ? CD.data.rules.fatigue.halftimeRecovery : CD.data.rules.fatigue.quarterRecovery;
        g.quarter = nextQ;
        g.timeLeft = g.quarterSeconds;
        g.teamFouls.home = 0;
        g.teamFouls.away = 0;
        g.teamFoulsFinal2.home = 0;
        g.teamFoulsFinal2.away = 0;
        if (nextQ === 4) {
          var ul = g.box[g.userPlayerId] || { tov: 0 };
          g.q4StartTov = ul.tov || 0;
          g.q4StartScore = { home: g.score.home, away: g.score.away };
        }
        var all = g.homeRoster.concat(g.awayRoster);
        for (var i = 0; i < all.length; i++) {
          setPlayerEnergy(all[i].id, (g.energy[all[i].id] !== undefined ? g.energy[all[i].id] : 100) + rec);
        }
        addLog((isHalf ? "Medio tiempo (+25 EN). " : "Fin de cuarto (+" + rec + " EN). ") + "Comienza Q" + g.quarter + ".", "accent");
        runAutoRotations();
      } else if (g.score.home === g.score.away) {
        if (g.quarter >= 10) {
          // Tope de seguridad: máximo 6 prórrogas
          g.score.home += 1;
          g.finished = true;
          g.phase = "end";
          g.winner = "home";
          addLog("Límite de 6 prórrogas alcanzado: partido cerrado por seguridad.", "accent");
          return;
        }
        g.quarter++;
        g.timeLeft = g.otSeconds;
        g.teamFouls.home = 0;
        g.teamFouls.away = 0;
        g.teamFoulsFinal2.home = 0;
        g.teamFoulsFinal2.away = 0;
        if (nextQ === 4) {
          var ul = g.box[g.userPlayerId] || { tov: 0 };
          g.q4StartTov = ul.tov || 0;
          g.q4StartScore = { home: g.score.home, away: g.score.away };
        }
        var allOt = g.homeRoster.concat(g.awayRoster);
        for (var j = 0; j < allOt.length; j++) {
          setPlayerEnergy(allOt[j].id, (g.energy[allOt[j].id] !== undefined ? g.energy[allOt[j].id] : 100) + CD.data.rules.fatigue.quarterRecovery);
        }
        addLog("¡PRÓRROGA (TE" + (g.quarter - 4) + ") — " + formatClock(g.otSeconds) + "!", "accent");
        runAutoRotations();
      } else {
        g.finished = true;
        g.phase = "end";
        g.winner = g.score.home > g.score.away ? "home" : "away";
        addLog("Final del partido: " + g.homeTeam.id + " " + g.score.home + " - " + g.score.away + " " + g.awayTeam.id + ".", "accent");
      }
    }
  }

  function registerRunPoints(side, pts) {
    if (!g || !pts || pts <= 0) return null;
    if (!g.unansweredRun) g.unansweredRun = { side: null, pts: 0 };
    if (g.unansweredRun.side === side) g.unansweredRun.pts += pts;
    else { g.unansweredRun.side = side; g.unansweredRun.pts = pts; }
    var runPts = g.unansweredRun.pts;
    var isQa = !!(CD.qa && CD.qa.simulator && CD.qa.simulator.isRunning && CD.qa.simulator.isRunning());
    // Bono local moderado y acotado (<= +0.02) cuando racha local >= 8
    g.homeRunBonus = (side === "home" && runPts >= 8) ? 0.02 : 0;
    if (side === "home" && runPts >= 8 && !isQa && CD.sfx && CD.sfx.play) {
      CD.sfx.play("crowd");
    }
    // Auto-timeout IA al recibir racha >= 10-0 (respetando cooldown de 12 posesiones)
    var oppSide = side === "home" ? "away" : "home";
    var lastToPoss = Number.isFinite(g.lastAiAutoTimeoutPoss) ? g.lastAiAutoTimeoutPoss : -99;
    if (runPts >= 10 && oppSide === "away" && (g.possessionsPlayed - lastToPoss) >= 12) {
      if (g.timeouts && g.timeouts.away > 0 && canCallTimeout("away").ok) {
        g.lastAiAutoTimeoutPoss = g.possessionsPlayed;
        callTimeout("away", "defense");
        if (!isQa) addLog("Tiempo muerto automático de " + g.awayTeam.id + " para cortar la racha " + runPts + "-0.", "accent");
        return { autoTimeout: true, runPts: runPts };
      }
    }
    if (runPts >= 12 && !isQa) {
      setBanner("¡RACHA ARROLLADORA! " + runPts + "-0", side === "home" ? "good" : "bad", true);
    }
    return { autoTimeout: false, runPts: runPts };
  }

  function syncScore() {
    var prevH = g.score.home || 0;
    var prevA = g.score.away || 0;
    g.score.home = CD.engine.stats.sumPoints(g.box, g.homeTeam.id);
    g.score.away = CD.engine.stats.sumPoints(g.box, g.awayTeam.id);
    var dH = g.score.home - prevH;
    var dA = g.score.away - prevA;
    if (dH > 0 && dA === 0) registerRunPoints("home", dH);
    else if (dA > 0 && dH === 0) registerRunPoints("away", dA);
  }

  function switchPossession() {
    g.possessionsPlayed++;
    g.possession = g.possession === "home" ? "away" : "home";
    g.shotClock = 24;
    g.advancedFrontcourt = false;
    g.decisionsUsed = 0;
    g.currentPlay = null;
    g.currentRead = null;
    g.phase = "call";
    applyPendingSubs();
    runAutoRotations();
    g.userInGame = isUserOnCourt();
    if (g.possession === "home") {
      g.ballHolderId = g.userInGame ? g.userPlayerId : g.homeLineup[0].id;
    } else {
      g.ballHolderId = CD.match.ai.pickShooter(g.awayLineup).id;
    }
    tickActiveBoost(g.possession === "home" ? "away" : "home");
    tickTakeover(g.possession === "home" ? "away" : "home");
  }

  function getPlayDisabledReason(play, player) {
    if (!play) return null;
    if (play.minDunk && ((player.attr && player.attr.dunk) || 0) < play.minDunk) {
      return "Requiere Mate " + play.minDunk + "+ (tienes " + ((player.attr && player.attr.dunk) || 0) + ")";
    }
    return null;
  }

  function pickDefenseReaction(play) {
    var count = 0;
    for (var i = 0; i < g.recentUserPlays.length; i++) {
      if (g.recentUserPlays[i] === play.id) count++;
    }
    var schemes = ["man", "drop", "switch", "double", "zone", "press"];
    if (count >= 3) {
      return play.weakVs && play.weakVs.length ? CD.rng.pick(play.weakVs) : "double";
    }
    return CD.rng.pick(schemes);
  }

  function callOffensePlay(playId) {
    if (!g || g.finished || g.possession !== "home") return;
    var play = CD.data.getPlayById(playId);
    if (!play) return;
    var user = getPlayerById(g.userPlayerId);
    var reason = getPlayDisabledReason(play, user);
    if (reason) return;

    g.deadBall = false;
    g.currentPlay = play;
    g.decisionsUsed++;
    g.recentUserPlays.push(play.id);
    if (g.recentUserPlays.length > 5) g.recentUserPlays.shift();

    // Pacing ajustado a ~14.4s totales por posesión (call 3..6s + read 4..6s + execute 3..4s)
    if (!consumeShotClock(CD.rng.int(3, 6))) return;

    var rx = CD.match.ai.pickDefenseReaction(play, g.recentUserPlays, {
      difficulty: g.difficulty,
      userStreakPts: g.userStreakPts,
      userTakeoverActive: g.takeoverActive.home
    });
    g.defenseScheme = rx.scheme;
    g.playIsRead = !!rx.isRead;
    g.doubleDynamic = !!rx.isDoubleDynamic;
    g.phase = "read";
    var sch = CD.data.defensiveSchemes[g.defenseScheme];
    addLog("Llamas: " + play.name + ". La defensa responde con " + sch.label + ".", "accent");
    if (g.playIsRead && CD.match.ai.getDifficultyConfig(g.difficulty).repeatReadBonus > 0) {
      addLog("¡La defensa rival ya lee ese sistema! (+" + CD.match.ai.getDifficultyConfig(g.difficulty).repeatReadBonus + " contestación/intercepción)", "bad");
    }
    if (g.doubleDynamic) {
      addLog("¡DOBLE MARCA dinámica sobre ti! Dobla el balón al compañero abierto (+15% pase).", "accent");
    }
  }

  function chooseRead(readId) {
    if (!g || g.finished || g.possession !== "home" || !g.currentPlay) return;
    g.currentRead = readId;
    g.decisionsUsed++;

    if (readId === "reset") {
      if (!consumeShotClock(4)) return;
      if (g.decisionsUsed >= 3) {
        addLog("Sin tiempo para reiniciar: debes ejecutar.", "normal");
      } else {
        g.phase = "call";
        g.currentPlay = null;
        g.currentRead = null;
        addLog("Reinicias el ataque con " + g.shotClock + "s en el reloj.", "normal");
        return;
      }
    }

    if (!consumeShotClock(CD.rng.int(4, 6))) return;
    g.phase = "execute";
  }

  function resolveRebound(offTeam, defTeam, userBoxOut, userTimingVal) {
    var candidates = offTeam.concat(defTeam);
    var weights = [];
    var total = 0;
    for (var i = 0; i < candidates.length; i++) {
      var p = candidates[i];
      var isOff = offTeam.indexOf(p) >= 0;
      var rebKey = isOff ? "offReb" : "defReb";
      var pSide = p.teamId === g.homeTeam.id ? "home" : "away";
      var attrVal = Math.min(99, (p.attr[rebKey] || (isOff ? 60 : 65)) + getTakeoverAttrBonus(p, rebKey, pSide));
      var hustleVal = (p.attr && Number.isFinite(Number(p.attr.hustle))) ? Number(p.attr.hustle) : 70;
      var isUser = p.id === g.userPlayerId;
      var tVal = isUser && typeof userTimingVal === "number" ? userTimingVal : CD.rng.range(0.35, 0.85);
      var w = CD.engine.ratings.reboundWeight(attrVal, p.heightCm || 200, isUser && userBoxOut, tVal) * (1 + (hustleVal - 70) * 0.003);
      if (!isOff) w *= 1.9;
      weights.push(w);
      total += w;
    }
    var r = CD.rng.next() * total;
    var acc = 0;
    var winner = candidates[0];
    for (var j = 0; j < candidates.length; j++) {
      acc += weights[j];
      if (r <= acc) { winner = candidates[j]; break; }
    }
    g.box[winner.id].reb++;
    var offWon = offTeam.indexOf(winner) >= 0;
    if (offWon) g.box[winner.id].orb = (g.box[winner.id].orb || 0) + 1;
    else g.box[winner.id].drb = (g.box[winner.id].drb || 0) + 1;
    var winSide = winner.teamId === g.homeTeam.id ? "home" : "away";
    addTakeover(winSide, offWon ? CD.data.rules.takeover.gains.offReb : CD.data.rules.takeover.gains.defReb, offWon);
    if (g.isCareerUserGame && winner.id === g.userPlayerId) checkChallengesLive();
    addLog("Rebote " + (offWon ? "ofensivo" : "defensivo") + " de " + winner.name + ".", winner.teamId === g.homeTeam.id ? "good" : "normal");
    if (offWon) {
      g.shotClock = 14;
      g.decisionsUsed = 0;
      g.currentPlay = null;
      g.currentRead = null;
      g.ballHolderId = winner.id;
      g.phase = "call";
    } else {
      switchPossession();
    }
    return winner;
  }

  function getMatchupDefender(attacker) {
    var defLineup = attacker.teamId === g.homeTeam.id ? g.awayLineup : g.homeLineup;
    for (var i = 0; i < defLineup.length; i++) {
      if (defLineup[i].pos === attacker.pos) return defLineup[i];
    }
    return defLineup[0];
  }

  function calcPlayAttr(player, play) {
    var sum = 0;
    var attrs = play.attrs || {};
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        sum += ((player.attr && player.attr[k]) || 65) * attrs[k];
      }
    }
    return sum || 68;
  }

  function executeUserOffense(tRes) {
    if (!g || g.finished || !g.currentPlay) return;
    var play = g.currentPlay;
    var readId = g.currentRead || "finish_shot";
    var actor = isUserOnCourt() ? getPlayerById(g.userPlayerId) : g.homeLineup[0];
    var defender = getMatchupDefender(actor);
    var defProf = CD.match.ai.getDefenseProfile(defender);
    var diff = CD.match.ai.getDifficultyConfig(g.difficulty);
    var isPass = readId === "pass_roll" || readId === "pass_pop" || readId === "kick_out" || readId === "extra_pass";
    var homeBoost = getActiveBoost("home");
    var awayBoost = getActiveBoost("away");

    var separation = 22;
    if (actor.attr && Number.isFinite(Number(actor.attr.speedWithBall))) {
      separation += (Number(actor.attr.speedWithBall) - 70) * 0.15;
    }
    if (play.strongVs && play.strongVs.indexOf(g.defenseScheme) >= 0) separation += 18;
    if (play.weakVs && play.weakVs.indexOf(g.defenseScheme) >= 0) separation -= 14;
    if (isPass && g.defenseScheme === "double") separation += 26;
    if (g.doubleDynamic && !isPass) separation -= 18;
    if (awayBoost && awayBoost.contestBonus) separation -= 16;

    var readBonus = g.playIsRead ? diff.repeatReadBonus : 0;
    var defHelpAttr = (defender.attr && Number.isFinite(Number(defender.attr.helpD))) ? Number(defender.attr.helpD) : 70;
    var helpBonus = (CD.rng.chance(diff.helpTend) ? (8 + defProf.helpBonus) : defProf.helpBonus) + (defHelpAttr - 70) * 0.12;

    var tovExtra = CD.engine.ratings.fatigueTurnoverExtra(g.energy[actor.id]);
    var secAttr = (actor.attr && Number.isFinite(Number(actor.attr.ballSecurity))) ? Number(actor.attr.ballSecurity) : 70;
    var secRelief = (secAttr - 70) * 0.001;
    var interceptBonus = (g.playIsRead ? diff.repeatInterceptBonus : 0) + (isPass ? defProf.interceptBonus : 0);
    var passRelief = (isPass && g.defenseScheme === "double") ? -0.15 : 0;
    var tovProb = CD.engine.ratings.clamp(
      ((play.baseTurnover || 0.06) + tovExtra + interceptBonus + passRelief - secRelief) * ((homeBoost && homeBoost.tovMult) || 1.0),
      0.01, 0.45
    );

    applyPossessionFatigue(actor.id, g.defenseScheme === "press");

    if (CD.rng.chance(tovProb)) {
      // 25% de pérdidas en penetración/poste son faltas ofensivas (no suman al bonus rival)
      var isOffFoul = (zoneHint(play) === "rim") && CD.rng.chance(0.25);
      g.box[actor.id].tov++;
      if (isOffFoul) {
        addLog("Falta ofensiva de " + actor.name + " en " + play.name + " (no suma al bonus rival).", "bad");
        recordPersonalFoul(actor, "home", true);
      } else {
        g.box[defender.id].stl++;
        addLog("Pérdida de " + actor.name + " en " + play.name + (g.playIsRead ? " (sistema leído por " + defProf.label + ")." : "."), "bad");
      }
      if (actor.id === g.userPlayerId) {
        g.userStreakPts = 0;
        if (g.isCareerUserGame && CD.career && CD.career.tactics) CD.career.tactics.applyGradeEvent(g, "turnover");
      }
      g.deadBall = true;
      consumeShotClock(CD.rng.int(3, 5));
      if (!g.finished) switchPossession();
      return;
    }

    if (g.isCareerUserGame && CD.career && CD.career.tactics && !g._isQa) {
      CD.career.tactics.recordLineupPossession(CD.state.career, g.homeLineup);
    }

    var shooter = actor;
    var zone = play.shotZone || "mid";
    if (isPass) {
      var mates = g.homeLineup.filter(function (p) { return p.id !== actor.id; });
      shooter = CD.rng.pick(mates) || actor;
      zone = (readId === "kick_out" || readId === "pass_pop") ? "three" : "rim";
    } else if (readId === "drive_rim" || readId === "finish_layup") {
      zone = "rim";
    }

    var shotType = zone === "three" ? ((play.id === "step_back" || play.id === "buzzer_beater") ? "three_moving" : "three_open") : zone;
    var shotAttrKey = zone === "three" ? "three" : (zone === "rim" ? (play.id === "dunk" || play.id === "alley_oop" ? "dunk" : "layup") : "mid");
    var shotAttr = isPass ? (shooter.attr[zone === "three" ? "three" : "layup"] || 72) : calcPlayAttr(actor, play);
    // Pack Editor: sub-atributos reales pullUp & postFade
    if (!isPass && shooter.attr) {
      if ((shotType === "three_moving" || zone === "mid") && Number.isFinite(Number(shooter.attr.pullUp))) {
        shotAttr += (Number(shooter.attr.pullUp) - 70) * 0.12;
      }
      if ((play.id.indexOf("post") >= 0 || play.id.indexOf("fade") >= 0) && Number.isFinite(Number(shooter.attr.postFade))) {
        shotAttr += (Number(shooter.attr.postFade) - 70) * 0.15;
      }
    }
    var toBonusOff = isPass ? Math.max(getTakeoverAttrBonus(actor, "pass", "home"), getTakeoverAttrBonus(shooter, shotAttrKey, "home")) : getTakeoverAttrBonus(actor, shotAttrKey, "home");
    var rawDefAttr = zone === "rim" ? ((defender.attr.interiorD || 68) + defProf.intBonus) : ((defender.attr.perimeterD || 68) + defProf.perimBonus);
    if (zone !== "rim" && defender.attr && Number.isFinite(Number(defender.attr.lateralQuickness))) {
      rawDefAttr += (Number(defender.attr.lateralQuickness) - 70) * 0.12;
    }
    if (zone === "three" && defProf.cornerThreeGap) rawDefAttr += defProf.cornerThreeGap;
    var contactMit = (zone === "rim" && shooter.attr && Number.isFinite(Number(shooter.attr.contactFinish)))
      ? Math.max(0, (Number(shooter.attr.contactFinish) - 70) * 0.15) : 0;
    var contest = CD.engine.ratings.calcContestV2({
      defAttr: rawDefAttr + defProf.contestBonus,
      speedAttr: defender.attr.speed || 70,
      helpBonus: helpBonus,
      readBonus: readBonus,
      defMult: diff.defMult,
      separation: separation + contactMit + (g.scoutingBonus ? Math.round(g.scoutingBonus * 100) * 2 : 0),
      defEnergy: g.energy[defender.id]
    });
    var shotBonus = (homeBoost && homeBoost.shotBonus) || 0;
    var badgeTriggers = [zone === "three" ? "three" : (zone === "rim" ? "rim" : "mid")];
    if (play.id === "dunk" || play.id === "alley_oop") badgeTriggers.push("dunk");
    if (isPass) badgeTriggers.push("pass");
    if (isClutchTime()) badgeTriggers.push("clutch");
    var badgeEval = evalBadgesForTrigger(shooter, badgeTriggers, true);
    var pMake = CD.engine.ratings.calcShotProbV2({
      shotType: shotType,
      shotAttr: Math.min(99, shotAttr + toBonusOff),
      tRes: tRes || { t: 0.5, green: false },
      badgeBonus: badgeEval.bonus,
      takeoverBonus: g.takeoverActive.home ? 0.06 : 0,
      contest: contest,
      offEnergy: g.energy[shooter.id]
    });
    pMake = CD.engine.ratings.clamp(pMake + shotBonus, 0.05, 0.96);

    var foulBase = zone === "three" ? 0.015 : (zone === "mid" ? 0.035 : 0.100);
    var foulContact = (play.id === "draw_foul" ? 0.030 : (zone === "rim" ? 0.030 : (zone === "mid" ? 0.025 : 0.020)));
    var drawFoulAttr = (shooter.attr && Number.isFinite(Number(shooter.attr.drawFoul))) ? Number(shooter.attr.drawFoul) : 70;
    var pFoul = CD.engine.ratings.clamp(calcFoulChanceForPlay(defender, "away", foulBase, foulContact, false) + ((drawFoulAttr - 70) * 0.0012), 0.01, 0.48);
    var fouledOnShot = CD.rng.chance(pFoul);
    var made = CD.rng.chance(pMake);

    if (fouledOnShot) {
      g.deadBall = true;
      recordPersonalFoul(defender, "away", false);
      advanceClock(CD.rng.int(2, 4));
      if (g.finished) return;
      if (made) {
        // And-One: cuenta canasta + 1 TL
        var ptsAO = zone === "three" ? 3 : 2;
        g.box[shooter.id].fga++;
        g.box[shooter.id].fgm++;
        if (zone === "three") { g.box[shooter.id].tpa++; g.box[shooter.id].tpm++; }
        g.box[shooter.id].pts += ptsAO;
        if (isPass) g.box[actor.id].ast++;
        if (g.isCareerUserGame && CD.career && CD.career.tactics) {
          if (isPass && actor.id === g.userPlayerId) CD.career.tactics.applyGradeEvent(g, "assist");
          if (shooter.id === g.userPlayerId) CD.career.tactics.applyGradeEvent(g, "andOne");
        }
        if (shooter.id === g.userPlayerId) {
          g.userStreakPts += ptsAO;
          g.userConsecutiveMakes = (g.userConsecutiveMakes || 0) + 1;
          g.userBestStreakMakes = Math.max(g.userBestStreakMakes || 0, g.userConsecutiveMakes);
        }
        syncScore();
        if (g.isCareerUserGame) checkChallengesLive();
        addLog("¡AND-ONE de " + shooter.name + "! Falta de " + defender.name + ".", "good");
        startFreeThrows(shooter, "home", 1, true);
      } else {
        // Falta en el tiro fallado: no suma FGA; 2 o 3 TL
        addLog("Falta en el tiro de " + defender.name + " sobre " + shooter.name + ".", "accent");
        startFreeThrows(shooter, "home", zone === "three" ? 3 : 2, false);
      }
      return;
    }

    g.box[shooter.id].fga++;
    if (zone === "three") g.box[shooter.id].tpa++;

    if (made) {
      var pts = zone === "three" ? 3 : 2;
      g.box[shooter.id].fgm++;
      if (zone === "three") g.box[shooter.id].tpm++;
      g.box[shooter.id].pts += pts;
      if (isPass) g.box[actor.id].ast++;
      if (g.isCareerUserGame && CD.career && CD.career.tactics) {
        if (isPass && actor.id === g.userPlayerId) CD.career.tactics.applyGradeEvent(g, "assist");
        else if (shooter.id === g.userPlayerId) {
          CD.career.tactics.applyGradeEvent(g, "madeShot");
          if (tRes && tRes.green) CD.career.tactics.applyGradeEvent(g, "greenShot");
        }
      }
      if (shooter.id === g.userPlayerId) {
        g.userStreakPts += pts;
        g.userConsecutiveMakes = (g.userConsecutiveMakes || 0) + 1;
        g.userBestStreakMakes = Math.max(g.userBestStreakMakes || 0, g.userConsecutiveMakes);
      } else {
        g.userStreakPts = 0;
      }
      var tg = CD.data.rules.takeover.gains;
      var tGain = (zone === "three" ? tg.make3 : tg.make2) + (tRes && tRes.green ? (zone === "three" ? tg.greenBonus3 : tg.greenBonus2) : 0);
      if (isPass) tGain += tg.assist;
      addTakeover("home", tGain, zone === "three" || play.id === "dunk" || !!(tRes && tRes.green));
      syncScore();
      if (g.isCareerUserGame) checkChallengesLive();
      g.deadBall = true;
      var evType = (tRes && tRes.green) ? "green" : (play.id === "dunk" ? "dunk" : (zone === "three" ? "make3" : "make2"));
      var msgLine = say(evType, { player: shooter.name, team: g.homeTeam.id, play: play.name },
        "¡" + shooter.name + " anota " + (zone === "three" ? "TRIPLE" : "2 puntos") + "!");
      if (isPass) msgLine = say("assist", { player: actor.name }, "Asistencia de " + actor.name + ".") + " " + msgLine;
      var bTag = badgeEval.names.length ? " ★" + badgeEval.names[0] : "";
      addLog(msgLine + bTag + " [Cont: " + Math.round(contest) + "%]", "good");
      setBanner((tRes && tRes.green) ? "¡VERDE!" : (play.id === "dunk" ? "¡¡MATE!!" : (zone === "three" ? "¡TRIPLE!" : "¡CANASTA!")), "good", play.id === "dunk" || !!(tRes && tRes.green));
      consumeShotClock(CD.rng.int(3, 5));
      if (!g.finished) switchPossession();
    } else {
      if (shooter.id === g.userPlayerId) {
        g.userStreakPts = 0;
        g.userConsecutiveMakes = 0;
        if (g.isCareerUserGame && contest >= 70 && CD.career && CD.career.tactics) {
          CD.career.tactics.applyGradeEvent(g, "badShot");
        }
      }
      addTakeover("home", -CD.data.rules.takeover.losses.miss, false);
      g.deadBall = false;
      addLog(shooter.name + " falla tras " + play.name + " [Cont: " + Math.round(contest) + "%].", "bad");
      consumeShotClock(CD.rng.int(3, 5));
      if (!g.finished) resolveRebound(g.homeLineup, g.awayLineup, play.id === "off_rebound_crash", tRes ? tRes.t : 0.5);
    }
  }

  function resolveUserDefensePlay(playId, tRes) {
    if (!g || g.finished) return;
    var play = CD.data.getPlayById(playId);
    var user = isUserOnCourt() ? getPlayerById(g.userPlayerId) : g.homeLineup[0];
    var shooter = CD.match.ai.pickShooter(g.awayLineup);
    var homeBoost = getActiveBoost("home");
    var awayBoost = getActiveBoost("away");
    var isPress = playId === "def_press" || playId === "def_steal";

    g.deadBall = false;
    applyPossessionFatigue(shooter.id, isPress);

    if (playId === "def_foul") {
      g.deadBall = true;
      recordPersonalFoul(user, "home", false);
      advanceClock(CD.rng.int(1, 2));
      if (g.finished) return;
      if (isTeamInBonus("home")) {
        addLog("Falta táctica de " + user.name + " (en BONUS): 2 tiros libres para " + shooter.name + ".", "bad");
        startFreeThrows(shooter, "away", 2, false);
        resolveAllAiFreeThrows();
      } else {
        // Falta en suelo sin bonus: si shotClock < 14 reinicia a 14, si >= 14 se conserva
        if (g.shotClock < 14) g.shotClock = 14;
        addLog("Falta en el suelo de " + user.name + ". Reposición rival (reloj: " + g.shotClock + "s).", "normal");
      }
      return;
    }

    if (playId === "def_steal" || playId === "def_deny" || playId === "def_press") {
      var userStealEff = Math.min(99, (user.attr.steal || 68) + getTakeoverAttrBonus(user, "steal", "home"));
      var stealSituation = (g.doubleDynamic || g.playIsRead) ? "risk" : ((shooter.attr.handle || 72) >= 82 || (shooter.attr.iq || 70) >= 82 ? "protected" : "neutral");
      var pSteal = CD.engine.ratings.stealProb(userStealEff, shooter.attr.handle || 72, tRes ? tRes.t : 0.5, g.difficulty, stealSituation, g.energy[user.id]);
      if (CD.rng.chance(pSteal)) {
        g.box[user.id].stl++;
        g.box[shooter.id].tov++;
        addTakeover("home", CD.data.rules.takeover.gains.steal, true);
        addTakeover("away", -CD.data.rules.takeover.losses.turnover, false);
        g.deadBall = true;
        if (g.isCareerUserGame) checkChallengesLive();
        addLog(say("steal", { player: user.name }, "¡ROBO de " + user.name + "!"), "good");
        setBanner("¡ROBO!", "good", true);
        advanceClock(CD.rng.int(8, 12));
        if (!g.finished) switchPossession();
        return;
      }
      var timingT = tRes ? tRes.t : 0.5;
      var badReach = timingT < 0.35;
      if (badReach && CD.rng.chance(CD.engine.ratings.clamp(0.25 + (g.energy[user.id] < 35 ? 0.05 : 0), 0.25, 0.35))) {
        g.deadBall = true;
        recordPersonalFoul(user, "home", false);
        if (isTeamInBonus("home")) {
          addLog("Falta personal de " + user.name + " (en BONUS): 2 tiros libres para " + shooter.name + ".", "bad");
          startFreeThrows(shooter, "away", 2, false);
          resolveAllAiFreeThrows();
          return;
        } else {
          if (g.shotClock < 14) g.shotClock = 14;
          addLog("Falta en el suelo de " + user.name + " (reloj: " + g.shotClock + "s).", "bad");
          return;
        }
      } else if (badReach) {
        addLog(user.name + " llega tarde: el rival le supera (" + (CD.rng.next() < 0.70 ? "blown by" : "desvío") + ").", "bad");
      }
    }

    var aiPlay = CD.match.ai.choosePlay(g.awayLineup, true, shooter);
    var zone = aiPlay === "shot_three" ? "three" : (aiPlay === "drive_rim" ? "rim" : "mid");
    var attrKey = zone === "three" ? "three" : (zone === "rim" ? "layup" : "mid");
    var tovP = 0.13 + CD.engine.ratings.fatigueTurnoverExtra(g.energy[shooter.id]);
    if (CD.rng.chance(tovP)) {
      g.box[shooter.id].tov++;
      g.box[user.id].stl++;
      g.deadBall = true;
      addLog(say("turnover", { player: shooter.name }, "Pérdida de " + shooter.name + "."), "good");
      advanceClock(CD.rng.int(10, 15));
      if (!g.finished) switchPossession();
      return;
    }
    var defAttrKey = zone === "rim" ? "interiorD" : "perimeterD";
    var defAttr = Math.min(99, (user.attr[defAttrKey] || 68) + getTakeoverAttrBonus(user, defAttrKey, "home"));
    var defSpeed = Math.min(99, Math.max(25, Math.round((user.attr.speed || 70) * (1 - (g.overloadSpeedPenalty || 0)))) + getTakeoverAttrBonus(user, "speed", "home"));
    var contest = CD.engine.ratings.calcContestV2({
      defAttr: defAttr,
      speedAttr: defSpeed,
      helpBonus: 8 + (g.scoutingBonus ? Math.round(g.scoutingBonus * 100) : 0),
      readBonus: 0,
      defMult: 1.08 + ((homeBoost && homeBoost.contestBonus) || 0),
      separation: 12,
      defEnergy: g.energy[user.id]
    });
    var aiT = CD.match.ai.aiTiming(shooter.attr[attrKey], shooter.attr.iq);
    var pMake = CD.engine.ratings.calcShotProbV2({
      shotType: zone === "three" ? "three_open" : zone,
      shotAttr: shooter.attr[attrKey] || 72,
      tRes: aiT,
      badgeBonus: 0,
      takeoverBonus: g.takeoverActive.away ? 0.05 : 0,
      contest: contest,
      offEnergy: g.energy[shooter.id]
    });
    pMake = CD.engine.ratings.clamp(pMake + ((awayBoost && awayBoost.shotBonus) || 0), 0.05, 0.96);

    var foulBase = zone === "three" ? 0.015 : (zone === "mid" ? 0.035 : 0.100);
    var pFoul = calcFoulChanceForPlay(user, "home", foulBase, zone === "rim" ? 0.030 : (zone === "mid" ? 0.025 : 0.020), false);
    var made = CD.rng.chance(pMake);
    if (CD.rng.chance(pFoul)) {
      g.deadBall = true;
      recordPersonalFoul(user, "home", false);
      advanceClock(CD.rng.int(6, 10));
      if (g.finished) return;
      if (made) {
        g.box[shooter.id].fga++;
        g.box[shooter.id].fgm++;
        if (zone === "three") { g.box[shooter.id].tpa++; g.box[shooter.id].tpm++; }
        g.box[shooter.id].pts += zone === "three" ? 3 : 2;
        syncScore();
        startFreeThrows(shooter, "away", 1, true);
      } else {
        startFreeThrows(shooter, "away", zone === "three" ? 3 : 2, false);
      }
      resolveAllAiFreeThrows();
      return;
    }

    g.box[shooter.id].fga++;
    if (zone === "three") g.box[shooter.id].tpa++;

    if (made) {
      g.box[shooter.id].fgm++;
      if (zone === "three") g.box[shooter.id].tpm++;
      g.box[shooter.id].pts += zone === "three" ? 3 : 2;
      syncScore();
      g.deadBall = true;
      addLog(shooter.name + " (" + g.awayTeam.id + ") anota " + (zone === "three" ? "TRIPLE" : "2 puntos") + ".", "bad");
      advanceClock(CD.rng.int(12, 16));
      if (!g.finished) switchPossession();
    } else {
      g.deadBall = false;
      addLog("Parada defensiva: " + shooter.name + " falla su tiro.", "good");
      advanceClock(CD.rng.int(12, 16));
      if (!g.finished) resolveRebound(g.awayLineup, g.homeLineup, playId === "def_boxout", tRes ? tRes.t : 0.5);
    }
  }

  // Simular una posesión completa (útil cuando el usuario está sentado en banquillo)
  function simOnePossession() {
    if (!g || g.finished) return;
    if (g.possession === "home") {
      var actor = CD.match.ai.pickShooter(g.homeLineup);
      var def = getMatchupDefender(actor);
      var aiPlay = CD.match.ai.choosePlay(g.homeLineup, true, actor);
      var zone = aiPlay === "shot_three" ? "three" : (aiPlay === "drive_rim" ? "rim" : "mid");
      var attrKey = zone === "three" ? "three" : (zone === "rim" ? "layup" : "mid");
      var homeBoost = getActiveBoost("home");
      applyPossessionFatigue(actor.id, false);

      var tovP = (0.13 + CD.engine.ratings.fatigueTurnoverExtra(g.energy[actor.id])) * ((homeBoost && homeBoost.tovMult) || 1.0);
      if (CD.rng.chance(tovP)) {
        g.box[actor.id].tov++;
        g.box[def.id].stl++;
        g.deadBall = true;
        addLog("[SIM] Pérdida de " + actor.name + ".", "bad");
        advanceClock(CD.rng.int(11, 15));
        if (!g.finished) switchPossession();
        return;
      }

      var defAttr = zone === "rim" ? (def.attr.interiorD || 68) : (def.attr.perimeterD || 68);
      var contest = CD.engine.ratings.calcContestV2({
        defAttr: defAttr,
        speedAttr: def.attr.speed || 70,
        helpBonus: 8,
        readBonus: 0,
        defMult: 1.08,
        separation: 12,
        defEnergy: g.energy[def.id]
      });
      var aiT = CD.match.ai.aiTiming(actor.attr[attrKey], actor.attr.iq);
      var pMake = CD.engine.ratings.calcShotProbV2({
        shotType: zone === "three" ? "three_open" : zone,
        shotAttr: actor.attr[attrKey] || 72,
        tRes: aiT,
        badgeBonus: 0,
        takeoverBonus: g.takeoverActive.home ? 0.05 : 0,
        contest: contest,
        offEnergy: g.energy[actor.id]
      });
      pMake = CD.engine.ratings.clamp(pMake + ((homeBoost && homeBoost.shotBonus) || 0), 0.05, 0.96);

      var foulBase = zone === "three" ? 0.015 : (zone === "mid" ? 0.035 : 0.100);
      var pFoul = calcFoulChanceForPlay(def, "away", foulBase, zone === "rim" ? 0.030 : (zone === "mid" ? 0.025 : 0.020), false);
      var made = CD.rng.chance(pMake);
      if (CD.rng.chance(pFoul)) {
        g.deadBall = true;
        recordPersonalFoul(def, "away", false);
        advanceClock(CD.rng.int(6, 10));
        if (g.finished) return;
        if (made) {
          g.box[actor.id].fga++;
          g.box[actor.id].fgm++;
          if (zone === "three") { g.box[actor.id].tpa++; g.box[actor.id].tpm++; }
          g.box[actor.id].pts += zone === "three" ? 3 : 2;
          syncScore();
          startFreeThrows(actor, "home", 1, true);
        } else {
          startFreeThrows(actor, "home", zone === "three" ? 3 : 2, false);
        }
        resolveAllAiFreeThrows();
        return;
      }

      g.box[actor.id].fga++;
      if (zone === "three") g.box[actor.id].tpa++;
      if (made) {
        g.box[actor.id].fgm++;
        if (zone === "three") g.box[actor.id].tpm++;
        g.box[actor.id].pts += zone === "three" ? 3 : 2;
        syncScore();
        g.deadBall = true;
        addLog("[SIM] " + actor.name + " anota " + (zone === "three" ? "TRIPLE" : "2 pts") + ".", "good");
        advanceClock(CD.rng.int(12, 16));
        if (!g.finished) switchPossession();
      } else {
        g.deadBall = false;
        addLog("[SIM] " + actor.name + " falla.", "normal");
        advanceClock(CD.rng.int(12, 16));
        if (!g.finished) resolveRebound(g.homeLineup, g.awayLineup, false, 0.5);
      }
    } else {
      resolveUserDefensePlay("def_man", CD.match.ai.aiTiming(72, 72));
    }
  }

  function simUntilUserEnters(maxPoss) {
    var limit = maxPoss || 120;
    var count = 0;
    while (g && !g.finished && !isUserOnCourt() && count < limit) {
      simOnePossession();
      count++;
      if (g.deadBall && !g.finished) {
        applyPendingSubs();
        g.userInGame = isUserOnCourt();
      }
    }
    return count;
  }

  function zoneHint(play) {
    return (play && play.shotZone) || "mid";
  }

  function checkChallengesLive() {
    if (!g || !CD.career || !CD.career.rivalries || !CD.career.rivalries.evaluateChallenges) return;
    var done = CD.career.rivalries.evaluateChallenges(g, false);
    if (done && done.length) {
      g.lastChallengeToast = "🏆 Reto cumplido: " + done[0].label + " (+10 Takeover)";
      addLog(g.lastChallengeToast, "accent");
    }
  }

  // Pack 2 (P2.3): Modo Solo momentos clave (Play Key Moments)
  function startKeyMomentsMode() {
    if (!g) return null;
    if (!g.keyMoments) {
      g.keyMoments = { active: true, pauses: 0, maxPauses: 3, usedTriggers: {}, lastSummary: null, lastReason: null, lastLabel: null };
    } else {
      g.keyMoments.active = true;
    }
    if (g.isCareerUserGame && CD.career && CD.career.rivalries && CD.career.rivalries.generateMatchChallenges) {
      var hasWinQ4 = g.challenges && g.challenges.some(function (ch) { return ch.id === "win_q4"; });
      if (!hasWinQ4 && Array.isArray(g.challenges) && g.challenges.length < 3) {
        g.challenges.push({
          id: "win_q4",
          label: "Ganar el parcial del Q4",
          text: "Ganar el parcial del Q4",
          target: 1,
          progress: 0,
          completed: false,
          liveTakeoverClaimed: false,
          rewardClaimed: false,
          reward: { xp: Math.round(40 * (CD.career.rivalries.DIFF_MULT[g.difficulty] || 1)), xpGroup: "defense", followers: Math.round(120 * (CD.career.rivalries.DIFF_MULT[g.difficulty] || 1)), funds: Math.round(160 * (CD.career.rivalries.DIFF_MULT[g.difficulty] || 1)), relKey: "coach", relDelta: 2, liveTakeover: 10 }
        });
      }
    }
    return skipToNextKeyMoment();
  }

  function checkMilestoneNear(uLine, qm) {
    if (!uLine) return false;
    var ptsGap = qm <= 3 ? 2 : 4;
    if ((uLine.pts >= 30 - ptsGap && uLine.pts < 30) || (uLine.pts >= 40 - ptsGap && uLine.pts < 40) || (uLine.pts >= 50 - ptsGap && uLine.pts < 50)) {
      return true;
    }
    var nearAst = uLine.ast >= 8 && uLine.ast < 10;
    var nearReb = uLine.reb >= 8 && uLine.reb < 10;
    if ((nearAst && (uLine.pts >= 8 || uLine.reb >= 8)) || (nearReb && (uLine.pts >= 8 || uLine.ast >= 8))) {
      return true;
    }
    return false;
  }

  function skipToNextKeyMoment() {
    if (!g) return { paused: false, finished: true };
    if (g.finished) return { paused: false, finished: true, reason: "finished", label: "Partido finalizado" };
    if (!g.keyMoments) g.keyMoments = { active: true, pauses: 0, maxPauses: 3, usedTriggers: {}, lastSummary: null, lastReason: null, lastLabel: null };
    g.keyMoments.active = true;

    var startQ = g.quarter;
    var startU = g.box[g.userPlayerId] ? Object.assign({}, g.box[g.userPlayerId]) : { pts: 0, ast: 0, reb: 0, pf: 0 };
    var hadSilent = CD.sfx && typeof CD.sfx.setSilent === "function";
    var triggerReason = null;
    var triggerLabel = null;
    var guard = 0;

    if (hadSilent) CD.sfx.setSilent(true);
    try {
      while (!g.finished && guard < 900) {
        if (g.freeThrowState) {
          resolveAllAiFreeThrows();
        } else {
          simOnePossession();
        }
        guard++;

        if (g.userEjected) {
          triggerReason = "userEjected";
          triggerLabel = "EXPULSADO por 6 faltas";
          break;
        }
        var diff = Math.abs(g.score.home - g.score.away);
        var diffMax = g.quarterMinutes >= 6 ? 10 : 8;
        var win2 = (g.scaledRules && g.scaledRules.ventanaFinal2) || 30;
        var uLine = g.box[g.userPlayerId] || { pts: 0, ast: 0, reb: 0, pf: 0 };
        var used = g.keyMoments.usedTriggers;

        // 2. Crunch Time / Prórroga (siempre permitido incluso si pauses >= maxPauses)
        if (g.quarter > 4 && !used["ot_" + g.quarter]) {
          used["ot_" + g.quarter] = true;
          triggerReason = "crunchTime";
          triggerLabel = "¡PRÓRROGA (TE" + (g.quarter - 4) + ")!";
          break;
        }
        if (g.quarter >= 4 && g.timeLeft <= win2 && diff <= 6 && !used.crunchTime) {
          used.crunchTime = true;
          triggerReason = "crunchTime";
          triggerLabel = "¡Clutch Time! Partido al límite";
          break;
        }

        if (g.keyMoments.pauses < g.keyMoments.maxPauses) {
          // 1. Cierre apretado de Q4
          if (g.quarter === 4 && !used.q4Close && diff <= diffMax) {
            used.q4Close = true;
            triggerReason = "q4Close";
            triggerLabel = "Cierre apretado de Q4";
            break;
          }
          // 3. Racha / Takeover listo (máx. 1)
          if (g.quarter >= 3 && !used.hotStreak && (g.teamTakeover.home || 0) >= 100 && !g.takeoverActive.home) {
            used.hotStreak = true;
            triggerReason = "hotStreak";
            triggerLabel = "¡Takeover listo! Toma el control";
            break;
          }
          // 4. Cerca de hito (máx. 1)
          if (g.quarter >= 3 && !used.milestoneAlert && checkMilestoneNear(uLine, g.quarterMinutes)) {
            used.milestoneAlert = true;
            triggerReason = "milestoneAlert";
            triggerLabel = "¡Alerta de hito estadístico!";
            break;
          }
          // 5. Duelo de rivalidad (máx. 1)
          if (g.quarter >= 3 && !used.rivalryDuel && (g.rivalryHeat || 0) >= 25 && g.primaryRival) {
            used.rivalryDuel = true;
            triggerReason = "rivalryDuel";
            triggerLabel = "Duelo de rivalidad vs " + g.primaryRival.name;
            break;
          }
        }

        // Respaldo anti-vacío si no hubo pausas (paliza >= 20 pts)
        if (g.quarter === 4 && g.timeLeft <= (g.quarterMinutes >= 12 ? 60 : win2) && g.keyMoments.pauses === 0 && !used.blowoutClose) {
          used.blowoutClose = true;
          triggerReason = "blowoutClose";
          triggerLabel = "Partido decidido — cierra el último tramo";
          break;
        }
      }
    } finally {
      if (hadSilent) CD.sfx.setSilent(false);
    }

    // Invariantes estrictas sim -> vivo
    syncScore();
    assertValidLineup("home");
    assertValidLineup("away");
    if (!g.finished && !g.userEjected && !isUserOnCourt()) {
      var worstIdx = 0;
      for (var hi = 1; hi < g.homeLineup.length; hi++) {
        if ((g.energy[g.homeLineup[hi].id] || 100) < (g.energy[g.homeLineup[worstIdx].id] || 100)) worstIdx = hi;
      }
      g.homeLineup[worstIdx] = getPlayerById(g.userPlayerId) || g.homeLineup[worstIdx];
      assertValidLineup("home");
    }
    g.userInGame = isUserOnCourt();
    if (!g.finished && !g.freeThrowState) {
      g.phase = "call";
      if (g.possession === "home" && g.userInGame) g.ballHolderId = g.userPlayerId;
    }

    var endU = g.box[g.userPlayerId] || { pts: 0, ast: 0, reb: 0, pf: 0 };
    var span = startQ === g.quarter ? ("Q" + startQ) : ("Q" + startQ + "–Q" + g.quarter);
    var summary = span + " simulados: vas " + g.score.home + "–" + g.score.away +
      " | " + endU.pts + " PTS, " + endU.ast + " AST, " + endU.reb + " REB, " + endU.pf + " PF";
    if (triggerReason) {
      g.keyMoments.pauses++;
      g.keyMoments.lastReason = triggerReason;
      g.keyMoments.lastLabel = triggerLabel;
      g.keyMoments.lastSummary = summary;
      addLog("⚡ " + triggerLabel + " — " + summary, "accent");
    }
    if (g.isCareerUserGame) checkChallengesLive();

    return {
      paused: !!triggerReason && !g.finished,
      finished: !!g.finished,
      reason: triggerReason || (g.finished ? "finished" : null),
      label: triggerLabel,
      summary: summary,
      userDeltaPts: endU.pts - (startU.pts || 0)
    };
  }

  function simUntilEnd() {
    var guard = 0;
    while (g && !g.finished && guard < 900) {
      if (g.freeThrowState) {
        resolveAllAiFreeThrows();
      } else {
        simOnePossession();
      }
      guard++;
    }
    return guard;
  }

  return {
    createGame: createGame,
    getGame: getGame,
    getRoster: getRoster,
    getLineup: getLineup,
    getBench: getBench,
    getPlayerById: getPlayerById,
    isUserOnCourt: isUserOnCourt,
    setPlayerEnergy: setPlayerEnergy,
    getEnergyDrain: getEnergyDrain,
    getActiveBoost: getActiveBoost,
    getBonusLimit: getBonusLimit,
    isTeamInBonus: isTeamInBonus,
    isFoulTrouble: isFoulTrouble,
    isClutchTime: isClutchTime,
    canIntentionalFoul: canIntentionalFoul,
    evalBadgesForTrigger: evalBadgesForTrigger,
    getTakeoverAttrBonus: getTakeoverAttrBonus,
    addTakeover: addTakeover,
    activateTakeover: activateTakeover,
    startKeyMomentsMode: startKeyMomentsMode,
    skipToNextKeyMoment: skipToNextKeyMoment,
    recordPersonalFoul: recordPersonalFoul,
    startFreeThrows: startFreeThrows,
    shootFreeThrow: shootFreeThrow,
    resolveAllAiFreeThrows: resolveAllAiFreeThrows,
    getMatchupDefender: getMatchupDefender,
    getPlayDisabledReason: getPlayDisabledReason,
    formatClock: formatClock,
    requestSub: requestSub,
    applyPendingSubs: applyPendingSubs,
    canCallTimeout: canCallTimeout,
    callTimeout: callTimeout,
    callOffensePlay: callOffensePlay,
    chooseRead: chooseRead,
    executeUserOffense: executeUserOffense,
    resolveUserDefensePlay: resolveUserDefensePlay,
    simOnePossession: simOnePossession,
    simUntilUserEnters: simUntilUserEnters,
    simUntilEnd: simUntilEnd,
    registerRunPoints: registerRunPoints,
    setCoachMode: function (flag) { if (g) g.coachMode = !!flag; if (CD.state.settings) CD.state.settings.coachMode = !!flag; }
  };
})();
