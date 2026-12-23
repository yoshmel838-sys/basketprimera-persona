window.CD = window.CD || {};
CD.career = CD.career || {};

CD.career.journal = (function () {
  var VALID_CATEGORIES = [
    "Todas",
    "Hitos",
    "Partidos",
    "Decisiones",
    "Relaciones",
    "Entrenamiento",
    "Patrocinios",
    "Agente",
    "Rumores"
  ];
  var FILTER_CATEGORIES = VALID_CATEGORIES.slice(1);

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function escapeHtml(text) {
    if (!text) return "";
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function truncate(text, maxLen) {
    var s = String(text || "");
    if (s.length <= maxLen) return s;
    return s.slice(0, maxLen);
  }

  function getCareer() {
    return CD.state && CD.state.career ? CD.state.career : null;
  }

  function getSeason() {
    return CD.state && CD.state.season ? CD.state.season : null;
  }

  function ensureJournal() {
    var c = getCareer();
    if (!c) return null;
    if (!c.journal || typeof c.journal !== "object") {
      c.journal = { nextSeq: 1, entries: [] };
    } else {
      if (typeof c.journal.nextSeq !== "number" || !Number.isFinite(c.journal.nextSeq) || c.journal.nextSeq < 1) {
        c.journal.nextSeq = 1;
      }
      if (!Array.isArray(c.journal.entries)) {
        c.journal.entries = [];
      }
    }
    return c.journal;
  }

  function getContext() {
    var season = getSeason();
    var career = getCareer();
    return {
      season: season && season.number ? season.number : (career && career.season ? career.season : 1),
      week: career && typeof career.week === "number" ? career.week : 1,
      gameNumber: career && typeof career.gamesPlayed === "number" ? career.gamesPlayed + 1 : 1
    };
  }

  function addWelcomeEntry() {
    var journal = ensureJournal();
    if (!journal) return;
    if (journal.entries.length > 0) return;
    var career = getCareer();
    var team = career ? CD.getTeamById(career.teamId) : null;
    var teamName = team ? (team.city + " " + team.name) : (career ? career.teamId : "Equipo");
    var ovr = career ? career.ovr : 75;
    add({
      category: "Hitos",
      title: "Inicio de carrera",
      detail: "Comienzas tu aventura profesional con " + teamName + " (OVR " + ovr + ").",
      impactSummary: "Tu viaje en la NBA comienza ahora.",
      sourceEventId: "career_start",
      forceLog: false
    });
  }

  function init() {
    ensureJournal();
    addWelcomeEntry();
  }

  function validateCategory(cat) {
    return FILTER_CATEGORIES.indexOf(cat) >= 0 ? cat : "Hitos";
  }

  function add(entry) {
    var journal = ensureJournal();
    if (!journal) return null;

    var cat = validateCategory(entry.category);
    var ctx = getContext();

    var newEntry = {
      id: "j_" + Date.now() + "_" + Math.floor(Math.random() * 10000),
      seq: journal.nextSeq++,
      season: typeof entry.season === "number" ? entry.season : ctx.season,
      week: typeof entry.week === "number" ? entry.week : ctx.week,
      gameNumber: typeof entry.gameNumber === "number" ? entry.gameNumber : ctx.gameNumber,
      category: cat,
      title: truncate(entry.title || "Sin título", 80),
      detail: truncate(entry.detail || "", 300),
      impactSummary: truncate(entry.impactSummary || "", 200),
      pinned: !!entry.pinned,
      sourceEventId: entry.sourceEventId || null,
      note: truncate(entry.note || "", 140)
    };

    journal.entries.push(newEntry);
    prune();

    if (CD.state.activeSlot) {
      try {
        CD.save.write(CD.state.activeSlot);
      } catch (e) {
      }
    }

    return newEntry;
  }

  function list(options) {
    var journal = ensureJournal();
    if (!journal) return [];

    var opts = options || {};
    var cat = opts.category;
    var pinnedOnly = !!opts.pinnedOnly;
    var limit = typeof opts.limit === "number" ? opts.limit : journal.entries.length;

    var filtered = journal.entries.slice().sort(function (a, b) {
      return b.seq - a.seq;
    });

    if (cat && cat !== "Todas") {
      filtered = filtered.filter(function (e) { return e.category === cat; });
    }
    if (pinnedOnly) {
      filtered = filtered.filter(function (e) { return e.pinned; });
    }

    if (limit > 0) {
      filtered = filtered.slice(0, limit);
    }

    return filtered;
  }

  function togglePin(id) {
    var journal = ensureJournal();
    if (!journal) return { ok: false, error: "Diario no disponible" };

    var entry = null;
    for (var i = 0; i < journal.entries.length; i++) {
      if (journal.entries[i].id === id) {
        entry = journal.entries[i];
        break;
      }
    }
    if (!entry) return { ok: false, error: "Entrada no encontrada" };

    var pinnedCount = 0;
    for (var j = 0; j < journal.entries.length; j++) {
      if (journal.entries[j].pinned) pinnedCount++;
    }

    if (!entry.pinned && pinnedCount >= 100) {
      return { ok: false, error: "Límite de 100 entradas fijadas alcanzado", pinnedCount: pinnedCount };
    }

    entry.pinned = !entry.pinned;
    prune();

    if (CD.state.activeSlot) {
      try {
        CD.save.write(CD.state.activeSlot);
      } catch (e) {}
    }

    return { ok: true, pinned: entry.pinned, pinnedCount: pinnedCount + (entry.pinned ? 1 : -1) };
  }

  function setNote(id, text) {
    var journal = ensureJournal();
    if (!journal) return { ok: false, error: "Diario no disponible" };

    var entry = null;
    for (var i = 0; i < journal.entries.length; i++) {
      if (journal.entries[i].id === id) {
        entry = journal.entries[i];
        break;
      }
    }
    if (!entry) return { ok: false, error: "Entrada no encontrada" };

    entry.note = truncate(text, 140);

    if (CD.state.activeSlot) {
      try {
        CD.save.write(CD.state.activeSlot);
      } catch (e) {}
    }

    return { ok: true, note: entry.note };
  }

  function prune() {
    var journal = ensureJournal();
    if (!journal) return;

    var pinned = [];
    var unpinned = [];

    for (var i = 0; i < journal.entries.length; i++) {
      var e = journal.entries[i];
      if (e.pinned) pinned.push(e);
      else unpinned.push(e);
    }

    unpinned.sort(function (a, b) { return a.seq - b.seq; });

    if (unpinned.length > 200) {
      unpinned = unpinned.slice(unpinned.length - 200);
    }

    var combined = pinned.concat(unpinned);
    combined.sort(function (a, b) { return b.seq - a.seq; });
    journal.entries = combined;
  }

  function getCounts() {
    var journal = ensureJournal();
    if (!journal) return { total: 0, pinned: 0, unpinned: 0, byCategory: {} };

    var counts = { total: journal.entries.length, pinned: 0, unpinned: 0, byCategory: {} };
    for (var i = 0; i < FILTER_CATEGORIES.length; i++) {
      counts.byCategory[FILTER_CATEGORIES[i]] = 0;
    }

    for (var j = 0; j < journal.entries.length; j++) {
      var e = journal.entries[j];
      if (e.pinned) counts.pinned++;
      else counts.unpinned++;
      if (counts.byCategory.hasOwnProperty(e.category)) {
        counts.byCategory[e.category]++;
      }
    }
    return counts;
  }

  return {
    init: init,
    add: add,
    list: list,
    togglePin: togglePin,
    setNote: setNote,
    prune: prune,
    getCounts: getCounts,
    VALID_CATEGORIES: VALID_CATEGORIES,
    FILTER_CATEGORIES: FILTER_CATEGORIES,
    escapeHtml: escapeHtml,
    truncate: truncate
  };
})();