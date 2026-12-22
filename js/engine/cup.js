window.CD = window.CD || {};
CD.engine = CD.engine || {};

// Pack 6 (P6.1 & P6.2): Copa de Mitad de Temporada (Mid-Season Cup) + Load Management
// Reutiliza los primeros enfrentamientos regulares entre parejas del mismo grupo
// para mantener intactos los 82 partidos exactos (41 H / 41 A).
CD.engine.cup = (function () {
  var CUP_KNOCKOUT_DAY_12 = 58;
  var CUP_KNOCKOUT_DAY_4 = 55;

  function initCupForSeason(season, teams) {
    if (!season || !Array.isArray(teams)) return null;
    var n = teams.length;
    if (n === 12) {
      // Reparto determinista en 3 grupos de 4 equipos (serpiente)
      var pool = teams.map(function (t) { return t.id; });
      // Mezcla suave reproducible con CD.rng
      for (var i = pool.length - 1; i > 0; i--) {
        var j = Math.floor(CD.rng.next() * (i + 1));
        var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
      }
      var groups = { A: pool.slice(0, 4), B: pool.slice(4, 8), C: pool.slice(8, 12) };
      var teamGroup = {};
      ["A", "B", "C"].forEach(function (gKey) {
        groups[gKey].forEach(function (tid) { teamGroup[tid] = gKey; });
      });

      // Marcar el PRIMER enfrentamiento regular de cada par del mismo grupo (18 partidos = 6/grupo)
      var seenPairs = {};
      var marked = 0;
      if (Array.isArray(season.schedule)) {
        for (var s = 0; s < season.schedule.length; s++) {
          var gm = season.schedule[s];
          var gH = teamGroup[gm.homeId];
          var gA = teamGroup[gm.awayId];
          if (gH && gH === gA) {
            var pairKey = gm.homeId < gm.awayId ? (gm.homeId + "|" + gm.awayId) : (gm.awayId + "|" + gm.homeId);
            if (!seenPairs[pairKey]) {
              seenPairs[pairKey] = true;
              gm.cupGroupGame = true;
              gm.cupGroup = gH;
              marked++;
            }
          }
        }
      }

      var table = {};
      teams.forEach(function (t) {
        table[t.id] = { teamId: t.id, group: teamGroup[t.id], w: 0, l: 0, pf: 0, pa: 0, gp: 0 };
      });
      season.midSeasonCup = {
        mode: "groups12",
        phase: "group", // group | knockout | done
        knockoutDay: CUP_KNOCKOUT_DAY_12,
        groups: groups,
        groupGameCount: marked,
        table: table,
        semis: [],
        final: null,
        championId: null,
        mvp: null
      };
      return season.midSeasonCup;
    }

    // Liga de 4 equipos (Final Four directo) o 30 equipos (Final Four de líderes)
    season.midSeasonCup = {
      mode: "finalFour",
      phase: "knockout_pending",
      knockoutDay: CUP_KNOCKOUT_DAY_4,
      groups: null,
      groupGameCount: 0,
      table: {},
      semis: [],
      final: null,
      championId: null,
      mvp: null
    };
    return season.midSeasonCup;
  }

  function recordGroupGameResult(season, schedGame) {
    if (!season || !season.midSeasonCup || !schedGame || !schedGame.cupGroupGame) return;
    var cup = season.midSeasonCup;
    if (cup.mode !== "groups12" || !cup.table) return;
    var h = cup.table[schedGame.homeId];
    var a = cup.table[schedGame.awayId];
    if (!h || !a) return;
    h.gp++; a.gp++;
    h.pf += schedGame.homeScore; h.pa += schedGame.awayScore;
    a.pf += schedGame.awayScore; a.pa += schedGame.homeScore;
    if (schedGame.homeScore > schedGame.awayScore) { h.w++; a.l++; }
    else { a.w++; h.l++; }
  }

  // Orden estricto: 1) cupWins, 2) dif. (PF-PA), 3) PF, 4) % global victorias, 5) tiebreaker determinista
  function compareCupRows(a, b, standings) {
    if (b.w !== a.w) return b.w - a.w;
    var diffA = a.pf - a.pa;
    var diffB = b.pf - b.pa;
    if (diffB !== diffA) return diffB - diffA;
    if (b.pf !== a.pf) return b.pf - a.pf;
    var stA = standings && standings[a.teamId];
    var stB = standings && standings[b.teamId];
    var wpA = (stA && stA.gp > 0) ? stA.w / stA.gp : 0.5;
    var wpB = (stB && stB.gp > 0) ? stB.w / stB.gp : 0.5;
    if (Math.abs(wpB - wpA) > 0.0001) return wpB - wpA;
    return a.teamId < b.teamId ? -1 : 1;
  }

  function getGroupStandings(cup, standings) {
    if (!cup || cup.mode !== "groups12" || !cup.groups) return {};
    var out = {};
    ["A", "B", "C"].forEach(function (gk) {
      var rows = cup.groups[gk].map(function (tid) {
        var r = cup.table[tid] || { teamId: tid, group: gk, w: 0, l: 0, pf: 0, pa: 0, gp: 0 };
        return Object.assign({}, r, { diff: r.pf - r.pa });
      });
      rows.sort(function (a, b) { return compareCupRows(a, b, standings); });
      out[gk] = rows;
    });
    return out;
  }

  function getQualifiedTeams(cup, standings) {
    if (!cup) return [];
    if (cup.mode === "groups12") {
      var gs = getGroupStandings(cup, standings);
      var winners = [gs.A[0], gs.B[0], gs.C[0]];
      var runners = [gs.A[1], gs.B[1], gs.C[1]].sort(function (a, b) { return compareCupRows(a, b, standings); });
      var top4 = winners.concat([runners[0]]);
      top4.sort(function (a, b) { return compareCupRows(a, b, standings); });
      return top4.map(function (r) { return r.teamId; });
    }
    var list = Object.keys(standings || {}).map(function (id) { return standings[id]; });
    list.sort(function (a, b) {
      var wpA = a.gp > 0 ? a.w / a.gp : 0;
      var wpB = b.gp > 0 ? b.w / b.gp : 0;
      return wpB - wpA || (b.ptsFor - b.ptsAgainst) - (a.ptsFor - a.ptsAgainst);
    });
    return list.slice(0, 4).map(function (x) { return x.teamId; });
  }

  function simCupKnockout(season, career, opts) {
    if (!season || !season.midSeasonCup) return null;
    var cup = season.midSeasonCup;
    if (cup.phase === "done") return cup;
    var seeds = getQualifiedTeams(cup, season.standings);
    if (seeds.length < 4) return null;

    var simFn = function (hId, aId) {
      var res = CD.engine.sim.simulateGame(hId, aId, { skipInjuries: true });
      return {
        homeId: hId,
        awayId: aId,
        homeScore: res.homeScore,
        awayScore: res.awayScore,
        winnerId: res.winnerId,
        loserId: res.loserId,
        isCupKnockout: true,
        box: res.box
      };
    };

    var sf1 = simFn(seeds[0], seeds[3]);
    var sf2 = simFn(seeds[1], seeds[2]);
    var fin = simFn(sf1.winnerId, sf2.winnerId);

    // MVP de la Copa (mejor GmSc / puntuación en la Final del equipo campeón)
    var bestMvp = null;
    if (fin.box) {
      for (var pid in fin.box) {
        if (!Object.prototype.hasOwnProperty.call(fin.box, pid)) continue;
        var ln = fin.box[pid];
        if (ln.teamId !== fin.winnerId) continue;
        var gm = (CD.engine.stats && CD.engine.stats.gameScore) ? CD.engine.stats.gameScore(ln) : (ln.pts || 0);
        if (!bestMvp || gm > bestMvp.gmSc) {
          bestMvp = { playerId: pid, name: ln.name, teamId: ln.teamId, pts: ln.pts || 0, gmSc: Number(gm.toFixed(1)) };
        }
      }
    }

    cup.semis = [
      { homeId: sf1.homeId, awayId: sf1.awayId, homeScore: sf1.homeScore, awayScore: sf1.awayScore, winnerId: sf1.winnerId, isCupKnockout: true },
      { homeId: sf2.homeId, awayId: sf2.awayId, homeScore: sf2.awayScore, awayScore: sf2.awayScore, winnerId: sf2.winnerId, isCupKnockout: true }
    ];
    cup.final = { homeId: fin.homeId, awayId: fin.awayId, homeScore: fin.homeScore, awayScore: fin.awayScore, winnerId: fin.winnerId, isCupKnockout: true };
    cup.championId = fin.winnerId;
    cup.mvp = bestMvp;
    cup.phase = "done";

    if (career && !(opts && opts.quiet)) {
      if (fin.winnerId === career.teamId) {
        career.cupTitles = (career.cupTitles || 0) + 1;
        career.funds = (career.funds || 0) + 6000;
        career.lifetimeFundsEarned = (career.lifetimeFundsEarned || 0) + 6000;
        career.followers = (career.followers || 0) + 6000;
        if (CD.career && CD.career.relations && CD.career.relations.applyDelta) {
          CD.career.relations.applyDelta("fans", 5, "Campeón de Copa");
          CD.career.relations.applyDelta("gm", 5, "Campeón de Copa");
        }
        if (CD.career && CD.career.journal && CD.career.journal.add) {
          CD.career.journal.add({
            category: "Hitos",
            title: "¡CAMPEONES DE COPA (" + season.label + ")!",
            detail: "Final: " + fin.homeId + " " + fin.homeScore + "-" + fin.awayScore + " " + fin.awayId + ". +$6,000 y +6,000 seguidores."
          });
        }
      }
      if (bestMvp && bestMvp.playerId === career.playerId) {
        career.cupMvps = (career.cupMvps || 0) + 1;
        career.funds = (career.funds || 0) + 3000;
        career.lifetimeFundsEarned = (career.lifetimeFundsEarned || 0) + 3000;
      }
      if (CD.career && CD.career.tactics && CD.career.tactics.pushLeagueFeed) {
        CD.career.tactics.pushLeagueFeed(career, {
          date: season.date,
          tag: "Copa",
          text: fin.winnerId + " gana la Copa de Temporada (" + fin.homeScore + "-" + fin.awayScore + "). MVP: " + (bestMvp ? bestMvp.name : "-") + "."
        });
      }
      if (season.recentNews) {
        season.recentNews.unshift({
          date: season.date,
          text: "¡Copa de Temporada! Campeón: " + fin.winnerId + " (" + fin.homeScore + "-" + fin.awayScore + ") · MVP: " + (bestMvp ? bestMvp.name : "-") + "."
        });
      }
    }
    return cup;
  }

  // --- Load Management (Descanso programado) ---
  function canLoadManage(season, career, nextGame, opts) {
    if (!season || !career || season.phase !== "regular") return { allowed: false, reason: "No disponible fuera de temporada regular" };
    if (opts && (opts.isCupFinal || opts.isAllStar)) return { allowed: false, reason: "No disponible en partido especial" };
    var day = nextGame ? nextGame.dayIndex : season.dayIndex;
    var isB2B = (career.prevPlayedDay !== undefined && career.prevPlayedDay !== null && day === career.prevPlayedDay + 1);
    var highLoad = (career.weeklyLoad || 0) >= 80;
    if (!isB2B && !highLoad) return { allowed: false, reason: "Solo disponible en back-to-back o carga ≥ 80" };
    return { allowed: true, isB2B: isB2B, highLoad: highLoad, reason: isB2B ? "Back-to-back detectado" : "Carga semanal alta (" + career.weeklyLoad + "/100)" };
  }

  function applyLoadManagementEffects(career, context) {
    var ctx = context || {};
    var wlBefore = career.weeklyLoad || 0;
    var age = Number(ctx.age) || 22;
    var isHome = !!ctx.isHome;
    var rivalryHeat = Number(ctx.rivalryHeat) || 0;
    var coachRel = (career.relations && Number(career.relations.coach)) || 55;

    career.weeklyLoad = Math.max(0, wlBefore - 40);
    career.restGames = (career.restGames || 0) + 1;

    var coachDelta = (wlBefore >= 80 || coachRel >= 80) ? 0 : -2;
    var fansDelta = (isHome || rivalryHeat >= 50) ? -3 : -1;
    var gmDelta = (age >= 32 || wlBefore >= 85) ? 2 : 0;

    if (CD.career && CD.career.relations && CD.career.relations.applyDelta) {
      if (coachDelta !== 0) CD.career.relations.applyDelta("coach", coachDelta, "Load Management");
      if (fansDelta !== 0) CD.career.relations.applyDelta("fans", fansDelta, "Load Management");
      if (gmDelta !== 0) CD.career.relations.applyDelta("gm", gmDelta, "Load Management");
    }
    if (CD.career && CD.career.journal && CD.career.journal.add) {
      CD.career.journal.add({
        category: "Partidos",
        title: "Descanso programado (Load Management)",
        detail: "Carga reducida de " + wlBefore + " a " + career.weeklyLoad + ". Impacto: coach " + coachDelta + ", fans " + fansDelta + ", GM +" + gmDelta + "."
      });
    }
    return {
      weeklyLoadBefore: wlBefore,
      weeklyLoadAfter: career.weeklyLoad,
      restGames: career.restGames,
      deltas: { coach: coachDelta, fans: fansDelta, gm: gmDelta }
    };
  }

  return {
    CUP_KNOCKOUT_DAY_12: CUP_KNOCKOUT_DAY_12,
    CUP_KNOCKOUT_DAY_4: CUP_KNOCKOUT_DAY_4,
    initCupForSeason: initCupForSeason,
    recordGroupGameResult: recordGroupGameResult,
    compareCupRows: compareCupRows,
    getGroupStandings: getGroupStandings,
    getQualifiedTeams: getQualifiedTeams,
    simCupKnockout: simCupKnockout,
    canLoadManage: canLoadManage,
    applyLoadManagementEffects: applyLoadManagementEffects
  };
})();
