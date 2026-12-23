window.CD = window.CD || {};
CD.match = CD.match || {};

CD.match.tactical = (function () {
  var container = null;
  var awaitingTiming = false;
  var activeTab = "on_ball";
  var subOutId = null;
  var subInId = null;
  var selectedBoost = "execution";
  var lastShownBannerId = null;
  var lastShownGradeId = null;
  var animRaf = null;
  var animLastTs = 0;
  var tokenPos = {}; // id -> { x, y }
  var ballPos = { x: 255, y: 110, arc: 0, targetX: 255, targetY: 110 };
  var viewMode = "tactical";
  var fallbackNotice = null;
  var vis2dHandler = null;
  var lastFinishedBeepGame = null;

  function isReducedMotion() {
    if (CD.state.settings && CD.state.settings.animSpeed === "instant") return true;
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function showBannerIfNew(g) {
    if (!g || !g.lastBanner || g.lastBanner.id === lastShownBannerId) return;
    lastShownBannerId = g.lastBanner.id;
    var existing = document.querySelector(".impact-banner");
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var el = document.createElement("div");
    el.className = "impact-banner " + (g.lastBanner.kind || "accent");
    el.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="9" opacity="0.25"/><path d="M12 2l2.6 6.4L21 9l-5 4.4 1.5 6.6L12 16.5 6.5 20 8 13.4 3 9l6.4-.6z"/></svg>' +
      '<span>' + g.lastBanner.text + '</span>';
    document.body.appendChild(el);
    if (g.lastBanner.shake && !isReducedMotion()) {
      var wrap = container && container.querySelector(".court-wrap");
      if (wrap) {
        wrap.classList.remove("shake-impact");
        void wrap.offsetWidth;
        wrap.classList.add("shake-impact");
      }
    }
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1100);
    if (CD.audio && CD.audio.play) {
      var bt = String(g.lastBanner.text || "").toUpperCase();
      if (bt.indexOf("TAKEOVER") >= 0) CD.audio.play("takeover");
      else if (bt.indexOf("FALTA") >= 0 || bt.indexOf("EXPULS") >= 0) CD.audio.play("whistle");
      else if (g.lastBanner.kind === "good") CD.audio.play("swish");
      else if (g.lastBanner.kind === "bad") CD.audio.play("miss");
    }
    if (!g._isQa && !(g.keyMoments && g.keyMoments.isSimming) && CD.ui && CD.ui.replay && CD.ui.replay.classifyBannerKind) {
      var repKind = CD.ui.replay.classifyBannerKind(g.lastBanner.text);
      if (repKind) CD.ui.replay.captureHighlight(repKind, g.lastBanner.text);
    }
  }

  function showGradeToastIfNew(g) {
    if (!g || !g.lastGradeToast || g.lastGradeToast.id === lastShownGradeId) return;
    lastShownGradeId = g.lastGradeToast.id;
    if (typeof document === "undefined" || !document.body) return;
    var old = document.querySelector(".grade-toast");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var ev = g.lastGradeToast;
    var pos = ev.delta >= 0;
    var el = document.createElement("div");
    el.className = "grade-toast " + (pos ? "good" : "bad");
    el.textContent = (pos ? "+ " : "− ") + ev.label + " (" + (pos ? "+" : "") + ev.delta + " · " + ev.letter + ")";
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 900);
  }

  function getTargetCoords(g) {
    var userOff = g.possession === "home";
    var offSlots = userOff
      ? [{ x: 255, y: 110 }, { x: 295, y: 42 }, { x: 295, y: 178 }, { x: 332, y: 78 }, { x: 338, y: 142 }]
      : [{ x: 145, y: 110 }, { x: 105, y: 42 }, { x: 105, y: 178 }, { x: 68, y: 78 }, { x: 62, y: 142 }];
    var defSlots = userOff
      ? [{ x: 282, y: 110 }, { x: 312, y: 52 }, { x: 312, y: 168 }, { x: 350, y: 84 }, { x: 352, y: 136 }]
      : [{ x: 118, y: 110 }, { x: 88, y: 52 }, { x: 88, y: 168 }, { x: 50, y: 84 }, { x: 48, y: 136 }];
    if (g.phase === "free_throw") {
      offSlots = [{ x: 318, y: 110 }, { x: 336, y: 70 }, { x: 336, y: 150 }, { x: 260, y: 80 }, { x: 260, y: 140 }];
      defSlots = [{ x: 352, y: 74 }, { x: 352, y: 146 }, { x: 344, y: 92 }, { x: 344, y: 128 }, { x: 270, y: 110 }];
    }
    var targets = {};
    var i;
    for (i = 0; i < g.homeLineup.length; i++) {
      targets[g.homeLineup[i].id] = userOff ? offSlots[i] : defSlots[i];
    }
    for (i = 0; i < g.awayLineup.length; i++) {
      targets[g.awayLineup[i].id] = userOff ? defSlots[i] : offSlots[i];
    }
    return targets;
  }

  function drawCourtCanvas(canvas, g, dt) {
    if (!canvas || !g) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var W = 400, H = 220;
    var speedMult = (CD.state.settings && CD.state.settings.animSpeed === "fast") ? 12 : 6;
    var instant = isReducedMotion();
    var lerp = instant ? 1 : Math.min(1, dt * speedMult);

    ctx.clearRect(0, 0, W, H);
    // Pack 6: Tema procedural de duela (5 temas; cup_gold automático en partidos de Copa)
    var theme = (CD.ui && CD.ui.playerModal && CD.ui.playerModal.getCourtTheme)
      ? CD.ui.playerModal.getCourtTheme(g.courtThemeOverride || (g.isCupKnockout ? "cup_gold" : null))
      : { floor: "#1b2638", paint: "#131c2b", line: "#475569", rim: "#f97316", text: "#cbd5e1" };
    ctx.fillStyle = theme.floor;
    ctx.fillRect(6, 6, 388, 208);
    ctx.strokeStyle = theme.line;
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, 388, 208);
    // Medio campo y círculo
    ctx.beginPath(); ctx.moveTo(200, 6); ctx.lineTo(200, 214); ctx.stroke();
    ctx.beginPath(); ctx.arc(200, 110, 32, 0, Math.PI * 2); ctx.stroke();
    // Pinturas
    ctx.fillStyle = theme.paint;
    ctx.fillRect(6, 66, 66, 88); ctx.strokeRect(6, 66, 66, 88);
    ctx.fillRect(328, 66, 66, 88); ctx.strokeRect(328, 66, 66, 88);
    // Triples
    ctx.beginPath(); ctx.arc(6, 110, 88, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(394, 110, 88, Math.PI / 2, -Math.PI / 2); ctx.stroke();
    // Aros
    ctx.strokeStyle = theme.rim;
    ctx.beginPath(); ctx.arc(24, 110, 6, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(376, 110, 6, 0, Math.PI * 2); ctx.stroke();
    if (theme.banner) {
      ctx.fillStyle = theme.line;
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(theme.banner, 200, 20);
    }

    var targets = getTargetCoords(g);
    var all = g.homeLineup.concat(g.awayLineup);
    var pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.008);

    // Línea de contestación sutil hacia el portador del balón
    var holder = tokenPos[g.ballHolderId];
    var defMatch = g.ballHolderId ? CD.match.core.getMatchupDefender(CD.match.core.getPlayerById(g.ballHolderId) || g.homeLineup[0]) : null;
    if (holder && defMatch && tokenPos[defMatch.id]) {
      ctx.save();
      ctx.strokeStyle = "rgba(249, 160, 27, 0.35)";
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(holder.x, holder.y);
      ctx.lineTo(tokenPos[defMatch.id].x, tokenPos[defMatch.id].y);
      ctx.stroke();
      ctx.restore();
    }

    for (var i = 0; i < all.length; i++) {
      var p = all[i];
      var t = targets[p.id] || { x: 200, y: 110 };
      if (!tokenPos[p.id]) tokenPos[p.id] = { x: t.x, y: t.y };
      tokenPos[p.id].x += (t.x - tokenPos[p.id].x) * lerp;
      tokenPos[p.id].y += (t.y - tokenPos[p.id].y) * lerp;
      var px = tokenPos[p.id].x, py = tokenPos[p.id].y;
      var isHome = p.teamId === g.homeTeam.id;
      var isUser = p.id === g.userPlayerId;
      var hasTO = (isHome && g.takeoverActive.home) || (!isHome && g.takeoverActive.away);

      if (hasTO && isUser) {
        ctx.beginPath();
        ctx.arc(px, py, 14 + pulse * 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(249, 160, 27, 0.35)";
        ctx.fill();
      }
      if (p.id === g.ballHolderId) {
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.strokeStyle = "#f9a01b";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(px, py, isUser ? 10 : 8.5, 0, Math.PI * 2);
      ctx.fillStyle = isHome ? (isUser ? g.homeTeam.colors.secondary : g.homeTeam.colors.primary) : g.awayTeam.colors.primary;
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = isUser ? 2 : 1.2;
      ctx.stroke();

      ctx.fillStyle = isHome && isUser ? "#0b0f17" : "#fff";
      ctx.font = "bold 7px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      var myStyle = (isUser && CD.state.career && CD.state.career.style) ? CD.state.career.style : null;
      ctx.fillText(myStyle ? ("#" + myStyle.jerseyNumber) : p.pos, px, py);
      if (myStyle && myStyle.headband) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(px - 8, py - 6); ctx.lineTo(px + 8, py - 6); ctx.stroke();
      }
      if (myStyle && myStyle.armSleeve && myStyle.armSleeve !== "none") {
        ctx.fillStyle = "#ffffff";
        if (myStyle.armSleeve === "left" || myStyle.armSleeve === "both") ctx.fillRect(px - 11, py - 2, 2.5, 6);
        if (myStyle.armSleeve === "right" || myStyle.armSleeve === "both") ctx.fillRect(px + 8.5, py - 2, 2.5, 6);
      }
    }

    // Balón con sombra
    var bh = tokenPos[g.ballHolderId] || { x: g.possession === "home" ? 255 : 145, y: 110 };
    ballPos.x += (bh.x + 8 - ballPos.x) * lerp;
    ballPos.y += (bh.y - 6 - ballPos.y) * lerp;
    ctx.beginPath();
    ctx.ellipse(ballPos.x, ballPos.y + 8, 5, 2.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ballPos.x, ballPos.y, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = "#f97316";
    ctx.fill();
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(g.possession === "home" ? "TU EQUIPO ATACA →  ·  " + g.defenseScheme.toUpperCase() : "← TU EQUIPO DEFIENDE", 200, 204);

    if (CD.ui && CD.ui.replay && CD.ui.replay.isEnabled && CD.ui.replay.isEnabled() && !g._isQa) {
      var rTokens = [];
      for (var ri = 0; ri < all.length; ri++) {
        var rp = all[ri];
        var posObj = tokenPos[rp.id];
        if (posObj) {
          rTokens.push({
            x: posObj.x,
            y: posObj.y,
            pos: rp.pos,
            side: rp.teamId === g.homeTeam.id ? "A" : "B",
            isUser: rp.id === g.userPlayerId,
            hasBall: rp.id === g.ballHolderId
          });
        }
      }
      CD.ui.replay.recordFrame({
        t: typeof performance !== "undefined" ? performance.now() : Date.now(),
        mode: "5v5",
        ball: { x: ballPos.x, y: ballPos.y, z: ballPos.arc || 0 },
        tokens: rTokens,
        holderId: g.ballHolderId
      });
    }
  }

  function stopCourtLoop() {
    if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
    if (vis2dHandler && typeof document !== "undefined" && document.removeEventListener) {
      document.removeEventListener("visibilitychange", vis2dHandler);
      vis2dHandler = null;
    }
  }

  function startCourtLoop(g) {
    stopCourtLoop();
    if (viewMode === "3d") return;
    if (typeof document !== "undefined" && document.hidden) return;
    animLastTs = performance.now();
    function step(ts) {
      if (CD.state.currentScreen !== "match" || viewMode === "3d") { stopCourtLoop(); return; }
      if (typeof document !== "undefined" && document.hidden) { animRaf = null; return; }
      var canvas = document.getElementById("court-canvas");
      if (!canvas) { stopCourtLoop(); return; }
      var dt = Math.min(0.05, Math.max(0.001, (ts - animLastTs) / 1000));
      animLastTs = ts;
      drawCourtCanvas(canvas, CD.match.core.getGame() || g, dt);
      animRaf = requestAnimationFrame(step);
    }
    vis2dHandler = function () {
      if (document.hidden) {
        if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
      } else if (CD.state.currentScreen === "match" && viewMode !== "3d" && !animRaf) {
        animLastTs = performance.now();
        animRaf = requestAnimationFrame(step);
      }
    };
    if (typeof document !== "undefined" && document.addEventListener) {
      document.addEventListener("visibilitychange", vis2dHandler);
    }
    animRaf = requestAnimationFrame(step);
  }

  function mount(root, g) {
    container = root;
    awaitingTiming = false;
    fallbackNotice = null;
    viewMode = (CD.state.settings && CD.state.settings.matchView === "3d") ? "3d" : "tactical";
    activeTab = g.possession === "home" ? "on_ball" : "defense";
    subOutId = g.homeLineup[0] ? g.homeLineup[0].id : null;
    var bench = CD.match.core.getBench("home");
    subInId = bench[0] ? bench[0].id : null;
    render();
  }

  function renderCourtSvg(g) {
    var userOnOff = g.possession === "home";
    var ballX = userOnOff ? 255 : 145;
    var ballY = 110;
    return [
      '<svg class="court-svg" viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg">',
      '<rect x="6" y="6" width="388" height="208" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>',
      '<line x1="200" y1="6" x2="200" y2="214" stroke="#475569" stroke-width="2"/>',
      '<circle cx="200" cy="110" r="32" fill="none" stroke="#475569" stroke-width="2"/>',
      '<rect x="6" y="66" width="66" height="88" fill="#162032" stroke="#475569" stroke-width="2"/>',
      '<rect x="328" y="66" width="66" height="88" fill="#162032" stroke="#475569" stroke-width="2"/>',
      '<path d="M 6 30 A 90 90 0 0 1 6 190" fill="none" stroke="#475569" stroke-width="2"/>',
      '<path d="M 394 30 A 90 90 0 0 0 394 190" fill="none" stroke="#475569" stroke-width="2"/>',
      '<circle cx="24" cy="110" r="6" fill="none" stroke="#f97316" stroke-width="2"/>',
      '<circle cx="376" cy="110" r="6" fill="none" stroke="#f97316" stroke-width="2"/>',
      '<circle cx="' + (userOnOff ? 290 : 110) + '" cy="58" r="10" fill="' + g.homeTeam.colors.primary + '" stroke="#fff" stroke-width="2"/>',
      '<circle cx="' + (userOnOff ? 315 : 85) + '" cy="110" r="12" fill="' + g.homeTeam.colors.secondary + '" stroke="#fff" stroke-width="2"' + (g.takeoverActive.home ? ' class="takeover-aura"' : '') + '/>',
      '<circle cx="' + (userOnOff ? 290 : 110) + '" cy="162" r="10" fill="' + g.homeTeam.colors.primary + '" stroke="#fff" stroke-width="2"/>',
      '<circle cx="' + (userOnOff ? 338 : 62) + '" cy="78" r="10" fill="' + g.awayTeam.colors.primary + '" stroke="#fff" stroke-width="1.5"/>',
      '<circle cx="' + (userOnOff ? 344 : 56) + '" cy="110" r="10" fill="' + g.awayTeam.colors.primary + '" stroke="#fff" stroke-width="1.5"/>',
      '<circle cx="' + (userOnOff ? 338 : 62) + '" cy="142" r="10" fill="' + g.awayTeam.colors.primary + '" stroke="#fff" stroke-width="1.5"/>',
      '<circle cx="' + ballX + '" cy="' + ballY + '" r="6" fill="#f97316" stroke="#111" stroke-width="1.5"/>',
      '<text x="200" y="205" text-anchor="middle" fill="#cbd5e1" font-size="11" font-weight="700">' +
        (userOnOff ? "TU EQUIPO ATACA →  ·  " + g.defenseScheme.toUpperCase() : "← TU EQUIPO DEFIENDE") +
      '</text>',
      '</svg>'
    ].join("");
  }

  function startTiming(label, greenWidth, onDone, isClutch, baseSpeed, goodWidth) {
    awaitingTiming = true;
    var panel = document.getElementById("timing-panel");
    var lbl = document.getElementById("timing-label");
    var resEl = document.getElementById("timing-result");
    var actions = document.getElementById("match-actions");
    if (actions) actions.classList.add("hidden");
    if (panel) {
      panel.classList.remove("hidden");
      if (isClutch) panel.classList.add("clutch-pulse");
      else panel.classList.remove("clutch-pulse");
    }
    if (lbl) lbl.textContent = label;
    if (resEl) resEl.textContent = isClutch ? "¡PRESIÓN CLUTCH! Pulsa ESPACIO o el botón" : "Pulsa ESPACIO o el botón para detener";

    CD.match.timing.start({
      greenWidth: greenWidth,
      goodWidth: goodWidth || greenWidth + 0.14,
      baseSpeed: baseSpeed || 1.15,
      greenEl: document.getElementById("timing-green"),
      goodEl: document.getElementById("timing-good"),
      cursorEl: document.getElementById("timing-cursor"),
      onComplete: function (res) {
        awaitingTiming = false;
        if (panel) panel.classList.remove("clutch-pulse");
        if (CD.audio && CD.audio.play && res && res.green) CD.audio.play("green");
        onDone(res);
        render();
      }
    });
  }

  // Verde 75–100 | Amarillo 50–74 | Naranja 30–49 | Rojo 0–29
  function energyColor(energy) {
    if (energy >= 75) return "#2ec27e";
    if (energy >= 50) return "#f5c518";
    if (energy >= 30) return "#f97316";
    return "#e5484d";
  }

  function energyLabel(energy) {
    if (energy >= 75) return "Alta";
    if (energy >= 50) return "Media";
    if (energy >= 30) return "Baja";
    return "Crítica";
  }

  function renderManagePanel(g) {
    var sr = g.scaledRules;
    var toCheck = CD.match.core.canCallTimeout("home");
    var bench = CD.match.core.getBench("home");
    var activeBoost = CD.match.core.getActiveBoost("home");
    var queued = g.pendingSubs.home || [];

    if (!subOutId || !g.homeLineup.some(function (p) { return p.id === subOutId; })) {
      subOutId = g.homeLineup[0] ? g.homeLineup[0].id : null;
    }
    if (!subInId || !bench.some(function (p) { return p.id === subInId; })) {
      subInId = bench[0] ? bench[0].id : null;
    }

    var out = [];
    // Tiempos muertos
    out.push('<div class="manage-section">');
    out.push('<div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
      '<strong>Tiempos muertos</strong>' +
      '<span class="pill">Restantes: ' + g.timeouts.home + '/' + sr.timeoutsTotales +
      (g.quarter === 4 ? ' · Q4: ' + g.timeoutsUsedQ4.home + '/' + sr.timeoutsQ4Max : '') +
      (g.quarter > 4 ? ' · OT: ' + g.timeoutsUsedOT.home + '/' + sr.timeoutsOTMax : '') + '</span></div>');
    if (activeBoost) {
      out.push('<div class="pill pill-accent mb-8">Ajuste activo: ' + activeBoost.name + ' (' + activeBoost.possessionsLeft + ' pos)</div>');
    }
    out.push('<div class="field"><label for="to-boost-sel">Ajuste táctico (3 posesiones)</label><select id="to-boost-sel" class="select">');
    var boosts = CD.data.rules.timeoutBoosts;
    for (var bk in boosts) {
      if (Object.prototype.hasOwnProperty.call(boosts, bk)) {
        var b = boosts[bk];
        out.push('<option value="' + b.id + '"' + (selectedBoost === b.id ? " selected" : "") + '>' + b.name + ' — ' + b.desc + '</option>');
      }
    }
    out.push('</select></div>');
    out.push('<button id="btn-call-timeout" class="btn btn-primary btn-block"' + (!toCheck.ok ? " disabled" : "") + ' type="button">' +
      (toCheck.ok ? "Pedir tiempo muerto (+14 EN, -25% racha rival)" : toCheck.reason) + '</button>');
    out.push('</div>');

    // Cambios y quinteto
    out.push('<div class="manage-section mt-12">');
    out.push('<div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
      '<strong>Cambios (' + (g.deadBall ? "Balón muerto: inmediato" : "Jugada viva: en cola") + ')</strong>' +
      '<span class="pill">En cancha: ' + g.homeLineup.length + '/5</span></div>');

    if (queued.length) {
      out.push('<div class="muted mb-8" style="font-size:12px">En cola: ' + queued.length + ' cambio(s) pendiente(s).</div>');
    }

    out.push('<div class="grid grid-2 gap-8">');
    out.push('<div class="field"><label for="sub-out-sel">Sale</label><select id="sub-out-sel" class="select">');
    for (var i = 0; i < g.homeLineup.length; i++) {
      var hp = g.homeLineup[i];
      var en = Math.round(g.energy[hp.id] !== undefined ? g.energy[hp.id] : 100);
      out.push('<option value="' + hp.id + '"' + (subOutId === hp.id ? " selected" : "") + '>' +
        hp.pos + ' · ' + hp.name + ' (' + en + '% EN)</option>');
    }
    out.push('</select></div>');

    out.push('<div class="field"><label for="sub-in-sel">Entra</label><select id="sub-in-sel" class="select">');
    for (var j = 0; j < bench.length; j++) {
      var bp = bench[j];
      var ben = Math.round(g.energy[bp.id] !== undefined ? g.energy[bp.id] : 100);
      out.push('<option value="' + bp.id + '"' + (subInId === bp.id ? " selected" : "") + '>' +
        bp.pos + ' · ' + bp.name + ' (' + ben + '% EN, OVR ' + (bp.ovr || 70) + ')</option>');
    }
    out.push('</select></div>');
    out.push('</div>');
    out.push('<button id="btn-do-sub" class="btn btn-success btn-block"' + (!bench.length ? " disabled" : "") + ' type="button">' +
      (g.deadBall ? "Realizar cambio ahora" : "Poner cambio en cola") + '</button>');

    // Resumen de energía del quinteto en cancha
    out.push('<div class="lineup-energy mt-8">');
    for (var q = 0; q < g.homeLineup.length; q++) {
      var lp = g.homeLineup[q];
      var le = Math.round(g.energy[lp.id] !== undefined ? g.energy[lp.id] : 100);
      out.push('<div class="lineup-row"><span><strong>' + lp.pos + '</strong> ' + lp.name + (lp.id === g.userPlayerId ? ' <span class="pill pill-accent">Tú</span>' : '') + '</span>' +
        '<span style="color:' + energyColor(le) + ';font-weight:700">' + le + '%</span></div>');
      out.push('<div class="energy-bar"><div class="energy-fill" style="width:' + le + '%;background:' + energyColor(le) + '"></div></div>');
    }
    out.push('</div>');
    out.push('</div>');

    if (CD.career && CD.career.tactics && CD.state.career) {
      var lk = CD.career.tactics.lineupKey(g.homeLineup);
      var possT = (CD.state.career.lineupChemistry && CD.state.career.lineupChemistry[lk]) || 0;
      var syn = CD.career.tactics.evaluateLineupSynergy(g.homeLineup, possT);
      out.push('<div class="manage-section mt-8" style="font-size:12px"><strong>Química en cancha:</strong> ' + syn.summary + '</div>');
    }

    out.push('<div class="mt-12 flex justify-between gap-8"><button id="match-quit-btn" class="btn btn-danger btn-block" type="button">Salir del partido</button></div>');
    return out.join("");
  }

  function render() {
    var g = CD.match.core.getGame();
    if (!container || !g) return;
    var user = CD.match.core.getPlayerById(g.userPlayerId);
    var userOnCourt = CD.match.core.isUserOnCourt();
    var myLine = g.box[g.userPlayerId] || { pts: 0, reb: 0, ast: 0, stl: 0, pf: 0 };
    var energy = Math.round(g.energy[g.userPlayerId] !== undefined ? g.energy[g.userPlayerId] : 100);
    var penPct = Math.round(CD.engine.ratings.fatiguePenalty(energy) * 1000) / 10;
    var activeBoost = CD.match.core.getActiveBoost("home");
    var diffCfg = CD.match.ai.getDifficultyConfig(g.difficulty);
    var myDef = CD.match.core.getMatchupDefender(user);
    var defProf = CD.match.ai.getDefenseProfile(myDef);

    var bonusLim = CD.match.core.getBonusLimit();
    var homeBonus = CD.match.core.isTeamInBonus("home");
    var awayBonus = CD.match.core.isTeamInBonus("away");
    var html = [];
    // Barra Superior Fija (Sticky Header) compacta y limpia (Nivel 1)
    html.push('<div class="sticky-header-bar">' +
      '<div class="sb-team home"><div class="badge-team" style="background:' + g.homeTeam.colors.primary + '">' + g.homeTeam.id + '</div>' +
      '<div><div class="sb-score">' + g.score.home + '</div></div></div>' +
      '<div class="sb-clock-center"><div class="qtr">' + (g.quarter > 4 ? "TE" + (g.quarter - 4) : "Q" + g.quarter) + ' · ' + CD.match.core.formatClock(g.timeLeft) + '</div>' +
      '<div class="shot-clock-badge ' + (g.shotClock <= 5 ? "shot-clock-danger" : "") + '">' + (g.shotClock <= 14 ? "14" : "24") + 's: <strong>' + g.shotClock + '</strong>s</div>' +
      '<div class="micro-status-line">F ' + g.teamFouls.home + '/' + bonusLim + (homeBonus ? ' · BONUS' : '') + ' · TO ' + g.timeouts.home + ' | F ' + g.teamFouls.away + '/' + bonusLim + (awayBonus ? ' · BONUS' : '') + ' · TO ' + g.timeouts.away + '</div></div>' +
      '<div class="sb-team away"><div><div class="sb-score">' + g.score.away + '</div></div>' +
      '<div class="badge-team" style="background:' + g.awayTeam.colors.primary + '">' + g.awayTeam.id + '</div></div>' +
      '</div>');

    var repClipsCount = (CD.ui && CD.ui.replay && CD.ui.replay.getClips) ? CD.ui.replay.getClips().length : 0;
    showGradeToastIfNew(g);
    var gradeBand = (CD.career && CD.career.tactics) ? CD.career.tactics.getGradeBand(g.gradeScore !== undefined ? g.gradeScore : 50) : null;
    if (g.playoffCtx && (g.playoffCtx.isGame7 || g.playoffCtx.isElimination)) {
      html.push('<div class="card km-banner" style="padding:8px 12px;margin-bottom:8px;text-align:center"><strong>' +
        (g.playoffCtx.isGame7 ? "🔥 JUEGO 7 — TODO O NADA" : "⚠️ JUEGO DE ELIMINACIÓN") +
        '</strong> · Serie ' + g.playoffCtx.highWins + '-' + g.playoffCtx.lowWins + '</div>');
    }
    html.push('<div class="court-wrap">' +
      '<div class="flex justify-between items-center flex-wrap gap-8 mb-8" style="font-size:12px">' +
      '<span class="muted">Vista: <strong>' + (viewMode === "3d" ? "3D (Three.js r128)" : "Modo Táctico 2D") + '</strong>' +
      (g.unansweredRun && g.unansweredRun.pts >= 6 ? ' · <span class="pill pill-accent">Racha ' + g.unansweredRun.pts + '-0</span>' : '') +
      (gradeBand && g.isCareerUserGame ? ' · <span class="grade-badge" style="border-color:' + gradeBand.color + ';color:' + gradeBand.color + '">Nota: <strong>' + gradeBand.letter + '</strong></span>' : '') + '</span>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="btn-toggle-coach" class="btn btn-sm ' + (g.coachMode ? "btn-primary" : "") + '" type="button">' + (g.coachMode ? "📋 Entrenador" : "🎮 Jugador") + '</button>' +
      (repClipsCount > 0 ? '<button id="btn-live-replay" class="btn btn-sm btn-success" type="button">🎥 Repetir (' + repClipsCount + ')</button>' : '') +
      '<button class="btn btn-sm ' + (viewMode === "tactical" ? "btn-primary" : "") + '" data-view-mode="tactical" type="button">Táctico 2D</button>' +
      '<button class="btn btn-sm ' + (viewMode === "3d" ? "btn-primary" : "") + '" data-view-mode="3d" type="button">Vista 3D</button>' +
      '</div></div>' +
      (fallbackNotice ? '<div class="muted mb-8" style="font-size:12px;color:#f5c518">⚠️ ' + fallbackNotice + '</div>' : '') +
      '<div id="court-view-slot"><canvas id="court-canvas" class="court-canvas" width="400" height="220"></canvas></div>' +
      '</div>');

    // Estado del jugador
    var foulTrouble = CD.match.core.isFoulTrouble(g.userPlayerId);
    var archMeta = (CD.data && CD.data.rules && CD.data.rules.getTakeoverArchetype)
      ? CD.data.rules.getTakeoverArchetype(g.takeoverArchetype)
      : { icon: "🔥", short: "TO", name: "Takeover" };
    var cbMode = !!(CD.state.settings && CD.state.settings.colorblindMode);
    html.push('<div class="card flex justify-between items-center flex-wrap gap-8" style="padding:10px 14px">' +
      '<div><strong>' + (CD.ui && CD.ui.escapeHtml ? CD.ui.escapeHtml(user.name) : user.name) + '</strong> ' +
      (g.primaryRival && g.rivalryHeat >= 25 ? '<span class="pill" style="border-color:' + g.rivalryBand.color + ';color:' + g.rivalryBand.color + '">' + g.rivalryBand.icon + ' VS ' + (CD.ui.escapeHtml ? CD.ui.escapeHtml(g.primaryRival.name) : g.primaryRival.name) + ' · ' + g.rivalryBand.label + '</span> ' : '') +
      (g.userEjected ? '<span class="pill pill-ejected">EXPULSADO</span> ' : (userOnCourt ? '' : '<span class="pill" style="border-color:#f97316;color:#f97316">Banquillo</span> ')) +
      (foulTrouble ? '<span class="pill pill-warn">¡Faltas: ' + myLine.pf + '/6!</span> ' : '') +
      '<span class="pill">' + myLine.pts + ' PTS</span> <span class="pill">' + myLine.reb + ' REB</span> <span class="pill">' + myLine.ast + ' AST</span> <span class="pill">' + myLine.stl + ' ROB</span> <span class="pill">' + myLine.pf + ' PF</span> ' +
      '<span class="pill">' + diffCfg.label + '</span> ' +
      '<span class="pill">Def: ' + defProf.label + '</span> ' +
      (g.playIsRead && diffCfg.repeatReadBonus > 0 ? '<span class="pill" style="border-color:#e5484d;color:#e5484d">Jugada leída</span> ' : '') +
      (g.doubleDynamic ? '<span class="pill pill-accent">Doble marca</span> ' : '') +
      (activeBoost ? ' <span class="pill pill-accent">' + activeBoost.name + ' (' + activeBoost.possessionsLeft + ')</span>' : '') +
      '</div>' +
      '<div style="min-width:150px;flex:0 0 auto"><div style="font-size:12px;color:' + energyColor(energy) + ';font-weight:700">Energía: ' + energy + '% (' + energyLabel(energy) + ')' + (penPct > 0 ? ' · -' + penPct + '%' : '') + '</div>' +
      '<div class="energy-bar"><div class="energy-fill" style="width:' + energy + '%;background:' + energyColor(energy) + '"></div></div>' +
      '<div style="font-size:11px;margin-top:4px" class="muted">' + archMeta.icon + ' ' + archMeta.short + ' Takeover: ' + Math.round(g.teamTakeover.home || 0) + '%' +
      (g.takeoverActive.home ? ' (ACTIVO: ' + g.takeoverPossLeft.home + ' pos' + (cbMode ? ' · ' + archMeta.name : '') + ')' : (g.takeoverCooldown.home > 0 ? ' (Enf: ' + g.takeoverCooldown.home + ')' : '')) + '</div>' +
      '<div class="energy-bar"><div class="energy-fill" style="width:' + Math.round(g.teamTakeover.home || 0) + '%;background:' + (g.takeoverActive.home ? (archMeta.color || "#f9a01b") : "#38bdf8") + '"></div></div></div></div>');

    if (g.keyMoments && g.keyMoments.active && !g.finished) {
      html.push('<div class="card km-banner" style="padding:8px 12px;margin-bottom:10px">' +
        '<div class="flex justify-between items-center flex-wrap gap-8">' +
        '<div style="font-size:12px"><strong>⚡ ' + (g.keyMoments.lastLabel || "Momento clave") + '</strong>' +
        (g.keyMoments.lastSummary ? '<div class="muted">' + g.keyMoments.lastSummary + '</div>' : '') + '</div>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<button id="btn-skip-km" class="btn btn-sm btn-primary" type="button">Saltar al próximo momento clave</button>' +
        (g.keyMoments.lastReason === "blowoutClose" || g.userEjected ? '<button id="btn-sim-end" class="btn btn-sm btn-danger" type="button">Terminar simulación</button>' : '') +
        '</div></div></div>');
    } else if (!g.finished && g.isCareerUserGame && g.quarter < 4) {
      html.push('<div style="margin-bottom:8px;text-align:right"><button id="btn-skip-km" class="btn btn-sm" type="button">⚡ Saltar al próximo momento clave</button></div>');
    }

    if (g.challenges && g.challenges.length && !g.finished) {
      html.push('<details class="card" style="padding:8px 12px;margin-bottom:10px"><summary style="cursor:pointer;font-size:13px;font-weight:700">🎯 Retos del partido (' +
        g.challenges.filter(function (c) { return c.completed; }).length + '/' + g.challenges.length + ')</summary><div class="mt-8" style="font-size:12px">');
      for (var chIdx = 0; chIdx < g.challenges.length; chIdx++) {
        var ch = g.challenges[chIdx];
        var progStr = (CD.career && CD.career.rivalries && CD.career.rivalries.formatChallengeProgress)
          ? CD.career.rivalries.formatChallengeProgress(ch) : (ch.completed ? "✓" : "");
        html.push('<div class="flex justify-between" style="padding:3px 0;color:' + (ch.completed ? "#2ec27e" : "var(--text)") + '">' +
          '<span>' + (ch.completed ? "✔ " : "○ ") + ch.label + '</span><strong>' + progStr + '</strong></div>');
      }
      html.push('</div></details>');
    }

    if (g.lastBadgeFlash && g.lastBadgeFlash.length) {
      html.push('<div class="card" style="padding:8px 12px;margin-bottom:10px;border-color:#f9a01b"><strong>★ Insignias activadas:</strong> ' + g.lastBadgeFlash.join(" · ") + '</div>');
    }
    if (!g.takeoverActive.home && (g.teamTakeover.home || 0) >= 100 && (g.takeoverCooldown.home || 0) <= 0 && !g.finished) {
      html.push('<div style="margin-bottom:10px"><button id="btn-activate-takeover" class="btn btn-primary btn-lg btn-block takeover-btn-glow" type="button">🔥 ¡ACTIVAR TAKEOVER! (5 posesiones)</button></div>');
    }

    // Panel de timing
    html.push('<div id="timing-panel" class="timing-panel hidden">' +
      '<div id="timing-label" class="timing-label">Timing</div>' +
      '<div class="timing-track"><div id="timing-good" class="timing-good"></div><div id="timing-green" class="timing-green"></div><div class="timing-center-line"></div><div id="timing-cursor" class="timing-cursor"></div></div>' +
      '<button id="timing-stop-btn" class="btn btn-primary btn-lg btn-block" type="button">¡DETENER! (Espacio)</button>' +
      '<div id="timing-result" class="timing-result muted"></div></div>');
    html.push('<div id="minigames-slot" class="minigames-slot"></div>');

    if (g.finished) {
      if (lastFinishedBeepGame !== g) {
        lastFinishedBeepGame = g;
        if (CD.audio && CD.audio.play) CD.audio.play("buzzer");
      }
      if (!g._seasonRecorded) {
        g._seasonRecorded = true;
        CD.state.lastMatch = {
          date: new Date().toISOString(),
          home: g.homeTeam.id, away: g.awayTeam.id,
          homeScore: g.score.home, awayScore: g.score.away, myLine: myLine
        };
        var recordedInSeason = false;
        if (g.seasonGameId && CD.engine && CD.engine.season) {
          recordedInSeason = CD.engine.season.recordManualGameResult(g);
        }
        if (g.isCareerUserGame && CD.career && CD.career.training && typeof CD.career.training.onGameFinished === "function") {
          CD.career.training.onGameFinished();
        }
        if (g.isCareerUserGame && CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
          CD.career.journal.add({
            category: "Partidos",
            title: (g.winner === "home" ? "Victoria" : "Derrota") + " " + g.homeTeam.id + " " + g.score.home + "-" + g.score.away + " " + g.awayTeam.id,
            detail: "Línea: " + myLine.pts + " PTS · " + myLine.reb + " REB · " + myLine.ast + " AST · " + myLine.stl + " ROB · " + myLine.pf + " PF."
          });
        }
        if (g.isCareerUserGame && CD.career && CD.career.rivalries) {
          if (g.primaryRival) {
            var rvPts = (g.box[g.primaryRival.id] && g.box[g.primaryRival.id].pts) || 0;
            var isPo = !!(CD.state.season && (CD.state.season.phase === "playin" || CD.state.season.phase === "playoffs"));
            g._rivalryResult = CD.career.rivalries.recordGameOutcome({
              rival: g.primaryRival,
              userWon: g.winner === "home",
              teamMargin: g.score.home - g.score.away,
              userPts: myLine.pts || 0,
              rivalPts: rvPts,
              isPostseason: isPo,
              trashTalk: false
            });
          }
          g._challengeRewards = CD.career.rivalries.claimChallengeRewards(g);
        }
        if (g.isCareerUserGame && CD.career && CD.career.achievements && CD.career.achievements.checkPostGame) {
          CD.career.achievements.checkPostGame(g, CD.state.career, CD.state.season);
        }
        if (g.isCareerUserGame && CD.career && CD.career.tactics && CD.state.career) {
          g._gradeRewardSummary = CD.career.tactics.claimPostGameGradeRewards(g, CD.state.career);
          // El ajuste de serie solo dura 1 partido
          CD.state.career.seriesAdjustment = null;
        }
        if (g.isCareerUserGame && CD.career && CD.career.coachOffice && CD.career.coachOffice.onPostGame) {
          CD.career.coachOffice.onPostGame(g);
        }
        if (!recordedInSeason && CD.state.career) {
          if (g.winner === "home") CD.state.career.wins = (CD.state.career.wins || 0) + 1;
          else CD.state.career.losses = (CD.state.career.losses || 0) + 1;
          CD.state.career.gamesPlayed = (CD.state.career.gamesPlayed || 0) + 1;
          if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        }
      }
      html.push('<div class="card" style="text-align:center">' +
        '<div class="card-title">' + (g.winner === "home" ? "🏆 ¡VICTORIA!" : "Derrota") + '</div>' +
        '<p class="mb-8">' + g.homeTeam.id + ' ' + g.score.home + ' - ' + g.score.away + ' ' + g.awayTeam.id + '</p>' +
        '<p class="muted mb-8" style="font-size:12px">Tu línea: ' + myLine.pts + ' PTS · ' + myLine.reb + ' REB · ' + myLine.ast + ' AST · ' + myLine.stl + ' ROB · ' + myLine.pf + ' PF</p>' +
        (g._challengeRewards && g._challengeRewards.claimed > 0
          ? '<p class="mb-8" style="color:#2ec27e;font-weight:700;font-size:13px">🎯 Retos cumplidos: ' + g._challengeRewards.claimed + ' (+' + g._challengeRewards.xp + ' XP · +$' + g._challengeRewards.funds + ' · +' + g._challengeRewards.followers + ' seg.)</p>'
          : '') +
        (g._gradeRewardSummary
          ? '<p class="mb-8" style="font-size:13px">📋 Nota Compañero: <strong>' + g._gradeRewardSummary.letter + '</strong> (' + g._gradeRewardSummary.score + '/100) · +' + g._gradeRewardSummary.xp + ' XP (×' + g._gradeRewardSummary.xpMult.toFixed(2) + ')</p>'
          : '') +
        (g._officeNotes && g._officeNotes.length
          ? '<p class="mb-8" style="font-size:12px;color:#fbbf24">🏢 ' + (CD.ui.escapeHtml ? CD.ui.escapeHtml(g._officeNotes.join(" · ")) : g._officeNotes.join(" · ")) + '</p>'
          : '') +
        (g._rivalryResult
          ? '<p class="muted mb-8" style="font-size:12px">' + g._rivalryResult.band.icon + ' Rivalidad vs ' + g._rivalryResult.record.name + ': calor ' + g._rivalryResult.newHeat + '/100 (+' + g._rivalryResult.delta + ' · ' + g._rivalryResult.band.label + ')</p>'
          : '') +
        (repClipsCount > 0 ? '<div class="mt-8 mb-8" style="text-align:left"><strong style="font-size:12px">🎥 Mejores jugadas (máx. 3):</strong><div class="flex gap-8 flex-wrap mt-8">' +
          CD.ui.replay.getClips().map(function (cl, cIdx) {
            return '<button class="btn btn-sm" data-open-replay="' + cIdx + '" type="button">Ver ' + (cIdx + 1) + ': ' + (CD.ui.escapeHtml ? CD.ui.escapeHtml(cl.label) : cl.label) + '</button>';
          }).join("") + '</div></div>' : '') +
        '<div class="flex gap-8" style="justify-content:center;flex-wrap:wrap">' +
        '<button id="match-box-btn" class="btn" type="button">Ver estadísticas</button>' +
        '<button id="match-back-btn" class="btn btn-primary" type="button">Volver al hub</button></div></div>');
    } else if (g.freeThrowState && g.phase === "free_throw") {
      var ft = g.freeThrowState;
      var ftShooter = CD.match.core.getPlayerById(ft.shooterId);
      var isHomeFT = ft.side === "home";
      html.push('<div id="match-actions" class="card" style="text-align:center">' +
        '<div class="card-title">Tiros libres — ' + ftShooter.name + ' (' + ft.shotIndex + '/' + ft.total + ')' +
        (ft.isAndOne ? ' · And-One' : '') + (ft.clutch ? ' · <span class="pill pill-bonus">CLUTCH</span>' : '') + '</div>' +
        '<p class="muted mb-8">FT: ' + ((ftShooter.attr && ftShooter.attr.ft) || 75) +
        (ft.remaining === 1 ? ' · Último tiro (si falla, hay rebote).' : ' · Tiro intermedio (sin rebote).') + '</p>' +
        (isHomeFT
          ? '<button id="btn-shoot-ft" class="btn btn-primary btn-lg btn-block" type="button">Lanzar tiro libre con timing</button>'
          : '<button id="btn-ai-ft" class="btn btn-primary btn-lg btn-block" type="button">Resolver tiro libre rival</button>') +
        '</div>');
    } else if (g.userEjected) {
      html.push('<div id="match-actions" class="card" style="text-align:center">' +
        '<div class="card-title" style="color:#e5484d">EXPULSADO (6 faltas personales)</div>' +
        '<p class="muted mb-8">No puedes regresar a la cancha. Elige cómo finalizar el partido.</p>' +
        '<div class="action-grid">' +
        '<button id="btn-sim-end" class="btn btn-primary" type="button">Simular hasta el final</button>' +
        '<button id="btn-sim-poss" class="btn" type="button">Ver desde el banquillo (1 pos)</button>' +
        '</div></div>');
    } else if (!userOnCourt && activeTab !== "manage") {
      // Usuario en banquillo: permitir simular posesión a posesión o volver a entrar
      html.push('<div id="match-actions" class="card">' +
        '<div class="card-title">Estás en el banquillo (recuperando energía: ' + energy + '%)</div>' +
        '<p class="muted mb-8">Simula posesiones mientras descansas o pide volver a la cancha en el próximo parón.</p>' +
        '<div class="action-grid">' +
        '<button id="btn-sim-poss" class="btn btn-primary" type="button">Simular 1 posesión</button>' +
        '<button id="btn-reenter" class="btn btn-success" type="button">Volver a entrar y simular</button>' +
        '</div>' +
        '<div class="mt-8"><button id="btn-open-manage" class="btn btn-sm btn-block" type="button">Abrir Gestión (Cambios / Tiempos muertos)</button></div>' +
        '</div>');
    } else if (g.possession === "home" && g.phase === "read" && g.currentPlay && activeTab !== "manage") {
      var sch = CD.data.defensiveSchemes[g.defenseScheme];
      html.push('<div id="match-actions" class="card">' +
        '<div class="card-title">Lectura — ' + g.currentPlay.name + '</div>' +
        '<p class="muted mb-8">La defensa muestra: <strong>' + sch.label + '</strong> — ' + sch.desc + '</p>' +
        '<div class="action-grid">');
      var nexts = g.currentPlay.next || ["finish_shot", "kick_out", "reset"];
      for (var n = 0; n < nexts.length; n++) {
        var rid = nexts[n];
        var meta = CD.data.readLabels[rid] || { label: rid, desc: "" };
        html.push('<button class="btn ' + (rid === "reset" ? "" : "btn-primary") + '" data-read="' + rid + '" type="button" style="flex-direction:column;align-items:flex-start;text-align:left;padding:10px">' +
          '<strong>' + meta.label + '</strong><span style="font-size:11px;opacity:0.85">' + meta.desc + '</span></button>');
      }
      html.push('</div></div>');
    } else if (g.possession === "home" && g.phase === "execute" && g.currentPlay && activeTab !== "manage") {
      html.push('<div id="match-actions" class="card" style="text-align:center">' +
        '<div class="card-title">Ejecución — ' + g.currentPlay.name + '</div>' +
        '<button id="exec-timing-btn" class="btn btn-primary btn-lg btn-block" type="button">Ejecutar con barra de timing</button></div>');
    } else {
      if (g.possession === "away" && activeTab !== "manage") activeTab = "defense";
      if (g.possession === "home" && activeTab === "defense") activeTab = "on_ball";

      html.push('<div id="match-actions" class="card">');
      html.push('<div class="flex gap-8 flex-wrap mb-8">');
      var tabs = [
        { id: "on_ball", label: "Con balón", disabled: g.possession !== "home" },
        { id: "off_ball", label: "Sin balón", disabled: g.possession !== "home" },
        { id: "defense", label: "Defensa", disabled: g.possession !== "away" },
        { id: "manage", label: "Gestión", disabled: false }
      ];
      for (var t = 0; t < tabs.length; t++) {
        var tb = tabs[t];
        html.push('<button class="btn ' + (activeTab === tb.id ? "btn-primary" : "") + '" data-tab="' + tb.id + '"' + (tb.disabled ? " disabled" : "") + ' type="button" style="flex:1 1 auto;min-width:74px;padding:8px 10px">' + tb.label + '</button>');
      }
      html.push('</div>');

      if (activeTab === "manage") {
        html.push(renderManagePanel(g));
      } else {
        if (activeTab === "defense" && g.possession === "away") {
          html.push('<div class="defense-primary-actions">' +
            '<button id="btn-defend-solid" class="btn btn-success" type="button">Defender sólido</button>' +
            '<button id="btn-steal-attempt" class="btn btn-primary" type="button">Intentar robo</button>' +
            '<button id="btn-minigame" class="btn">Microjuego</button>' +
            '</div>');
        }
        var list = CD.data.plays.filter(function (p) { return p.category === activeTab; });
        html.push('<div class="action-grid">');
        for (var i = 0; i < list.length; i++) {
          var p = list[i];
          var reason = CD.match.core.getPlayDisabledReason(p, user);
          if (p.id === "def_foul" && !CD.match.core.canIntentionalFoul()) {
            reason = "Solo últimos " + g.scaledRules.ventanaFinal2 + "s de Q4/OT si vas perdiendo";
          }
          html.push('<button class="btn" data-play="' + p.id + '"' + (reason ? " disabled" : "") +
            ' type="button" style="flex-direction:column;align-items:flex-start;text-align:left;padding:10px">' +
            '<strong>' + p.name + ' <span class="muted" style="font-size:11px">(-' + p.energyCost + ' EN)</span></strong>' +
            '<span style="font-size:11px;color:#2ec27e">+ ' + p.advantage + '</span>' +
            '<span style="font-size:11px;color:#f5a623">- ' + (reason || p.risk) + '</span></button>');
        }
        html.push('</div>');
      }
      html.push('</div>');
    }

    // Narración
    html.push('<div class="card"><div class="card-title">Narración</div><div class="play-log">');
    for (var l = 0; l < g.log.length; l++) {
      var item = g.log[l];
      html.push('<div class="log-item ' + item.kind + '"><strong>[Q' + item.q + ' ' + item.clock + ']</strong> ' + item.text + '</div>');
    }
    html.push('</div></div>');

    container.innerHTML = html.join("");
    showBannerIfNew(g);
    var viewSlot = document.getElementById("court-view-slot");
    if (viewMode === "3d" && CD.match.court3d && viewSlot) {
      if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }
      if (!CD.match.court3d.reattach(viewSlot, g)) {
        CD.match.court3d.mount(viewSlot, g, function (reason) {
          viewMode = "tactical";
          fallbackNotice = (reason || "WebGL/Three.js no disponible.") + " Respaldo automático a Modo Táctico.";
          if (CD.ui && CD.ui.toast) CD.ui.toast(fallbackNotice);
          render();
        });
      }
    } else {
      if (CD.match.court3d && CD.match.court3d.stop) CD.match.court3d.stop();
      startCourtLoop(g);
    }

    var modeBtns = container.querySelectorAll("[data-view-mode]");
    for (var mIdx = 0; mIdx < modeBtns.length; mIdx++) {
      modeBtns[mIdx].addEventListener("click", function (ev) {
        var nextMode = ev.currentTarget.getAttribute("data-view-mode");
        if (nextMode === viewMode) return;
        viewMode = nextMode === "3d" ? "3d" : "tactical";
        if (viewMode === "3d") fallbackNotice = null;
        if (viewMode === "tactical" && CD.match.court3d) CD.match.court3d.dispose();
        render();
      });
    }

    // Bindings
    var tabBtns = container.querySelectorAll("[data-tab]");
    for (var tbIdx = 0; tbIdx < tabBtns.length; tbIdx++) {
      tabBtns[tbIdx].addEventListener("click", function (ev) {
        activeTab = ev.currentTarget.getAttribute("data-tab");
        render();
      });
    }
    var playBtns = container.querySelectorAll("[data-play]");
    for (var pb = 0; pb < playBtns.length; pb++) {
      playBtns[pb].addEventListener("click", function (ev) {
        var pid = ev.currentTarget.getAttribute("data-play");
        if (g.possession === "home") {
          CD.match.core.callOffensePlay(pid);
          render();
        } else {
          if (pid === "def_foul") {
            CD.match.core.resolveUserDefensePlay(pid, { t: 0.5, green: false });
            render();
            return;
          }
          var defenderAttr = (user && user.attr && user.attr.steal) || 68;
          var stealWindows = CD.engine.ratings.stealWindows(defenderAttr, 72, g.difficulty, "neutral", g.energy[user.id], !!(CD.state.settings && CD.state.settings.timingAssist));
          startTiming("Timing Defensivo (" + diffCfg.label + ")", stealWindows.green, function (res) {
            CD.match.core.resolveUserDefensePlay(pid, res);
          }, false, g.difficulty === "hof" ? 1.20 : (g.difficulty === "star" ? 1.18 : 1.15), stealWindows.good);
        }
      });
    }
    var solidBtn = document.getElementById("btn-defend-solid");
    if (solidBtn) solidBtn.addEventListener("click", function () {
      CD.match.core.resolveUserDefensePlay("def_man", { t: 0.72, green: false, error: 0.05 });
      render();
    });
    var stealBtn = document.getElementById("btn-steal-attempt");
    if (stealBtn) stealBtn.addEventListener("click", function () {
      var u = CD.match.core.getPlayerById(g.userPlayerId);
      var stealWindows = CD.engine.ratings.stealWindows((u.attr && u.attr.steal) || 68, 72, g.difficulty, "neutral", g.energy[u.id], !!(CD.state.settings && CD.state.settings.timingAssist));
      startTiming("Intentar robo (" + diffCfg.label + ")", stealWindows.green, function (res) {
        CD.match.core.resolveUserDefensePlay("def_steal", res);
      }, false, g.difficulty === "hof" ? 1.20 : (g.difficulty === "star" ? 1.18 : 1.15), stealWindows.good);
    });
    var miniBtn = document.getElementById("btn-minigame");
    if (miniBtn) miniBtn.addEventListener("click", function () {
      var slot = document.getElementById("minigames-slot");
      var type = CD.match.minigames.antiRepeat(null, g.recentMinigames);
      g.recentMinigames = (g.recentMinigames || []).concat(type).slice(-2);
      CD.match.minigames.start(slot, type, { recent: g.recentMinigames }, function (res) {
        if (CD.ui && CD.ui.toast) CD.ui.toast(res.success ? "Minijuego ganado · +Grade" : "Minijuego perdido · -Grade");
      });
    });
    var readBtns = container.querySelectorAll("[data-read]");
    for (var rb = 0; rb < readBtns.length; rb++) {
      readBtns[rb].addEventListener("click", function (ev) {
        CD.match.core.chooseRead(ev.currentTarget.getAttribute("data-read"));
        render();
      });
    }
    var execBtn = document.getElementById("exec-timing-btn");
    if (execBtn) {
      execBtn.addEventListener("click", function () {
        if (g.coachMode) {
          // Modo Entrenador: la IA resuelve el timing de forma realista sin regalar verdes
          var aiT = Math.max(0.25, Math.min(0.88, 0.52 + (CD.rng.next() - 0.45) * 0.45));
          CD.match.core.executeUserOffense({ t: aiT, green: false, error: (1 - aiT) * 0.1 });
          render();
          return;
        }
        var u = CD.match.core.getPlayerById(g.userPlayerId);
        var def = CD.match.core.getMatchupDefender(u);
        var aef = CD.engine.ratings.effectiveAttr(u.attr.mid || 72, g.fatigue[u.id]);
        var contest = CD.engine.ratings.contestValue(0.55, def.attr.perimeterD || 68, def.heightCm || 200, u.heightCm || 195, g.fatigue[def.id]);
        var dCfg = CD.match.ai.getDifficultyConfig(g.difficulty);
        var shotWindows = CD.engine.ratings.shotTimingWindows(aef, contest, g.fatigue[u.id], 0, g.takeoverActive.home, dCfg.greenWidthMult, !!(CD.state.settings && CD.state.settings.timingAssist));
        if (g.overloadSpeedPenalty) shotWindows.green = CD.engine.ratings.clamp(shotWindows.green * (1 - g.overloadSpeedPenalty), 0.025, 0.120);
        startTiming("Timing de Ejecución (" + dCfg.label + ")", shotWindows.green, function (res) {
          CD.match.core.executeUserOffense(res);
        }, false, 1.15, shotWindows.good);
      });
    }

    var toSel = document.getElementById("to-boost-sel");
    if (toSel) toSel.addEventListener("change", function () { selectedBoost = toSel.value; });
    var toBtn = document.getElementById("btn-call-timeout");
    if (toBtn) {
      toBtn.addEventListener("click", function () {
        var res = CD.match.core.callTimeout("home", selectedBoost);
        CD.ui.toast(res.ok ? "Tiempo muerto pedido" : res.reason);
        render();
      });
    }

    var soSel = document.getElementById("sub-out-sel");
    if (soSel) soSel.addEventListener("change", function () { subOutId = soSel.value; });
    var siSel = document.getElementById("sub-in-sel");
    if (siSel) siSel.addEventListener("change", function () { subInId = siSel.value; });
    var subBtn = document.getElementById("btn-do-sub");
    if (subBtn) {
      subBtn.addEventListener("click", function () {
        var res = CD.match.core.requestSub("home", subOutId, subInId);
        if (!res.ok) CD.ui.toast(res.reason);
        else CD.ui.toast(res.queued ? "Cambio puesto en cola" : "Cambio realizado");
        render();
      });
    }

    var simPossBtn = document.getElementById("btn-sim-poss");
    if (simPossBtn) {
      simPossBtn.addEventListener("click", function () {
        CD.match.core.simOnePossession();
        render();
      });
    }
    var reenterBtn = document.getElementById("btn-reenter");
    if (reenterBtn) {
      reenterBtn.addEventListener("click", function () {
        // Poner al usuario por el jugador de menor energía en cancha
        var worst = g.homeLineup[0];
        for (var i = 1; i < g.homeLineup.length; i++) {
          if ((g.energy[g.homeLineup[i].id] || 100) < (g.energy[worst.id] || 100)) worst = g.homeLineup[i];
        }
        CD.match.core.requestSub("home", worst.id, g.userPlayerId);
        CD.match.core.simUntilUserEnters(60);
        activeTab = g.possession === "home" ? "on_ball" : "defense";
        render();
      });
    }
    var openManageBtn = document.getElementById("btn-open-manage");
    if (openManageBtn) openManageBtn.addEventListener("click", function () { activeTab = "manage"; render(); });

    var ftBtn = document.getElementById("btn-shoot-ft");
    if (ftBtn && g.freeThrowState) {
      ftBtn.addEventListener("click", function () {
        var ft = g.freeThrowState;
        var sh = CD.match.core.getPlayerById(ft.shooterId);
        var ftAttr = (sh.attr && sh.attr.ft) || 75;
        var dCfg = CD.match.ai.getDifficultyConfig(g.difficulty);
        var factor = CD.engine.ratings.clamp(1 + ((ftAttr - 75) * 0.003) - (ft.clutch ? 0.12 : 0), 0.55, 1.45);
        var w = CD.engine.ratings.clamp(0.070 * factor, 0.040, 0.110);
        var good = CD.engine.ratings.clamp(w + 0.140, w + 0.060, 0.280);
        startTiming("Tiro libre " + ft.shotIndex + "/" + ft.total + " — " + sh.name, w, function (res) {
          CD.match.core.shootFreeThrow(res);
        }, ft.clutch, 1.15, good);
      });
    }
    var aiFtBtn = document.getElementById("btn-ai-ft");
    if (aiFtBtn) {
      aiFtBtn.addEventListener("click", function () {
        CD.match.core.shootFreeThrow(null);
        render();
      });
    }
    var simEndBtn = document.getElementById("btn-sim-end");
    if (simEndBtn) {
      simEndBtn.addEventListener("click", function () {
        CD.match.core.simUntilEnd();
        render();
      });
    }
    var skipKmBtn = document.getElementById("btn-skip-km");
    if (skipKmBtn) {
      skipKmBtn.addEventListener("click", function () {
        var kmRes = CD.match.core.skipToNextKeyMoment();
        if (kmRes && kmRes.label) CD.ui.toast(kmRes.label);
        render();
      });
    }
    var toActBtn = document.getElementById("btn-activate-takeover");
    if (toActBtn) {
      toActBtn.addEventListener("click", function () {
        var r = CD.match.core.activateTakeover("home");
        CD.ui.toast(r.ok ? "¡TAKEOVER ACTIVADO!" : r.reason);
        render();
      });
    }
    var stopBtn = document.getElementById("timing-stop-btn");
    if (stopBtn) stopBtn.addEventListener("click", function () { if (awaitingTiming) CD.match.timing.release(); });
    var quitBtn = document.getElementById("match-quit-btn");
    if (quitBtn) quitBtn.addEventListener("click", function () { CD.router.go("hub"); });
    var backBtn = document.getElementById("match-back-btn");
    if (backBtn) backBtn.addEventListener("click", function () { CD.router.go("hub"); });
    var boxBtn = document.getElementById("match-box-btn");
    if (boxBtn) boxBtn.addEventListener("click", function () { CD.router.go("stats"); });
    var liveRepBtn = document.getElementById("btn-live-replay");
    if (liveRepBtn && CD.ui && CD.ui.replay) {
      liveRepBtn.addEventListener("click", function () { CD.ui.replay.openPlayer(0, liveRepBtn); });
    }
    var coachToggle = document.getElementById("btn-toggle-coach");
    if (coachToggle) {
      coachToggle.addEventListener("click", function () {
        CD.match.core.setCoachMode(!g.coachMode);
        CD.ui.toast(g.coachMode ? "Modo Entrenador activado" : "Modo Jugador activado");
        render();
      });
    }
    var postRepBtns = container.querySelectorAll("[data-open-replay]");
    for (var pr = 0; pr < postRepBtns.length; pr++) {
      postRepBtns[pr].addEventListener("click", function (ev) {
        var idx = Number(ev.currentTarget.getAttribute("data-open-replay")) || 0;
        if (CD.ui && CD.ui.replay) CD.ui.replay.openPlayer(idx, ev.currentTarget);
      });
    }
  }

  return {
    mount: mount,
    render: render,
    stop: stopCourtLoop,
    isAwaitingTiming: function () { return awaitingTiming; }
  };
})();
