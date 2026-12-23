window.CD = window.CD || {};
CD.engine = CD.engine || {};

// Fase 4: Temporada regular (82 partidos/equipo, 1230 totales), Play-In (7-10),
// Playoffs al mejor de 7, premios, historia y depurador de 100 temporadas.
CD.engine.season = (function () {
  var REGULAR_DAYS = 174; // 2026-10-20 -> 2027-04-11
  var START_YEAR = 2026;

  function addDays(isoDate, days) {
    var parts = String(isoDate).split("-");
    var d = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
    d.setUTCDate(d.getUTCDate() + days);
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    return d.getUTCFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  function buildStandings(teamsOverride) {
    var teams = teamsOverride || CD.data.teams || [];
    var st = {};
    for (var i = 0; i < teams.length; i++) {
      var t = teams[i];
      st[t.id] = {
        teamId: t.id,
        name: t.name,
        city: t.city,
        conference: t.conference,
        division: t.division,
        w: 0,
        l: 0,
        gp: 0,
        homeW: 0,
        homeL: 0,
        awayW: 0,
        awayL: 0,
        ptsFor: 0,
        ptsAgainst: 0,
        streak: 0, // positivo = racha de victorias, negativo = derrotas
        last10: []
      };
    }
    return st;
  }

  // Calendario determinista: exactamente 41 local + 41 visitante = 82 partidos por equipo (1230 juegos).
  function generateSchedule() {
    var teams = CD.data.teams || [];
    var east = [];
    var west = [];
    var i, j, d;
    for (i = 0; i < teams.length; i++) {
      if (teams[i].conference === "East") east.push(teams[i].id);
      else west.push(teams[i].id);
    }

    var matchups = [];
    // 1. Doble vuelta completa (29H + 29A = 58 partidos por equipo)
    for (i = 0; i < teams.length; i++) {
      for (j = 0; j < teams.length; j++) {
        if (i === j) continue;
        matchups.push({ homeId: teams[i].id, awayId: teams[j].id });
      }
    }

    // 2. +8H +8A intra-conferencia (= 74 partidos)
    var confs = [east, west];
    for (var c = 0; c < confs.length; c++) {
      var list = confs[c];
      for (i = 0; i < list.length; i++) {
        for (d = 1; d <= 8; d++) {
          matchups.push({ homeId: list[i], awayId: list[(i + d) % list.length] });
        }
      }
      // 3. +4H +4A intra-conferencia (= 82 partidos exactos: 41H + 41A)
      for (i = 0; i < list.length; i++) {
        for (d = 1; d <= 4; d++) {
          matchups.push({ homeId: list[(i + d) % list.length], awayId: list[i] });
        }
      }
    }

    // Barajar con CD.rng
    for (i = matchups.length - 1; i > 0; i--) {
      var k = Math.floor(CD.rng.next() * (i + 1));
      var tmp = matchups[i];
      matchups[i] = matchups[k];
      matchups[k] = tmp;
    }

    // Repartir en 174 días intentando evitar duplicados por equipo el mismo día
    var startDate = (START_YEAR) + "-10-20";
    var days = [];
    var dayTeams = [];
    for (i = 0; i < REGULAR_DAYS; i++) {
      days.push([]);
      dayTeams.push({});
    }

    var cursor = 0;
    for (i = 0; i < matchups.length; i++) {
      var m = matchups[i];
      var placed = false;
      for (var tries = 0; tries < REGULAR_DAYS; tries++) {
        var di = (cursor + tries) % REGULAR_DAYS;
        if (days[di].length < 15 && !dayTeams[di][m.homeId] && !dayTeams[di][m.awayId]) {
          days[di].push({
            id: "g_" + (i + 1),
            date: addDays(startDate, di),
            dayIndex: di,
            homeId: m.homeId,
            awayId: m.awayId,
            played: false,
            homeScore: 0,
            awayScore: 0,
            ot: 0
          });
          dayTeams[di][m.homeId] = true;
          dayTeams[di][m.awayId] = true;
          cursor = (di + 1) % REGULAR_DAYS;
          placed = true;
          break;
        }
      }
      if (!placed) {
        // Fallback: día con menos partidos (nunca se pierde un juego)
        var minDay = 0;
        for (var q = 1; q < REGULAR_DAYS; q++) {
          if (days[q].length < days[minDay].length) minDay = q;
        }
        days[minDay].push({
          id: "g_" + (i + 1),
          date: addDays(startDate, minDay),
          dayIndex: minDay,
          homeId: m.homeId,
          awayId: m.awayId,
          played: false,
          homeScore: 0,
          awayScore: 0,
          ot: 0
        });
      }
    }

    var schedule = [];
    for (i = 0; i < days.length; i++) {
      for (j = 0; j < days[i].length; j++) schedule.push(days[i][j]);
    }
    return schedule;
  }

  function createSeason(seasonNumber, prevHistory, prevRecords, opts) {
    var num = seasonNumber || 1;
    var yearStart = 2026 + (num - 1);
    var yearEnd = String((yearStart + 1) % 100);
    if (yearEnd.length < 2) yearEnd = "0" + yearEnd;
    var label = yearStart + "-" + yearEnd;
    var leagueSize = (opts && opts.leagueSize) || (CD.state.career && CD.state.career.leagueSize) || 30;
    if (leagueSize !== 4 && leagueSize !== 12 && leagueSize !== 30) leagueSize = 30;

    var F = CD.engine && CD.engine.franchise;
    var leagueTeams = (F && F.getLeagueTeams) ? F.getLeagueTeams(leagueSize) : (CD.data.teams || []);
    if (leagueSize === 12 && F && F.ensureExpansionRosters && !(opts && opts.skipExpansionSeed)) {
      F.ensureExpansionRosters(12);
    }
    var sched;
    if (leagueSize === 12 && F && F.generateSchedule12) sched = F.generateSchedule12(leagueTeams, yearStart);
    else if (leagueSize === 4 && F && F.generateSchedule4) sched = F.generateSchedule4(leagueTeams, yearStart);
    else sched = generateSchedule();

    var allPlayers = CD.getAllPlayers();
    var prevOvrMap = {};
    for (var i = 0; i < allPlayers.length; i++) {
      prevOvrMap[allPlayers[i].id] = allPlayers[i].ovr || 72;
    }

    var seasonObj = {
      number: num,
      label: label,
      leagueSize: leagueSize,
      phase: "regular", // regular | playin | playoffs | offseason
      dayIndex: 0,
      date: yearStart + "-10-20",
      allStarDone: false,
      allStarReady: false,
      allStarSummary: null,
      midSeasonCup: null,
      tradeDeadlineDone: false,
      schedule: sched,
      standings: buildStandings(leagueTeams),
      playerStats: {},
      playoffStats: {},
      finalsStats: {},
      injuries: {},
      prevOvrMap: prevOvrMap,
      playIn: null,
      playoffs: null,
      awards: null,
      champion: null,
      runnerUp: null,
      history: Array.isArray(prevHistory) ? prevHistory : [],
      records: prevRecords || CD.engine.stats.emptyRecords(),
      recentNews: []
    };
    if (CD.engine && CD.engine.cup && CD.engine.cup.initCupForSeason) {
      CD.engine.cup.initCupForSeason(seasonObj, leagueTeams);
    }
    return seasonObj;
  }

  function ensureActiveSeason() {
    if (!CD.state.season) {
      CD.state.season = createSeason(1, [], CD.engine.stats.emptyRecords());
    }
    return CD.state.season;
  }

  function pushNews(season, text) {
    if (!season) return;
    season.recentNews.unshift({ date: season.date, text: text });
    if (season.recentNews.length > 25) season.recentNews.pop();
  }

  function updateStandingsFromGame(standings, homeId, awayId, homeScore, awayScore) {
    var h = standings[homeId];
    var a = standings[awayId];
    if (!h || !a) return;
    var homeWon = homeScore > awayScore;
    h.gp++; a.gp++;
    h.ptsFor += homeScore; h.ptsAgainst += awayScore;
    a.ptsFor += awayScore; a.ptsAgainst += homeScore;

    if (homeWon) {
      h.w++; h.homeW++; h.streak = h.streak >= 0 ? h.streak + 1 : 1; h.last10.push("W");
      a.l++; a.awayL++; a.streak = a.streak <= 0 ? a.streak - 1 : -1; a.last10.push("L");
    } else {
      a.w++; a.awayW++; a.streak = a.streak >= 0 ? a.streak + 1 : 1; a.last10.push("W");
      h.l++; h.homeL++; h.streak = h.streak <= 0 ? h.streak - 1 : -1; h.last10.push("L");
    }
    if (h.last10.length > 10) h.last10.shift();
    if (a.last10.length > 10) a.last10.shift();
  }

  function accumulateStats(targetMap, box, starters, playerLookup) {
    for (var pid in box) {
      if (!Object.prototype.hasOwnProperty.call(box, pid)) continue;
      var line = box[pid];
      if (!targetMap[pid]) {
        var meta = (playerLookup && playerLookup[pid]) || line;
        targetMap[pid] = CD.engine.stats.emptySeasonLine({
          id: pid,
          name: meta.name || line.name,
          pos: meta.pos || line.pos,
          teamId: meta.teamId || line.teamId,
          age: meta.age || 25,
          ovr: meta.ovr || 72
        }, !!(starters && starters[pid]));
      }
      CD.engine.stats.addBoxLine(targetMap[pid], line, !!(starters && starters[pid]));
    }
  }

  function buildPlayerLookup() {
    var all = CD.getAllPlayers();
    var map = {};
    var rosterCache = {};
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      map[p.id] = p;
      if (p.teamId && p.teamId !== "FA") {
        if (!rosterCache[p.teamId]) rosterCache[p.teamId] = [];
        rosterCache[p.teamId].push(p);
      }
    }
    for (var tid in rosterCache) {
      rosterCache[tid].sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
    }
    return { map: map, rosterCache: rosterCache };
  }

  function getSortedConference(season, conf) {
    var list = [];
    for (var tid in season.standings) {
      if (!Object.prototype.hasOwnProperty.call(season.standings, tid)) continue;
      var s = season.standings[tid];
      if (s.conference === conf) list.push(s);
    }
    list.sort(function (a, b) {
      var wpA = a.gp > 0 ? a.w / a.gp : 0;
      var wpB = b.gp > 0 ? b.w / b.gp : 0;
      if (Math.abs(wpB - wpA) > 0.0001) return wpB - wpA;
      var diffA = a.ptsFor - a.ptsAgainst;
      var diffB = b.ptsFor - b.ptsAgainst;
      return diffB - diffA;
    });
    var leader = list[0];
    return list.map(function (s, idx) {
      var gb = leader ? (((leader.w - s.w) + (s.l - leader.l)) / 2) : 0;
      var l10w = s.last10.filter(function (x) { return x === "W"; }).length;
      return Object.assign({}, s, {
        seed: idx + 1,
        winPct: s.gp > 0 ? (s.w / s.gp) : 0,
        gb: gb,
        l10: l10w + "-" + (s.last10.length - l10w),
        ppg: s.gp > 0 ? (s.ptsFor / s.gp) : 0,
        oppg: s.gp > 0 ? (s.ptsAgainst / s.gp) : 0
      });
    });
  }

  function applySingleSimGame(season, schedGame, lookup, opts) {
    var res = CD.engine.sim.simulateGame(schedGame.homeId, schedGame.awayId, {
      injuries: season.injuries,
      rosterCache: lookup.rosterCache,
      skipInjuries: opts && opts.skipInjuries
    });
    schedGame.played = true;
    schedGame.homeScore = res.homeScore;
    schedGame.awayScore = res.awayScore;
    schedGame.ot = res.ot;
    updateStandingsFromGame(season.standings, res.homeId, res.awayId, res.homeScore, res.awayScore);
    accumulateStats(season.playerStats, res.box, res.starters, lookup.map);
    CD.engine.stats.checkGameRecords(season.records, res.box, res.homeId, res.awayId, res.homeScore, res.awayScore, season.label);
    if (schedGame.cupGroupGame && CD.engine.cup && CD.engine.cup.recordGroupGameResult) {
      CD.engine.cup.recordGroupGameResult(season, schedGame);
    }

    if (CD.career && CD.career.injuries && !(opts && opts.skipInjuries)) {
      CD.career.injuries.tickTeamRecovery(res.homeId, season.injuries);
      CD.career.injuries.tickTeamRecovery(res.awayId, season.injuries);
      for (var n = 0; n < res.newInjuries.length; n++) {
        var inj = res.newInjuries[n];
        if (!opts || !opts.quiet) {
          pushNews(season, "Lesión (" + inj.severityLabel + "): " + inj.name + " (" + inj.teamId + ") — " + inj.type + " (" + inj.gamesOut + " partidos).");
        }
      }
    }
    return res;
  }

  function syncCareerRecord(season) {
    if (!CD.state.career || !season) return;
    var st = season.standings[CD.state.career.teamId];
    if (st) {
      CD.state.career.wins = st.w;
      CD.state.career.losses = st.l;
      CD.state.career.gamesPlayed = st.gp;
    }
  }

  function checkRegularSeasonEnd(season, quiet) {
    var allPlayed = true;
    for (var i = 0; i < season.schedule.length; i++) {
      if (!season.schedule[i].played) { allPlayed = false; break; }
    }
    if (!allPlayed) return false;

    // Guardar mejor récord de la temporada
    var allTeams = getSortedConference(season, "East").concat(getSortedConference(season, "West"));
    allTeams.sort(function (a, b) { return b.w - a.w; });
    if (allTeams[0] && allTeams[0].w > (season.records.bestSeasonRecord.val || 0)) {
      season.records.bestSeasonRecord = {
        val: allTeams[0].w,
        losses: allTeams[0].l,
        name: allTeams[0].city + " " + allTeams[0].name,
        teamId: allTeams[0].teamId,
        season: season.label
      };
    }

    // Premios de temporada regular
    var userId = CD.state.career ? CD.state.career.playerId : null;
    season.awards = CD.engine.awards.computeSeasonAwards(season.playerStats, season.standings, season.prevOvrMap, userId, season.number);
    initPlayIn(season);
    if (!quiet) {
      pushNews(season, "Fin de temporada regular " + season.label + ". ¡MVP: " + (season.awards.mvp ? season.awards.mvp.name : "-") + "! Comienza el Play-In.");
    }
    return true;
  }

  function initPlayIn(season) {
    var east = getSortedConference(season, "East");
    var west = getSortedConference(season, "West");
    // Liga de 4 equipos: directo a Finales de Conferencia / Finales
    if (east.length < 6 || west.length < 6) {
      season.phase = "playoffs";
      season.date = (2026 + season.number) + "-04-18";
      var eA = east[0] ? east[0].teamId : (west[0] && west[0].teamId);
      var eB = east[1] ? east[1].teamId : (east[2] ? east[2].teamId : west[1].teamId);
      var wA = west[0] ? west[0].teamId : (east[2] && east[2].teamId);
      var wB = west[1] ? west[1].teamId : (east[3] ? east[3].teamId : eB);
      season.playIn = null;
      season.playoffs = {
        round: 3,
        East: { r1: [], r2: [], cf: makeSeries("E_CF", 3, "East", eA, eB) },
        West: { r1: [], r2: [], cf: makeSeries("W_CF", 3, "West", wA, wB) },
        finals: null
      };
      return;
    }
    // Liga de 12 equipos (6 por conferencia): 1 y 2 bye a Semifinales, 3v6 y 4v5 Wildcard
    if (east.length < 10 || west.length < 10) {
      season.phase = "playin";
      season.date = (2026 + season.number) + "-04-13";
      season.playIn = {
        mode: "wildcard12",
        East: {
          topSeeds: east.slice(0, 2).map(function (t) { return t.teamId; }),
          g78: { homeId: east[2].teamId, awayId: east[5].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
          g910: { homeId: east[3].teamId, awayId: east[4].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
          decider: { homeId: null, awayId: null, played: true, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
          seed7: null,
          seed8: null
        },
        West: {
          topSeeds: west.slice(0, 2).map(function (t) { return t.teamId; }),
          g78: { homeId: west[2].teamId, awayId: west[5].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
          g910: { homeId: west[3].teamId, awayId: west[4].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
          decider: { homeId: null, awayId: null, played: true, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
          seed7: null,
          seed8: null
        }
      };
      return;
    }
    season.phase = "playin";
    season.date = (2026 + season.number) + "-04-13";
    season.playIn = {
      East: {
        topSeeds: east.slice(0, 6).map(function (t) { return t.teamId; }),
        g78: { homeId: east[6].teamId, awayId: east[7].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
        g910: { homeId: east[8].teamId, awayId: east[9].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
        decider: { homeId: null, awayId: null, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
        seed7: null,
        seed8: null
      },
      West: {
        topSeeds: west.slice(0, 6).map(function (t) { return t.teamId; }),
        g78: { homeId: west[6].teamId, awayId: west[7].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
        g910: { homeId: west[8].teamId, awayId: west[9].teamId, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
        decider: { homeId: null, awayId: null, played: false, homeScore: 0, awayScore: 0, winnerId: null, loserId: null },
        seed7: null,
        seed8: null
      }
    };
  }

  function simPlayIn(season, lookup, opts) {
    if (!season.playIn) initPlayIn(season);
    if (season.phase === "playoffs") return;
    var confs = ["East", "West"];
    var isWc12 = season.playIn.mode === "wildcard12";
    for (var c = 0; c < confs.length; c++) {
      var pi = season.playIn[confs[c]];
      if (!pi.g78.played) {
        var r1 = CD.engine.sim.simulateGame(pi.g78.homeId, pi.g78.awayId, { injuries: season.injuries, rosterCache: lookup.rosterCache, skipInjuries: opts && opts.skipInjuries });
        pi.g78.played = true; pi.g78.homeScore = r1.homeScore; pi.g78.awayScore = r1.awayScore;
        pi.g78.winnerId = r1.winnerId; pi.g78.loserId = r1.loserId;
        pi.seed7 = r1.winnerId;
      }
      if (!pi.g910.played) {
        var r2 = CD.engine.sim.simulateGame(pi.g910.homeId, pi.g910.awayId, { injuries: season.injuries, rosterCache: lookup.rosterCache, skipInjuries: opts && opts.skipInjuries });
        pi.g910.played = true; pi.g910.homeScore = r2.homeScore; pi.g910.awayScore = r2.awayScore;
        pi.g910.winnerId = r2.winnerId; pi.g910.loserId = r2.loserId;
        if (isWc12) pi.seed8 = r2.winnerId;
      }
      if (!isWc12 && !pi.decider.played && pi.g78.played && pi.g910.played) {
        pi.decider.homeId = pi.g78.loserId;
        pi.decider.awayId = pi.g910.winnerId;
        var r3 = CD.engine.sim.simulateGame(pi.decider.homeId, pi.decider.awayId, { injuries: season.injuries, rosterCache: lookup.rosterCache, skipInjuries: opts && opts.skipInjuries });
        pi.decider.played = true; pi.decider.homeScore = r3.homeScore; pi.decider.awayScore = r3.awayScore;
        pi.decider.winnerId = r3.winnerId; pi.decider.loserId = r3.loserId;
        pi.seed8 = r3.winnerId;
      }
    }
    initPlayoffs(season);
    if (!opts || !opts.quiet) {
      pushNews(season, "Play-In finalizado. ¡Comienzan los Playoffs al mejor de 7!");
    }
  }

  function makeSeries(id, round, conf, highId, lowId) {
    return {
      id: id, round: round, conf: conf,
      highId: highId, lowId: lowId,
      highWins: 0, lowWins: 0,
      games: [], winnerId: null
    };
  }

  function initPlayoffs(season) {
    var e = season.playIn.East;
    var w = season.playIn.West;
    if (season.playIn.mode === "wildcard12") {
      season.phase = "playoffs";
      season.date = (2026 + season.number) + "-04-18";
      season.playoffs = {
        round: 2,
        East: {
          r1: [],
          r2: [
            makeSeries("E_R2_1", 2, "East", e.topSeeds[0], e.seed8),
            makeSeries("E_R2_2", 2, "East", e.topSeeds[1], e.seed7)
          ],
          cf: null
        },
        West: {
          r1: [],
          r2: [
            makeSeries("W_R2_1", 2, "West", w.topSeeds[0], w.seed8),
            makeSeries("W_R2_2", 2, "West", w.topSeeds[1], w.seed7)
          ],
          cf: null
        },
        finals: null
      };
      return;
    }
    var eSeeds = e.topSeeds.concat([e.seed7, e.seed8]);
    var wSeeds = w.topSeeds.concat([w.seed7, w.seed8]);
    season.phase = "playoffs";
    season.date = (2026 + season.number) + "-04-18";
    season.playoffs = {
      round: 1,
      East: {
        r1: [
          makeSeries("E_R1_1", 1, "East", eSeeds[0], eSeeds[7]),
          makeSeries("E_R1_2", 1, "East", eSeeds[3], eSeeds[4]),
          makeSeries("E_R1_3", 1, "East", eSeeds[2], eSeeds[5]),
          makeSeries("E_R1_4", 1, "East", eSeeds[1], eSeeds[6])
        ],
        r2: [],
        cf: null
      },
      West: {
        r1: [
          makeSeries("W_R1_1", 1, "West", wSeeds[0], wSeeds[7]),
          makeSeries("W_R1_2", 1, "West", wSeeds[3], wSeeds[4]),
          makeSeries("W_R1_3", 1, "West", wSeeds[2], wSeeds[5]),
          makeSeries("W_R1_4", 1, "West", wSeeds[1], wSeeds[6])
        ],
        r2: [],
        cf: null
      },
      finals: null
    };
  }

  function simSeriesGame(season, series, lookup, opts) {
    if (!series || series.winnerId) return null;
    var gNum = series.games.length + 1;
    // Formato NBA 2-2-1-1-1
    var highIsHome = (gNum === 1 || gNum === 2 || gNum === 5 || gNum === 7);
    var homeId = highIsHome ? series.highId : series.lowId;
    var awayId = highIsHome ? series.lowId : series.highId;
    var res = CD.engine.sim.simulateGame(homeId, awayId, { injuries: season.injuries, rosterCache: lookup.rosterCache, skipInjuries: opts && opts.skipInjuries });
    series.games.push({ g: gNum, homeId: homeId, awayId: awayId, homeScore: res.homeScore, awayScore: res.awayScore, winnerId: res.winnerId });
    if (res.winnerId === series.highId) series.highWins++;
    else series.lowWins++;
    accumulateStats(season.playoffStats, res.box, res.starters, lookup.map);
    if (series.round === 4) {
      accumulateStats(season.finalsStats, res.box, res.starters, lookup.map);
    }
    if (series.highWins >= 4) series.winnerId = series.highId;
    else if (series.lowWins >= 4) series.winnerId = series.lowId;
    return res;
  }

  function advancePlayoffsRound(season, lookup, opts) {
    var po = season.playoffs;
    if (!po) return false;
    var simAllInSeries = function (s) {
      var guard = 0;
      while (!s.winnerId && guard < 10) { simSeriesGame(season, s, lookup, opts); guard++; }
    };
    if (po.round === 1) {
      po.East.r1.forEach(simAllInSeries);
      po.West.r1.forEach(simAllInSeries);
      po.East.r2 = [
        makeSeries("E_R2_1", 2, "East", po.East.r1[0].winnerId, po.East.r1[1].winnerId),
        makeSeries("E_R2_2", 2, "East", po.East.r1[2].winnerId, po.East.r1[3].winnerId)
      ];
      po.West.r2 = [
        makeSeries("W_R2_1", 2, "West", po.West.r1[0].winnerId, po.West.r1[1].winnerId),
        makeSeries("W_R2_2", 2, "West", po.West.r1[2].winnerId, po.West.r1[3].winnerId)
      ];
      po.round = 2;
      return true;
    }
    if (po.round === 2) {
      po.East.r2.forEach(simAllInSeries);
      po.West.r2.forEach(simAllInSeries);
      po.East.cf = makeSeries("E_CF", 3, "East", po.East.r2[0].winnerId, po.East.r2[1].winnerId);
      po.West.cf = makeSeries("W_CF", 3, "West", po.West.r2[0].winnerId, po.West.r2[1].winnerId);
      po.round = 3;
      return true;
    }
    if (po.round === 3) {
      simAllInSeries(po.East.cf);
      simAllInSeries(po.West.cf);
      po.finals = makeSeries("FINALS", 4, "NBA", po.East.cf.winnerId, po.West.cf.winnerId);
      po.round = 4;
      return true;
    }
    if (po.round === 4 && po.finals && !po.finals.winnerId) {
      simAllInSeries(po.finals);
      var champ = po.finals.winnerId;
      var runner = champ === po.finals.highId ? po.finals.lowId : po.finals.highId;
      season.champion = champ;
      season.runnerUp = runner;
      season.phase = "offseason";
      var fmvp = CD.engine.awards.computeFinalsMvp(season.finalsStats, champ);
      if (season.awards) season.awards.finalsMvp = fmvp;
      season.history.unshift({
        season: season.label,
        champion: champ,
        runnerUp: runner,
        finalsScore: po.finals.highWins + "-" + po.finals.lowWins,
        mvp: season.awards && season.awards.mvp ? season.awards.mvp.name + " (" + season.awards.mvp.teamId + ")" : "-",
        finalsMvp: fmvp ? fmvp.name + " (" + fmvp.teamId + ")" : "-",
        roy: season.awards && season.awards.roy ? season.awards.roy.name + " (" + season.awards.roy.teamId + ")" : "-",
        dpoy: season.awards && season.awards.dpoy ? season.awards.dpoy.name + " (" + season.awards.dpoy.teamId + ")" : "-"
      });
      if (!opts || !opts.quiet) {
        pushNews(season, "🏆 ¡" + champ + " campeones " + season.label + "! MVP de Finales: " + (fmvp ? fmvp.name : "-") + ".");
      }
      return false;
    }
    return false;
  }

  function simPlayoffsFull(season, lookup, opts) {
    if (season.phase === "playin") simPlayIn(season, lookup, opts);
    var guard = 0;
    while (season.phase === "playoffs" && guard < 10) {
      advancePlayoffsRound(season, lookup, opts);
      guard++;
    }
  }

  function getNextUserGame(season, teamId) {
    if (!season || !teamId || season.phase !== "regular") return null;
    for (var i = 0; i < season.schedule.length; i++) {
      var sg = season.schedule[i];
      if (!sg.played && (sg.homeId === teamId || sg.awayId === teamId)) return sg;
    }
    return null;
  }

  function syncCareerWeek(season, opts) {
    if (opts && opts.skipCareerWeek) return;
    if (!CD.state.career || !season) return;
    if (CD.market && CD.market.contracts && typeof CD.market.contracts.onDateCheck === "function") {
      CD.market.contracts.onDateCheck();
    }
    // Pack 6: Copa de Mitad de Temporada Knockout (~día 58 en liga de 12 equipos, antes del All-Star día 92)
    if (season.midSeasonCup && season.midSeasonCup.phase !== "done" && season.dayIndex >= (season.midSeasonCup.knockoutDay || 58) && CD.engine && CD.engine.cup) {
      CD.engine.cup.simCupKnockout(season, CD.state.career, { quiet: !!(opts && opts.quiet) });
    }
    // Pack 4: All-Star Weekend automático/disponible around día 92 (~53% del calendario, antes de Trade Deadline)
    if (season.dayIndex >= 92 && !season.allStarDone && CD.engine && CD.engine.allStar) {
      if (opts && opts.autoAllStar) {
        CD.engine.allStar.completeAllStarWeekend(season, CD.state.career, { quiet: !!(opts && opts.quiet) });
      } else if (!season.allStarReady) {
        season.allStarReady = true;
        if (!(opts && opts.quiet)) {
          pushNews(season, "¡Fin de Semana All-Star disponible! Visita el Hub para disputar el Concurso de Triples y el Juego de las Estrellas.");
        }
      }
    }
    // Pack 3: Trade Deadline automático alrededor del día 113 (~65% del calendario)
    if (season.dayIndex >= 113 && !season.tradeDeadlineDone && CD.engine && CD.engine.franchise && CD.engine.franchise.runTradeDeadline) {
      if (CD.save && CD.save.createAutoBackup && !(opts && opts.skipBackup)) CD.save.createAutoBackup("trade_deadline");
      var lTeams = CD.engine.franchise.getLeagueTeams(season.leagueSize || (CD.state.career && CD.state.career.leagueSize) || 30);
      CD.engine.franchise.runTradeDeadline(lTeams, season, null, CD.state.career && CD.state.career.playerId);
    }
    if (CD.career && CD.career.training && typeof CD.career.training.syncWeek === "function") {
      var syncRes = CD.career.training.syncWeek(season.dayIndex);
      if (syncRes && syncRes.weeksClosed > 0) {
        var startWk = Math.max(1, syncRes.weekNumber - syncRes.weeksClosed + 1);
        for (var wk = startWk; wk <= syncRes.weekNumber; wk++) {
          if (CD.career.sponsors && typeof CD.career.sponsors.onWeekAdvanced === "function") {
            CD.career.sponsors.onWeekAdvanced(wk);
          }
        }
        if (CD.career.events && typeof CD.career.events.onWeekAdvanced === "function") {
          CD.career.events.onWeekAdvanced(syncRes.weekNumber);
        }
        if (CD.career.rumors && typeof CD.career.rumors.onWeekAdvanced === "function") {
          CD.career.rumors.onWeekAdvanced(syncRes.weekNumber);
        }
        if (CD.career.coachOffice && typeof CD.career.coachOffice.onWeekAdvanced === "function") {
          CD.career.coachOffice.onWeekAdvanced(syncRes.weekNumber, season);
        }
        if (CD.market && CD.market.trades && typeof CD.market.trades.runAiWeek === "function") {
          CD.market.trades.runAiWeek(syncRes.weekNumber);
        }
        // Pack 5: actualizar Power Rankings semanales (solo rank anterior y actual, compacto)
        if (CD.career && CD.career.tactics && CD.career.tactics.computePowerRankings) {
          CD.state.career.powerRankings = CD.career.tactics.computePowerRankings(season, CD.state.career.powerRankings);
        }
      }
    } else {
      var w = Math.max(1, Math.floor(Math.max(0, season.dayIndex || 0) / 7) + 1);
      CD.state.career.week = w;
    }
  }

  function simDays(daysCount, opts) {
    var season = ensureActiveSeason();
    var lookup = buildPlayerLookup();
    var simulated = 0;
    if (season.phase !== "regular") return 0;

    var targetDay = Math.min(REGULAR_DAYS, season.dayIndex + daysCount);
    for (var i = 0; i < season.schedule.length; i++) {
      var sg = season.schedule[i];
      if (!sg.played && sg.dayIndex < targetDay) {
        applySingleSimGame(season, sg, lookup, opts);
        simulated++;
      }
    }
    season.dayIndex = targetDay;
    season.date = addDays((2026 + (season.number - 1)) + "-10-20", Math.min(REGULAR_DAYS - 1, season.dayIndex));
    syncCareerWeek(season, opts);
    checkRegularSeasonEnd(season, opts && opts.quiet);
    syncCareerRecord(season);
    if (!(opts && opts.skipSave) && CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return simulated;
  }

  function simToNextUserGame(teamId) {
    var season = ensureActiveSeason();
    var lookup = buildPlayerLookup();
    if (season.phase === "playin") { simPlayIn(season, lookup); syncCareerRecord(season); if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot); return null; }
    if (season.phase === "playoffs") { simPlayoffsFull(season, lookup); syncCareerRecord(season); if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot); return null; }
    var nextG = getNextUserGame(season, teamId);
    if (!nextG) { simDays(REGULAR_DAYS); return null; }
    // Simular partidos anteriores y del mismo día (excepto el del usuario)
    for (var i = 0; i < season.schedule.length; i++) {
      var sg = season.schedule[i];
      if (!sg.played && sg.id !== nextG.id && sg.dayIndex <= nextG.dayIndex) {
        applySingleSimGame(season, sg, lookup);
      }
    }
    season.dayIndex = nextG.dayIndex;
    season.date = nextG.date;
    syncCareerWeek(season);
    syncCareerRecord(season);
    if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return nextG;
  }

  function simUserNextGame(teamId) {
    var season = ensureActiveSeason();
    var lookup = buildPlayerLookup();
    var nextG = simToNextUserGame(teamId);
    if (!nextG) return null;
    var res = applySingleSimGame(season, nextG, lookup);
    if (CD.state.career) CD.state.career.prevPlayedDay = nextG.dayIndex;
    season.dayIndex = Math.min(REGULAR_DAYS, nextG.dayIndex + 1);
    syncCareerWeek(season);
    if (CD.career && CD.career.training && typeof CD.career.training.onGameFinished === "function") {
      CD.career.training.onGameFinished();
    }
    if (CD.state.career && CD.engine && CD.engine.franchise && CD.engine.franchise.calcGameStipend) {
      var stip = CD.engine.franchise.calcGameStipend(CD.state.career.salaryAnnual);
      CD.state.career.funds = (CD.state.career.funds || 0) + stip;
      CD.state.career.lifetimeFundsEarned = (CD.state.career.lifetimeFundsEarned || 0) + stip;
    }
    checkRegularSeasonEnd(season, false);
    syncCareerRecord(season);
    if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return res;
  }

  // Pack 6: Load Management — descansar un partido (simula sin el usuario, baja carga -40)
  function restNextUserGame(teamId) {
    var season = ensureActiveSeason();
    var c = CD.state.career;
    if (!c || !CD.engine.cup) return { ok: false, error: "Copa/Load Management no disponible" };
    var nextG = getNextUserGame(season, teamId);
    if (!nextG) return { ok: false, error: "No hay próximo partido" };
    var check = CD.engine.cup.canLoadManage(season, c, nextG, {});
    if (!check.allowed) return { ok: false, error: check.reason };
    var simTo = simToNextUserGame(teamId);
    if (!simTo) return { ok: false, error: "No se pudo avanzar al partido" };
    var myP = CD.getMyPlayer && CD.getMyPlayer();
    var isHome = simTo.homeId === teamId;
    var oppId = isHome ? simTo.awayId : simTo.homeId;
    var rv = (CD.career && CD.career.rivalries && CD.career.rivalries.findPrimaryRival) ? CD.career.rivalries.findPrimaryRival(oppId, c.pos) : null;
    var rvRec = (rv && CD.career && CD.career.rivalries) ? CD.career.rivalries.getRival(rv.id) : null;

    var lookup = buildPlayerLookup();
    var res = applySingleSimGame(season, simTo, lookup);
    var lm = CD.engine.cup.applyLoadManagementEffects(c, {
      age: myP ? myP.age : 22,
      isHome: isHome,
      rivalryHeat: rvRec ? rvRec.heat : 0
    });
    c.prevPlayedDay = simTo.dayIndex;
    season.dayIndex = Math.min(REGULAR_DAYS, simTo.dayIndex + 1);
    syncCareerWeek(season);
    checkRegularSeasonEnd(season, false);
    syncCareerRecord(season);
    if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return { ok: true, game: res, loadMgmt: lm };
  }

  function simRestOfSeason(includePostseason, opts) {
    var season = ensureActiveSeason();
    var lookup = buildPlayerLookup();
    if (season.phase === "regular") {
      simDays(REGULAR_DAYS, Object.assign({ skipSave: true }, opts));
    }
    if (includePostseason) {
      if (season.phase === "playin") simPlayIn(season, lookup, opts);
      if (season.phase === "playoffs") simPlayoffsFull(season, lookup, opts);
    }
    syncCareerRecord(season);
    if (!(opts && opts.skipSave) && CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return season;
  }

  function recordManualGameResult(g) {
    var season = CD.state.season;
    if (!season || !g || !g.seasonGameId || season.phase !== "regular") return false;
    var found = null;
    for (var i = 0; i < season.schedule.length; i++) {
      if (season.schedule[i].id === g.seasonGameId && !season.schedule[i].played) {
        found = season.schedule[i];
        break;
      }
    }
    if (!found) return false;

    found.played = true;
    found.homeScore = found.homeId === g.homeTeam.id ? g.score.home : g.score.away;
    found.awayScore = found.awayId === g.awayTeam.id ? g.score.away : g.score.home;
    found.ot = Math.max(0, g.quarter - 4);
    updateStandingsFromGame(season.standings, found.homeId, found.awayId, found.homeScore, found.awayScore);

    var lookup = buildPlayerLookup();
    var starters = {};
    var h5 = g.homeLineup || [];
    var a5 = g.awayLineup || [];
    for (var k = 0; k < h5.length; k++) starters[h5[k].id] = true;
    for (var m = 0; m < a5.length; m++) starters[a5[m].id] = true;
    accumulateStats(season.playerStats, g.box, starters, lookup.map);
    CD.engine.stats.checkGameRecords(season.records, g.box, found.homeId, found.awayId, found.homeScore, found.awayScore, season.label);

    // Chequeo de lesión del usuario y compañeros tras partido jugado
    if (CD.career && CD.career.injuries) {
      for (var pIdx = 0; pIdx < h5.length; pIdx++) {
        var hp = h5[pIdx];
        var inj = CD.career.injuries.rollForPlayer(hp, g.fatigue[hp.id] || 30, season.injuries);
        if (inj) pushNews(season, "Lesión (" + inj.severityLabel + "): " + inj.name + " — " + inj.type + " (" + inj.gamesOut + " partidos).");
      }
      CD.career.injuries.tickTeamRecovery(found.homeId, season.injuries);
      CD.career.injuries.tickTeamRecovery(found.awayId, season.injuries);
    }

    season.dayIndex = Math.min(REGULAR_DAYS, found.dayIndex + 1);
    if (CD.state.career) CD.state.career.prevPlayedDay = found.dayIndex;
    syncCareerWeek(season);
    if (CD.state.career && CD.engine && CD.engine.franchise && CD.engine.franchise.calcGameStipend) {
      var stipM = CD.engine.franchise.calcGameStipend(CD.state.career.salaryAnnual);
      CD.state.career.funds = (CD.state.career.funds || 0) + stipM;
      CD.state.career.lifetimeFundsEarned = (CD.state.career.lifetimeFundsEarned || 0) + stipM;
    }
    checkRegularSeasonEnd(season, false);
    syncCareerRecord(season);
    if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return true;
  }

  function startNextSeason(opts) {
    var cur = ensureActiveSeason();
    var F = CD.engine && CD.engine.franchise;
    var c = CD.state.career;
    var expand12 = !!(opts && opts.expandTo12);
    if (CD.save && CD.save.createAutoBackup && !(opts && opts.skipBackup)) {
      CD.save.createAutoBackup(expand12 ? "expand_4_to_12" : "offseason");
    }
    if (c && CD.career && CD.career.achievements && CD.career.achievements.checkSeasonEnd && !(opts && opts.skipBackup)) {
      CD.career.achievements.checkSeasonEnd(cur, c);
    }
    if (expand12 && c) c.leagueSize = 12;
    var nextSize = (c && c.leagueSize) || cur.leagueSize || 30;
    if (F && F.archiveSeasonAndPrune && c) {
      F.archiveSeasonAndPrune(cur, c);
    }
    var next = createSeason(cur.number + 1, cur.history, cur.records, { leagueSize: nextSize });
    CD.state.season = next;
    if (CD.career && CD.career.training && typeof CD.career.training.resetForNewSeason === "function") {
      CD.career.training.resetForNewSeason();
    }
    if (CD.career && CD.career.rivalries && typeof CD.career.rivalries.applyOffseasonCooldown === "function") {
      CD.career.rivalries.applyOffseasonCooldown(next.number);
    }
    if (CD.career && CD.career.coachOffice && typeof CD.career.coachOffice.onOffseason === "function") {
      CD.career.coachOffice.onOffseason(cur, next);
    }
    if (CD.market && CD.market.contracts && typeof CD.market.contracts.checkUserOptionForNewSeason === "function") {
      CD.market.contracts.checkUserOptionForNewSeason();
    }
    if (CD.market && CD.market.draft && typeof CD.market.draft.applyOffseasonProgression === "function") {
      CD.market.draft.applyOffseasonProgression();
    }
    syncCareerRecord(next);
    pushNews(next, "¡Comienza la temporada " + next.label + "!");
    if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
    return next;
  }

  // Depuración: simular 100 temporadas aisladas sin tocar el guardado real
  var debugRunning = false;
  var debugCancel = false;

  function snapshotStorage() {
    var snap = {};
    try {
      for (var i = 1; i <= 3; i++) snap["court_destiny_slot_" + i] = localStorage.getItem("court_destiny_slot_" + i);
    } catch (e) { snap._err = String(e); }
    return JSON.stringify(snap);
  }

  function runDebug100Seasons(opts) {
    if (debugRunning) return;
    debugRunning = true;
    debugCancel = false;
    var total = (opts && opts.count) || 100;
    var batch = 2;
    var onProgress = (opts && opts.onProgress) || function () {};
    var onDone = (opts && opts.onDone) || function () {};

    var t0 = Date.now();
    var storeBefore = snapshotStorage();
    var savedSeed = CD.rng.getSeed();
    var savedSeason = CD.state.season;
    var savedCareer = CD.state.career;
    var lookup = buildPlayerLookup();

    var done = 0;
    var passed = 0;
    var failures = [];
    var champs = {};
    var agg = {
      teamGames: 0, pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0,
      pf: 0, tov: 0, reb: 0, otGames: 0, mvpPts: 0, mvpReb: 0, mvpAst: 0, mvpCount: 0,
      injuriesActiveEnd: 0
    };

    function finish() {
      CD.state.season = savedSeason;
      CD.state.career = savedCareer;
      CD.rng.setSeed(savedSeed);
      var saveIntact = storeBefore === snapshotStorage();
      debugRunning = false;

      var topChamps = Object.keys(champs).map(function (tid) { return { team: tid, titles: champs[tid] }; })
        .sort(function (a, b) { return b.titles - a.titles; }).slice(0, 6);

      var tg = Math.max(1, agg.teamGames);
      onDone({
        total: done,
        passed: passed,
        failed: done - passed,
        saveIntact: saveIntact,
        elapsedMs: Date.now() - t0,
        averages: {
          ptsPerTeam: Number((agg.pts / tg).toFixed(1)),
          fgPct: agg.fga ? Number(((agg.fgm / agg.fga) * 100).toFixed(1)) : 0,
          tpPct: agg.tpa ? Number(((agg.tpm / agg.tpa) * 100).toFixed(1)) : 0,
          ftPct: agg.fta ? Number(((agg.ftm / agg.fta) * 100).toFixed(1)) : 0,
          pfPerTeam: Number((agg.pf / tg).toFixed(1)),
          tovPerTeam: Number((agg.tov / tg).toFixed(1)),
          rebPerTeam: Number((agg.reb / tg).toFixed(1)),
          otPerSeason: Number((agg.otGames / Math.max(1, done)).toFixed(1)),
          mvpPpg: agg.mvpCount ? Number((agg.mvpPts / agg.mvpCount).toFixed(1)) : 0,
          mvpRpg: agg.mvpCount ? Number((agg.mvpReb / agg.mvpCount).toFixed(1)) : 0,
          mvpApg: agg.mvpCount ? Number((agg.mvpAst / agg.mvpCount).toFixed(1)) : 0,
          uniqueChampions: Object.keys(champs).length,
          topChampions: topChamps
        },
        failures: failures
      });
    }

    function step() {
      if (debugCancel || done >= total) { finish(); return; }
      var end = Math.min(total, done + batch);
      for (var i = done; i < end; i++) {
        var seed = (50000 + i * 104729) >>> 0;
        CD.rng.setSeed(seed);
        var errs = [];
        try {
          var s = createSeason(i + 1, [], CD.engine.stats.emptyRecords());
          if (s.schedule.length !== 1230) errs.push("Calendario != 1230: " + s.schedule.length);
          for (var gi = 0; gi < s.schedule.length; gi++) {
            var res = applySingleSimGame(s, s.schedule[gi], lookup, { quiet: true, skipInjuries: false });
            if (res.homeScore === res.awayScore) errs.push("Empate en juego " + gi);
            if (!Number.isFinite(res.homeScore) || !Number.isFinite(res.awayScore)) errs.push("NaN en marcador");
            agg.otGames += res.ot;
          }
          checkRegularSeasonEnd(s, true);
          simPlayIn(s, lookup, { quiet: true, skipInjuries: true });
          simPlayoffsFull(s, lookup, { quiet: true, skipInjuries: true });
          if (!s.champion) errs.push("Sin campeón");
          else champs[s.champion] = (champs[s.champion] || 0) + 1;
          if (!s.awards || !s.awards.mvp) errs.push("Sin MVP");
          else {
            agg.mvpPts += s.awards.mvp.ppg;
            agg.mvpReb += s.awards.mvp.rpg;
            agg.mvpAst += s.awards.mvp.apg;
            agg.mvpCount++;
          }
          for (var tid in s.standings) {
            var st = s.standings[tid];
            if (st.gp !== 82) errs.push(tid + " gp=" + st.gp);
            agg.teamGames += st.gp;
            agg.pts += st.ptsFor;
          }
          for (var pid in s.playerStats) {
            var pl = s.playerStats[pid];
            agg.fgm += pl.fgm; agg.fga += pl.fga;
            agg.tpm += pl.tpm; agg.tpa += pl.tpa;
            agg.ftm += pl.ftm; agg.fta += pl.fta;
            agg.pf += pl.pf; agg.tov += pl.tov; agg.reb += pl.reb;
          }
          if (errs.length === 0) passed++;
          else failures.push({ season: i + 1, seed: seed, errors: errs.slice(0, 3) });
        } catch (ex) {
          failures.push({ season: i + 1, seed: seed, errors: [String(ex && ex.message ? ex.message : ex)] });
        }
        done++;
      }
      onProgress(done, total);
      if (typeof setTimeout === "function") setTimeout(step, 0);
      else step();
    }
    step();
  }

  function format100SeasonsReport(r) {
    var a = r.averages;
    var champStr = a.topChampions.map(function (c) { return c.team + ":" + c.titles; }).join(", ");
    var lines = [
      "Court Destiny — Depuración 100 Temporadas (" + r.passed + "/" + r.total + " aprobadas)",
      "Tiempo: " + r.elapsedMs + " ms | Guardado real intacto: " + (r.saveIntact ? "SÍ" : "NO"),
      "--- Promedios por equipo (82 partidos/año) ---",
      "PTS: " + a.ptsPerTeam + " | FG%: " + a.fgPct + "% | 3P%: " + a.tpPct + "% | FT%: " + a.ftPct + "%",
      "Faltas: " + a.pfPerTeam + " | Pérdidas: " + a.tovPerTeam + " | Rebotes: " + a.rebPerTeam + " | Prórrogas/temp: " + a.otPerSeason,
      "MVP medio: " + a.mvpPpg + " PTS / " + a.mvpRpg + " REB / " + a.mvpApg + " AST",
      "Campeones distintos: " + a.uniqueChampions + " (" + champStr + ")",
      "Fallos: " + r.failed
    ];
    if (r.failures.length) {
      lines.push("Primeros fallos:");
      for (var i = 0; i < Math.min(5, r.failures.length); i++) {
        lines.push("  Temp #" + r.failures[i].season + ": " + r.failures[i].errors.join("; "));
      }
    }
    return lines.join("\n");
  }

  return {
    createSeason: createSeason,
    ensureActiveSeason: ensureActiveSeason,
    getSortedConference: getSortedConference,
    getNextUserGame: getNextUserGame,
    simDays: simDays,
    simToNextUserGame: simToNextUserGame,
    simUserNextGame: simUserNextGame,
    restNextUserGame: restNextUserGame,
    simRestOfSeason: simRestOfSeason,
    simPlayIn: function () {
      var s = ensureActiveSeason();
      simPlayIn(s, buildPlayerLookup());
      if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
      return s;
    },
    advancePlayoffsRound: function () {
      var s = ensureActiveSeason();
      var more = advancePlayoffsRound(s, buildPlayerLookup());
      if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
      return more;
    },
    simPlayoffsFull: function () {
      var s = ensureActiveSeason();
      simPlayoffsFull(s, buildPlayerLookup());
      if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
      return s;
    },
    recordManualGameResult: recordManualGameResult,
    startNextSeason: startNextSeason,
    runDebug100Seasons: runDebug100Seasons,
    cancelDebug100: function () { debugCancel = true; },
    format100SeasonsReport: format100SeasonsReport
  };
})();
