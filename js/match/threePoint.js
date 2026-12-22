window.CD = window.CD || {};
CD.match = CD.match || {};
CD.engine = CD.engine || {};

// Pack 4 (P4.1): Concurso de Triples (27 balones, máx. 40 pts) + All-Star Weekend
CD.match.threePoint = (function () {
  var RACKS = ["c3_l", "w3_l", "t3", "w3_r", "c3_r"];
  var RACK_LABELS = {
    c3_l: "Esquina Izq.",
    w3_l: "Ala Izq.",
    t3: "Frontal",
    w3_r: "Ala Der.",
    c3_r: "Esquina Der.",
    deep_l: "Larga Dist. Izq.",
    deep_r: "Larga Dist. Der."
  };

  var state = null;
  var timerId = null;
  var keyHandler = null;
  var autoAdvanceTimeout = null;
  var awaitingTiming = false;

  function clearTimers() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    if (autoAdvanceTimeout !== null) {
      clearTimeout(autoAdvanceTimeout);
      autoAdvanceTimeout = null;
    }
    if (keyHandler && typeof window !== "undefined" && window.removeEventListener) {
      window.removeEventListener("keydown", keyHandler);
      keyHandler = null;
    }
    awaitingTiming = false;
  }

  function cleanup() {
    clearTimers();
    if (CD.match && CD.match.timing && CD.match.timing.isRunning && CD.match.timing.isRunning()) {
      CD.match.timing.stop();
    }
  }

  function getBaseClock() {
    return (CD.state && CD.state.settings && CD.state.settings.timingAssist) ? 85 : 70;
  }

  function buildBallSequence(moneyRackIndex) {
    var mIdx = Math.max(0, Math.min(4, Number.isFinite(Number(moneyRackIndex)) ? Math.floor(Number(moneyRackIndex)) : 2));
    var balls = [];
    var idx = 0;
    for (var r = 0; r < RACKS.length; r++) {
      var rackId = RACKS[r];
      var isMoneyRack = (r === mIdx);
      for (var b = 0; b < 5; b++) {
        var isMoney = isMoneyRack || b === 4;
        balls.push({
          index: idx++,
          rackId: rackId,
          rackIndex: r,
          ballInRack: b,
          type: isMoney ? "money" : "normal",
          pts: isMoney ? 2 : 1
        });
      }
      // 2 balones de larga distancia (3 pts c/u) colocados entre alas y frontal
      if (r === 1) {
        balls.push({
          index: idx++,
          rackId: "deep_l",
          rackIndex: -1,
          ballInRack: 0,
          type: "deep",
          pts: 3
        });
      } else if (r === 2) {
        balls.push({
          index: idx++,
          rackId: "deep_r",
          rackIndex: -1,
          ballInRack: 0,
          type: "deep",
          pts: 3
        });
      }
    }
    return balls;
  }

  function buildTiebreakSequence() {
    var balls = [];
    for (var i = 0; i < 5; i++) {
      balls.push({
        index: i,
        rackId: "t3",
        rackIndex: 2,
        ballInRack: i,
        type: "money",
        pts: 2
      });
    }
    return balls;
  }

  function getMaxPossibleScore(moneyRackIndex) {
    var seq = buildBallSequence(moneyRackIndex !== undefined ? moneyRackIndex : 2);
    var total = 0;
    for (var i = 0; i < seq.length; i++) total += seq[i].pts;
    return total;
  }

  function getShootProb(player, ball) {
    var three = (player && player.attr && Number.isFinite(Number(player.attr.three))) ? Number(player.attr.three) : 78;
    var clutch = (player && player.attr && Number.isFinite(Number(player.attr.clutch))) ? Number(player.attr.clutch) : 72;
    var stam = (player && player.attr && Number.isFinite(Number(player.attr.stamina))) ? Number(player.attr.stamina) : 75;
    var base = 0.34 + (three - 50) * 0.009 + (clutch - 65) * 0.0012;
    if (ball && ball.type === "deep") base -= 0.14;
    if (ball && ball.index >= 20) base -= Math.max(0, (85 - stam) * 0.002);
    return Math.max(0.18, Math.min(0.84, base));
  }

  function simulateAiRound(player, isTiebreak, moneyRackIndex) {
    var seq = isTiebreak ? buildTiebreakSequence() : buildBallSequence(moneyRackIndex !== undefined ? moneyRackIndex : CD.rng.int(0, 4));
    var score = 0;
    var made = 0;
    for (var i = 0; i < seq.length; i++) {
      var p = getShootProb(player, seq[i]);
      if (CD.rng.chance(p)) {
        score += seq[i].pts;
        made++;
      }
    }
    var maxScore = isTiebreak ? 10 : 40;
    if (score > maxScore) score = maxScore;
    return { score: score, made: made, total: seq.length };
  }

  // Desempate de 30s (5 balones x 2 pts), máx. 3 rondas de muerte súbita antes de decidir por 3PT + RNG
  function resolveTiebreak(tiedIds, playersById, needCount) {
    var target = needCount || 1;
    var remaining = tiedIds.slice();
    var winners = [];
    var roundsLog = [];
    var round = 0;

    while (remaining.length > 0 && winners.length < target && round < 3) {
      round++;
      var scores = remaining.map(function (id) {
        var pl = playersById[id] || { id: id, name: id, attr: { three: 78, clutch: 72, stamina: 75 } };
        var r = simulateAiRound(pl, true, 2);
        return { id: id, score: r.score, three: (pl.attr && pl.attr.three) || 75 };
      });
      scores.sort(function (a, b) { return b.score - a.score; });
      roundsLog.push({ round: round, scores: scores });

      var slotsLeft = target - winners.length;
      if (scores.length <= slotsLeft) {
        for (var k = 0; k < scores.length; k++) winners.push(scores[k].id);
        remaining = [];
        break;
      }
      var cutoff = scores[slotsLeft - 1].score;
      var strictlyAbove = scores.filter(function (s) { return s.score > cutoff; });
      var onCutoff = scores.filter(function (s) { return s.score === cutoff; });
      for (var j = 0; j < strictlyAbove.length; j++) winners.push(strictlyAbove[j].id);
      if (strictlyAbove.length + onCutoff.length <= slotsLeft) {
        for (var m = 0; m < onCutoff.length; m++) winners.push(onCutoff[m].id);
        remaining = [];
      } else {
        remaining = onCutoff.map(function (s) { return s.id; });
      }
    }

    // Respaldo determinista si persiste el empate tras 3 rondas
    if (remaining.length > 0 && winners.length < target) {
      var fallback = remaining.map(function (id) {
        var pl = playersById[id];
        var three = (pl && pl.attr && Number.isFinite(Number(pl.attr.three))) ? Number(pl.attr.three) : 75;
        return { id: id, rank: three + CD.rng.next() * 0.99 };
      });
      fallback.sort(function (a, b) { return b.rank - a.rank; });
      while (winners.length < target && fallback.length > 0) {
        winners.push(fallback.shift().id);
      }
    }
    return { winners: winners, rounds: round, log: roundsLog };
  }

  function pickParticipants(includeUser, mode) {
    var all = (CD.getAllPlayers && CD.getAllPlayers()) || [];
    var myP = (includeUser && CD.getMyPlayer) ? CD.getMyPlayer() : null;
    var candidates = all.filter(function (p) {
      if (!p || !p.teamId || p.teamId === "FA") return false;
      if (myP && p.id === myP.id) return false;
      return true;
    }).sort(function (a, b) {
      var ta = (a.attr && a.attr.three) || 60;
      var tb = (b.attr && b.attr.three) || 60;
      return tb - ta;
    });

    var field = [];
    if (myP && (mode === "career" || includeUser)) {
      field.push(myP);
    }
    for (var i = 0; i < candidates.length && field.length < 8; i++) {
      field.push(candidates[i]);
    }
    return field;
  }

  function isUserQualified(player, season) {
    if (!player) return false;
    var three = (player.attr && player.attr.three) || 0;
    if (three >= 78) return true;
    var line = season && season.playerStats && season.playerStats[player.id];
    if (line && line.tpa >= 15 && (line.tpm / line.tpa) >= 0.36) return true;
    return false;
  }

  function runIsolatedQuickContest(opts) {
    var o = opts || {};
    var moneyRackIdx = Number.isFinite(Number(o.moneyRackIndex)) ? Math.floor(Number(o.moneyRackIndex)) : 2;
    var field = pickParticipants(false, "quick");
    var byId = {};
    var r1 = field.map(function (p, i) {
      byId[p.id] = p;
      var res = simulateAiRound(p, false, i === 0 ? moneyRackIdx : undefined);
      return { id: p.id, name: p.name, teamId: p.teamId, three: (p.attr && p.attr.three) || 75, score: res.score, made: res.made };
    });
    r1.sort(function (a, b) { return b.score - a.score; });

    var finalistIds = [];
    var tiebreakR1 = null;
    if (r1.length > 3 && r1[2].score === r1[3].score) {
      var cut = r1[2].score;
      var above = r1.filter(function (x) { return x.score > cut; }).map(function (x) { return x.id; });
      var tied = r1.filter(function (x) { return x.score === cut; }).map(function (x) { return x.id; });
      tiebreakR1 = resolveTiebreak(tied, byId, 3 - above.length);
      finalistIds = above.concat(tiebreakR1.winners);
    } else {
      finalistIds = r1.slice(0, 3).map(function (x) { return x.id; });
    }

    var finals = finalistIds.map(function (id) {
      var p = byId[id];
      var res = simulateAiRound(p, false, 2);
      return { id: p.id, name: p.name, teamId: p.teamId, three: (p.attr && p.attr.three) || 75, score: res.score, made: res.made };
    });
    finals.sort(function (a, b) { return b.score - a.score; });

    var championId = finals[0] ? finals[0].id : null;
    var tiebreakFinal = null;
    if (finals.length >= 2 && finals[0].score === finals[1].score) {
      var topS = finals[0].score;
      var tiedF = finals.filter(function (x) { return x.score === topS; }).map(function (x) { return x.id; });
      tiebreakFinal = resolveTiebreak(tiedF, byId, 1);
      championId = tiebreakFinal.winners[0];
    }
    return {
      isolated: true,
      maxScore: getMaxPossibleScore(moneyRackIdx),
      ballCount: buildBallSequence(moneyRackIdx).length,
      round1: r1,
      finals: finals,
      championId: championId,
      champion: byId[championId] ? byId[championId].name : "-",
      tiebreakR1: tiebreakR1,
      tiebreakFinal: tiebreakFinal
    };
  }

  function applyCareerRewards(result) {
    var c = CD.state.career;
    if (!c || !result || result.mode !== "career") return null;
    var rank = result.userRank || 8;
    var reward = { funds: 0, followers: 0, fans: 0, media: 0, rank: rank };
    if (rank === 1) {
      reward.funds = 5000;
      reward.followers = 8000;
      reward.fans = 6;
      reward.media = 4;
    } else if (rank <= 3) {
      reward.funds = 2000;
      reward.followers = 3000;
      reward.fans = 3;
    }
    if (reward.funds > 0) {
      c.funds = (c.funds || 0) + reward.funds;
      c.lifetimeFundsEarned = (c.lifetimeFundsEarned || 0) + reward.funds;
    }
    if (reward.followers > 0) c.followers = (c.followers || 0) + reward.followers;
    if (CD.career && CD.career.relations && typeof CD.career.relations.applyDelta === "function") {
      if (reward.fans) CD.career.relations.applyDelta("fans", reward.fans, "Concurso de Triples");
      if (reward.media) CD.career.relations.applyDelta("media", reward.media, "Concurso de Triples");
    }
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({
        category: "Hitos",
        title: rank === 1 ? "¡Campeón del Concurso de Triples!" : ("Concurso de Triples: " + rank + ".º puesto"),
        detail: "Puntuación máxima: " + (result.bestScore || 0) + "/40 pts." + (reward.funds ? " Premio: +$" + reward.funds.toLocaleString("en-US") + "." : "")
      });
    }
    if (CD.career && CD.career.achievements) {
      CD.career.achievements.recordThreePointResult({
        mode: "career",
        qualified: !!result.userPlaying,
        won: rank === 1,
        bestScore: result.bestScore || 0
      });
    }
    if (CD.state.activeSlot && CD.save) CD.save.write(CD.state.activeSlot);
    return reward;
  }

  function playSfx(name) {
    if (CD.sfx && typeof CD.sfx.play === "function") {
      CD.sfx.play(name);
    } else if (CD.audio && typeof CD.audio.play === "function") {
      CD.audio.play(name === "rim" ? "miss" : (name === "green" ? "swish" : name));
    }
  }

  function mount(root, params) {
    cleanup();
    var p = params || {};
    var mode = p.mode === "career" ? "career" : "quick";
    var season = CD.state.season;
    var myP = CD.getMyPlayer ? CD.getMyPlayer() : null;
    var userQualified = mode === "career" ? isUserQualified(myP, season) : !!myP;
    var includeUser = mode === "quick" ? !!myP : userQualified;
    var field = pickParticipants(includeUser, mode);
    var userId = includeUser && myP ? myP.id : (field[0] ? field[0].id : null);

    var esc = (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml : String;
    var byId = {};
    for (var fi = 0; fi < field.length; fi++) byId[field[fi].id] = field[fi];

    state = {
      mode: mode,
      phase: "setup", // setup | shooting | round1_done | final_done
      roundLabel: "Ronda 1",
      moneyRackIndex: 2,
      field: field,
      byId: byId,
      userId: userId,
      userPlaying: includeUser,
      sequence: [],
      ballIdx: 0,
      score: 0,
      made: 0,
      timeLeft: getBaseClock(),
      baseClock: getBaseClock(),
      round1: [],
      finals: [],
      bestScore: 0,
      userRank: 8,
      championId: null,
      lastResultText: "",
      reward: null,
      ballHistory: []
    };

    function render() {
      var assistOn = !!(CD.state.settings && CD.state.settings.timingAssist);
      var cbMode = !!(CD.state.settings && CD.state.settings.colorblindMode);
      var html = [];
      html.push('<div id="tp-shell">');
      html.push('<div class="page-header"><div><h2 class="page-title">🎯 Concurso de Triples</h2>' +
        '<p class="page-subtitle">' + (mode === "career" ? "Evento Oficial All-Star Weekend" : "Modo rápido aislado (no altera tu carrera)") +
        ' · 27 balones · Máx. 40 pts' + (assistOn ? ' · <span class="pill pill-accent">Modo accesible: 85s</span>' : '') + '</p></div>' +
        '<button id="tp-exit-btn" class="btn" type="button">' + (mode === "career" ? "Volver al Hub" : "Menú") + '</button></div>');

      if (state.phase === "setup") {
        html.push('<div class="card"><div class="card-title">Formato oficial (27 balones = 40 pts máx.)</div>' +
          '<p class="muted mb-8" style="font-size:13px">4 carros normales (4×1 + 1×2 = 6 pts c/u) + <strong>1 Carro Especial (5×2 = 10 pts)</strong> + 2 balones de Larga Distancia (2×3 = 6 pts). Reloj: <strong>' + state.baseClock + 's</strong>.</p>');
        if (mode === "career" && !userQualified) {
          html.push('<div class="card" style="border-color:#f5c518;margin-bottom:10px;padding:10px">Tu jugador no clasificó esta temporada (requiere 3PT ≥ 78 o ≥ 36% con 15+ intentos). Puedes simular el evento para continuar el All-Star Weekend.</div>');
        }
        html.push('<div class="field"><label for="tp-money-rack">Elige tu Carro Especial (Money Rack — 10 pts)</label>' +
          '<select id="tp-money-rack" class="select">' +
          RACKS.map(function (rid, idx) {
            return '<option value="' + idx + '"' + (state.moneyRackIndex === idx ? " selected" : "") + '>' + RACK_LABELS[rid] + ' (5 balones de 2 pts)</option>';
          }).join("") + '</select></div>');
        html.push('<div class="mb-8" style="font-size:12px"><strong>Participantes (8):</strong> ' +
          state.field.map(function (pl) {
            return '<span class="pill' + (pl.id === state.userId && state.userPlaying ? ' pill-accent' : '') + '" style="margin:2px">' +
              esc(pl.name) + ' (' + ((pl.attr && pl.attr.three) || 75) + ')</span>';
          }).join("") + '</div>');
        html.push('<div class="flex gap-8 flex-wrap">' +
          '<button id="tp-start-btn" class="btn btn-primary btn-lg" type="button">' + (state.userPlaying ? "¡Iniciar Ronda 1!" : "Simular Concurso") + '</button>' +
          (state.userPlaying ? '<button id="tp-sim-all-btn" class="btn" type="button">Simular rápido</button>' : '') +
          '</div></div>');
      } else if (state.phase === "shooting") {
        var ball = state.sequence[state.ballIdx];
        var bLabel = ball ? (ball.type === "deep" ? "LARGA DISTANCIA (3 PTS)" : (ball.type === "money" ? "MONEY BALL (2 PTS)" : "BALÓN (1 PT)")) : "FIN";
        var rackLabel = ball ? (RACK_LABELS[ball.rackId] || ball.rackId) : "-";
        html.push('<div class="scoreboard">' +
          '<div class="sb-team home"><div><div class="muted" style="font-size:11px">' + state.roundLabel + '</div><div class="sb-score">' + state.score + '</div></div></div>' +
          '<div class="sb-clock"><div class="qtr">BALÓN ' + Math.min(27, state.ballIdx + 1) + '/27</div><div class="time" id="tp-clock-val">' + state.timeLeft + 's</div><div class="shot-clock">' + esc(rackLabel) + '</div></div>' +
          '<div class="sb-team away"><div><div class="muted" style="font-size:11px">Encestados</div><div class="sb-score">' + state.made + '</div></div></div></div>');

        html.push('<div class="card" style="text-align:center">' +
          '<div class="tp-dots mb-8">' +
          state.sequence.map(function (b, idx) {
            var hist = state.ballHistory[idx];
            var cls = "tp-dot";
            if (b.type === "money") cls += " money";
            else if (b.type === "deep") cls += " deep";
            if (hist === "hit") cls += " hit";
            else if (hist === "miss") cls += " miss";
            else if (idx === state.ballIdx) cls += " cur";
            var sym = cbMode ? (hist === "hit" ? "✓" : (hist === "miss" ? "×" : (b.type === "deep" ? "3" : (b.type === "money" ? "2" : "")))) : "";
            return '<span class="' + cls + '" title="' + esc(RACK_LABELS[b.rackId] || "") + '">' + sym + '</span>';
          }).join("") + '</div>' +
          '<div class="pill pill-accent mb-8">' + bLabel + '</div>' +
          '<div id="tp-timing-panel" class="timing-panel">' +
          '<div id="tp-timing-label" class="timing-label">' + (state.lastResultText || "Suelta en la zona verde") + '</div>' +
          '<div class="timing-track"><div id="tp-timing-green" class="timing-green"></div><div class="timing-center-line"></div><div id="tp-timing-cursor" class="timing-cursor"></div></div>' +
          '<button id="tp-stop-btn" class="btn btn-primary btn-lg btn-block" type="button">¡LANZAR! (Espacio)</button>' +
          '</div>' +
          '<div class="mt-8"><button id="tp-finish-sim" class="btn btn-sm" type="button">Simular balones restantes</button></div></div>');
      } else if (state.phase === "round1_done") {
        var userMadeFinal = state.finals.some(function (f) { return f.id === state.userId; });
        html.push('<div class="card"><div class="card-title">Resultados Ronda 1 (Avanzan Top 3)</div>' +
          '<div class="table-wrap"><table><thead><tr><th>#</th><th>Jugador</th><th>Eq</th><th class="num">3PT</th><th class="num">PTS</th></tr></thead><tbody>' +
          state.round1.map(function (r, idx) {
            var q = state.finals.some(function (f) { return f.id === r.id; });
            return '<tr style="' + (q ? 'background:rgba(46,194,126,0.12)' : '') + '"><td>' + (idx + 1) + '</td><td><strong>' + esc(r.name) + '</strong>' + (q ? ' <span class="pill pill-accent">Final</span>' : '') + '</td><td>' + r.teamId + '</td><td class="num">' + r.three + '</td><td class="num"><strong>' + r.score + '</strong></td></tr>';
          }).join("") + '</tbody></table></div>' +
          '<div class="mt-12 flex gap-8 flex-wrap">' +
          (state.userPlaying && userMadeFinal ? '<button id="tp-play-final" class="btn btn-primary btn-lg" type="button">¡Jugar Final!</button>' : '<button id="tp-sim-final" class="btn btn-primary btn-lg" type="button">Simular Final</button>') +
          '</div></div>');
      } else if (state.phase === "final_done") {
        html.push('<div class="card" style="text-align:center"><h2>🏆 ' + (state.championId === state.userId && state.userPlaying ? "¡ERES CAMPEÓN DE TRIPLES!" : "Campeón: " + esc(state.byId[state.championId] ? state.byId[state.championId].name : "-")) + '</h2>' +
          '<p class="muted mb-8">Tu mejor ronda: <strong>' + state.bestScore + '/40</strong> pts · Puesto: <strong>' + state.userRank + '.º</strong></p>' +
          (state.reward && (state.reward.funds > 0 || state.reward.followers > 0) ? '<p class="mb-8" style="color:#2ec27e;font-weight:700">Recompensa: +$' + state.reward.funds.toLocaleString("en-US") + ' · +' + state.reward.followers.toLocaleString("en-US") + ' seg. · +' + state.reward.fans + ' fans</p>' : '') +
          '<div class="table-wrap mt-8"><table><thead><tr><th>#</th><th>Finalista</th><th>Eq</th><th class="num">PTS</th></tr></thead><tbody>' +
          state.finals.map(function (r, idx) {
            return '<tr><td>' + (idx + 1) + '</td><td><strong>' + esc(r.name) + '</strong>' + (r.id === state.championId ? ' 🏆' : '') + '</td><td>' + r.teamId + '</td><td class="num"><strong>' + r.score + '</strong></td></tr>';
          }).join("") + '</tbody></table></div>' +
          '<div class="flex gap-8 flex-wrap mt-12" style="justify-content:center">' +
          (mode === "quick" ? '<button id="tp-replay-btn" class="btn btn-primary" type="button">Jugar otro</button>' : '') +
          '<button id="tp-done-btn" class="btn ' + (mode === "career" ? "btn-primary" : "") + '" type="button">' + (mode === "career" ? "Volver al Hub" : "Volver al menú") + '</button>' +
          '</div></div>');
      }

      html.push('</div>');
      root.innerHTML = html.join("");

      var exitBtn = document.getElementById("tp-exit-btn");
      if (exitBtn) exitBtn.addEventListener("click", function () { cleanup(); CD.router.go(mode === "career" ? "hub" : "home"); });
      var doneBtn = document.getElementById("tp-done-btn");
      if (doneBtn) doneBtn.addEventListener("click", function () { cleanup(); CD.router.go(mode === "career" ? "hub" : "home"); });
      var replayBtn = document.getElementById("tp-replay-btn");
      if (replayBtn) replayBtn.addEventListener("click", function () { mount(root, params); });

      var mrSel = document.getElementById("tp-money-rack");
      if (mrSel) mrSel.addEventListener("change", function () { state.moneyRackIndex = Number(mrSel.value) || 2; });

      var startBtn = document.getElementById("tp-start-btn");
      if (startBtn) startBtn.addEventListener("click", function () {
        if (state.userPlaying) startShooting("Ronda 1");
        else { finishRound1(simulateAiRound(state.byId[state.userId], false, state.moneyRackIndex).score); }
      });
      var simAllBtn = document.getElementById("tp-sim-all-btn");
      if (simAllBtn) simAllBtn.addEventListener("click", function () {
        var ur = simulateAiRound(state.byId[state.userId], false, state.moneyRackIndex);
        finishRound1(ur.score);
        if (state.phase === "round1_done") finishFinal(state.finals.some(function (f) { return f.id === state.userId; }) ? simulateAiRound(state.byId[state.userId], false, state.moneyRackIndex).score : null);
      });
      var playFinalBtn = document.getElementById("tp-play-final");
      if (playFinalBtn) playFinalBtn.addEventListener("click", function () { startShooting("Final"); });
      var simFinalBtn = document.getElementById("tp-sim-final");
      if (simFinalBtn) simFinalBtn.addEventListener("click", function () {
        var userInF = state.finals.some(function (f) { return f.id === state.userId; });
        finishFinal(userInF && state.userPlaying ? simulateAiRound(state.byId[state.userId], false, state.moneyRackIndex).score : null);
      });
      var finSimBtn = document.getElementById("tp-finish-sim");
      if (finSimBtn) finSimBtn.addEventListener("click", function () {
        clearTimers();
        if (CD.match.timing) CD.match.timing.stop();
        var pl = state.byId[state.userId];
        for (var k = state.ballIdx; k < state.sequence.length; k++) {
          var hit = CD.rng.chance(getShootProb(pl, state.sequence[k]));
          if (hit) { state.score += state.sequence[k].pts; state.made++; }
          state.ballHistory[k] = hit ? "hit" : "miss";
        }
        if (state.roundLabel === "Ronda 1") finishRound1(state.score);
        else finishFinal(state.score);
      });
      var stopBtn = document.getElementById("tp-stop-btn");
      if (stopBtn) stopBtn.addEventListener("click", function () {
        if (awaitingTiming && CD.match.timing) CD.match.timing.release();
      });

      if (state.phase === "shooting" && state.ballIdx < state.sequence.length && state.timeLeft > 0) {
        launchBallTiming();
      }
    }

    function launchBallTiming() {
      var ball = state.sequence[state.ballIdx];
      if (!ball) return;
      var pl = state.byId[state.userId];
      var three = (pl && pl.attr && pl.attr.three) || 78;
      var width = Math.max(0.055, Math.min(0.16, 0.08 + (three - 70) * 0.002 - (ball.type === "deep" ? 0.025 : 0)));
      awaitingTiming = true;
      CD.match.timing.start({
        greenWidth: width,
        baseSpeed: ball.type === "deep" ? 1.25 : 1.05,
        greenEl: document.getElementById("tp-timing-green"),
        cursorEl: document.getElementById("tp-timing-cursor"),
        onComplete: function (res) {
          awaitingTiming = false;
          var prob = res.green ? 0.94 : (0.18 + res.t * 0.62);
          if (ball.type === "deep") prob *= 0.85;
          var hit = CD.rng.chance(prob);
          if (hit) {
            state.score += ball.pts;
            state.made++;
            state.ballHistory[state.ballIdx] = "hit";
            state.lastResultText = (res.green ? "¡VERDE! " : "¡ANOTADO! ") + "+" + ball.pts + " pt" + (ball.pts > 1 ? "s" : "");
            playSfx(res.green ? "green" : "swish");
          } else {
            state.ballHistory[state.ballIdx] = "miss";
            state.lastResultText = "Fallo en el aro";
            playSfx("rim");
          }
          state.ballIdx++;
          if (state.ballIdx >= state.sequence.length || state.timeLeft <= 0) {
            clearTimers();
            if (state.roundLabel === "Ronda 1") finishRound1(state.score);
            else finishFinal(state.score);
          } else {
            render();
          }
        }
      });
    }

    function startShooting(label) {
      clearTimers();
      state.roundLabel = label;
      state.phase = "shooting";
      state.sequence = buildBallSequence(state.moneyRackIndex);
      state.ballIdx = 0;
      state.score = 0;
      state.made = 0;
      state.timeLeft = getBaseClock();
      state.ballHistory = [];
      state.lastResultText = "¡A tirar!";
      timerId = setInterval(function () {
        if (!state || state.phase !== "shooting") { clearTimers(); return; }
        state.timeLeft = Math.max(0, state.timeLeft - 1);
        var cl = document.getElementById("tp-clock-val");
        if (cl) cl.textContent = state.timeLeft + "s";
        if (state.timeLeft <= 0) {
          clearTimers();
          if (CD.match.timing) CD.match.timing.stop();
          playSfx("buzzer");
          if (state.roundLabel === "Ronda 1") finishRound1(state.score);
          else finishFinal(state.score);
        }
      }, 1000);
      render();
    }

    function finishRound1(userScore) {
      clearTimers();
      if (userScore > state.bestScore) state.bestScore = userScore;
      var results = state.field.map(function (pl) {
        if (pl.id === state.userId && state.userPlaying) {
          return { id: pl.id, name: pl.name, teamId: pl.teamId, three: (pl.attr && pl.attr.three) || 75, score: userScore };
        }
        var r = simulateAiRound(pl, false, CD.rng.int(0, 4));
        return { id: pl.id, name: pl.name, teamId: pl.teamId, three: (pl.attr && pl.attr.three) || 75, score: r.score };
      });
      results.sort(function (a, b) { return b.score - a.score; });
      state.round1 = results;

      var finalistIds = [];
      if (results.length > 3 && results[2].score === results[3].score) {
        var cut = results[2].score;
        var above = results.filter(function (x) { return x.score > cut; }).map(function (x) { return x.id; });
        var tied = results.filter(function (x) { return x.score === cut; }).map(function (x) { return x.id; });
        var tb = resolveTiebreak(tied, state.byId, 3 - above.length);
        finalistIds = above.concat(tb.winners);
      } else {
        finalistIds = results.slice(0, 3).map(function (x) { return x.id; });
      }
      state.finals = finalistIds.map(function (id) {
        var found = results.find(function (x) { return x.id === id; });
        return { id: id, name: found.name, teamId: found.teamId, three: found.three, score: 0 };
      });
      for (var ri = 0; ri < results.length; ri++) {
        if (results[ri].id === state.userId) { state.userRank = ri + 1; break; }
      }
      state.phase = "round1_done";
      render();
    }

    function finishFinal(userScore) {
      clearTimers();
      if (userScore !== null && userScore !== undefined && userScore > state.bestScore) state.bestScore = userScore;
      var finRes = state.finals.map(function (f) {
        if (f.id === state.userId && userScore !== null && userScore !== undefined) {
          return { id: f.id, name: f.name, teamId: f.teamId, three: f.three, score: userScore };
        }
        var pl = state.byId[f.id];
        var r = simulateAiRound(pl, false, CD.rng.int(0, 4));
        return { id: f.id, name: f.name, teamId: f.teamId, three: f.three, score: r.score };
      });
      finRes.sort(function (a, b) { return b.score - a.score; });
      state.finals = finRes;
      var champId = finRes[0].id;
      if (finRes.length >= 2 && finRes[0].score === finRes[1].score) {
        var topS = finRes[0].score;
        var tiedF = finRes.filter(function (x) { return x.score === topS; }).map(function (x) { return x.id; });
        champId = resolveTiebreak(tiedF, state.byId, 1).winners[0];
      }
      state.championId = champId;
      for (var fi2 = 0; fi2 < finRes.length; fi2++) {
        if (finRes[fi2].id === state.userId) { state.userRank = fi2 + 1; break; }
      }
      if (mode === "career") {
        state.reward = applyCareerRewards({ mode: "career", userRank: state.userRank, bestScore: state.bestScore, userPlaying: state.userPlaying });
        if (CD.career && CD.career.achievements && state.userPlaying) {
          CD.career.achievements.updateRecordBook3PT(state.bestScore, myP ? myP.name : "Jugador", "career");
        }
      } else if (state.userPlaying && CD.career && CD.career.achievements && CD.career.achievements.recordQuickThreePoint) {
        CD.career.achievements.recordQuickThreePoint(state.userRank === 1, state.bestScore);
      }
      playSfx("crowd");
      state.phase = "final_done";
      render();
    }

    render();
  }

  return {
    RACKS: RACKS,
    RACK_LABELS: RACK_LABELS,
    getBaseClock: getBaseClock,
    buildBallSequence: buildBallSequence,
    buildTiebreakSequence: buildTiebreakSequence,
    getMaxPossibleScore: getMaxPossibleScore,
    simulateAiRound: simulateAiRound,
    resolveTiebreak: resolveTiebreak,
    isUserQualified: isUserQualified,
    runIsolatedQuickContest: runIsolatedQuickContest,
    mount: mount,
    cleanup: cleanup
  };
})();

CD.engine.allStar = (function () {
  function calcAllStarScore(stats) {
    var s = stats || {};
    var ppg = Number(s.ppg) || 0;
    var apg = Number(s.apg) || 0;
    var rpg = Number(s.rpg) || 0;
    var spg = Number(s.spg) || 0;
    var bpg = Number(s.bpg) || 0;
    var ovr = Number(s.ovr) || 70;
    var winPct = Number(s.teamWinPct) || 0;
    return Number((ppg * 1.4 + apg * 1.5 + rpg * 1.1 + (spg + bpg) * 2.2 + ovr * 0.35 + winPct * 12).toFixed(2));
  }

  function selectAllStarRosters(season, leagueSize) {
    var size = (leagueSize === 4) ? 10 : 12;
    var all = (CD.getAllPlayers && CD.getAllPlayers()) || [];
    var stMap = (season && season.standings) || {};
    var pStats = (season && season.playerStats) || {};
    var maxTeamGp = 0;
    for (var tk in stMap) {
      if (Object.prototype.hasOwnProperty.call(stMap, tk)) {
        maxTeamGp = Math.max(maxTeamGp, stMap[tk].gp || 0);
      }
    }
    var minGp = Math.min(15, Math.floor(maxTeamGp * 0.5));

    function rankConf(conf) {
      var list = [];
      for (var i = 0; i < all.length; i++) {
        var p = all[i];
        if (!p || !p.teamId || p.teamId === "FA") continue;
        var tm = CD.getTeamById ? CD.getTeamById(p.teamId) : null;
        if (!tm || tm.conference !== conf) continue;
        if (Object.keys(stMap).length && !stMap[p.teamId]) continue;
        var line = pStats[p.id];
        var gp = (line && line.gp) || 0;
        var st = stMap[p.teamId];
        var winPct = (st && st.gp > 0) ? st.w / st.gp : 0.5;
        var eligible = gp >= minGp && gp > 0;
        var statsObj = eligible ? {
          ppg: line.pts / gp,
          apg: line.ast / gp,
          rpg: line.reb / gp,
          spg: line.stl / gp,
          bpg: line.blk / gp,
          ovr: p.ovr || 72,
          teamWinPct: winPct
        } : { ppg: 0, apg: 0, rpg: 0, spg: 0, bpg: 0, ovr: p.ovr || 72, teamWinPct: winPct };
        list.push({
          id: p.id,
          name: p.name,
          pos: p.pos,
          teamId: p.teamId,
          ovr: p.ovr || 72,
          gp: gp,
          eligible: eligible,
          score: calcAllStarScore(statsObj)
        });
      }
      list.sort(function (a, b) {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        if (b.score !== a.score) return b.score - a.score;
        return b.ovr - a.ovr;
      });
      return list.slice(0, size).map(function (item, idx) {
        item.starter = idx < 5;
        return item;
      });
    }

    var east = rankConf("East");
    var west = rankConf("West");
    var userPid = CD.state.career && CD.state.career.playerId;
    var userConf = null;
    if (userPid) {
      if (east.some(function (x) { return x.id === userPid; })) userConf = "East";
      else if (west.some(function (x) { return x.id === userPid; })) userConf = "West";
    }
    return { east: east, west: west, rosterSize: size, userSelected: !!userConf, userConference: userConf };
  }

  function runAllStarGameSim(rosters, opts) {
    var qMin = (opts && opts.quarterMinutes) || (CD.state.settings && CD.state.settings.quarterMinutes) || 12;
    var scale = Math.max(0.35, Math.min(1, qMin / 12));
    var eastBase = Math.round((132 + CD.rng.int(0, 28)) * scale);
    var westBase = Math.round((132 + CD.rng.int(0, 28)) * scale);
    if (eastBase === westBase) eastBase += 2;
    var winner = eastBase > westBase ? "East" : "West";
    var winRoster = winner === "East" ? rosters.east : rosters.west;
    var box = {};
    var bestMvp = null;
    var buildSide = function (arr, targetScore) {
      var remaining = targetScore;
      for (var i = 0; i < arr.length; i++) {
        var pl = arr[i];
        var pts = (i === arr.length - 1) ? Math.max(0, remaining) : Math.max(2, Math.round((targetScore / arr.length) * (pl.starter ? 1.25 : 0.75) + CD.rng.int(-4, 6)));
        if (pts > remaining) pts = remaining;
        remaining -= pts;
        var reb = CD.rng.int(2, Math.max(4, Math.round(11 * scale)));
        var ast = CD.rng.int(1, Math.max(3, Math.round(9 * scale)));
        box[pl.id] = { id: pl.id, name: pl.name, teamId: pl.teamId, pts: pts, reb: reb, ast: ast };
        if (winRoster === arr) {
          var mvpscore = pts * 1.5 + reb + ast * 1.2;
          if (!bestMvp || mvpscore > bestMvp.score) {
            bestMvp = { playerId: pl.id, name: pl.name, teamId: pl.teamId, pts: pts, reb: reb, ast: ast, score: mvpscore };
          }
        }
      }
    };
    buildSide(rosters.east, eastBase);
    buildSide(rosters.west, westBase);
    return {
      eastScore: eastBase,
      westScore: westBase,
      winner: winner,
      mvp: bestMvp || { playerId: winRoster[0].id, name: winRoster[0].name, teamId: winRoster[0].teamId, pts: 0, reb: 0, ast: 0 },
      box: box
    };
  }

  function completeAllStarWeekend(season, career, opts) {
    if (!season) return null;
    if (season.allStarDone) return season.allStarSummary;
    var leagueSize = season.leagueSize || (career && career.leagueSize) || 30;
    var rosters = selectAllStarRosters(season, leagueSize);
    var game = runAllStarGameSim(rosters, opts);
    var userPid = career && career.playerId;
    var userIsMvp = !!(userPid && game.mvp && game.mvp.playerId === userPid);

    season.allStarDone = true;
    season.allStarReady = false;
    season.allStarSummary = {
      eastScore: game.eastScore,
      westScore: game.westScore,
      winner: game.winner,
      mvp: game.mvp,
      userSelected: rosters.userSelected,
      userConference: rosters.userConference,
      rosterSize: rosters.rosterSize
    };

    if (career && !(opts && opts.quiet)) {
      if (rosters.userSelected) {
        career.allStarSeasons = (career.allStarSeasons || 0) + 1;
        if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
          CD.career.journal.add({
            category: "Hitos",
            title: "¡Convocado al All-Star Game (" + season.label + ")!",
            detail: "Representaste a la Conferencia " + (rosters.userConference === "East" ? "Este" : "Oeste") + " · Marcador " + game.eastScore + "-" + game.westScore + "."
          });
        }
        if (CD.career && CD.career.achievements && CD.career.achievements.unlock) {
          CD.career.achievements.unlock("all_star", { season: season.label, label: "All-Star " + season.label });
        }
      }
      if (userIsMvp) {
        career.funds = (career.funds || 0) + 4000;
        career.lifetimeFundsEarned = (career.lifetimeFundsEarned || 0) + 4000;
        career.followers = (career.followers || 0) + 6000;
        if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
          CD.career.journal.add({
            category: "Hitos",
            title: "¡MVP del All-Star Game!",
            detail: game.mvp.pts + " PTS / " + game.mvp.reb + " REB / " + game.mvp.ast + " AST · +$4,000 y +6,000 seguidores."
          });
        }
      }
      if (season.recentNews) {
        season.recentNews.unshift({
          date: season.date,
          text: "All-Star Game: Este " + game.eastScore + " - " + game.westScore + " Oeste · MVP: " + game.mvp.name + "."
        });
      }
    } else if (career && rosters.userSelected) {
      career.allStarSeasons = (career.allStarSeasons || 0) + 1;
    }
    return season.allStarSummary;
  }

  return {
    calcAllStarScore: calcAllStarScore,
    selectAllStarRosters: selectAllStarRosters,
    runAllStarGameSim: runAllStarGameSim,
    completeAllStarWeekend: completeAllStarWeekend
  };
})();
