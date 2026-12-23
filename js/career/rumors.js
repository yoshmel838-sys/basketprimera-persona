window.CD = window.CD || {};
CD.career = CD.career || {};

// Subfase 5.4: Rumores dinámicos ligados a relaciones, rendimiento y semana del calendario.
CD.career.rumors = (function () {
  var POOL = [
    { id: "r_minutes", type: "Rol", title: "Dudas sobre tus minutos", text: "Periodistas locales especulan que podrías buscar más protagonismo ofensivo si tu rol no crece.", baseHeat: 38 },
    { id: "r_trade_watch", type: "Traspaso", title: "Equipos siguiendo tu evolución", text: "Varios ojeadores han asistido a tus últimos partidos; crecen los rumores antes del Trade Deadline.", baseHeat: 45 },
    { id: "r_locker_talk", type: "Vestuario", title: "Posible roce interno", text: "Una fuente cercana al equipo menciona tensión leve tras el último partido apretado.", baseHeat: 42 },
    { id: "r_extension", type: "Contrato", title: "Interés de renovación", text: "La directiva valoraría abrir conversaciones anticipadas si mantienes este nivel.", baseHeat: 30 },
    { id: "r_media_buzz", type: "Prensa", title: "Debate en televisión", text: "Los analistas discuten si ya eres una estrella real o todavía un proyecto prometedor.", baseHeat: 35 }
  ];

  function getCareer() {
    return (CD.state && CD.state.career) ? CD.state.career : null;
  }

  function ensureState() {
    var c = getCareer();
    if (!c) return null;
    if (!c.rumors || typeof c.rumors !== "object") {
      c.rumors = { active: [], resolved: [] };
    } else {
      if (!Array.isArray(c.rumors.active)) c.rumors.active = [];
      if (!Array.isArray(c.rumors.resolved)) c.rumors.resolved = [];
    }
    return c;
  }

  function logJ(title, detail) {
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({ category: "Rumores", title: title, detail: detail });
    }
  }

  function spawnRumor(template) {
    var c = ensureState();
    if (!c) return null;
    var exists = c.rumors.active.some(function (r) { return r.templateId === template.id; });
    if (exists || c.rumors.active.length >= 4) return null;

    var mediaVal = (CD.career && CD.career.relations) ? CD.career.relations.get("media") : 50;
    var heatMod = mediaVal >= 75 ? 0.80 : (mediaVal <= 24 ? 1.25 : 1.0);
    var heat = Math.max(10, Math.min(100, Math.round(template.baseHeat * heatMod)));

    var entry = {
      id: "rm_" + Date.now() + "_" + Math.floor(CD.rng.next() * 1000),
      templateId: template.id,
      type: template.type,
      title: template.title,
      text: template.text,
      heat: heat,
      week: c.week || 1
    };
    c.rumors.active.unshift(entry);
    logJ("Nuevo rumor: " + entry.title, entry.text + " (Intensidad: " + entry.heat + "/100)");
    return entry;
  }

  function respond(rumorId, action) {
    var c = ensureState();
    if (!c) return { ok: false, error: "Sin carrera." };
    var idx = -1;
    for (var i = 0; i < c.rumors.active.length; i++) {
      if (c.rumors.active[i].id === rumorId) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: "Rumor no encontrado." };
    var rm = c.rumors.active[idx];
    var summary = "";

    if (action === "deny") {
      rm.heat -= 30;
      if (CD.career && CD.career.relations) {
        CD.career.relations.adjust("gm", 4, "Desmentir rumor", { log: false });
        CD.career.relations.adjust("fans", 3, "Desmentir rumor", { log: false });
      }
      summary = "Reafirmas compromiso (-30 intensidad, +4 GM, +3 Afición).";
    } else if (action === "silence") {
      rm.heat -= 15;
      if (CD.career && CD.career.relations) {
        CD.career.relations.adjust("coach", 2, "Silencio profesional", { log: false });
      }
      summary = "Guardas silencio (-15 intensidad, +2 Coach).";
    } else if (action === "fuel") {
      rm.heat += 15;
      var fol = CD.rng.int(120, 260);
      c.followers = (c.followers || 0) + fol;
      if (CD.career && CD.career.relations) {
        CD.career.relations.adjust("gm", -4, "Alimentar rumor", { log: false });
        CD.career.relations.adjust("media", 4, "Alimentar rumor", { log: false });
      }
      summary = "Dejas especular (+15 intensidad, +" + fol + " seguidores, -4 GM).";
    } else {
      return { ok: false, error: "Acción inválida." };
    }

    if (rm.heat <= 15) {
      c.rumors.active.splice(idx, 1);
      c.rumors.resolved.unshift({ title: rm.title, type: rm.type, week: c.week || 1, result: "Disipado" });
      if (c.rumors.resolved.length > 15) c.rumors.resolved.pop();
      summary += " El rumor se ha disipado.";
    } else {
      rm.heat = Math.min(100, rm.heat);
    }

    logJ("Respuesta a rumor: " + rm.title, summary);
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, summary: summary };
  }

  function coolAll(amount) {
    var c = ensureState();
    if (!c) return;
    var amt = Math.max(1, amount || 15);
    var keep = [];
    for (var i = 0; i < c.rumors.active.length; i++) {
      var rm = c.rumors.active[i];
      rm.heat -= amt;
      if (rm.heat <= 10) {
        c.rumors.resolved.unshift({ title: rm.title, type: rm.type, week: c.week || 1, result: "Calmado por agente" });
        if (c.rumors.resolved.length > 15) c.rumors.resolved.pop();
      } else {
        keep.push(rm);
      }
    }
    c.rumors.active = keep;
  }

  function onWeekAdvanced(newWeek) {
    var c = ensureState();
    if (!c) return null;
    var rel = (CD.career && CD.career.relations) ? CD.career.relations.getAll() : {};
    var risk = 0.16;
    if ((rel.coach || 55) <= 35) risk += 0.18;
    if ((rel.gm || 50) <= 35) risk += 0.22;
    if ((rel.teammates || 55) <= 35) risk += 0.15;
    if ((rel.media || 50) <= 24) risk += 0.20;
    if (newWeek >= 14) risk += 0.15; // cerca del Trade Deadline

    if (!CD.rng.chance(Math.min(0.85, risk))) return null;
    var pick;
    if ((rel.gm || 50) <= 35 || newWeek >= 14) pick = POOL[1];
    else if ((rel.teammates || 55) <= 35) pick = POOL[2];
    else if ((rel.coach || 55) <= 35) pick = POOL[0];
    else pick = CD.rng.pick(POOL) || POOL[4];
    return spawnRumor(pick);
  }

  function init() {
    ensureState();
  }

  return {
    init: init,
    ensureState: ensureState,
    POOL: POOL,
    spawnRumor: spawnRumor,
    respond: respond,
    coolAll: coolAll,
    onWeekAdvanced: onWeekAdvanced
  };
})();
