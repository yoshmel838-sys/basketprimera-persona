window.CD = window.CD || {};
CD.match = CD.match || {};

CD.match.minigames = (function () {
  var active = null;
  var rafId = null;
  var timeoutIds = [];
  var listeners = [];

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  function track(el, type, fn) {
    el.addEventListener(type, fn);
    listeners.push(function () { el.removeEventListener(type, fn); });
  }

  function cleanup() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    timeoutIds.forEach(function (id) { clearTimeout(id); });
    timeoutIds = [];
    listeners.forEach(function (fn) { fn(); });
    listeners = [];
    active = null;
  }

  function settle(success, kind, onResult) {
    if (!active) return;
    cleanup();
    if (typeof onResult === "function") onResult({ success: !!success, kind: kind });
  }

  function randomChoice(options) {
    return options[Math.floor(CD.rng.next() * options.length)];
  }

  function antiRepeat(type, recent) {
    recent = recent || [];
    var types = ["vertical_contest", "box_out", "pass_lane_read", "fast_break", "chase_shooter"];
    types = types.filter(function (candidate) {
      return recent[recent.length - 1] !== candidate || recent[recent.length - 2] !== candidate;
    });
    return type && types.indexOf(type) >= 0 ? type : randomChoice(types);
  }

  function start(container, type, options, onResult) {
    cleanup();
    if (!container) return;
    type = antiRepeat(type, options && options.recent);
    active = { type: type };
    container.innerHTML = '<div class="mg-shell" data-minigame="' + esc(type) + '">' +
      '<div class="mg-title">' + esc(minigameLabel(type)) + '</div><div class="mg-body"></div>' +
      '<button type="button" class="btn btn-sm mg-auto">Auto</button></div>';
    var body = container.querySelector(".mg-body");
    var auto = container.querySelector(".mg-auto");
    track(auto, "click", function () { settle(CD.rng.next() < 0.5, type, onResult); });

    if (type === "pass_lane_read") {
      var answer = 1 + Math.floor(CD.rng.next() * 3);
      var hint = 1 + Math.floor(CD.rng.next() * 3);
      for (var lane = 1; lane <= 3; lane++) {
        var laneButton = document.createElement("button");
        laneButton.type = "button";
        laneButton.className = "mg-choice" + (lane === hint ? " mg-hint" : "");
        laneButton.textContent = "Carril " + lane;
        (function (laneId) { track(laneButton, "click", function () { settle(laneId === answer, type, onResult); }); })(lane);
        body.appendChild(laneButton);
      }
    } else if (type === "box_out") {
      body.innerHTML = '<div class="mg-ring"><span>CONTACTO</span></div>';
      var ring = body.querySelector(".mg-ring");
      var pulse = 0;
      function ringTick() {
        pulse = (pulse + 0.04) % 1;
        ring.style.transform = "scale(" + (0.72 + pulse * 0.28) + ")";
        rafId = requestAnimationFrame(ringTick);
      }
      rafId = requestAnimationFrame(ringTick);
      track(ring, "pointerdown", function () {
        settle(pulse > 0.82, type, onResult);
      });
    } else if (type === "fast_break") {
      ["Alley-oop", "Triple esquina", "Atacar aro"].forEach(function (label, idx) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = "mg-choice";
        button.textContent = label;
        track(button, "click", function () { settle(idx === 2, type, onResult); });
        body.appendChild(button);
      });
    } else if (type === "chase_shooter") {
      ["Izquierda", "Derecha"].forEach(function (label, idx) {
        var dirButton = document.createElement("button");
        dirButton.type = "button";
        dirButton.className = "mg-choice";
        dirButton.textContent = label;
        track(dirButton, "click", function () { settle(idx === (CD.rng.next() < 0.5 ? 0 : 1), type, onResult); });
        body.appendChild(dirButton);
      });
    } else {
      body.innerHTML = '<button type="button" class="mg-choice mg-contest">Saltar</button>';
      var contest = body.querySelector(".mg-contest");
      track(contest, "pointerdown", function () { settle(CD.rng.next() < 0.58, type, onResult); });
    }
  }

  function minigameLabel(type) {
    return {
      vertical_contest: "Salto vertical",
      box_out: "Cerrar rebote",
      pass_lane_read: "Leer pase",
      fast_break: "Contraataque",
      chase_shooter: "Pasar bloqueo"
    }[type] || "Minijuego";
  }

  function surprise(type, container, onResult) {
    var labels = {
      double_team: "Doble marca: pasar o forzar",
      loose_ball: "Balón suelto",
      alley_oop: "Corte de alley-oop",
      zone_change: "Rival cambió a zona"
    };
    if (!container) return;
    container.innerHTML = '<div class="mg-shell"><div class="mg-title">' + esc(labels[type] || "Sorpresa") + '</div>' +
      '<button type="button" class="btn mg-auto">Resolver</button></div>';
    var button = container.querySelector(".mg-auto");
    track(button, "click", function () { settle(CD.rng.next() < 0.55, type, onResult); });
  }

  function coachCall(container, onResult) {
    var calls = ["Cierra con asistencia", "Evita el triple", "Busca la pintura", "Defiende sin falta", "Sal rápido"];
    var call = randomChoice(calls);
    if (!container) return;
    container.innerHTML = '<div class="coach-call"><strong>Coach:</strong> ' + esc(call) +
      ' <button type="button" class="btn btn-sm mg-auto">Cumplido</button></div>';
    var button = container.querySelector(".mg-auto");
    track(button, "click", function () { settle(CD.rng.next() > 0.25, "coach_call", onResult); });
  }

  return {
    start: start,
    cleanup: cleanup,
    antiRepeat: antiRepeat,
    surprise: surprise,
    coachCall: coachCall,
    types: ["vertical_contest", "box_out", "pass_lane_read", "fast_break", "chase_shooter"],
    surprises: ["double_team", "loose_ball", "alley_oop", "zone_change"]
  };
})();
