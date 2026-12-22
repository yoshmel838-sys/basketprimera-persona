window.CD = window.CD || {};
CD.engine = CD.engine || {};

CD.engine.stats = (function () {
  function emptyLine(player) {
    return {
      playerId: player.id,
      name: player.name,
      pos: player.pos,
      teamId: player.teamId,
      min: 0,
      pts: 0,
      reb: 0,
      ast: 0,
      stl: 0,
      blk: 0,
      tov: 0,
      pf: 0,
      fgm: 0,
      fga: 0,
      tpm: 0,
      tpa: 0,
      ftm: 0,
      fta: 0,
      plusMinus: 0
    };
  }

  function emptySeasonLine(player, started) {
    return {
      playerId: player.id,
      name: player.name,
      pos: player.pos,
      teamId: player.teamId,
      age: player.age || 25,
      ovr: player.ovr || 72,
      gp: 0,
      gs: 0,
      min: 0,
      pts: 0,
      reb: 0,
      ast: 0,
      stl: 0,
      blk: 0,
      tov: 0,
      pf: 0,
      fgm: 0,
      fga: 0,
      tpm: 0,
      tpa: 0,
      ftm: 0,
      fta: 0,
      plusMinus: 0,
      isStarterFlag: !!started
    };
  }

  function addBoxLine(target, line, isStarter) {
    if (!target || !line) return;
    target.gp += 1;
    if (isStarter) target.gs += 1;
    target.min += line.min || 0;
    target.pts += line.pts || 0;
    target.reb += line.reb || 0;
    target.ast += line.ast || 0;
    target.stl += line.stl || 0;
    target.blk += line.blk || 0;
    target.tov += line.tov || 0;
    target.pf += line.pf || 0;
    target.fgm += line.fgm || 0;
    target.fga += line.fga || 0;
    target.tpm += line.tpm || 0;
    target.tpa += line.tpa || 0;
    target.ftm += line.ftm || 0;
    target.fta += line.fta || 0;
    target.plusMinus += line.plusMinus || 0;
  }

  function pct(made, att) {
    if (!att) return "0.0%";
    return ((made / att) * 100).toFixed(1) + "%";
  }

  function pctNum(made, att) {
    if (!att) return 0;
    return (made / att) * 100;
  }

  // eFG = (FGM + 0.5 * 3PM) / FGA
  function efgPct(line) {
    if (!line || !line.fga) return 0;
    return ((line.fgm + 0.5 * (line.tpm || 0)) / line.fga) * 100;
  }

  // TS = PTS / (2 * (FGA + 0.44 * FTA))
  function tsPct(line) {
    if (!line) return 0;
    var denom = 2 * ((line.fga || 0) + 0.44 * (line.fta || 0));
    if (!denom) return 0;
    return ((line.pts || 0) / denom) * 100;
  }

  // Pack 6: Hollinger GameScore (usa orb/drb reales si existen; si no, estimación 25%/75% de reb)
  function gameScore(line) {
    if (!line) return 0;
    var gp = (line.gp && line.gp > 0) ? line.gp : 1;
    var hasSplit = (line.orb !== undefined && line.orb !== null) || (line.drb !== undefined && line.drb !== null);
    var orb = hasSplit ? (Number(line.orb) || 0) : ((Number(line.reb) || 0) * 0.25);
    var drb = hasSplit ? (Number(line.drb) || 0) : ((Number(line.reb) || 0) * 0.75);
    var pts = Number(line.pts) || 0;
    var fgm = Number(line.fgm) || 0;
    var fga = Number(line.fga) || 0;
    var ftm = Number(line.ftm) || 0;
    var fta = Number(line.fta) || 0;
    var stl = Number(line.stl) || 0;
    var ast = Number(line.ast) || 0;
    var blk = Number(line.blk) || 0;
    var pf = Number(line.pf) || 0;
    var tov = Number(line.tov) || 0;
    var raw = pts + 0.4 * fgm - 0.7 * fga - 0.4 * (fta - ftm) + 0.7 * orb + 0.3 * drb + stl + 0.7 * ast + 0.7 * blk - 0.4 * pf - tov;
    return Number((raw / gp).toFixed(1));
  }

  // Analítica avanzada protegida contra división por cero (devuelve null / "—" cuando denominador === 0)
  function calcAdvancedMetrics(line) {
    if (!line) {
      return { ts: null, efg: null, astTo: null, gmSc: null, zeroTov: false, tsStr: "—", efgStr: "—", astToStr: "—", gmScStr: "—" };
    }
    var fga = Number(line.fga) || 0;
    var fgm = Number(line.fgm) || 0;
    var tpm = Number(line.tpm) || 0;
    var fta = Number(line.fta) || 0;
    var pts = Number(line.pts) || 0;
    var ast = Number(line.ast) || 0;
    var tov = Number(line.tov) || 0;

    var tsDenom = 2 * (fga + 0.44 * fta);
    var ts = tsDenom > 0 ? Number(((pts / tsDenom) * 100).toFixed(1)) : null;
    var efg = fga > 0 ? Number((((fgm + 0.5 * tpm) / fga) * 100).toFixed(1)) : null;
    var zeroTov = tov === 0;
    var astTo = tov === 0 ? (ast > 0 ? ast : 0) : Number((ast / tov).toFixed(2));
    var gmSc = gameScore(line);

    return {
      ts: ts,
      efg: efg,
      astTo: astTo,
      gmSc: gmSc,
      zeroTov: zeroTov,
      tsStr: ts !== null ? (ts.toFixed(1) + "%") : "—",
      efgStr: efg !== null ? (efg.toFixed(1) + "%") : "—",
      astToStr: zeroTov ? (ast > 0 ? (ast.toFixed(1) + " (0 TO)") : "0.0 (0 TO)") : astTo.toFixed(2),
      gmScStr: Number.isFinite(gmSc) ? gmSc.toFixed(1) : "—"
    };
  }

  // Eficiencia simplificada (NO llamar PER):
  // (PTS + REB + AST + ROB + TAP - tiros fallados - libres fallados - TOV)
  function efficiency(line) {
    var missedFg = (line.fga || 0) - (line.fgm || 0);
    var missedFt = (line.fta || 0) - (line.ftm || 0);
    return (line.pts + line.reb + line.ast + line.stl + line.blk) - missedFg - missedFt - (line.tov || 0);
  }

  function sumPoints(box, teamId) {
    var total = 0;
    for (var id in box) {
      if (Object.prototype.hasOwnProperty.call(box, id) && box[id].teamId === teamId) {
        total += box[id].pts || 0;
      }
    }
    return total;
  }

  function perGame(line) {
    var gp = Math.max(1, (line && line.gp) || 1);
    return {
      gp: (line && line.gp) || 0,
      gs: (line && line.gs) || 0,
      mpg: (line.min || 0) / gp,
      ppg: (line.pts || 0) / gp,
      rpg: (line.reb || 0) / gp,
      apg: (line.ast || 0) / gp,
      spg: (line.stl || 0) / gp,
      bpg: (line.blk || 0) / gp,
      tpg: (line.tov || 0) / gp,
      pfpg: (line.pf || 0) / gp,
      efg: efgPct(line),
      ts: tsPct(line),
      fgPct: pctNum(line.fgm, line.fga),
      tpPct: pctNum(line.tpm, line.tpa),
      ftPct: pctNum(line.ftm, line.fta),
      effPg: efficiency(line) / gp
    };
  }

  function emptyRecords() {
    return {
      maxPtsGame: { val: 0, name: "-", teamId: "-", season: "-" },
      maxRebGame: { val: 0, name: "-", teamId: "-", season: "-" },
      maxAstGame: { val: 0, name: "-", teamId: "-", season: "-" },
      maxStlGame: { val: 0, name: "-", teamId: "-", season: "-" },
      maxBlkGame: { val: 0, name: "-", teamId: "-", season: "-" },
      max3pmGame: { val: 0, name: "-", teamId: "-", season: "-" },
      maxTeamPts: { val: 0, name: "-", teamId: "-", season: "-" },
      bestSeasonRecord: { val: 0, losses: 82, name: "-", teamId: "-", season: "-" }
    };
  }

  function checkGameRecords(records, box, homeTeamId, awayTeamId, homeScore, awayScore, seasonLabel) {
    if (!records) return;
    var check = function (recKey, val, name, tid) {
      if (val > (records[recKey].val || 0)) {
        records[recKey] = { val: val, name: name, teamId: tid, season: seasonLabel };
      }
    };
    check("maxTeamPts", homeScore, homeTeamId, homeTeamId);
    check("maxTeamPts", awayScore, awayTeamId, awayTeamId);
    for (var id in box) {
      if (!Object.prototype.hasOwnProperty.call(box, id)) continue;
      var l = box[id];
      check("maxPtsGame", l.pts || 0, l.name, l.teamId);
      check("maxRebGame", l.reb || 0, l.name, l.teamId);
      check("maxAstGame", l.ast || 0, l.name, l.teamId);
      check("maxStlGame", l.stl || 0, l.name, l.teamId);
      check("maxBlkGame", l.blk || 0, l.name, l.teamId);
      check("max3pmGame", l.tpm || 0, l.name, l.teamId);
    }
  }

  return {
    emptyLine: emptyLine,
    emptySeasonLine: emptySeasonLine,
    addBoxLine: addBoxLine,
    pct: pct,
    pctNum: pctNum,
    efgPct: efgPct,
    tsPct: tsPct,
    gameScore: gameScore,
    calcAdvancedMetrics: calcAdvancedMetrics,
    efficiency: efficiency,
    sumPoints: sumPoints,
    perGame: perGame,
    emptyRecords: emptyRecords,
    checkGameRecords: checkGameRecords
  };
})();
