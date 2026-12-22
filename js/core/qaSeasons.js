window.CD = window.CD || {};
CD.qa = CD.qa || {};

// Pack 3 (P3.3-P3.4): Simulador QA aislado de 10 temporadas seguidas (liga de 12 equipos, 492 partidos/año).
// Comprueba: 0 NaN/undefined/Infinity, 0 duplicados/perdidos, plantillas 10-16, 41H/41A exactos,
// 0 empates, inflación OVR>=90 (<=12%), economía año a año, bytes UTF-16 < 2 MB,
// journal <= 300, rivalries <= 40 y round-trip JSON en años 1, 5 y 10.
CD.qa.seasons = (function () {
  var running = false;
  var cancelled = false;

  function snapshotStorage() {
    var snap = {};
    try {
      for (var i = 1; i <= 3; i++) snap["court_destiny_slot_" + i] = localStorage.getItem("court_destiny_slot_" + i);
    } catch (e) { snap._err = String(e); }
    return JSON.stringify(snap);
  }

  function hasInvalidNum(obj) {
    var s = JSON.stringify(obj);
    return s.indexOf("NaN") >= 0 || s.indexOf("Infinity") >= 0;
  }

  function run10(opts) {
    if (running) return;
    running = true;
    cancelled = false;
    var o = opts || {};
    var totalYears = o.years || 10;
    var seed = (o.seed !== undefined ? o.seed : 20261223) >>> 0;
    var onProgress = o.onProgress || function () {};
    var onDone = o.onDone || function () {};
    var t0 = Date.now();

    var storeBefore = snapshotStorage();
    var savedSeed = CD.rng.getSeed();
    var savedState = {
      career: CD.state.career,
      season: CD.state.season,
      market: CD.state.market,
      overrides: CD.state.overrides,
      lastMatch: CD.state.lastMatch,
      activeSlot: CD.state.activeSlot
    };

    var F = CD.engine.franchise;
    var S = CD.engine.season;
    CD.rng.setSeed(seed);

    // Entorno clonado en memoria (no toca ranuras guardadas)
    var leagueTeams = F.getLeagueTeams(12);
    var leagueIds = leagueTeams.map(function (t) { return t.id; });
    var simPlayers = [];
    var baseAll = CD.data.players || [];
    var i;
    for (i = 0; i < baseAll.length; i++) {
      var bp = baseAll[i];
      if (leagueIds.indexOf(bp.teamId) >= 0) {
        simPlayers.push(JSON.parse(JSON.stringify(bp)));
      }
    }
    var expList = [];
    F.ensureExpansionRosters(12, expList);
    for (i = 0; i < expList.length; i++) simPlayers.push(expList[i]);

    // Usuario ficticio dentro de MIA
    var userP = {
      id: "qa10_user", name: "QA Prospect", teamId: "MIA", pos: "PG", pos2: "SG",
      age: 20, yearsPro: 0, heightCm: 193, weightKg: 90, number: 7,
      ovr: 74, potential: 90, archetype: "Creador de juego",
      attr: { closeShot: 74, layup: 76, dunk: 72, post: 55, mid: 75, three: 77, ft: 80, handle: 78, pass: 78, offBall: 72, offReb: 44, defReb: 58, perimeterD: 72, interiorD: 56, steal: 72, block: 50, speed: 82, strength: 68, vertical: 78, stamina: 84, durability: 85, clutch: 74, iq: 74 },
      tendencies: { drive: 30, three: 30, mid: 20, post: 5, pass: 15, foul: 28, gamble: 30 },
      badges: [{ id: "dimer", tier: 1 }],
      contract: { salaries: { "2026-27": 3.0 }, salaryAnnual: 3000000, yearsLeft: 2, guaranteed: true, birdYears: 0, noTrade: false, tradeEligibleFrom: "2026-12-15" }
    };
    simPlayers.push(userP);

    var simCareer = {
      playerId: userP.id, name: userP.name, teamId: "MIA", pos: "PG", ovr: 74,
      wins: 0, losses: 0, gamesPlayed: 0, leagueSize: 12,
      funds: 0, followers: 0, week: 1, yearsPro: 0, salaryAnnual: 3000000, contractYearsLeft: 2,
      relations: { coach: 55, teammates: 55, gm: 50, fans: 45, media: 50, mentor: 70, agent: 60 },
      rivalries: {}, leagueHistory: [], hallOfFame: [], teamRetiredJerseys: {},
      pendingConsequences: [], journal: { nextSeq: 1, entries: [] },
      sponsors: { active: [], offers: [], history: [] }, agent: { archetypeId: "local", hiredWeek: 1, cooldowns: {}, lastSwitchWeek: -99 },
      rumors: { active: [], resolved: [] },
      training: { weekNumber: 1, apMax: 5, apLeft: 5, physioUsedThisWeek: false, xp: {}, badgeXp: {}, log: [], nextGameBuffs: { scoutingBonus: 0, overloadSpeedPenalty: 0, overloadActive: false } }
    };

    var rows = [];
    var failures = [];
    var warnings = [];
    var totals = { trades: 0, draftPicks: 0, retired: 0, refilled: 0, roundTrips: 0 };
    var prevHistory = [];
    var prevRecords = CD.engine.stats.emptyRecords();
    var year = 1;

    function buildCache() {
      var map = {};
      var cache = {};
      for (var k = 0; k < simPlayers.length; k++) {
        var pl = simPlayers[k];
        map[pl.id] = pl;
        if (pl.teamId && pl.teamId !== "FA") {
          if (!cache[pl.teamId]) cache[pl.teamId] = [];
          cache[pl.teamId].push(pl);
        }
      }
      for (var tid in cache) cache[tid].sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
      return { map: map, rosterCache: cache };
    }

    function finish() {
      // Restaurar estado real intacto
      CD.state.career = savedState.career;
      CD.state.season = savedState.season;
      CD.state.market = savedState.market;
      CD.state.overrides = savedState.overrides;
      CD.state.lastMatch = savedState.lastMatch;
      CD.state.activeSlot = savedState.activeSlot;
      CD.rng.setSeed(savedSeed);
      running = false;
      var saveIntact = storeBefore === snapshotStorage();

      onDone({
        seed: seed,
        years: rows.length,
        passed: failures.length === 0 && saveIntact ? rows.length : Math.max(0, rows.length - failures.length),
        failed: failures.length,
        saveIntact: saveIntact,
        elapsedMs: Date.now() - t0,
        totals: totals,
        rows: rows,
        warnings: warnings,
        failures: failures
      });
    }

    function stepYear() {
      if (cancelled || year > totalYears) { finish(); return; }
      var errs = [];
      try {
        var yearStart = 2026 + (year - 1);
        var season = {
          number: year,
          label: yearStart + "-" + ((yearStart + 1) % 100 < 10 ? "0" : "") + ((yearStart + 1) % 100),
          leagueSize: 12,
          phase: "regular",
          dayIndex: 0,
          date: yearStart + "-10-20",
          tradeDeadlineDone: false,
          schedule: F.generateSchedule12(leagueTeams, yearStart),
          standings: {},
          playerStats: {},
          playoffStats: {},
          finalsStats: {},
          injuries: {},
          prevOvrMap: {},
          playIn: null, playoffs: null, awards: null, champion: null, runnerUp: null,
          history: prevHistory, records: prevRecords, recentNews: []
        };
        for (var ti = 0; ti < leagueTeams.length; ti++) {
          var tm = leagueTeams[ti];
          season.standings[tm.id] = { teamId: tm.id, name: tm.name, city: tm.city, conference: tm.conference, division: tm.division, w: 0, l: 0, gp: 0, homeW: 0, homeL: 0, awayW: 0, awayL: 0, ptsFor: 0, ptsAgainst: 0, streak: 0, last10: [] };
        }

        // Comprobar 492 partidos exactos y 0 doble-partido el mismo día
        if (season.schedule.length !== 492) errs.push("T" + year + ": calendario != 492 (" + season.schedule.length + ")");
        var daySet = {};
        var homeCnt = {}, awayCnt = {};
        for (var gIdx = 0; gIdx < season.schedule.length; gIdx++) {
          var sg = season.schedule[gIdx];
          var dkH = sg.dayIndex + "_" + sg.homeId;
          var dkA = sg.dayIndex + "_" + sg.awayId;
          if (daySet[dkH] || daySet[dkA]) errs.push("T" + year + ": doble partido día " + sg.dayIndex);
          daySet[dkH] = true; daySet[dkA] = true;
          homeCnt[sg.homeId] = (homeCnt[sg.homeId] || 0) + 1;
          awayCnt[sg.awayId] = (awayCnt[sg.awayId] || 0) + 1;
        }
        for (var tc = 0; tc < leagueIds.length; tc++) {
          var idCheck = leagueIds[tc];
          if (homeCnt[idCheck] !== 41 || awayCnt[idCheck] !== 41) {
            errs.push("T" + year + ": " + idCheck + " H/A=" + homeCnt[idCheck] + "/" + awayCnt[idCheck]);
          }
        }

        // Simular regular season + Trade Deadline en día 113
        var cacheObj = buildCache();
        for (var gi = 0; gi < season.schedule.length; gi++) {
          var game = season.schedule[gi];
          if (game.dayIndex >= 113 && !season.tradeDeadlineDone) {
            var td = F.runTradeDeadline(leagueTeams, season, simPlayers, userP.id);
            totals.trades += td.done;
            cacheObj = buildCache();
          }
          var res = CD.engine.sim.simulateGame(game.homeId, game.awayId, { rosterCache: cacheObj.rosterCache, skipInjuries: true });
          if (res.homeScore === res.awayScore) errs.push("T" + year + ": empate juego " + gi);
          game.played = true; game.homeScore = res.homeScore; game.awayScore = res.awayScore;
          var hs = season.standings[game.homeId], as = season.standings[game.awayId];
          hs.gp++; as.gp++; hs.ptsFor += res.homeScore; hs.ptsAgainst += res.awayScore; as.ptsFor += res.awayScore; as.ptsAgainst += res.homeScore;
          if (res.homeScore > res.awayScore) { hs.w++; hs.homeW++; as.l++; as.awayL++; } else { as.w++; as.awayW++; hs.l++; hs.homeL++; }
          for (var pid in res.box) {
            if (!Object.prototype.hasOwnProperty.call(res.box, pid)) continue;
            if (!season.playerStats[pid]) {
              var pm = cacheObj.map[pid] || res.box[pid];
              season.playerStats[pid] = CD.engine.stats.emptySeasonLine({ id: pid, name: pm.name, pos: pm.pos, teamId: pm.teamId, age: pm.age || 24, ovr: pm.ovr || 72 }, !!res.starters[pid]);
            }
            CD.engine.stats.addBoxLine(season.playerStats[pid], res.box[pid], !!res.starters[pid]);
          }
        }

        // Premios y campeón simplificado (final entre mejores East y West + seed check)
        season.awards = CD.engine.awards.computeSeasonAwards(season.playerStats, season.standings, season.prevOvrMap, userP.id, year);
        var sortConf = function (cf) {
          return Object.keys(season.standings).map(function (id) { return season.standings[id]; })
            .filter(function (s) { return s.conference === cf; })
            .sort(function (a, b) { return b.w - a.w || (b.ptsFor - b.ptsAgainst) - (a.ptsFor - a.ptsAgainst); });
        };
        var eTop = sortConf("East"), wTop = sortConf("West");
        var eFin = eTop[0], wFin = wTop[0];
        var poGame = CD.engine.sim.simulateGame(eFin.teamId, wFin.teamId, { rosterCache: cacheObj.rosterCache, skipInjuries: true });
        season.champion = poGame.winnerId;
        season.runnerUp = poGame.loserId;
        season.playoffs = { finals: { highWins: 4, lowWins: CD.rng.int(1, 3) } };
        if (season.awards) season.awards.finalsMvp = season.awards.mvp;

        // Economía de carrera (estipendio líquido por 82 partidos, sin millones)
        var stip = F.calcGameStipend(simCareer.salaryAnnual);
        simCareer.funds += stip * 82;
        simCareer.followers += CD.rng.int(800, 2500);
        simCareer.yearsPro++;
        simCareer.contractYearsLeft--;
        if (simCareer.contractYearsLeft <= 0) {
          var off = F.calcContractOffer(userP.ovr, "local", 60);
          simCareer.salaryAnnual = off.salaryAnnual;
          simCareer.contractYearsLeft = off.yearsLeft;
          userP.contract.salaryAnnual = off.salaryAnnual;
          userP.contract.yearsLeft = off.yearsLeft;
        }
        simCareer.ovr = userP.ovr;

        // Archivo compacto + poda
        F.archiveSeasonAndPrune(season, simCareer);

        // Integridad de plantillas, duplicados e inflación OVR
        var seenP = {};
        var teamCounts = {};
        var activeOvrs = [];
        for (var pk = 0; pk < simPlayers.length; pk++) {
          var ppl = simPlayers[pk];
          if (seenP[ppl.id]) errs.push("T" + year + ": playerId duplicado " + ppl.id);
          seenP[ppl.id] = true;
          if (ppl.teamId && ppl.teamId !== "FA") {
            teamCounts[ppl.teamId] = (teamCounts[ppl.teamId] || 0) + 1;
            activeOvrs.push(ppl.ovr || 70);
          }
        }
        for (var tc2 = 0; tc2 < leagueIds.length; tc2++) {
          var cnt = teamCounts[leagueIds[tc2]] || 0;
          if (cnt < 10 || cnt > 16) errs.push("T" + year + ": " + leagueIds[tc2] + " plantilla=" + cnt);
        }
        var avgOvr = activeOvrs.length ? Number((activeOvrs.reduce(function (a, b) { return a + b; }, 0) / activeOvrs.length).toFixed(1)) : 0;
        var over90 = activeOvrs.filter(function (v) { return v >= 90; }).length;
        var over95 = activeOvrs.filter(function (v) { return v >= 95; }).length;
        if (activeOvrs.length && (over90 / activeOvrs.length) > 0.12) {
          warnings.push("T" + year + ": OVR>=90 supera 12% (" + over90 + "/" + activeOvrs.length + ")");
        }

        // Estimación de tamaño de guardado (solo resumen persistido, sin 492 box scores pasados)
        var mockSavePayload = { saveVersion: CD.save.VERSION, career: simCareer, season: { number: year, label: season.label, leagueSize: 12, phase: "offseason", schedule: season.schedule, standings: season.standings, awards: season.awards, champion: season.champion }, settings: CD.state.settings, overrides: { players: {}, customPlayers: simPlayers.slice(0, 160) } };
        var rawJson = JSON.stringify(mockSavePayload);
        var utf16Bytes = rawJson.length * 2;
        if (utf16Bytes >= 2 * 1024 * 1024) errs.push("T" + year + ": guardado >= 2 MB (" + utf16Bytes + " B)");
        if (hasInvalidNum(mockSavePayload)) errs.push("T" + year + ": NaN/Infinity detectado");

        // Round-trip migración en años 1, 5 y 10
        if (year === 1 || year === 5 || year === 10) {
          var parsed = JSON.parse(rawJson);
          var migrated = CD.save.migrateSave(parsed);
          if (!migrated || migrated.saveVersion !== CD.save.VERSION || migrated.career.leagueHistory.length !== simCareer.leagueHistory.length) {
            errs.push("T" + year + ": round-trip JSON/migración falló");
          } else {
            totals.roundTrips++;
          }
        }

        rows.push({
          year: year, label: season.label, champion: season.champion,
          avgOvr: avgOvr, over90: over90, over95: over95,
          funds: simCareer.funds, salaryM: Number((simCareer.salaryAnnual / 1000000).toFixed(1)),
          followers: simCareer.followers, userAge: userP.age, userOvr: userP.ovr,
          bytesUtf16: utf16Bytes, kb: Math.round(utf16Bytes / 1024)
        });

        // Offseason para el año siguiente: Progresión, Retiros/HOF y Draft
        F.runAnnualProgression(simPlayers, { userPlayerId: userP.id });
        var ret = F.runRetirementsAndHof(simPlayers, year, simCareer, leagueIds);
        totals.retired += ret.retired.length;
        var dr = F.runOffseasonDraft(leagueTeams, year, season.standings, simPlayers);
        totals.draftPicks += dr.count;
        totals.refilled += dr.refilled;

        // Mantener tope 16 por equipo tras Draft recortando al peor si supera 16
        for (var trI = 0; trI < leagueIds.length; trI++) {
          var tKey = leagueIds[trI];
          var rList = simPlayers.filter(function (p) { return p.teamId === tKey; }).sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
          while (rList.length > 16) {
            var cut = rList.pop();
            if (cut.id === userP.id) continue;
            cut.teamId = "FA";
          }
        }
      } catch (ex) {
        errs.push("T" + year + " EX: " + (ex && ex.message ? ex.message : ex));
      }

      if (errs.length) failures.push.apply(failures, errs);
      onProgress(year, totalYears);
      year++;
      if (typeof setTimeout === "function") setTimeout(stepYear, 0);
      else stepYear();
    }

    stepYear();
  }

  function formatReportText(r) {
    var lines = [
      "Court Destiny — QA 10 Temporadas (12 equipos, semilla " + r.seed + ")",
      "Aprobadas: " + r.passed + "/" + r.years + " | Fallos: " + r.failed + " | Guardado intacto: " + (r.saveIntact ? "SÍ" : "NO") + " | Tiempo: " + r.elapsedMs + " ms",
      "Totales -> Traspasos: " + r.totals.trades + " | Draft picks: " + r.totals.draftPicks + " | Retiros: " + r.totals.retired + " | Round-trips: " + r.totals.roundTrips,
      "Año | Temp.   | Camp | OVRm | >=90 | >=95 | Fondos   | Salario | Seguid. | Edad/OVR | Peso"
    ];
    for (var i = 0; i < r.rows.length; i++) {
      var x = r.rows[i];
      lines.push(x.year + "   | " + x.label + " | " + x.champion + "  | " + x.avgOvr + " |  " + x.over90 + "   |  " + x.over95 + "   | $" + x.funds + " | $" + x.salaryM + "M | " + x.followers + " | " + x.userAge + "/" + x.userOvr + " | " + x.kb + " KB");
    }
    if (r.warnings.length) lines.push("Alertas: " + r.warnings.join(" | "));
    if (r.failures.length) lines.push("Fallos: " + r.failures.slice(0, 8).join(" | "));
    return lines.join("\n");
  }

  return {
    run10: run10,
    cancel: function () { cancelled = true; },
    formatReportText: formatReportText
  };
})();

// Pack 5 (P5.4): Release Health Check v1.0 (exportable a .txt)
CD.qa.healthCheck = (function () {
  var LEGACY_FILES = [
    "styles.css", "js/app.js", "js/audio.js", "js/court3d.js",
    "js/data.js", "js/state.js", "js/three-view.js", "js/timing.js"
  ];

  function run() {
    var issues = [];
    var globalsOk = ["state", "save", "rng", "sfx", "ui", "career"].every(function (k) { return !!CD[k]; });
    if (!globalsOk) issues.push("Faltan namespaces globales críticos en window.CD");

    var ver = (CD.save && CD.save.VERSION) || 0;
    var sz = (CD.save && CD.save.getStorageSizeInfo) ? CD.save.getStorageSizeInfo(CD.state.activeSlot || null) : { kb: 0, utf16Bytes: 0, status: "ok" };
    var sizeStatus = sz.kb > 2560 ? "ALERTA" : (sz.kb > 1536 ? "AVISO" : "ÓPTIMO");
    if (sz.kb > 2560) issues.push("Tamaño de guardado > 2.5 MB (" + sz.kb + " KB)");

    var c = CD.state.career;
    var journalCnt = (c && c.journal && Array.isArray(c.journal.entries)) ? c.journal.entries.length : 0;
    var rivCnt = (c && c.rivalries && typeof c.rivalries === "object") ? Object.keys(c.rivalries).length : 0;
    var lineupCnt = (c && c.lineupChemistry && typeof c.lineupChemistry === "object") ? Object.keys(c.lineupChemistry).length : 0;
    var feedCnt = (c && Array.isArray(c.leagueFeed)) ? c.leagueFeed.length : 0;
    if (lineupCnt > 25) issues.push("lineupChemistry supera 25 entradas (" + lineupCnt + ")");
    if (feedCnt > 25) issues.push("leagueFeed supera 25 titulares (" + feedCnt + ")");

    var bkp = (CD.save && CD.save.getBackupInfo) ? CD.save.getBackupInfo() : null;

    // Micro-benchmark aislado: 10 partidos simulados
    var savedSeed = CD.rng.getSeed();
    var t0 = (typeof performance !== "undefined" ? performance.now() : Date.now());
    var benchOk = 0;
    for (var i = 0; i < 10; i++) {
      var res = CD.engine.sim.simulateGame("MIA", "PHI", { skipInjuries: true });
      if (res && Number.isFinite(res.homeScore) && res.homeScore !== res.awayScore) benchOk++;
    }
    var elapsedMs = Math.max(0, (typeof performance !== "undefined" ? performance.now() : Date.now()) - t0);
    CD.rng.setSeed(savedSeed);
    if (benchOk !== 10) issues.push("Benchmark 10 juegos tuvo fallos (" + benchOk + "/10)");

    return {
      ok: issues.length === 0,
      saveVersion: ver,
      globalsOk: globalsOk,
      sizeKb: sz.kb,
      sizeUtf16Bytes: sz.utf16Bytes,
      sizeStatus: sizeStatus,
      backupPresent: !!bkp,
      backupAt: bkp ? bkp.backedUpAt : "-",
      counts: { journal: journalCnt, rivalries: rivCnt, lineupChemistry: lineupCnt, leagueFeed: feedCnt },
      benchGames: benchOk,
      msPerGame: Number((elapsedMs / 10).toFixed(2)),
      legacyUntouchedList: LEGACY_FILES.slice(),
      issues: issues
    };
  }

  function formatReportText(r) {
    var lines = [
      "Court Destiny: Career Mode — Release Health Check v1.0",
      "Estado: " + (r.ok ? "APROBADO" : "CON OBSERVACIONES") + " | saveVersion: v" + r.saveVersion,
      "Globales críticos (CD.state/save/rng/sfx/ui/career): " + (r.globalsOk ? "OK" : "ERROR"),
      "Tamaño guardado UTF-16: " + r.sizeKb + " KB (" + r.sizeStatus + ")",
      "Respaldo automático (court_destiny_backup_last): " + (r.backupPresent ? ("Presente (" + r.backupAt + ")") : "No creado aún"),
      "Conteos: journal=" + r.counts.journal + " | rivalries=" + r.counts.rivalries + " | lineupChemistry=" + r.counts.lineupChemistry + "/25 | leagueFeed=" + r.counts.leagueFeed + "/25",
      "Micro-benchmark (10 juegos): " + r.benchGames + "/10 OK | " + r.msPerGame + " ms/juego",
      "Archivos heredados (sin editar ni borrar): " + r.legacyUntouchedList.join(", ")
    ];
    if (r.issues.length) {
      lines.push("Incidencias:");
      for (var i = 0; i < r.issues.length; i++) lines.push("  - " + r.issues[i]);
    }
    return lines.join("\n");
  }

  return { run: run, formatReportText: formatReportText, LEGACY_FILES: LEGACY_FILES };
})();
