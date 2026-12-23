window.CD = window.CD || {};
CD.qa = CD.qa || {};

CD.qa.simulator = (function () {
  var cancelled = false;
  var running = false;

  function snapshotStorage() {
    var snap = {};
    try {
      for (var i = 1; i <= 3; i++) {
        var k = "court_destiny_slot_" + i;
        snap[k] = localStorage.getItem(k);
      }
    } catch (e) {
      snap._error = String(e);
    }
    return JSON.stringify(snap);
  }

  function cloneJson(obj) {
    try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return obj; }
  }

  function checkFinite(val) {
    return typeof val === "number" && Number.isFinite(val);
  }

  function runSingleGame(idx, diffId, homeId, awayId, qMin) {
    var seed = (10000 + idx * 7919) >>> 0;
    CD.rng.setSeed(seed);
    CD.state.settings.difficulty = diffId;
    CD.state.settings.quarterMinutes = qMin;
    var g = CD.match.core.createGame(homeId, awayId, null);
    var errors = [];
    var guard = 0;
    var maxPossTotal = 150 * 4 + 100;

    try {
      // Ejercitar un tiempo muerto en el 40% de los partidos para cobertura
      var timeoutTried = false;
      while (!g.finished && guard < maxPossTotal) {
        if (g.freeThrowState) {
          CD.match.core.resolveAllAiFreeThrows();
        } else {
          if (!timeoutTried && g.quarter === 2 && g.timeouts.home > 0 && idx % 2 === 0) {
            CD.match.core.callTimeout("home", "execution");
            timeoutTried = true;
          }
          // Comprobar invariante de 5 jugadores distintos en cada posesión
          var hu = {};
          var au = {};
          var i;
          for (i = 0; i < g.homeLineup.length; i++) {
            var hp = g.homeLineup[i];
            if (hu[hp.id]) errors.push("Jugador duplicado home: " + hp.id);
            hu[hp.id] = true;
            if (g.foulOut[hp.id] || ((g.box[hp.id] && g.box[hp.id].pf) || 0) >= 6) {
              errors.push("Jugador expulsado en cancha home: " + hp.id);
            }
          }
          for (i = 0; i < g.awayLineup.length; i++) {
            var ap = g.awayLineup[i];
            if (au[ap.id]) errors.push("Jugador duplicado away: " + ap.id);
            au[ap.id] = true;
            if (g.foulOut[ap.id] || ((g.box[ap.id] && g.box[ap.id].pf) || 0) >= 6) {
              errors.push("Jugador expulsado en cancha away: " + ap.id);
            }
          }
          if (g.homeLineup.length !== 5 || g.awayLineup.length !== 5) {
            errors.push("Quinteto distinto de 5: " + g.homeLineup.length + "/" + g.awayLineup.length);
          }
          if (g.shotClock < 0 || g.shotClock > 24) {
            errors.push("Reloj de posesión fuera de [0,24]: " + g.shotClock);
          }
          if (g.timeLeft < 0) errors.push("Reloj de cuarto negativo: " + g.timeLeft);
          if (g.timeouts.home < 0 || g.timeouts.away < 0) errors.push("Tiempos muertos negativos");

          CD.match.core.simOnePossession();
        }
        guard++;
      }
      if (!g.finished) errors.push("Partido no terminó tras " + guard + " pasos");
      if (g.score.home === g.score.away) errors.push("Partido terminó en empate: " + g.score.home);
      if (!checkFinite(g.score.home) || !checkFinite(g.score.away)) errors.push("Marcador NaN/Infinity");

      var sumH = CD.engine.stats.sumPoints(g.box, homeId);
      var sumA = CD.engine.stats.sumPoints(g.box, awayId);
      if (sumH !== g.score.home) errors.push("Suma home (" + sumH + ") != marcador (" + g.score.home + ")");
      if (sumA !== g.score.away) errors.push("Suma away (" + sumA + ") != marcador (" + g.score.away + ")");

      var tot = {
        fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
        pf: 0, tov: 0, stl: 0, blk: 0, reb: 0, ejected: 0,
        energySum: 0, energyCount: 0
      };
      for (var pid in g.box) {
        if (!Object.prototype.hasOwnProperty.call(g.box, pid)) continue;
        var l = g.box[pid];
        if (l.fgm > l.fga) errors.push("FGM > FGA para " + pid);
        if (l.tpa > l.fga) errors.push("TPA > FGA para " + pid);
        if (l.tpm > l.tpa) errors.push("TPM > TPA para " + pid);
        if (l.ftm > l.fta) errors.push("FTM > FTA para " + pid);
        ["pts", "reb", "ast", "stl", "blk", "tov", "pf", "fgm", "fga", "tpm", "tpa", "ftm", "fta"].forEach(function (k) {
          if (!checkFinite(l[k])) errors.push("NaN en " + k + " para " + pid);
        });
        tot.fgm += l.fgm; tot.fga += l.fga;
        tot.tpm += l.tpm; tot.tpa += l.tpa;
        tot.ftm += l.ftm; tot.fta += l.fta;
        tot.pf += l.pf; tot.tov += l.tov;
        tot.stl += l.stl; tot.blk += l.blk;
        tot.reb += l.reb;
        if (g.foulOut[pid]) tot.ejected++;
      }
      var allOn = g.homeLineup.concat(g.awayLineup);
      for (var eIdx = 0; eIdx < allOn.length; eIdx++) {
        var en = g.energy[allOn[eIdx].id];
        if (!checkFinite(en) || en < 0 || en > 100) errors.push("Energía fuera de [0,100]: " + en);
        tot.energySum += en;
        tot.energyCount++;
      }
      if (g.teamTakeover.home < 0 || g.teamTakeover.home > 100 || g.teamTakeover.away < 0 || g.teamTakeover.away > 100) {
        errors.push("Takeover fuera de [0,100]");
      }

      return {
        ok: errors.length === 0,
        idx: idx,
        seed: seed,
        diff: diffId,
        quarter: g.quarter,
        ot: g.quarter > 4 ? 1 : 0,
        ptsTotal: g.score.home + g.score.away,
        errors: errors,
        tot: tot,
        timeoutsUsed: (g.scaledRules.timeoutsTotales * 2) - (g.timeouts.home + g.timeouts.away)
      };
    } catch (ex) {
      return {
        ok: false,
        idx: idx,
        seed: seed,
        diff: diffId,
        quarter: g ? g.quarter : 0,
        ot: 0,
        ptsTotal: 0,
        errors: ["Excepción: " + (ex && ex.message ? ex.message : String(ex))],
        tot: { fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, pf: 0, tov: 0, stl: 0, blk: 0, reb: 0, ejected: 0, energySum: 0, energyCount: 1 },
        timeoutsUsed: 0
      };
    }
  }

  function run100(opts) {
    if (running) return;
    running = true;
    cancelled = false;
    var qMin = (opts && opts.quarterMinutes) || 12; // 12m para contrastar rangos NBA 48m
    var onProgress = (opts && opts.onProgress) || function () {};
    var onDone = (opts && opts.onDone) || function () {};

    var startTime = Date.now();
    var storageBefore = snapshotStorage();
    var savedSettings = cloneJson(CD.state.settings);
    var savedSeed = CD.rng.getSeed();
    var savedCareer = CD.state.career;
    var savedLastMatch = CD.state.lastMatch;
    var savedGame = CD.match.core.getGame();

    var diffs = ["rookie", "pro", "star", "hof"];
    var teams = CD.data.teams.map(function (t) { return t.id; });
    var totalGames = 100;
    var batchSize = 5;
    var done = 0;
    var passed = 0;
    var failures = [];
    var agg = {
      ptsTeam: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
      pf: 0, tov: 0, stl: 0, blk: 0, reb: 0, ot: 0, ejected: 0,
      timeoutsUsed: 0, energySum: 0, energyCount: 0
    };

    function finish() {
      // Restaurar estado real del jugador sin modificar guardado
      CD.state.settings = savedSettings;
      CD.state.career = savedCareer;
      CD.state.lastMatch = savedLastMatch;
      CD.rng.setSeed(savedSeed);
      var storageAfter = snapshotStorage();
      var saveIntact = storageBefore === storageAfter;
      running = false;
      var elapsedMs = Date.now() - startTime;
      var n = done || 1;
      var teamGames = n * 2;
      var report = {
        total: done,
        passed: passed,
        failed: done - passed,
        saveIntact: saveIntact,
        elapsedMs: elapsedMs,
        quarterMinutes: qMin,
        averages: {
          ptsPerTeam: Number((agg.ptsTeam / teamGames).toFixed(1)),
          fgPct: agg.fga ? Number(((agg.fgm / agg.fga) * 100).toFixed(1)) : 0,
          tpPct: agg.tpa ? Number(((agg.tpm / agg.tpa) * 100).toFixed(1)) : 0,
          ftPct: agg.fta ? Number(((agg.ftm / agg.fta) * 100).toFixed(1)) : 0,
          pfPerTeam: Number((agg.pf / teamGames).toFixed(1)),
          ftaPerTeam: Number((agg.fta / teamGames).toFixed(1)),
          tovPerTeam: Number((agg.tov / teamGames).toFixed(1)),
          stlPerTeam: Number((agg.stl / teamGames).toFixed(1)),
          rebPerTeam: Number((agg.reb / teamGames).toFixed(1)),
          otGames: agg.ot,
          ejectedTotal: agg.ejected,
          timeoutsTotal: agg.timeoutsUsed,
          avgFinalEnergy: agg.energyCount ? Number((agg.energySum / agg.energyCount).toFixed(1)) : 0
        },
        failures: failures,
        hadPreviousGame: !!savedGame
      };
      onDone(report);
    }

    function step() {
      if (cancelled || done >= totalGames) { finish(); return; }
      var end = Math.min(totalGames, done + batchSize);
      for (var i = done; i < end; i++) {
        var diffId = diffs[Math.floor(i / 25) % 4];
        var homeId = teams[i % teams.length];
        var awayId = teams[(i + 1 + (Math.floor(i / 4) % (teams.length - 1))) % teams.length];
        var res = runSingleGame(i + 1, diffId, homeId, awayId, qMin);
        if (res.ok) passed++;
        else failures.push({ game: res.idx, seed: res.seed, diff: res.diff, q: res.quarter, errors: res.errors.slice(0, 3) });

        agg.ptsTeam += res.ptsTotal;
        agg.fgm += res.tot.fgm; agg.fga += res.tot.fga;
        agg.tpm += res.tot.tpm; agg.tpa += res.tot.tpa;
        agg.ftm += res.tot.ftm; agg.fta += res.tot.fta;
        agg.pf += res.tot.pf; agg.tov += res.tot.tov;
        agg.stl += res.tot.stl; agg.blk += res.tot.blk;
        agg.reb += res.tot.reb;
        agg.ot += res.ot;
        agg.ejected += res.tot.ejected;
        agg.timeoutsUsed += res.timeoutsUsed;
        agg.energySum += res.tot.energySum;
        agg.energyCount += res.tot.energyCount;
        done++;
      }
      onProgress(done, totalGames);
      if (typeof setTimeout === "function") setTimeout(step, 0);
      else step();
    }

    step();
  }

  function formatReportText(r) {
    var a = r.averages;
    var lines = [
      "Court Destiny — Informe QA (" + r.passed + "/" + r.total + " aprobados)",
      "Duración: " + r.quarterMinutes + " min/cuarto | Tiempo: " + r.elapsedMs + " ms",
      "Guardado real intacto (byte a byte): " + (r.saveIntact ? "SÍ" : "NO"),
      "--- Promedios por equipo ---",
      "PTS: " + a.ptsPerTeam + " | FG%: " + a.fgPct + "% | 3P%: " + a.tpPct + "% | FT%: " + a.ftPct + "%",
      "Faltas: " + a.pfPerTeam + " | TL tirados: " + a.ftaPerTeam + " | Pérdidas: " + a.tovPerTeam + " | Robos: " + a.stlPerTeam + " | Rebotes: " + a.rebPerTeam,
      "Prórrogas: " + a.otGames + " | Expulsiones: " + a.ejectedTotal + " | Tiempos muertos: " + a.timeoutsTotal + " | Energía final media: " + a.avgFinalEnergy + "%",
      "Fallos: " + r.failed
    ];
    if (r.failures.length) {
      lines.push("Primeros fallos:");
      for (var i = 0; i < Math.min(5, r.failures.length); i++) {
        var f = r.failures[i];
        lines.push("  #" + f.game + " (seed " + f.seed + ", " + f.diff + ", Q" + f.q + "): " + f.errors.join("; "));
      }
    }
    return lines.join("\n");
  }

  return {
    run100: run100,
    cancel: function () { cancelled = true; },
    isRunning: function () { return running; },
    formatReportText: formatReportText
  };
})();
