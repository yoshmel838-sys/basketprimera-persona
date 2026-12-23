window.CD = window.CD || {};
CD.career = CD.career || {};

CD.career.relations = (function () {
  var KEYS = ["coach", "teammates", "gm", "fans", "media", "mentor", "agent"];
  var DEFAULTS = {
    coach: 55,
    teammates: 55,
    gm: 50,
    fans: 45,
    media: 50,
    mentor: 70,
    agent: 60
  };
  var BANDS = [
    { min: 0, max: 24, label: "Hostil / En crisis", color: "#e5484d", short: "Crisis" },
    { min: 25, max: 44, label: "Tenso / Desconfianza", color: "#f5a623", short: "Tenso" },
    { min: 45, max: 64, label: "Neutral / Profesional", color: "#f5c518", short: "Neutral" },
    { min: 65, max: 84, label: "Buena sintonía / Respeto", color: "#2ec27e", short: "Buena" },
    { min: 85, max: 100, label: "Élite / Máxima confianza", color: "#f9a01b", short: "Élite" }
  ];

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function round(v) {
    return Math.round(v);
  }

  function getBand(value) {
    var v = clamp(value, 0, 100);
    for (var i = 0; i < BANDS.length; i++) {
      if (v >= BANDS[i].min && v <= BANDS[i].max) return BANDS[i];
    }
    return BANDS[BANDS.length - 1];
  }

  function getCareer() {
    return CD.state && CD.state.career ? CD.state.career : null;
  }

  function ensureRelations() {
    var c = getCareer();
    if (!c) return null;
    if (!c.relations || typeof c.relations !== "object") {
      c.relations = Object.assign({}, DEFAULTS);
    } else {
      for (var k in DEFAULTS) {
        if (Object.prototype.hasOwnProperty.call(DEFAULTS, k)) {
          var v = c.relations[k];
          c.relations[k] = Number.isFinite(v) ? clamp(Math.round(v), 0, 100) : DEFAULTS[k];
        }
      }
    }
    return c.relations;
  }

  function logRelationChange(key, oldVal, newVal, reason) {
    if (!CD.career || !CD.career.journal || typeof CD.career.journal.add !== "function") return;
    var band = getBand(newVal);
    var diff = newVal - oldVal;
    var dir = diff > 0 ? "sube" : "baja";
    CD.career.journal.add({
      category: "Relaciones",
      title: "Relación con " + key.charAt(0).toUpperCase() + key.slice(1) + " " + dir + " a " + newVal,
      detail: "Cambio de " + (diff > 0 ? "+" : "") + diff + " (" + (reason || "sin motivo") + "). Nuevo estado: " + band.label + ".",
      impactSummary: getImpactSummaryForKey(key, newVal),
      sourceEventId: null,
      forceLog: true
    });
  }

  function getImpactSummaryForKey(key, value) {
    var v = clamp(value, 0, 100);
    var band = getBand(v);
    var impacts = {
      coach: v >= 85 ? "+0.05 ajuste ofensivo tras tiempo muerto; prioridad minutos/titularidad" : (v <= 24 ? "Riesgo de pérdida de minutos" : "Neutral"),
      teammates: v >= 80 ? "+0.04 pases encadenados (extra_pass/kick_out); +0.10 ganancia Takeover por asistencia" : (v <= 24 ? "Menor prioridad de pase hacia ti" : "Neutral"),
      gm: v >= 80 ? "Mayor paciencia y mejores renovaciones" : (v <= 24 ? "Riesgo de rumores de traspaso" : "Neutral"),
      fans: v >= 80 ? "+0.15 crecimiento de seguidores" : (v <= 24 ? "Presión extra clutch (-0.02 a -0.03)" : "Neutral"),
      media: v >= 75 ? "-0.20 impacto de rumores negativos" : (v <= 24 ? "+0.25 riesgo titulares polémicos" : "Neutral"),
      mentor: v >= 75 ? "+0.10 recuperación de carga semanal al descansar" : (v <= 24 ? "Penalización leve en presión fuera de cancha" : "Neutral"),
      agent: v >= 75 ? "-1 semana cooldown acciones agente (mín. 1)" : (v <= 24 ? "Riesgo de mala recomendación" : "Neutral")
    };
    return impacts[key] || "Sin efecto especial";
  }

  function init() {
    ensureRelations();
  }

  function getAll() {
    var rel = ensureRelations();
    if (!rel) return Object.assign({}, DEFAULTS);
    return Object.assign({}, rel);
  }

  function get(key) {
    var rel = ensureRelations();
    if (!rel || !DEFAULTS.hasOwnProperty(key)) return DEFAULTS[key] || 50;
    return rel[key];
  }

  function adjust(key, delta, reason, opts) {
    if (delta === 0) return { changed: false, value: get(key) };
    if (!DEFAULTS.hasOwnProperty(key)) return { changed: false, value: DEFAULTS[key] || 50 };

    var rel = ensureRelations();
    if (!rel) return { changed: false, value: DEFAULTS[key] };

    var current = rel[key];
    var actual = Number.isFinite(current) ? current : DEFAULTS[key];
    var changeReal;

    if (delta > 0) {
      changeReal = delta * (1 - actual / 120);
    } else {
      changeReal = delta * (1 - (100 - actual) / 120);
    }

    var nuevo = clamp(round(actual + changeReal), 0, 100);

    if (nuevo === actual) {
      return { changed: false, value: actual };
    }

    rel[key] = nuevo;
    var doLog = !!(opts && opts.forceLog) || (opts && opts.log !== false && Math.abs(nuevo - actual) >= 3);

    if (doLog) {
      logRelationChange(key, actual, nuevo, reason);
    }

    if (CD.state.activeSlot) {
      try {
        CD.save.write(CD.state.activeSlot);
      } catch (e) {
        // ignore write errors here
      }
    }

    return { changed: true, value: nuevo, previous: actual, delta: nuevo - actual };
  }

  function applyNaturalDrift(weekNumber) {
    var rel = ensureRelations();
    if (!rel) return;

    var driftTargets = ["media", "fans", "mentor"];
    var lastDriftWeek = rel._lastDriftWeek || 0;

    if (weekNumber - lastDriftWeek < 3) return;

    for (var i = 0; i < driftTargets.length; i++) {
      var k = driftTargets[i];
      var current = rel[k];
      var target = 50;
      var delta = 0;

      if (current > target) {
        delta = -1;
      } else if (current < target) {
        delta = 1;
      }

      if (delta !== 0) {
        var res = adjust(k, delta, "Deriva natural", { forceLog: false, log: false });
        if (res.changed) {
          rel[k] = res.value;
        }
      }
    }

    rel._lastDriftWeek = weekNumber;
  }

  function getImpactSummary() {
    var rel = getAll();
    var summary = {};
    for (var k in rel) {
      if (Object.prototype.hasOwnProperty.call(rel, k) && DEFAULTS.hasOwnProperty(k)) {
        summary[k] = {
          value: rel[k],
          band: getBand(rel[k]),
          impact: getImpactSummaryForKey(k, rel[k])
        };
      }
    }
    return summary;
  }

  return {
    init: init,
    getAll: getAll,
    get: get,
    getBand: getBand,
    adjust: adjust,
    applyNaturalDrift: applyNaturalDrift,
    getImpactSummary: getImpactSummary,
    getImpactSummaryForKey: getImpactSummaryForKey,
    KEYS: KEYS,
    DEFAULTS: DEFAULTS,
    BANDS: BANDS
  };
})();