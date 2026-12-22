window.CD = window.CD || {};
CD.engine = CD.engine || {};

// Fase 4: Premios anuales, All-NBA, MVP de Finales y criterios visibles de Salón de la Fama.
CD.engine.awards = (function () {
  var CRITERIA = [
    { id: "mvp", title: "MVP", desc: "Mín. 55 partidos (67% temporada). Combina eficiencia por partido (0.50), puntos/asistencias/rebotes (0.30) y victorias del equipo (0.20)." },
    { id: "roy", title: "Novato del Año", desc: "Edad <= 21 o jugador creado en temporada 1 (mín. 45 partidos). Mayor puntuación de eficiencia e impacto ofensivo." },
    { id: "dpoy", title: "Defensor del Año", desc: "Mín. 55 partidos. Pondera tapones (4.0), robos (4.0), rebotes (0.6) y récord defensivo del equipo." },
    { id: "sixthMan", title: "Sexto Hombre", desc: "Mín. 45 partidos y titularidad en menos del 50% de sus partidos (GS < GP/2). Mayor anotación y eficiencia." },
    { id: "mip", title: "Más Mejorado", desc: "Mín. 50 partidos. Mayor salto de rendimiento respecto al OVR base / temporada previa." },
    { id: "allNba", title: "All-NBA (1.º, 2.º y 3.º)", desc: "Top 15 de la liga por puntuación global (mín. 50 partidos): 3 quintetos equilibrados (2 exteriores, 2 alas, 1 interior)." },
    { id: "finalsMvp", title: "MVP de Finales", desc: "Mejor jugador (PTS + REB*1.2 + AST*1.5 + STL*2 + BLK*2) del equipo campeón en las Finales." },
    { id: "hof", title: "Salón de la Fama", desc: "Elegible tras retiro/carrera: 100 pts de legado (Anillo=25, MVP=25, Finals MVP=15, All-NBA=8, DPOY/ROY=10, 20k PTS=20)." }
  ];

  function getTeamWinPct(standings, teamId) {
    var s = standings && standings[teamId];
    if (!s) return 0.5;
    var g = (s.w || 0) + (s.l || 0);
    return g > 0 ? s.w / g : 0.5;
  }

  function isGuard(pos) { return pos === "PG" || pos === "SG"; }
  function isCenter(pos) { return pos === "C"; }

  function pickAllNbaTeam(pool, used) {
    var gCount = 0, fCount = 0, cCount = 0;
    var team = [];
    for (var i = 0; i < pool.length && team.length < 5; i++) {
      var cand = pool[i];
      if (used[cand.playerId]) continue;
      if (isGuard(cand.pos) && gCount < 2) { team.push(cand); used[cand.playerId] = true; gCount++; }
      else if (isCenter(cand.pos) && cCount < 1) { team.push(cand); used[cand.playerId] = true; cCount++; }
      else if (!isGuard(cand.pos) && !isCenter(cand.pos) && fCount < 2) { team.push(cand); used[cand.playerId] = true; fCount++; }
    }
    // Completar si faltó alguna posición
    for (var j = 0; j < pool.length && team.length < 5; j++) {
      if (!used[pool[j].playerId]) { team.push(pool[j]); used[pool[j].playerId] = true; }
    }
    return team;
  }

  function computeSeasonAwards(seasonStats, standings, prevOvrMap, userPlayerId, seasonNumber) {
    var list = [];
    for (var pid in seasonStats) {
      if (!Object.prototype.hasOwnProperty.call(seasonStats, pid)) continue;
      var s = seasonStats[pid];
      if (!s || s.gp < 1) continue;
      var pg = CD.engine.stats.perGame(s);
      var wp = getTeamWinPct(standings, s.teamId);
      var oppAllowed = standings && standings[s.teamId] && standings[s.teamId].gp > 0
        ? (standings[s.teamId].ptsAgainst / standings[s.teamId].gp)
        : 112;
      var mvpScore = pg.effPg * 0.50 + (pg.ppg * 0.5 + pg.rpg * 0.4 + pg.apg * 0.6) * 0.30 + (wp * 40) * 0.20;
      var dpoyScore = pg.bpg * 4.0 + pg.spg * 4.0 + pg.rpg * 0.55 + Math.max(0, 118 - oppAllowed) * 0.55 + wp * 6;
      var prevOvr = (prevOvrMap && prevOvrMap[pid]) || s.ovr || 74;
      var mipDelta = (pg.ppg + pg.rpg * 0.6 + pg.apg * 0.8) - Math.max(4, (prevOvr - 62) * 0.75);
      var isRookie = (s.age <= 20) || (seasonNumber === 1 && pid === userPlayerId);
      list.push({
        playerId: pid,
        name: s.name,
        pos: s.pos,
        teamId: s.teamId,
        gp: s.gp,
        gs: s.gs,
        age: s.age,
        ppg: Number(pg.ppg.toFixed(1)),
        rpg: Number(pg.rpg.toFixed(1)),
        apg: Number(pg.apg.toFixed(1)),
        spg: Number(pg.spg.toFixed(1)),
        bpg: Number(pg.bpg.toFixed(1)),
        effPg: Number(pg.effPg.toFixed(1)),
        mvpScore: mvpScore,
        dpoyScore: dpoyScore,
        sixthScore: pg.ppg * 0.65 + pg.effPg * 0.55 + wp * 5,
        mipScore: mipDelta,
        isRookie: isRookie
      });
    }

    var byMvp = list.slice().sort(function (a, b) { return b.mvpScore - a.mvpScore; });
    var mvpPool = byMvp.filter(function (x) { return x.gp >= 50; });
    var mvp = (mvpPool[0] || byMvp[0]) || null;

    var royPool = list.filter(function (x) { return x.isRookie && x.gp >= 35; }).sort(function (a, b) { return b.mvpScore - a.mvpScore; });
    var roy = royPool[0] || list.slice().sort(function (a, b) { return a.age - b.age || b.mvpScore - a.mvpScore; })[0] || null;

    var dpoyPool = list.filter(function (x) { return x.gp >= 50; }).sort(function (a, b) { return b.dpoyScore - a.dpoyScore; });
    var dpoy = dpoyPool[0] || list[0] || null;

    var sixthPool = list.filter(function (x) { return x.gp >= 35 && x.gs < x.gp * 0.5; }).sort(function (a, b) { return b.sixthScore - a.sixthScore; });
    var sixthMan = sixthPool[0] || list[0] || null;

    var mipPool = list.filter(function (x) { return x.gp >= 45 && x.age <= 27; }).sort(function (a, b) { return b.mipScore - a.mipScore; });
    var mip = mipPool[0] || list[0] || null;

    var allNbaPool = mvpPool.length >= 15 ? mvpPool : byMvp;
    var used = {};
    var firstTeam = pickAllNbaTeam(allNbaPool, used);
    var secondTeam = pickAllNbaTeam(allNbaPool, used);
    var thirdTeam = pickAllNbaTeam(allNbaPool, used);

    // Pack 5: All-League (1.º y 2.º), All-Defensive (5 o 3 en liga de 4 equipos) y All-Rookie
    var teamCount = Object.keys(standings || {}).length;
    var defSize = teamCount <= 4 ? 3 : 5;
    var allDefensive = list.slice().sort(function (a, b) { return b.dpoyScore - a.dpoyScore; }).slice(0, defSize);
    var rookCands = list.filter(function (x) { return x.isRookie; }).sort(function (a, b) { return b.mvpScore - a.mvpScore; });
    var allRookie = (rookCands.length >= 5 ? rookCands : list.slice().sort(function (a, b) { return a.age - b.age || b.mvpScore - a.mvpScore; })).slice(0, 5);

    return {
      mvp: mvp,
      roy: roy,
      dpoy: dpoy,
      sixthMan: sixthMan,
      mip: mip,
      allNba: [firstTeam, secondTeam, thirdTeam],
      allLeague: [firstTeam, secondTeam],
      allDefensive: allDefensive,
      allRookie: allRookie,
      finalsMvp: null
    };
  }

  function computeFinalsMvp(finalsStats, championId) {
    var best = null;
    for (var pid in finalsStats) {
      if (!Object.prototype.hasOwnProperty.call(finalsStats, pid)) continue;
      var s = finalsStats[pid];
      if (!s || s.teamId !== championId) continue;
      var gp = Math.max(1, s.gp);
      var score = (s.pts + s.reb * 1.2 + s.ast * 1.5 + s.stl * 2 + s.blk * 2) / gp;
      if (!best || score > best.score) {
        best = {
          playerId: pid,
          name: s.name,
          teamId: s.teamId,
          ppg: Number((s.pts / gp).toFixed(1)),
          rpg: Number((s.reb / gp).toFixed(1)),
          apg: Number((s.ast / gp).toFixed(1)),
          score: score
        };
      }
    }
    return best;
  }

  function evaluateHofScore(accolades) {
    var a = accolades || {};
    var score = (a.rings || 0) * 25 + (a.mvps || 0) * 25 + (a.finalsMvps || 0) * 15 +
      (a.allNba || 0) * 8 + (a.dpoys || 0) * 10 + (a.roys || 0) * 10 +
      ((a.careerPts || 0) >= 20000 ? 20 : Math.floor(((a.careerPts || 0) / 20000) * 20));
    return { score: score, eligible: score >= 100 };
  }

  return {
    CRITERIA: CRITERIA,
    computeSeasonAwards: computeSeasonAwards,
    computeFinalsMvp: computeFinalsMvp,
    evaluateHofScore: evaluateHofScore
  };
})();
