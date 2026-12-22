window.CD = window.CD || {};
CD.match = CD.match || {};

CD.match.skillsChallenge = (function () {
  var STATIONS = [
    { id: "slalom", label: "Slalom de bote", baseTime: 7.5, attrFormula: ["handle", "speed"], attrFactor: 0.04, attrBase: 140 },
    { id: "pass", label: "Pase de precisión", baseTime: 6.5, attrFormula: ["pass"], attrFactor: 0.05, attrBase: 70 },
    { id: "sprintLayup", label: "Sprint y bandeja", baseTime: 7.0, attrFormula: ["speed", "layup"], attrFactor: 0.04, attrBase: 140 },
    { id: "threeFinal", label: "Triple final", baseTime: 8.0, attrFormula: ["three"], attrFactor: 0.04, attrBase: 70 }
  ];

  var TIMING_ADJUSTMENTS = {
    perfect: { label: "Verde", adj: [-1.5, -1.2, -1.2, -1.5] },
    good: { label: "Bueno", adj: [-0.5, -0.3, -0.4, 0.0] },
    ok: { label: "Regular", adj: [1.0, 1.5, 1.0, 3.0] },
    bad: { label: "Malo", adj: [2.5, 3.0, 2.5, 5.0] }
  };

  var MIN_STATION_TIME = 3.0;
  var MAX_STATION_TIME = 20.0;
  var MAX_TOTAL_TIME = 60.0;

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function getAttrSum(player, attrs) {
    var sum = 0;
    for (var i = 0; i < attrs.length; i++) {
      var a = player.attr && player.attr[attrs[i]];
      sum += (typeof a === "number") ? a : 60;
    }
    return sum;
  }

  function calcStationTime(player, stationIdx, timingQuality) {
    var st = STATIONS[stationIdx];
    if (!st) return MAX_STATION_TIME;
    var attrSum = getAttrSum(player, st.attrFormula);
    var base = st.baseTime - (attrSum - st.attrBase) * st.attrFactor;
    var adjList = TIMING_ADJUSTMENTS[timingQuality] ? TIMING_ADJUSTMENTS[timingQuality].adj : TIMING_ADJUSTMENTS.ok.adj;
    var adj = adjList[stationIdx] || 0;
    return clamp(base + adj, MIN_STATION_TIME, MAX_STATION_TIME);
  }

  function simulateRun(player, timingQualityList) {
    var times = [];
    var total = 0;
    for (var i = 0; i < 4; i++) {
      var tq = timingQualityList && timingQualityList[i] ? timingQualityList[i] : (CD.rng.next() < 0.25 ? "perfect" : (CD.rng.next() < 0.5 ? "good" : (CD.rng.next() < 0.7 ? "ok" : "bad")));
      var t = calcStationTime(player, i, tq);
      times.push(t);
      total += t;
    }
    return { times: times, totalTime: clamp(total, 0, MAX_TOTAL_TIME), player: player };
  }

  function simulateAiRun(player) {
    var tqList = [];
    for (var i = 0; i < 4; i++) {
      var r = CD.rng.next();
      if (r < 0.15) tqList.push("perfect");
      else if (r < 0.45) tqList.push("good");
      else if (r < 0.75) tqList.push("ok");
      else tqList.push("bad");
    }
    return simulateRun(player, tqList);
  }

  function pickParticipants(mode, season) {
    var all = CD.getAllPlayers() || [];
    var candidates = [];
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (!p.attr) continue;
      var handle = p.attr.handle || 60;
      var pass = p.attr.pass || 60;
      var speed = p.attr.speed || 60;
      if (handle >= 76 || pass >= 76 || speed >= 80) {
        candidates.push(p);
      }
    }
    candidates.sort(function (a, b) {
      var aScore = (a.attr.handle || 60) + (a.attr.pass || 60) + (a.attr.speed || 60);
      var bScore = (b.attr.handle || 60) + (b.attr.pass || 60) + (b.attr.speed || 60);
      return bScore - aScore;
    });
    var count = 8;
    if (candidates.length < 8) count = candidates.length;
    var selected = [];
    for (var j = 0; j < count; j++) {
      selected.push(candidates[j]);
    }
    while (selected.length < 8) {
      var filler = all[CD.rng.int(0, all.length - 1)];
      if (filler && selected.indexOf(filler) < 0) selected.push(filler);
    }
    return selected.slice(0, 8);
  }

  function runBracket(participants, userPlayerId, mode) {
    var byId = {};
    for (var i = 0; i < participants.length; i++) {
      byId[participants[i].id] = participants[i];
    }
    var round1 = [];
    for (var j = 0; j < 8; j += 2) {
      var pA = participants[j];
      var pB = participants[7 - j];
      var runA = simulateAiRun(pA);
      var runB = simulateAiRun(pB);
      var winner = runA.totalTime < runB.totalTime ? pA : (runB.totalTime < runA.totalTime ? pB : (CD.rng.next() < 0.5 ? pA : pB));
      round1.push({ pA: pA, pB: pB, timeA: runA.totalTime, timeB: runB.totalTime, winner: winner });
    }
    var semiFinalists = round1.map(function (m) { return m.winner; });
    var semi = [];
    for (var k = 0; k < 4; k += 2) {
      var pC = semiFinalists[k];
      var pD = semiFinalists[k + 1];
      var runC = simulateAiRun(pC);
      var runD = simulateAiRun(pD);
      var winner2 = runC.totalTime < runD.totalTime ? pC : (runD.totalTime < runC.totalTime ? pD : (CD.rng.next() < 0.5 ? pC : pD));
      semi.push({ pC: pC, pD: pD, timeC: runC.totalTime, timeD: runD.totalTime, winner: winner2 });
    }
    var finalists = semi.map(function (m) { return m.winner; });
    var runFinalA = simulateAiRun(finalists[0]);
    var runFinalB = simulateAiRun(finalists[1]);
    var champion = runFinalA.totalTime < runFinalB.totalTime ? finalists[0] : (runFinalB.totalTime < runFinalA.totalTime ? finalists[1] : (CD.rng.next() < 0.5 ? finalists[0] : finalists[1]));
    var championTime = champion === finalists[0] ? runFinalA.totalTime : runFinalB.totalTime;
    return { round1: round1, semifinals: semi, final: { pA: finalists[0], pB: finalists[1], timeA: runFinalA.totalTime, timeB: runFinalB.totalTime, champion: champion, championTime: championTime }, champion: champion, mode: mode };
  }

  function applyCareerRewards(result, userPlayer) {
    var c = CD.state.career;
    if (!c || !result || !userPlayer) return null;
    var isChampion = result.champion && result.champion.id === userPlayer.id;
    var isFinalist = !isChampion && result.final && (result.final.pA.id === userPlayer.id || result.final.pB.id === userPlayer.id);
    var reward = { funds: 0, followers: 0, fans: 0, media: 0, isChampion: isChampion, isFinalist: isFinalist };
    if (isChampion) {
      reward.funds = 4500; reward.followers = 6500; reward.fans = 5; reward.media = 3;
    } else if (isFinalist) {
      reward.funds = 2000; reward.followers = 2500; reward.fans = 2;
    }
    if (reward.funds > 0) {
      c.funds = (c.funds || 0) + reward.funds;
      c.lifetimeFundsEarned = (c.lifetimeFundsEarned || 0) + reward.funds;
    }
    if (reward.followers > 0) c.followers = (c.followers || 0) + reward.followers;
    if (CD.career && CD.career.relations && typeof CD.career.relations.adjust === "function") {
      if (reward.fans) CD.career.relations.adjust("fans", reward.fans, "Skills Challenge", { log: false });
      if (reward.media) CD.career.relations.adjust("media", reward.media, "Skills Challenge", { log: false });
    }
    if (isChampion && CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({
        category: "Hitos",
        title: "¡Campeón del Skills Challenge!",
        detail: "Ganaste el Concurso de Habilidades con " + result.final.championTime.toFixed(2) + "s.",
        impactSummary: "+$" + reward.funds + " · +" + reward.followers + " seguidores"
      });
    }
    if (CD.career && CD.career.achievements && CD.career.achievements.unlock && isChampion) {
      CD.career.achievements.unlock("skills_challenge", { label: "Skills Challenge " + (CD.state.season ? CD.state.season.label : "-") });
    }
    return reward;
  }
  function runIsolatedQuickContest() {
    var participants = pickParticipants("quick");
    var bracket = runBracket(participants, null, "quick");
    var bestTime = bracket.final.championTime;
    return { isolated: true, bracket: bracket, bestTime: bestTime };
  }

  function runCareerContest(season, userPlayer) {
    if (!season || !userPlayer) return null;
    var handle = userPlayer.attr && userPlayer.attr.handle || 0;
    var pass = userPlayer.attr && userPlayer.attr.pass || 0;
    var speed = userPlayer.attr && userPlayer.attr.speed || 0;
    var isQualified = handle >= 76 || pass >= 76 || speed >= 80;
    if (!isQualified) {
      var line = season.playerStats && season.playerStats[userPlayer.id];
      if (line && line.tpa >= 15 && (line.tpm / line.tpa) >= 0.36) isQualified = true;
    }
    if (!isQualified) {
      var simResult = runIsolatedQuickContest();
      return { simulated: true, champion: simResult.bracket.champion, championTime: simResult.bracket.final.championTime };
    }
    var participants = pickParticipants("career", season);
    var userIdx = participants.findIndex(function (p) { return p.id === userPlayer.id; });
    if (userIdx < 0) participants[0] = userPlayer;
    var bracket = runBracket(participants, userPlayer.id, "career");
    var reward = applyCareerRewards(bracket, userPlayer);
    return { bracket: bracket, reward: reward, userResult: bracket.userResult };
  }
  function verifyNumericalCase() {
    var testPlayer = { attr: { handle: 84, speed: 86, pass: 82, layup: 85, three: 80 } };
    var t0 = calcStationTime(testPlayer, 0, "good");
    var t1 = calcStationTime(testPlayer, 1, "perfect");
    var t2 = calcStationTime(testPlayer, 2, "perfect");
    var t3 = calcStationTime(testPlayer, 3, "good");
    var total = t0 + t1 + t2 + t3;
    return { station0: t0, station1: t1, station2: t2, station3: t3, total: total, expected: 22.66, match: Math.abs(total - 22.66) < 0.02 };
  }

  return {
    STATIONS: STATIONS,
    TIMING_ADJUSTMENTS: TIMING_ADJUSTMENTS,
    MIN_STATION_TIME: MIN_STATION_TIME,
    MAX_STATION_TIME: MAX_STATION_TIME,
    MAX_TOTAL_TIME: MAX_TOTAL_TIME,
    clamp: clamp,
    calcStationTime: calcStationTime,
    simulateRun: simulateRun,
    simulateAiRun: simulateAiRun,
    pickParticipants: pickParticipants,
    runBracket: runBracket,
    applyCareerRewards: applyCareerRewards,
    runIsolatedQuickContest: runIsolatedQuickContest,
    runCareerContest: runCareerContest,
    verifyNumericalCase: verifyNumericalCase
  };
})();