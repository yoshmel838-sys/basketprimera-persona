window.CD = window.CD || {};
CD.match = CD.match || {};

// Pack 2 (P2.4): Modo rápido Blacktop 3v3 (Streetball totalmente aislado).
// Garantía de aislamiento: NO modifica CD.state.career, season, market, lastMatch,
// journal, relations, rivalries, funds, followers ni localStorage.
CD.match.blacktop = (function () {
  var bt = null;
  var btCfg = {
    teamA: [],
    teamB: [],
    targetScore: 21,
    scoringMode: "1s2s", // "1s2s" | "2s3s"
    winBy2: true,
    makeItTakeIt: false,
    difficulty: "pro",
    takeoverArchetype: "sharpshooter",
    fatigueEnabled: true
  };
  var btContainer = null;
  var btAwaitingTiming = false;

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function getPool() {
    var all = (CD.getAllPlayers ? CD.getAllPlayers() : []).slice();
    var myP = CD.getMyPlayer ? CD.getMyPlayer() : null;
    if (myP && !all.some(function (p) { return p.id === myP.id; })) {
      all.unshift(myP);
    }
    // Filtrar duplicados por id
    var seen = {};
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      if (!p || !p.id || seen[p.id]) continue;
      seen[p.id] = true;
      out.push(p);
    }
    out.sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
    return out;
  }

  function buildRandomTeams(includeUser) {
    var pool = getPool();
    var used = {};
    var teamA = [];
    var teamB = [];
    var myP = includeUser !== false && CD.getMyPlayer ? CD.getMyPlayer() : null;
    if (myP) {
      teamA.push(myP.id);
      used[myP.id] = true;
    }
    var candidates = pool.filter(function (p) { return !used[p.id]; });
    // Barajar con CD.rng
    for (var i = candidates.length - 1; i > 0; i--) {
      var k = Math.floor(CD.rng.next() * (i + 1));
      var tmp = candidates[i]; candidates[i] = candidates[k]; candidates[k] = tmp;
    }
    for (var j = 0; j < candidates.length && teamA.length < 3; j++) {
      teamA.push(candidates[j].id);
      used[candidates[j].id] = true;
    }
    for (var m = 0; m < candidates.length && teamB.length < 3; m++) {
      if (!used[candidates[m].id]) {
        teamB.push(candidates[m].id);
        used[candidates[m].id] = true;
      }
    }
    return { teamA: teamA, teamB: teamB };
  }

  function findPlayer(pool, id) {
    for (var i = 0; i < pool.length; i++) {
      if (pool[i].id === id) return pool[i];
    }
    return null;
  }

  function createGame(config) {
    var pool = getPool();
    var cfg = Object.assign({}, btCfg, config || {});
    var idsA = Array.isArray(cfg.teamA) ? cfg.teamA : [];
    var idsB = Array.isArray(cfg.teamB) ? cfg.teamB : [];
    if (idsA.length !== 3 || idsB.length !== 3) {
      return { ok: false, error: "Debes elegir exactamente 3 jugadores por equipo." };
    }
    var seen = {};
    var allIds = idsA.concat(idsB);
    for (var i = 0; i < allIds.length; i++) {
      if (!allIds[i] || seen[allIds[i]]) {
        return { ok: false, error: "No se permite repetir un mismo jugador en dos puestos." };
      }
      seen[allIds[i]] = true;
    }
    var teamA = idsA.map(function (id) { return findPlayer(pool, id); });
    var teamB = idsB.map(function (id) { return findPlayer(pool, id); });
    if (teamA.some(function (x) { return !x; }) || teamB.some(function (x) { return !x; })) {
      return { ok: false, error: "Alguno de los jugadores seleccionados no existe." };
    }

    var target = [11, 15, 21].indexOf(Number(cfg.targetScore)) >= 0 ? Number(cfg.targetScore) : 21;
    var mode = cfg.scoringMode === "2s3s" ? "2s3s" : "1s2s";
    var box = {};
    var energy = {};
    var all = teamA.concat(teamB);
    for (var j = 0; j < all.length; j++) {
      var p = all[j];
      box[p.id] = { playerId: p.id, name: p.name, pos: p.pos, side: j < 3 ? "A" : "B", pts: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, reb: 0, ast: 0, stl: 0, pf: 0, tov: 0 };
      energy[p.id] = 100;
    }

    bt = {
      teamA: teamA,
      teamB: teamB,
      userPlayerId: teamA[0].id,
      targetScore: target,
      capScore: target + 10, // Tope de seguridad winBy2: si ambos llegan a target+9, siguiente anota y gana
      scoringMode: mode,
      winBy2: cfg.winBy2 !== false,
      makeItTakeIt: !!cfg.makeItTakeIt,
      difficulty: cfg.difficulty || "pro",
      takeoverArchetype: cfg.takeoverArchetype || "sharpshooter",
      fatigueEnabled: cfg.fatigueEnabled !== false,
      score: { A: 0, B: 0 },
      possession: "A",
      ballHolderId: teamA[0].id,
      shotClock: 14,
      takeover: { A: 0, B: 0 },
      takeoverActive: { A: false, B: false },
      takeoverLeft: { A: 0, B: 0 },
      box: box,
      energy: energy,
      log: ["¡Blacktop 3v3! Meta: " + target + " pts (" + (mode === "1s2s" ? "1s y 2s" : "2s y 3s") + (cfg.winBy2 !== false ? ", ganar por 2, tope " + (target + 10) : "") + ")."],
      finished: false,
      winner: null,
      possessions: 0
    };
    return { ok: true, game: bt };
  }

  function addLog(msg) {
    if (!bt) return;
    bt.log.unshift(msg);
    if (bt.log.length > 24) bt.log.pop();
  }

  function checkWinner() {
    if (!bt) return false;
    var a = bt.score.A;
    var b = bt.score.B;
    var t = bt.targetScore;
    var cap = bt.capScore;
    if (a >= cap && a > b) { bt.finished = true; bt.winner = "A"; addLog("¡Final por tope (" + cap + ")! Gana Equipo A."); return true; }
    if (b >= cap && b > a) { bt.finished = true; bt.winner = "B"; addLog("¡Final por tope (" + cap + ")! Gana Equipo B."); return true; }
    if (bt.winBy2) {
      if (a >= t && a - b >= 2) { bt.finished = true; bt.winner = "A"; addLog("¡Game point! Gana Equipo A " + a + "-" + b + "."); return true; }
      if (b >= t && b - a >= 2) { bt.finished = true; bt.winner = "B"; addLog("¡Game point! Gana Equipo B " + b + "-" + a + "."); return true; }
    } else {
      if (a >= t) { bt.finished = true; bt.winner = "A"; addLog("¡Final! Gana Equipo A " + a + "-" + b + "."); return true; }
      if (b >= t) { bt.finished = true; bt.winner = "B"; addLog("¡Final! Gana Equipo B " + b + "-" + a + "."); return true; }
    }
    return false;
  }

  function addTakeover(side, rawDelta) {
    if (!bt) return;
    if (bt.takeoverActive[side]) return;
    // Carga rápida ×1.5 adaptada a partidos cortos 3v3
    var next = clamp(bt.takeover[side] + rawDelta * 1.5, 0, 100);
    bt.takeover[side] = next;
    if (next >= 100 && side === "B") {
      bt.takeoverActive.B = true;
      bt.takeoverLeft.B = 4;
      addLog("🔥 Equipo B activa Takeover.");
    }
  }

  function activateTakeoverA() {
    if (!bt || bt.takeoverActive.A || bt.takeover.A < 100) return false;
    bt.takeoverActive.A = true;
    bt.takeoverLeft.A = 4;
    var arch = (CD.data.rules && CD.data.rules.getTakeoverArchetype) ? CD.data.rules.getTakeoverArchetype(bt.takeoverArchetype) : { name: "Takeover" };
    addLog("🔥 ¡Activas Takeover (" + arch.name + ")!");
    if (CD.sfx && CD.sfx.play) CD.sfx.play("green");
    return true;
  }

  function getTakeoverBonus(player, side, attrKey) {
    if (!bt || !bt.takeoverActive[side]) return 0;
    if (side === "A" && player.id === bt.userPlayerId && CD.data.rules && CD.data.rules.getTakeoverArchetype) {
      var arch = CD.data.rules.getTakeoverArchetype(bt.takeoverArchetype);
      return (arch && arch.bonuses && arch.bonuses[attrKey]) || 0;
    }
    return 8;
  }

  function resolvePossession(actionType, tRes) {
    if (!bt || bt.finished) return null;
    bt.possessions++;
    var offSide = bt.possession;
    var defSide = offSide === "A" ? "B" : "A";
    var offTeam = offSide === "A" ? bt.teamA : bt.teamB;
    var defTeam = defSide === "A" ? bt.teamA : bt.teamB;
    var actor = offSide === "A" ? offTeam[0] : CD.rng.pick(offTeam);
    var defender = defTeam[0];

    var isThree = actionType === "three";
    var isDrive = actionType === "drive";
    var isPass = actionType === "pass";
    var shooter = actor;
    if (isPass) {
      shooter = CD.rng.pick(offTeam.slice(1)) || actor;
      isThree = CD.rng.chance(0.45);
    }

    if (bt.fatigueEnabled) {
      bt.energy[shooter.id] = clamp((bt.energy[shooter.id] || 100) - 2.2, 40, 100);
    }

    // Falta en el suelo streetball (sin bonus, sin tiros libres, sin expulsión -> reinicio 14s)
    if (CD.rng.chance(isDrive ? 0.11 : 0.05)) {
      bt.box[defender.id].pf++;
      bt.shotClock = 14;
      addLog("Falta en el suelo de " + defender.name + ". Posesión desde el arco (14s).");
      if (CD.sfx && CD.sfx.play) CD.sfx.play("whistle");
      return { outcome: "foul" };
    }

    // Robo / pérdida
    var tovP = isPass ? 0.08 : 0.09;
    if (CD.rng.chance(tovP)) {
      bt.box[actor.id].tov++;
      bt.box[defender.id].stl++;
      bt.possession = defSide;
      bt.shotClock = 14;
      bt.ballHolderId = defTeam[0].id;
      addTakeover(defSide, 14);
      addLog("¡Robo de " + defender.name + "! Cambio de posesión.");
      if (CD.sfx && CD.sfx.play) CD.sfx.play("steal");
      return { outcome: "turnover" };
    }

    var attrKey = isThree ? "three" : (isDrive ? "layup" : "mid");
    var baseAttr = Math.min(99, ((shooter.attr && shooter.attr[attrKey]) || 72) + getTakeoverBonus(shooter, offSide, attrKey));
    var defKey = isThree ? "perimeterD" : "interiorD";
    var defAttr = Math.min(99, ((defender.attr && defender.attr[defKey]) || 70) + getTakeoverBonus(defender, defSide, defKey));
    var effT = tRes || CD.match.ai.aiTiming(baseAttr, (shooter.attr && shooter.attr.iq) || 70, bt.difficulty);
    var pMake = CD.engine.ratings.calcShotProbV2({
      shotType: isThree ? "three_open" : (isDrive ? "rim" : "mid"),
      shotAttr: baseAttr,
      tRes: effT,
      badgeBonus: 0,
      takeoverBonus: bt.takeoverActive[offSide] ? 0.05 : 0,
      contest: clamp(32 + (defAttr - 65) * 0.65, 5, 75),
      offEnergy: bt.energy[shooter.id] || 100
    });

    bt.box[shooter.id].fga++;
    if (isThree) bt.box[shooter.id].tpa++;

    if (bt.takeoverActive[offSide]) {
      bt.takeoverLeft[offSide]--;
      if (bt.takeoverLeft[offSide] <= 0) {
        bt.takeoverActive[offSide] = false;
        bt.takeover[offSide] = 0;
      }
    }

    var made = CD.rng.chance(pMake);
    if (made) {
      var pts = bt.scoringMode === "1s2s" ? (isThree ? 2 : 1) : (isThree ? 3 : 2);
      bt.box[shooter.id].fgm++;
      if (isThree) bt.box[shooter.id].tpm++;
      bt.box[shooter.id].pts += pts;
      if (isPass) bt.box[actor.id].ast++;
      bt.score[offSide] += pts;
      addTakeover(offSide, isThree ? 18 : 12);
      addLog("¡" + shooter.name + " anota +" + pts + (effT.green ? " (VERDE)" : "") + "! [" + bt.score.A + "-" + bt.score.B + "]");
      if (CD.sfx && CD.sfx.play) CD.sfx.play(effT.green ? "green" : "swish");
      if (checkWinner()) return { outcome: "made", pts: pts, finished: true };
      bt.possession = bt.makeItTakeIt ? offSide : defSide;
      bt.shotClock = 14;
      bt.ballHolderId = bt.possession === "A" ? bt.teamA[0].id : bt.teamB[0].id;
      return { outcome: "made", pts: pts };
    } else {
      var rebOff = CD.rng.chance(0.24);
      var rebTeam = rebOff ? offTeam : defTeam;
      var rebber = CD.rng.pick(rebTeam) || rebTeam[0];
      bt.box[rebber.id].reb++;
      addLog(shooter.name + " falla. Rebote de " + rebber.name + (rebOff ? " (ofensivo)." : "."));
      if (CD.sfx && CD.sfx.play) CD.sfx.play("rim");
      bt.possession = rebOff ? offSide : defSide;
      bt.shotClock = 14;
      bt.ballHolderId = rebber.id;
      return { outcome: "miss", offReb: rebOff };
    }
  }

  function simOnePossession() {
    if (!bt || bt.finished) return null;
    var act = CD.rng.pick(["drive", "mid", "three", "pass"]);
    return resolvePossession(act, null);
  }

  function simFullGame() {
    var guard = 0;
    while (bt && !bt.finished && guard < 400) {
      simOnePossession();
      guard++;
    }
    if (bt && !bt.finished) {
      // Corte final seguro en caso extremo
      bt.finished = true;
      bt.winner = bt.score.A >= bt.score.B ? "A" : "B";
      addLog("Límite de 400 posesiones alcanzado.");
    }
    return bt;
  }

  // Media cancha 2D con exactamente 6 fichas distintas
  function drawHalfCourt2D(canvas, g) {
    if (!canvas || !g) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var W = 400, H = 220;
    ctx.clearRect(0, 0, W, H);
    // Asfalto streetball
    ctx.fillStyle = "#1a2232";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 10, 376, 200);
    // Pintura y triple media cancha
    ctx.fillStyle = "#263148";
    ctx.fillRect(145, 10, 110, 92);
    ctx.strokeRect(145, 10, 110, 92);
    ctx.beginPath();
    ctx.arc(200, 32, 138, 0.14 * Math.PI, 0.86 * Math.PI);
    ctx.stroke();
    // Aro
    ctx.strokeStyle = "#f97316";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(200, 26, 9, 0, Math.PI * 2);
    ctx.stroke();

    var aOff = g.possession === "A";
    var slotsOff = [{ x: 200, y: 158 }, { x: 105, y: 118 }, { x: 295, y: 118 }];
    var slotsDef = [{ x: 200, y: 132 }, { x: 122, y: 98 }, { x: 278, y: 98 }];
    var arch = (CD.data.rules && CD.data.rules.getTakeoverArchetype) ? CD.data.rules.getTakeoverArchetype(g.takeoverArchetype) : { color: "#f9a01b" };
    var all = g.teamA.map(function (p, i) { return { p: p, side: "A", pos: aOff ? slotsOff[i] : slotsDef[i] }; })
      .concat(g.teamB.map(function (p, i) { return { p: p, side: "B", pos: aOff ? slotsDef[i] : slotsOff[i] }; }));

    for (var i = 0; i < all.length; i++) {
      var it = all[i];
      var isBall = it.p.id === g.ballHolderId;
      var hasTo = g.takeoverActive[it.side];
      if (hasTo && it.p.id === g.userPlayerId) {
        ctx.beginPath();
        ctx.arc(it.pos.x, it.pos.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(249,160,27,0.35)";
        ctx.fill();
      }
      if (isBall) {
        ctx.beginPath();
        ctx.arc(it.pos.x, it.pos.y, 14, 0, Math.PI * 2);
        ctx.strokeStyle = arch.color || "#f9a01b";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(it.pos.x, it.pos.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = it.side === "A" ? "#f9a01b" : "#3b82f6";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = it.side === "A" ? "#0b0f17" : "#fff";
      ctx.font = "bold 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.p.pos, it.pos.x, it.pos.y);

      if (isBall) {
        ctx.beginPath();
        ctx.arc(it.pos.x + 12, it.pos.y - 9, 5, 0, Math.PI * 2);
        ctx.fillStyle = "#f97316";
        ctx.fill();
        ctx.strokeStyle = "#111";
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((aOff ? "ATACA EQUIPO A" : "DEFIENDE EQUIPO A") + " · RELOJ " + g.shotClock + "s", 200, 198);

    if (CD.ui && CD.ui.replay && CD.ui.replay.isEnabled && CD.ui.replay.isEnabled() && !g._isSim) {
      CD.ui.replay.recordFrame({
        t: typeof performance !== "undefined" ? performance.now() : Date.now(),
        mode: "3v3",
        ball: { x: 200, y: 120, z: 0 },
        tokens: all.map(function (it) {
          return { x: it.pos.x, y: it.pos.y, pos: it.p.pos, side: it.side, isUser: it.p.id === g.userPlayerId, hasBall: it.p.id === g.ballHolderId };
        }),
        holderId: g.ballHolderId
      });
    }
  }

  function mount(root) {
    var pool = getPool();
    if (btCfg.teamA.length !== 3 || btCfg.teamB.length !== 3) {
      var rnd = buildRandomTeams(true);
      btCfg.teamA = rnd.teamA;
      btCfg.teamB = rnd.teamB;
    }
    var cbMode = !!(CD.state.settings && CD.state.settings.colorblindMode);
    var arches = (CD.data.rules && CD.data.rules.takeoverArchetypes) || [];

    function renderSetup() {
      var esc = (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml : String;
      var used = {};
      btCfg.teamA.concat(btCfg.teamB).forEach(function (id) { used[id] = true; });
      var selHtml = function (side, idx) {
        var cur = side === "A" ? btCfg.teamA[idx] : btCfg.teamB[idx];
        return '<select class="select" data-bt-sel="' + side + '-' + idx + '">' +
          pool.slice(0, 80).map(function (p) {
            var disabled = used[p.id] && p.id !== cur;
            return '<option value="' + p.id + '"' + (p.id === cur ? " selected" : "") + (disabled ? " disabled" : "") + '>' +
              esc(p.name) + ' (' + p.pos + ' · ' + p.ovr + ' · ' + p.teamId + ')</option>';
          }).join("") + '</select>';
      };

      var html = [];
      html.push('<div id="bt-shell"><div class="page-header"><div><h2 class="page-title">🏀 Blacktop 3v3</h2>' +
        '<p class="page-subtitle">Streetball rápido aislado: no modifica tu carrera ni tus ranuras guardadas.</p></div>' +
        '<button id="bt-back-home" class="btn" type="button">Menú</button></div>');

      html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
        '<div class="card-title" style="margin:0">Elige tus equipos (6 jugadores únicos)</div>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<button id="bt-compare" class="btn btn-sm" type="button">⚖️ Comparar</button>' +
        '<button id="bt-random" class="btn btn-sm btn-primary" type="button">🎲 Armar al azar</button></div></div>' +
        '<div class="grid grid-2"><div><strong>Tu equipo (A)</strong><div class="mt-8" style="display:flex;flex-direction:column;gap:6px">' +
        selHtml("A", 0) + selHtml("A", 1) + selHtml("A", 2) + '</div></div>' +
        '<div><strong>Rival (B)</strong><div class="mt-8" style="display:flex;flex-direction:column;gap:6px">' +
        selHtml("B", 0) + selHtml("B", 1) + selHtml("B", 2) + '</div></div></div></div>');

      html.push('<div class="card"><div class="card-title">Reglas del duelo</div><div class="grid grid-2">' +
        '<div class="field"><label for="bt-target">Puntuación objetivo</label><select id="bt-target" class="select">' +
        [11, 15, 21].map(function (v) { return '<option value="' + v + '"' + (btCfg.targetScore === v ? " selected" : "") + '>' + v + ' pts</option>'; }).join("") + '</select></div>' +
        '<div class="field"><label for="bt-scoring">Sistema de puntuación</label><select id="bt-scoring" class="select">' +
        '<option value="1s2s"' + (btCfg.scoringMode === "1s2s" ? " selected" : "") + '>1s y 2s (streetball)</option>' +
        '<option value="2s3s"' + (btCfg.scoringMode === "2s3s" ? " selected" : "") + '>2s y 3s</option></select></div>' +
        '<div class="field"><label for="bt-diff">Dificultad</label><select id="bt-diff" class="select">' +
        [["rookie", "Novato"], ["pro", "Pro"], ["star", "Estrella"], ["hof", "Salón de la Fama"]].map(function (d) {
          return '<option value="' + d[0] + '"' + (btCfg.difficulty === d[0] ? " selected" : "") + '>' + d[1] + '</option>';
        }).join("") + '</select></div>' +
        '<div class="field"><label for="bt-arch">Arquetipo Takeover</label><select id="bt-arch" class="select">' +
        arches.map(function (a) { return '<option value="' + a.id + '"' + (btCfg.takeoverArchetype === a.id ? " selected" : "") + '>' + a.icon + ' ' + a.name + '</option>'; }).join("") + '</select></div>' +
        '</div>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<label class="flex items-center gap-8"><input id="bt-win2" type="checkbox"' + (btCfg.winBy2 ? " checked" : "") + '> Ganar por 2 (tope ' + (btCfg.targetScore + 10) + ')</label>' +
        '<label class="flex items-center gap-8"><input id="bt-miti" type="checkbox"' + (btCfg.makeItTakeIt ? " checked" : "") + '> Make-it-take-it</label>' +
        '</div>' +
        '<button id="bt-start" class="btn btn-primary btn-lg btn-block mt-12" type="button">¡Iniciar Blacktop 3v3!</button></div></div>');

      root.innerHTML = html.join("");
      document.getElementById("bt-back-home").addEventListener("click", function () { CD.router.go("home"); });
      var btCmpBtn = document.getElementById("bt-compare");
      if (btCmpBtn && CD.ui && CD.ui.comparator) {
        btCmpBtn.addEventListener("click", function () { CD.ui.comparator.open(btCfg.teamA[0], btCfg.teamB[0], btCmpBtn); });
      }
      document.getElementById("bt-random").addEventListener("click", function () {
        var r = buildRandomTeams(true); btCfg.teamA = r.teamA; btCfg.teamB = r.teamB; renderSetup();
      });
      var sels = root.querySelectorAll("[data-bt-sel]");
      for (var i = 0; i < sels.length; i++) {
        sels[i].addEventListener("change", function (ev) {
          var parts = ev.currentTarget.getAttribute("data-bt-sel").split("-");
          if (parts[0] === "A") btCfg.teamA[Number(parts[1])] = ev.currentTarget.value;
          else btCfg.teamB[Number(parts[1])] = ev.currentTarget.value;
          renderSetup();
        });
      }
      document.getElementById("bt-target").addEventListener("change", function (e) { btCfg.targetScore = Number(e.target.value) || 21; renderSetup(); });
      document.getElementById("bt-scoring").addEventListener("change", function (e) { btCfg.scoringMode = e.target.value; });
      document.getElementById("bt-diff").addEventListener("change", function (e) { btCfg.difficulty = e.target.value; });
      document.getElementById("bt-arch").addEventListener("change", function (e) { btCfg.takeoverArchetype = e.target.value; });
      document.getElementById("bt-win2").addEventListener("change", function (e) { btCfg.winBy2 = !!e.target.checked; });
      document.getElementById("bt-miti").addEventListener("change", function (e) { btCfg.makeItTakeIt = !!e.target.checked; });
      document.getElementById("bt-start").addEventListener("click", function () {
        var res = createGame(btCfg);
        if (!res.ok) { CD.ui.toast(res.error); return; }
        renderGame();
      });
    }

    function renderGame() {
      if (!bt) { renderSetup(); return; }
      var esc = (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml : String;
      var arch = (CD.data.rules && CD.data.rules.getTakeoverArchetype) ? CD.data.rules.getTakeoverArchetype(bt.takeoverArchetype) : { icon: "🔥", name: "Takeover", color: "#f9a01b" };
      var html = [];
      html.push('<div id="bt-shell"><div class="scoreboard">' +
        '<div class="sb-team home"><div><div class="muted" style="font-size:11px">Equipo A</div><div class="sb-score">' + bt.score.A + '</div></div></div>' +
        '<div class="sb-clock"><div class="qtr">3v3 · META ' + bt.targetScore + '</div><div class="time">' + (bt.scoringMode === "1s2s" ? "1s/2s" : "2s/3s") + '</div><div class="shot-clock">14s: ' + bt.shotClock + '</div></div>' +
        '<div class="sb-team away"><div><div class="muted" style="font-size:11px">Equipo B</div><div class="sb-score">' + bt.score.B + '</div></div></div></div>');

      html.push('<div class="court-wrap"><canvas id="bt-canvas" class="court-canvas" width="400" height="220"></canvas></div>');

      html.push('<div class="card flex justify-between items-center flex-wrap gap-8" style="padding:10px 14px">' +
        '<div style="font-size:12px">' + arch.icon + ' Takeover: <strong>' + Math.round(bt.takeover.A) + '%</strong>' +
        (bt.takeoverActive.A ? ' (ACTIVO: ' + bt.takeoverLeft.A + ' pos' + (cbMode ? ' · ' + arch.name : '') + ')' : '') + '</div>' +
        (bt.takeover.A >= 100 && !bt.takeoverActive.A && !bt.finished ? '<button id="bt-to-btn" class="btn btn-sm btn-primary" type="button">' + arch.icon + ' Activar Takeover</button>' : '') +
        '</div>');

      if (bt.finished) {
        html.push('<div class="card" style="text-align:center"><h2>' + (bt.winner === "A" ? "¡Victoria de Equipo A!" : "Victoria de Equipo B") + ' — ' + bt.score.A + ' - ' + bt.score.B + '</h2>' +
          '<div class="table-wrap mt-8"><table><thead><tr><th>Jugador</th><th>Eq</th><th class="num">PTS</th><th class="num">TC</th><th class="num">REB</th><th class="num">AST</th><th class="num">ROB</th></tr></thead><tbody>' +
          bt.teamA.concat(bt.teamB).map(function (p) {
            var l = bt.box[p.id];
            return '<tr><td><strong>' + esc(l.name) + '</strong></td><td>' + l.side + '</td><td class="num">' + l.pts + '</td><td class="num">' + l.fgm + '/' + l.fga + '</td><td class="num">' + l.reb + '</td><td class="num">' + l.ast + '</td><td class="num">' + l.stl + '</td></tr>';
          }).join("") + '</tbody></table></div>' +
          '<div class="flex gap-8 flex-wrap mt-12">' +
          '<button id="bt-rematch" class="btn btn-primary" type="button">Revancha</button>' +
          '<button id="bt-new-teams" class="btn" type="button">Nuevos equipos</button>' +
          '<button id="bt-exit" class="btn btn-ghost" type="button">Volver al menú</button></div></div>');
      } else {
        html.push('<div id="bt-timing-panel" class="timing-panel hidden">' +
          '<div id="bt-timing-lbl" class="timing-label">Timing</div>' +
          '<div class="timing-track"><div id="bt-timing-green" class="timing-green"></div><div class="timing-center-line"></div><div id="bt-timing-cursor" class="timing-cursor"></div></div>' +
          '<button id="bt-timing-stop" class="btn btn-primary btn-lg btn-block" type="button">¡DETENER! (Espacio)</button></div>');
        if (bt.possession === "A") {
          html.push('<div id="bt-actions" class="card"><div class="action-grid">' +
            '<button class="btn btn-primary" data-bt-act="drive" type="button">Atacar aro</button>' +
            '<button class="btn" data-bt-act="mid" type="button">Tiro medio</button>' +
            '<button class="btn" data-bt-act="three" type="button">' + (bt.scoringMode === "1s2s" ? "Tiro de 2" : "Triple (3)") + '</button>' +
            '<button class="btn btn-success" data-bt-act="pass" type="button">Pasar al compañero</button>' +
            '</div><button id="bt-sim-end" class="btn btn-sm btn-block mt-8" type="button">Simular hasta el final</button></div>');
        } else {
          html.push('<div class="card"><button id="bt-def-next" class="btn btn-primary btn-lg btn-block" type="button">Defender posesión rival</button></div>');
        }
        html.push('<div class="flex gap-8 mt-8"><button id="bt-exit" class="btn btn-sm btn-danger" type="button">Salir</button></div>');
      }

      html.push('<div class="card mt-8"><div class="card-title">Jugadas</div><div class="play-log">' +
        bt.log.map(function (l) { return '<div class="log-item">' + esc(l) + '</div>'; }).join("") + '</div></div></div>');

      root.innerHTML = html.join("");
      drawHalfCourt2D(document.getElementById("bt-canvas"), bt);

      var toBtn = document.getElementById("bt-to-btn");
      if (toBtn) toBtn.addEventListener("click", function () { activateTakeoverA(); renderGame(); });
      var exitBtn = document.getElementById("bt-exit");
      if (exitBtn) exitBtn.addEventListener("click", function () { CD.router.go("home"); });
      var rematchBtn = document.getElementById("bt-rematch");
      if (rematchBtn) rematchBtn.addEventListener("click", function () { createGame(btCfg); renderGame(); });
      var newBtn = document.getElementById("bt-new-teams");
      if (newBtn) newBtn.addEventListener("click", function () { bt = null; renderSetup(); });
      var simEndBtn = document.getElementById("bt-sim-end");
      if (simEndBtn) simEndBtn.addEventListener("click", function () { simFullGame(); renderGame(); });
      var defBtn = document.getElementById("bt-def-next");
      if (defBtn) defBtn.addEventListener("click", function () { simOnePossession(); renderGame(); });

      var actBtns = root.querySelectorAll("[data-bt-act]");
      for (var ai = 0; ai < actBtns.length; ai++) {
        actBtns[ai].addEventListener("click", function (ev) {
          var act = ev.currentTarget.getAttribute("data-bt-act");
          if (act === "pass") { resolvePossession("pass", null); renderGame(); return; }
          btAwaitingTiming = true;
          var panel = document.getElementById("bt-timing-panel");
          var acts = document.getElementById("bt-actions");
          if (acts) acts.classList.add("hidden");
          if (panel) panel.classList.remove("hidden");
          CD.match.timing.start({
            greenWidth: act === "three" ? 0.08 : 0.11,
            greenEl: document.getElementById("bt-timing-green"),
            cursorEl: document.getElementById("bt-timing-cursor"),
            onComplete: function (res) {
              btAwaitingTiming = false;
              resolvePossession(act, res);
              renderGame();
            }
          });
        });
      }
      var stopBtn = document.getElementById("bt-timing-stop");
      if (stopBtn) stopBtn.addEventListener("click", function () { if (btAwaitingTiming) CD.match.timing.release(); });
    }

    btContainer = root;
    renderSetup();
  }

  return {
    getPool: getPool,
    buildRandomTeams: buildRandomTeams,
    createGame: createGame,
    getGame: function () { return bt; },
    resolvePossession: resolvePossession,
    simOnePossession: simOnePossession,
    simFullGame: simFullGame,
    activateTakeoverA: activateTakeoverA,
    drawHalfCourt2D: drawHalfCourt2D,
    mount: mount
  };
})();
