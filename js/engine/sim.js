window.CD = window.CD || {};
CD.engine = CD.engine || {};

// Fase 4: Simulador rápido de partidos de 48 min para toda la liga (30 equipos).
// Garantiza: marcador exacto = suma de puntos de sus jugadores, 0 empates,
// promedios realistas (105-122 PTS, FG 45-49%, 3P 34-38%, FT 74-80%).
CD.engine.sim = (function () {
  function clamp(x, min, max) {
    return x < min ? min : (x > max ? max : x);
  }

  function getActiveRoster(teamId, injuriesMap, rosterCache) {
    var full = (rosterCache && rosterCache[teamId]) ? rosterCache[teamId] : CD.getTeamRoster(teamId);
    var healthy = [];
    var all = full.slice();
    for (var i = 0; i < all.length; i++) {
      if (!injuriesMap || !injuriesMap[all[i].id]) {
        healthy.push(all[i]);
      }
    }
    if (healthy.length >= 8) return healthy;
    return all;
  }

  // Calcula fuerza ofensiva/defensiva de un equipo para la rotación de 9 jugadores
  function calcTeamRatings(lineup) {
    var n = Math.min(9, lineup.length) || 1;
    var off = 0;
    var def = 0;
    var reb = 0;
    var paceW = 0;
    var weights = [0.16, 0.15, 0.14, 0.13, 0.12, 0.09, 0.08, 0.07, 0.06];
    var wSum = 0;
    for (var i = 0; i < n; i++) {
      var p = lineup[i];
      var a = p.attr || {};
      var w = weights[i] || 0.06;
      var pOff = ((a.closeShot || 70) + (a.layup || 70) + (a.mid || 70) + (a.three || 70) + (a.handle || 70) + (a.pass || 70) + (a.iq || 70)) / 7;
      var pDef = ((a.perimeterD || 70) * 0.4 + (a.interiorD || 70) * 0.3 + (a.steal || 70) * 0.15 + (a.block || 70) * 0.15);
      var pReb = ((a.defReb || 70) * 0.65 + (a.offReb || 65) * 0.35);
      off += pOff * w;
      def += pDef * w;
      reb += pReb * w;
      paceW += (a.speed || 75) * w;
      wSum += w;
    }
    return {
      off: off / wSum,
      def: def / wSum,
      reb: reb / wSum,
      speed: paceW / wSum
    };
  }

  function buildRotation(roster) {
    // Asegura hasta 9 jugadores ordenados por OVR, priorizando el jugador del usuario en la rotación
    var rot = roster.slice(0, Math.min(9, roster.length));
    var baseMin = [34, 33, 31, 30, 29, 24, 22, 20, 17];
    var out = [];
    var totalM = 0;
    for (var i = 0; i < rot.length; i++) {
      var m = baseMin[i] || 15;
      totalM += m;
      out.push({ player: rot[i], min: m, isStarter: i < 5 });
    }
    // Escalar para que la suma de minutos sea 240 exactos (48 * 5)
    var scale = 240 / Math.max(1, totalM);
    for (var j = 0; j < out.length; j++) {
      out[j].min = out[j].min * scale;
    }
    return out;
  }

  function randNormalish() {
    return (CD.rng.next() + CD.rng.next() + CD.rng.next()) / 3 - 0.5;
  }

  function simulateTeamStats(team, rotation, oppDefRating, oppRebRating, possessions, otCount, box) {
    var totalFga = Math.round(clamp(possessions * (0.875 + randNormalish() * 0.08), 72, 108));
    var totalFta = Math.round(clamp(possessions * (0.22 + randNormalish() * 0.14), 10, 38));
    var totalTov = Math.round(clamp(possessions * (0.135 + randNormalish() * 0.07), 7, 22));
    var totalPf = Math.round(clamp(19.5 + randNormalish() * 7 + otCount * 1.6, 11, 30));
    var totalRebTeam = Math.round(clamp(44 + (calcTeamRatings(rotation.map(function (r) { return r.player; })).reb - oppRebRating) * 0.35 + randNormalish() * 10 + otCount * 2.5, 32, 62));

    var defFactor = (76 - oppDefRating) * 0.0024;
    var otScale = 1 + otCount * (5 / 48);

    // Pesos de uso ofensivo según minutos y OVR
    var usageWeights = [];
    var uSum = 0;
    var rebWeights = [];
    var rSum = 0;
    var astWeights = [];
    var aSum = 0;
    var stlWeights = [];
    var sSum = 0;
    var blkWeights = [];
    var bSum = 0;

    var careerUserId = (CD.state && CD.state.career && CD.state.career.playerId) || null;
    var careerTend = (CD.state && CD.state.career && CD.state.career.simTendencies && CD.data && CD.data.rules && CD.data.rules.normalizeSimTendencies)
      ? CD.data.rules.normalizeSimTendencies(CD.state.career.simTendencies)
      : null;

    for (var i = 0; i < rotation.length; i++) {
      var rp = rotation[i];
      var p = rp.player;
      var a = p.attr || {};
      var w = rp.min / 30;
      var isUserSim = careerTend && p.id === careerUserId;
      var ovr = p.ovr || 72;
      var uw = Math.pow(Math.max(10, ovr - 58), 1.45) * w;
      usageWeights.push(uw); uSum += uw;
      var rw = (((a.defReb || 65) * 0.7 + (a.offReb || 58) * 0.3) * Math.max(0.5, (p.heightCm || 198) - 160) / 40) * w;
      rebWeights.push(rw); rSum += rw;
      var passMult = isUserSim ? (0.7 + (careerTend.pass / 100) * 1.6) : 1.0;
      var aw = Math.pow(Math.max(10, (a.pass || 65) - 45), 1.55) * w * passMult;
      astWeights.push(aw); aSum += aw;
      var stlMult = isUserSim ? (0.75 + (careerTend.gamble / 100) * 0.85) : 1.0;
      var sw = Math.max(5, (a.steal || 65) - 40) * w * stlMult;
      stlWeights.push(sw); sSum += sw;
      var bw = Math.pow(Math.max(5, (a.block || 55) - 38), 1.45) * w;
      blkWeights.push(bw); bSum += bw;
    }

    var teamPoints = 0;
    var teamFgm = 0;
    var remainingFga = totalFga;
    var remainingFta = totalFta;
    var remainingTov = totalTov;
    var remainingPf = totalPf;
    var remainingReb = totalRebTeam;
    var totalStl = Math.round(clamp(7.5 + randNormalish() * 4.5, 3, 14));
    var totalBlk = Math.round(clamp(4.9 + randNormalish() * 3.8, 1, 11));
    var remainingStl = totalStl;
    var remainingBlk = totalBlk;

    var playerLines = [];
    for (var j = 0; j < rotation.length; j++) {
      var item = rotation[j];
      var pl = item.player;
      var at = pl.attr || {};
      var tend = (careerTend && pl.id === careerUserId) ? careerTend : (pl.tendencies || {});
      var isLast = j === rotation.length - 1;
      var shareU = usageWeights[j] / Math.max(1, uSum);

      var line = CD.engine.stats.emptyLine(pl);
      line.min = Math.round(item.min * otScale * 10) / 10;

      var fga = isLast ? remainingFga : Math.max(0, Math.min(remainingFga, Math.round(totalFga * shareU + randNormalish() * 2.5)));
      remainingFga -= fga;

      var raw3Rate = 0.22 + ((tend.three || 40) / 100) * 0.36 + (((at.three || 70) - 70) * 0.004);
      var tpaRate = clamp(raw3Rate, 0.05, 0.65);
      var tpa = Math.min(fga, Math.max(0, Math.round(fga * tpaRate + randNormalish() * 1.4)));
      var twoA = fga - tpa;

      // Calibración NBA realista: FG ~47.0%, 3P ~36.0%, FT ~77.5%
      var threeProb = clamp(0.352 + ((at.three || 72) - 74) * 0.0045 + defFactor + randNormalish() * 0.14, 0.18, 0.56);
      var twoProb = clamp(0.522 + ((((at.closeShot || 74) + (at.layup || 74) + (at.mid || 74)) / 3) - 74) * 0.0038 + defFactor + randNormalish() * 0.12, 0.32, 0.72);
      var ftProb = clamp(0.768 + ((at.ft || 76) - 76) * 0.0042 + randNormalish() * 0.10, 0.45, 0.96);

      var tpm = 0;
      for (var t = 0; t < tpa; t++) if (CD.rng.chance(threeProb)) tpm++;
      var twoM = 0;
      for (var w = 0; w < twoA; w++) if (CD.rng.chance(twoProb)) twoM++;
      var fgm = twoM + tpm;

      var ftaShare = shareU * (0.65 + ((tend.drive || 50) / 100) * 0.6);
      var fta = isLast ? remainingFta : Math.max(0, Math.min(remainingFta, Math.round(totalFta * ftaShare + randNormalish() * 1.5)));
      remainingFta -= fta;
      var ftm = 0;
      for (var f = 0; f < fta; f++) if (CD.rng.chance(ftProb)) ftm++;

      var reb = isLast ? remainingReb : Math.max(0, Math.min(remainingReb, Math.round(totalRebTeam * (rebWeights[j] / Math.max(1, rSum)) + randNormalish() * 1.5)));
      remainingReb -= reb;

      var tov = isLast ? remainingTov : Math.max(0, Math.min(remainingTov, Math.round(totalTov * shareU + randNormalish() * 1.2)));
      remainingTov -= tov;

      var pfBias = (careerTend && pl.id === careerUserId) ? (0.75 + (careerTend.foul / 100) * 0.85) : 1.0;
      var pf = isLast ? remainingPf : Math.max(0, Math.min(6, Math.min(remainingPf, Math.round(totalPf * (item.min / 240) * pfBias + randNormalish() * 1.5))));
      remainingPf -= pf;

      var stl = isLast ? remainingStl : Math.max(0, Math.min(remainingStl, Math.round(totalStl * (stlWeights[j] / Math.max(1, sSum)))));
      remainingStl -= stl;

      var blk = isLast ? remainingBlk : Math.max(0, Math.min(remainingBlk, Math.round(totalBlk * (blkWeights[j] / Math.max(1, bSum)))));
      remainingBlk -= blk;

      line.fga = fga; line.fgm = fgm;
      line.tpa = tpa; line.tpm = tpm;
      line.fta = fta; line.ftm = ftm;
      line.pts = twoM * 2 + tpm * 3 + ftm;
      line.reb = reb;
      line.tov = tov;
      line.pf = Math.min(6, pf);
      line.stl = stl;
      line.blk = blk;

      teamPoints += line.pts;
      teamFgm += fgm;
      playerLines.push({ line: line, aw: astWeights[j], isStarter: item.isStarter });
      box[pl.id] = line;
    }

    // Repartir asistencias (~60% de los tiros de campo anotados)
    var targetAst = Math.round(clamp(teamFgm * (0.60 + randNormalish() * 0.08), 14, 38));
    var remAst = targetAst;
    for (var m = 0; m < playerLines.length; m++) {
      var isLastA = m === playerLines.length - 1;
      var astVal = isLastA ? remAst : Math.max(0, Math.min(remAst, Math.round(targetAst * (playerLines[m].aw / Math.max(1, aSum)))));
      playerLines[m].line.ast = astVal;
      remAst -= astVal;
    }

    return {
      points: teamPoints,
      starters: playerLines.filter(function (x) { return x.isStarter; }).map(function (x) { return x.line.playerId; })
    };
  }

  function simulateGame(homeTeamId, awayTeamId, opts) {
    var options = opts || {};
    var injuriesMap = options.injuries || null;
    var rosterCache = options.rosterCache || null;
    var homeTeam = CD.getTeamById(homeTeamId);
    var awayTeam = CD.getTeamById(awayTeamId);
    var homeRoster = getActiveRoster(homeTeamId, injuriesMap, rosterCache);
    var awayRoster = getActiveRoster(awayTeamId, injuriesMap, rosterCache);
    var homeRot = buildRotation(homeRoster);
    var awayRot = buildRotation(awayRoster);

    var homeR = calcTeamRatings(homeRot.map(function (r) { return r.player; }));
    var awayR = calcTeamRatings(awayRot.map(function (r) { return r.player; }));
    var basePace = (((homeTeam && homeTeam.pace) || 99) + ((awayTeam && awayTeam.pace) || 99)) / 2;
    var possessions = clamp(basePace + randNormalish() * 6, 92, 108);

    // Localía ligera (+2.2% equivalente en defensa/tiro vía ajuste de oppDefRating)
    var box = {};
    var hRes = simulateTeamStats(homeTeam, homeRot, awayR.def - 3.5, awayR.reb, possessions, 0, box);
    var aRes = simulateTeamStats(awayTeam, awayRot, homeR.def + 2.5, homeR.reb, possessions, 0, box);

    var ot = 0;
    while (hRes.points === aRes.points && ot < 6) {
      ot++;
      var addH = CD.rng.int(7, 13);
      var addA = CD.rng.int(7, 13);
      var hScorer = homeRot[0].player;
      var aScorer = awayRot[0].player;
      var h2m = Math.floor(addH / 2), hFt = addH % 2;
      var a2m = Math.floor(addA / 2), aFt = addA % 2;
      box[hScorer.id].pts += addH; box[hScorer.id].fga += h2m; box[hScorer.id].fgm += h2m; box[hScorer.id].fta += hFt; box[hScorer.id].ftm += hFt;
      box[aScorer.id].pts += addA; box[aScorer.id].fga += a2m; box[aScorer.id].fgm += a2m; box[aScorer.id].fta += aFt; box[aScorer.id].ftm += aFt;
      hRes.points += addH;
      aRes.points += addA;
    }
    if (hRes.points === aRes.points) {
      var tiePlayer = homeRot[0].player;
      box[tiePlayer.id].pts += 1; box[tiePlayer.id].fta += 1; box[tiePlayer.id].ftm += 1;
      hRes.points += 1;
    }

    var diff = hRes.points - aRes.points;
    var starterMap = {};
    var s;
    for (s = 0; s < hRes.starters.length; s++) starterMap[hRes.starters[s]] = true;
    for (s = 0; s < aRes.starters.length; s++) starterMap[aRes.starters[s]] = true;

    for (var id in box) {
      if (!Object.prototype.hasOwnProperty.call(box, id)) continue;
      var isHome = box[id].teamId === homeTeamId;
      var minRatio = (box[id].min || 24) / 48;
      box[id].plusMinus = Math.round((isHome ? diff : -diff) * minRatio + randNormalish() * 6);
    }

    // Lesiones al terminar el partido (fórmula exacta del Prompt Maestro)
    var newInjuries = [];
    if (!options.skipInjuries && injuriesMap && CD.career && CD.career.injuries) {
      var allRot = homeRot.concat(awayRot);
      for (var k = 0; k < allRot.length; k++) {
        var fatigueEst = clamp((allRot[k].min / 38) * 62, 10, 90);
        var inj = CD.career.injuries.rollForPlayer(allRot[k].player, fatigueEst, injuriesMap);
        if (inj) newInjuries.push(inj);
      }
    }

    return {
      homeId: homeTeamId,
      awayId: awayTeamId,
      homeScore: hRes.points,
      awayScore: aRes.points,
      winnerId: hRes.points > aRes.points ? homeTeamId : awayTeamId,
      loserId: hRes.points > aRes.points ? awayTeamId : homeTeamId,
      ot: ot,
      box: box,
      starters: starterMap,
      newInjuries: newInjuries
    };
  }

  return {
    simulateGame: simulateGame
  };
})();
