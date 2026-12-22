window.CD = window.CD || {};
CD.match = CD.match || {};

// Pack 5 (P5.3): Laboratorio de Timing (Shootaround 100% aislado)
// Dirección confirmada en js/match/timing.js:18 -> speed = baseSpeed * userSpeed
// (> 1.0 acelera la barra; < 1.0 la ralentiza).
CD.match.timingLab = (function () {
  var MAX_SHOTS = 20;
  var ZONES = [
    { id: "rim", label: "Aro / Bandeja", attr: "layup", baseW: 0.14 },
    { id: "mid", label: "Media Distancia", attr: "mid", baseW: 0.11 },
    { id: "c3", label: "Triple Esquina", attr: "three", baseW: 0.095 },
    { id: "w3", label: "Triple Ala", attr: "three", baseW: 0.09 },
    { id: "t3", label: "Triple Frontal", attr: "three", baseW: 0.09 },
    { id: "ft", label: "Tiro Libre", attr: "ft", baseW: 0.12 }
  ];
  var DEFENSES = [
    { id: "open", label: "Abierto", mult: 1.12 },
    { id: "contested", label: "Contestado", mult: 0.90 },
    { id: "heavy", label: "Fuerte", mult: 0.72 }
  ];

  var awaitingTiming = false;
  var labState = null;

  function clamp(min, max, v) {
    return v < min ? min : (v > max ? max : v);
  }

  function cleanup() {
    awaitingTiming = false;
    if (CD.match && CD.match.timing && CD.match.timing.isRunning && CD.match.timing.isRunning()) {
      CD.match.timing.stop();
    }
  }

  function computeOffsetMs(cursor, center, effectiveSpeed) {
    var spd = Math.max(0.4, Number(effectiveSpeed) || 1.15);
    return Math.round(((Number(cursor) - Number(center)) / spd) * 1000);
  }

  function analyzeShots(shots) {
    var arr = Array.isArray(shots) ? shots.slice(-MAX_SHOTS) : [];
    var n = arr.length;
    if (!n) {
      return { count: 0, greenPct: 0, makePct: 0, meanOffsetMs: 0, earlyCount: 0, perfectCount: 0, lateCount: 0 };
    }
    var greens = 0, makes = 0, sumMs = 0, early = 0, perfect = 0, late = 0;
    for (var i = 0; i < n; i++) {
      var s = arr[i];
      if (s.green) greens++;
      if (s.made) makes++;
      sumMs += Number(s.offsetMs) || 0;
      if (s.label === "early") early++;
      else if (s.label === "late") late++;
      else perfect++;
    }
    return {
      count: n,
      greenPct: Number((greens / n).toFixed(2)),
      makePct: Number((makes / n).toFixed(2)),
      meanOffsetMs: Math.round(sumMs / n),
      earlyCount: early,
      perfectCount: perfect,
      lateCount: late
    };
  }

  // Sentido real confirmado en timing.js: > 1.0 acelera, < 1.0 ralentiza.
  // Si suelta tarde (meanOffsetMs > +20), sugerir ralentizar (-0.10).
  // Si suelta pronto (meanOffsetMs < -20), sugerir acelerar (+0.10).
  function suggestCalibration(diag, currentSpeed, currentAssist) {
    var curSpd = Number(currentSpeed) || 1.0;
    if (!diag || diag.count < 10) {
      return { action: "need_more", message: "Realiza al menos 10 tiros para recibir una sugerencia.", newSpeed: curSpd, newAssist: !!currentAssist };
    }
    if (diag.greenPct >= 0.45) {
      return { action: "keep", message: "Calibración sólida — mantén tu velocidad actual.", newSpeed: curSpd, newAssist: !!currentAssist };
    }
    if (Math.abs(diag.meanOffsetMs) <= 18 && diag.greenPct < 0.25) {
      return { action: "assist", message: "Tu centro está bien pero la ventana es justa — prueba activar timingAssist.", newSpeed: curSpd, newAssist: true };
    }
    if (diag.meanOffsetMs > 20) {
      var slower = Number(clamp(0.70, 1.40, curSpd - 0.10).toFixed(2));
      return { action: "slower", message: "Sueltas tarde (+" + diag.meanOffsetMs + " ms): baja timingSpeed a " + slower.toFixed(2) + "x.", newSpeed: slower, newAssist: !!currentAssist };
    }
    if (diag.meanOffsetMs < -20) {
      var faster = Number(clamp(0.70, 1.40, curSpd + 0.10).toFixed(2));
      return { action: "faster", message: "Sueltas pronto (" + diag.meanOffsetMs + " ms): sube timingSpeed a " + faster.toFixed(2) + "x.", newSpeed: faster, newAssist: !!currentAssist };
    }
    return { action: "keep", message: "Sin sesgo fuerte detectado. Sigue practicando o ajusta a gusto.", newSpeed: curSpd, newAssist: !!currentAssist };
  }

  function simulatePracticeShots(count, cfg) {
    var c = cfg || {};
    var n = Math.min(MAX_SHOTS, Math.max(1, Number(count) || 20));
    var shots = [];
    var biasCursor = Number(c.biasCursor) || 0; // + = tarde, - = pronto
    var spd = 1.15 * ((CD.state && CD.state.settings && CD.state.settings.timingSpeed) || 1.0);
    for (var i = 0; i < n; i++) {
      var jitter = (CD.rng.next() - 0.5) * 0.04;
      var cursor = clamp(0.02, 0.98, 0.5 + biasCursor + jitter);
      var error = Math.abs(cursor - 0.5);
      var green = error <= 0.05;
      var ms = computeOffsetMs(cursor, 0.5, spd);
      var label = green ? "perfect" : (ms < 0 ? "early" : "late");
      shots.push({ cursor: cursor, center: 0.5, error: error, offsetMs: ms, green: green, made: green || CD.rng.chance(0.5), label: label });
    }
    return { shots: shots, diagnostics: analyzeShots(shots) };
  }

  function mount(root) {
    cleanup();
    var all = (CD.getAllPlayers && CD.getAllPlayers()) || [];
    var myP = CD.getMyPlayer ? CD.getMyPlayer() : null;
    var defaultPid = myP ? myP.id : (all[0] ? all[0].id : "");
    var pool = [];
    if (myP) pool.push(myP);
    var stars = all.filter(function (p) { return !myP || p.id !== myP.id; }).sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); }).slice(0, 24);
    pool = pool.concat(stars);

    labState = {
      playerId: defaultPid,
      zoneId: "w3",
      defenseId: "open",
      energy: 100,
      shots: [],
      lastMsg: "Listo para practicar. Tu carrera no se modifica.",
      suggestion: null,
      prevSpeed: (CD.state.settings && CD.state.settings.timingSpeed) || 1.0,
      prevAssist: !!(CD.state.settings && CD.state.settings.timingAssist)
    };

    function getZone() {
      for (var i = 0; i < ZONES.length; i++) if (ZONES[i].id === labState.zoneId) return ZONES[i];
      return ZONES[2];
    }
    function getDef() {
      for (var i = 0; i < DEFENSES.length; i++) if (DEFENSES[i].id === labState.defenseId) return DEFENSES[i];
      return DEFENSES[0];
    }
    function getPlayer() {
      for (var i = 0; i < pool.length; i++) if (pool[i].id === labState.playerId) return pool[i];
      return pool[0] || { name: "Jugador", attr: { three: 78, mid: 78, layup: 78, ft: 80 } };
    }

    function render() {
      var esc = (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml : String;
      var diag = analyzeShots(labState.shots);
      var curSpd = (CD.state.settings && CD.state.settings.timingSpeed) || 1.0;
      var curAssist = !!(CD.state.settings && CD.state.settings.timingAssist);
      var html = [];
      html.push('<div id="lab-shell"><div class="page-header"><div><h2 class="page-title">⏱️ Laboratorio de Timing</h2>' +
        '<p class="page-subtitle">Shootaround aislado: practica sin alterar carrera, logros ni récords.</p></div>' +
        '<button id="lab-back" class="btn" type="button">' + (CD.state.career ? "Hub" : "Menú") + '</button></div>');

      html.push('<div class="card"><div class="grid grid-2">' +
        '<div class="field"><label for="lab-player">Jugador</label><select id="lab-player" class="select">' +
        pool.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === labState.playerId ? " selected" : "") + '>' + esc(p.name) + ' (' + p.pos + ' · ' + (p.ovr || 75) + ')</option>'; }).join("") + '</select></div>' +
        '<div class="field"><label for="lab-zone">Zona / Tipo</label><select id="lab-zone" class="select">' +
        ZONES.map(function (z) { return '<option value="' + z.id + '"' + (z.id === labState.zoneId ? " selected" : "") + '>' + z.label + '</option>'; }).join("") + '</select></div>' +
        '<div class="field"><label for="lab-def">Defensa</label><select id="lab-def" class="select">' +
        DEFENSES.map(function (d) { return '<option value="' + d.id + '"' + (d.id === labState.defenseId ? " selected" : "") + '>' + d.label + '</option>'; }).join("") + '</select></div>' +
        '<div class="field"><label for="lab-en">Energía simulada</label><select id="lab-en" class="select">' +
        '<option value="100"' + (labState.energy === 100 ? " selected" : "") + '>100% (Fresco)</option>' +
        '<option value="40"' + (labState.energy === 40 ? " selected" : "") + '>40% (Cansado)</option></select></div>' +
        '</div>' +
        '<div class="timing-panel">' +
        '<div class="timing-label">' + esc(labState.lastMsg) + '</div>' +
        '<div class="timing-track"><div id="lab-green" class="timing-green"></div><div class="timing-center-line"></div><div id="lab-cursor" class="timing-cursor"></div></div>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<button id="lab-shoot" class="btn btn-primary btn-lg" style="flex:1" type="button">Iniciar tiro (Espacio)</button>' +
        '<button id="lab-stop" class="btn btn-success btn-lg" style="flex:1" type="button"' + (awaitingTiming ? '' : ' disabled') + '>¡SOLTAR!</button>' +
        '</div></div></div>');

      html.push('<div class="card"><div class="card-title">Diagnóstico (últimos ' + diag.count + ' / 20 tiros)</div>' +
        '<div class="grid grid-3" style="font-size:13px;text-align:center">' +
        '<div><div class="muted">Verde</div><strong>' + Math.round(diag.greenPct * 100) + '%</strong></div>' +
        '<div><div class="muted">Acierto</div><strong>' + Math.round(diag.makePct * 100) + '%</strong></div>' +
        '<div><div class="muted">Sesgo medio</div><strong>' + (diag.meanOffsetMs > 0 ? "+" : "") + diag.meanOffsetMs + ' ms</strong></div>' +
        '</div>' +
        '<p class="muted mt-8" style="font-size:12px">Pronto: <strong>' + diag.earlyCount + '</strong> · Perfecto: <strong>' + diag.perfectCount + '</strong> · Tarde: <strong>' + diag.lateCount + '</strong> · timingSpeed actual: <strong>' + Number(curSpd).toFixed(2) + 'x</strong>' + (curAssist ? ' · timingAssist ON' : '') + '</p>' +
        '<div class="flex gap-8 flex-wrap mt-8">' +
        '<button id="lab-suggest" class="btn btn-primary btn-sm" type="button"' + (diag.count < 10 ? " disabled" : "") + '>Sugerir calibración</button>' +
        '<button id="lab-clear" class="btn btn-sm" type="button">Limpiar sesión</button>' +
        '<button id="lab-reset" class="btn btn-sm" type="button">Restablecer</button>' +
        '</div>' +
        (labState.suggestion ? '<div class="card mt-8" style="padding:10px;border-color:var(--accent)"><strong>' + esc(labState.suggestion.message) + '</strong>' +
          (labState.suggestion.action !== "keep" && labState.suggestion.action !== "need_more"
            ? '<div class="mt-8"><button id="lab-apply" class="btn btn-success btn-sm" type="button">Aplicar ajuste recomendado</button></div>' : '') + '</div>' : '') +
        '</div></div>');

      root.innerHTML = html.join("");

      document.getElementById("lab-back").addEventListener("click", function () {
        cleanup();
        CD.router.go(CD.state.career ? "hub" : "home");
      });
      document.getElementById("lab-player").addEventListener("change", function (e) { labState.playerId = e.target.value; });
      document.getElementById("lab-zone").addEventListener("change", function (e) { labState.zoneId = e.target.value; });
      document.getElementById("lab-def").addEventListener("change", function (e) { labState.defenseId = e.target.value; });
      document.getElementById("lab-en").addEventListener("change", function (e) { labState.energy = Number(e.target.value) || 100; });

      document.getElementById("lab-shoot").addEventListener("click", function () {
        var pl = getPlayer();
        var zn = getZone();
        var df = getDef();
        var attrVal = (pl.attr && Number(pl.attr[zn.attr])) || 76;
        var enFactor = labState.energy < 60 ? 0.85 : 1.0;
        var width = clamp(0.04, 0.18, (zn.baseW + (attrVal - 75) * 0.0012) * df.mult * enFactor);
        awaitingTiming = true;
        var stopBtn = document.getElementById("lab-stop");
        if (stopBtn) stopBtn.disabled = false;
        CD.match.timing.start({
          greenWidth: width,
          baseSpeed: 1.15,
          greenEl: document.getElementById("lab-green"),
          cursorEl: document.getElementById("lab-cursor"),
          onComplete: function (res) {
            awaitingTiming = false;
            var spd = 1.15 * ((CD.state.settings && CD.state.settings.timingSpeed) || 1.0);
            var cur = (typeof res.cursor === "number") ? res.cursor : (0.5 + (res.error || 0));
            var ms = computeOffsetMs(cur, 0.5, spd);
            var label = res.green ? "perfect" : (cur < 0.5 ? "early" : "late");
            if (label === "early") ms = -Math.abs(ms);
            var made = res.green || CD.rng.chance(0.18 + (res.t || 0) * 0.58 * df.mult);
            labState.shots.push({ cursor: cur, center: 0.5, error: res.error, offsetMs: ms, green: !!res.green, made: made, label: label });
            if (labState.shots.length > MAX_SHOTS) labState.shots.shift();
            labState.lastMsg = (res.green ? "¡VERDE! " : (made ? "Anotado (" : "Fallo (")) + (label === "perfect" ? "Centro" : (label === "early" ? "Pronto" : "Tarde")) + (res.green ? "" : ")");
            if (CD.sfx && CD.sfx.play) CD.sfx.play(res.green ? "green" : (made ? "swish" : "rim"));
            render();
          }
        });
      });
      document.getElementById("lab-stop").addEventListener("click", function () {
        if (awaitingTiming && CD.match.timing) CD.match.timing.release();
      });
      document.getElementById("lab-suggest").addEventListener("click", function () {
        labState.suggestion = suggestCalibration(analyzeShots(labState.shots), CD.state.settings.timingSpeed, CD.state.settings.timingAssist);
        render();
      });
      document.getElementById("lab-clear").addEventListener("click", function () {
        labState.shots = [];
        labState.suggestion = null;
        labState.lastMsg = "Sesión reiniciada.";
        render();
      });
      document.getElementById("lab-reset").addEventListener("click", function () {
        CD.state.settings.timingSpeed = labState.prevSpeed;
        CD.state.settings.timingAssist = labState.prevAssist;
        if (CD.state.activeSlot && CD.save) CD.save.write(CD.state.activeSlot);
        if (CD.ui && CD.ui.toast) CD.ui.toast("Ajustes de timing restablecidos");
        render();
      });
      var applyBtn = document.getElementById("lab-apply");
      if (applyBtn) {
        applyBtn.addEventListener("click", function () {
          if (!labState.suggestion) return;
          CD.state.settings.timingSpeed = labState.suggestion.newSpeed;
          CD.state.settings.timingAssist = !!labState.suggestion.newAssist;
          if (CD.state.activeSlot && CD.save) CD.save.write(CD.state.activeSlot);
          if (CD.ui && CD.ui.toast) CD.ui.toast("Calibración aplicada: " + Number(CD.state.settings.timingSpeed).toFixed(2) + "x");
          labState.suggestion = null;
          render();
        });
      }
    }

    render();
  }

  return {
    MAX_SHOTS: MAX_SHOTS,
    ZONES: ZONES,
    DEFENSES: DEFENSES,
    computeOffsetMs: computeOffsetMs,
    analyzeShots: analyzeShots,
    suggestCalibration: suggestCalibration,
    simulatePracticeShots: simulatePracticeShots,
    mount: mount,
    cleanup: cleanup
  };
})();
