window.CD = window.CD || {};
CD.career = CD.career || {};

// Pack 4 (P4.3): Sala de Trofeos (30 logros únicos) + Libro de Récords (Liga, Franquicia, Personales)
CD.career.achievements = (function () {
  var QUICK_KEY = "court_destiny_quick_achievements";

  var CATALOG = [
    // 1. Anotación y Partido (6)
    { id: "pts_20", cat: "Anotación y Partido", icon: "🏀", title: "Anotador Confiable", desc: "Anota 20+ puntos en un partido." },
    { id: "pts_30", cat: "Anotación y Partido", icon: "🔥", title: "Noche Caliente", desc: "Anota 30+ puntos en un partido." },
    { id: "pts_40", cat: "Anotación y Partido", icon: "💥", title: "Explosión Ofensiva", desc: "Anota 40+ puntos en un partido." },
    { id: "pts_50", cat: "Anotación y Partido", icon: "👑", title: "Medio Centenar", desc: "Anota 50+ puntos en un partido." },
    { id: "double_double", cat: "Anotación y Partido", icon: "✌️", title: "Doble-Doble", desc: "Consigue un doble-doble en partido oficial." },
    { id: "triple_double", cat: "Anotación y Partido", icon: "🌟", title: "Triple-Doble", desc: "Consigue un triple-doble en partido oficial." },

    // 2. Momentos y Defensa (6)
    { id: "buzzer_beater", cat: "Momentos y Defensa", icon: "⏱️", title: "En la Bocina", desc: "Anota un buzzer beater ganador." },
    { id: "def_5_stocks", cat: "Momentos y Defensa", icon: "🛡️", title: "Muralla", desc: "Suma 5+ robos y tapones combinados." },
    { id: "ft_perfect_6", cat: "Momentos y Defensa", icon: "🎯", title: "Hielo en las Venas", desc: "100% en tiros libres (mínimo 6 intentos)." },
    { id: "green_threes_5", cat: "Momentos y Defensa", icon: "💚", title: "Lluvia Verde", desc: "Encesta 5+ triples verdes en un partido." },
    { id: "challenges_sweep_3", cat: "Momentos y Defensa", icon: "✅", title: "Pleno de Retos", desc: "Completa los 3 retos de un mismo partido." },
    { id: "ot_win", cat: "Momentos y Defensa", icon: "⌛", title: "Rey del Tiempo Extra", desc: "Gana un partido en prórroga (OT)." },

    // 3. Carrera y Temporada (6)
    { id: "first_win", cat: "Carrera y Temporada", icon: "🎉", title: "Primera Victoria", desc: "Gana tu primer partido en la carrera." },
    { id: "win_streak_5", cat: "Carrera y Temporada", icon: "📈", title: "En Racha", desc: "Alcanza una racha de 5 victorias." },
    { id: "ovr_80", cat: "Carrera y Temporada", icon: "⭐", title: "Titular Consolidado", desc: "Alcanza 80 OVR." },
    { id: "ovr_90", cat: "Carrera y Temporada", icon: "🌠", title: "Superestrella", desc: "Alcanza 90 OVR." },
    { id: "all_star", cat: "Carrera y Temporada", icon: "🤩", title: "All-Star", desc: "Sé convocado al Juego de las Estrellas." },
    { id: "mvp_or_ring", cat: "Carrera y Temporada", icon: "🏆", title: "Cima de la Liga", desc: "Gana un MVP o un Campeonato." },

    // 4. Entrenamiento, Química y Negocios (6)
    { id: "badge_hof_4", cat: "Entrenamiento y Negocios", icon: "🏅", title: "Insignia HOF", desc: "Sube una insignia a nivel 4 (HOF)." },
    { id: "relations_3_85", cat: "Entrenamiento y Negocios", icon: "🤝", title: "Líder de Vestuario", desc: "Mantén 3 relaciones en 85+ al mismo tiempo." },
    { id: "sponsors_3_active", cat: "Entrenamiento y Negocios", icon: "💼", title: "Imagen Global", desc: "Mantén 3 patrocinios activos simultáneos." },
    { id: "funds_50k", cat: "Entrenamiento y Negocios", icon: "💰", title: "Primer Gran Botín", desc: "Acumula $50,000 ganados en tu carrera." },
    { id: "consequences_5", cat: "Entrenamiento y Negocios", icon: "🔮", title: "Efecto Dominó", desc: "Resuelve 5 consecuencias diferidas." },
    { id: "rumors_3", cat: "Entrenamiento y Negocios", icon: "🗞️", title: "Control de Prensa", desc: "Gestiona o apaga 3 rumores." },

    // 5. Modos Especiales y Rivalidades (6)
    { id: "bt_win_1", cat: "Especiales y Rivalidades", icon: "🧱", title: "Rey del Parque", desc: "Gana 1 partido de Blacktop 3v3." },
    { id: "bt_win_5", cat: "Especiales y Rivalidades", icon: "🔥", title: "Leyenda Callejera", desc: "Gana 5 partidos de Blacktop 3v3." },
    { id: "tp_qualify", cat: "Especiales y Rivalidades", icon: "🎪", title: "Invitado de Lujo", desc: "Clasifica al Concurso de Triples." },
    { id: "tp_champ", cat: "Especiales y Rivalidades", icon: "🏆", title: "Campeón de Triples", desc: "Gana el Concurso de Triples." },
    { id: "tp_score_30", cat: "Especiales y Rivalidades", icon: "💦", title: "Muñeca de Seda", desc: "Anota 30+ pts en una ronda del Concurso." },
    { id: "rivalry_nemesis", cat: "Especiales y Rivalidades", icon: "⚔️", title: "Némesis", desc: "Lleva una rivalidad a calor ≥ 75." }
  ];

  var CATEGORIES = [
    "Anotación y Partido",
    "Momentos y Defensa",
    "Carrera y Temporada",
    "Entrenamiento y Negocios",
    "Especiales y Rivalidades"
  ];

  function createDefaultRecordBook() {
    return {
      league: {
        game: {
          pts: { val: 58, holder: "L. Morales", teamId: "LAL", season: "Histórico" },
          reb: { val: 22, holder: "D. Carter", teamId: "BOS", season: "Histórico" },
          ast: { val: 18, holder: "R. Vidal", teamId: "MIA", season: "Histórico" },
          tpm: { val: 10, holder: "K. Navarro", teamId: "PHI", season: "Histórico" },
          stl: { val: 8, holder: "T. Brooks", teamId: "BOS", season: "Histórico" },
          blk: { val: 8, holder: "M. Okafor", teamId: "LAL", season: "Histórico" },
          tpContest: { val: 36, holder: "S. Delgado", teamId: "MIA", season: "Histórico" }
        },
        season: {
          pts: { val: 2750, holder: "L. Morales", teamId: "LAL", season: "Histórico" },
          reb: { val: 950, holder: "D. Carter", teamId: "BOS", season: "Histórico" },
          ast: { val: 820, holder: "R. Vidal", teamId: "MIA", season: "Histórico" },
          tpm: { val: 320, holder: "K. Navarro", teamId: "PHI", season: "Histórico" }
        },
        career: {
          pts: { val: 26000, holder: "L. Morales", teamId: "LAL", season: "Histórico" },
          reb: { val: 10000, holder: "D. Carter", teamId: "BOS", season: "Histórico" },
          ast: { val: 8000, holder: "R. Vidal", teamId: "MIA", season: "Histórico" },
          tpm: { val: 3000, holder: "K. Navarro", teamId: "PHI", season: "Histórico" },
          rings: { val: 6, holder: "A. Bennett", teamId: "BOS", season: "Histórico" },
          mvps: { val: 5, holder: "L. Morales", teamId: "LAL", season: "Histórico" }
        }
      },
      franchise: {},
      personal: {
        game: { pts: 0, reb: 0, ast: 0, tpm: 0, stl: 0, blk: 0 },
        season: { pts: 0, reb: 0, ast: 0, tpm: 0 },
        career: { pts: 0, reb: 0, ast: 0, tpm: 0, rings: 0, mvps: 0 },
        tpContest: 0
      }
    };
  }

  function ensureState() {
    var c = CD.state.career;
    if (!c) return null;
    if (!c.achievements || typeof c.achievements !== "object") {
      c.achievements = { unlocked: {}, counters: {} };
    }
    if (!c.achievements.unlocked || typeof c.achievements.unlocked !== "object") c.achievements.unlocked = {};
    if (!c.achievements.counters || typeof c.achievements.counters !== "object") c.achievements.counters = {};
    if (!c.recordBook || !c.recordBook.league) {
      c.recordBook = createDefaultRecordBook();
    }
    if (!c.lifetimeStats || typeof c.lifetimeStats !== "object") {
      c.lifetimeStats = { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tpm: 0, rings: 0, mvps: 0 };
    }
    return c;
  }

  function init() {
    ensureState();
  }

  function findById(id) {
    for (var i = 0; i < CATALOG.length; i++) {
      if (CATALOG[i].id === id) return CATALOG[i];
    }
    return null;
  }

  function unlock(id, meta) {
    var c = ensureState();
    var item = findById(id);
    if (!c || !item) return false;
    if (c.achievements.unlocked[id]) return false;

    var m = meta || {};
    var season = CD.state.season;
    c.achievements.unlocked[id] = {
      season: m.season || (season && season.label) || "2026-27",
      week: c.week || 1,
      gameNumber: c.gamesPlayed || 0,
      label: m.label || item.title
    };
    if (CD.ui && typeof CD.ui.toast === "function" && !(m.silent)) {
      CD.ui.toast("¡LOGRO DESBLOQUEADO: " + item.title + "!");
    }
    if (CD.sfx && typeof CD.sfx.play === "function" && !(m.silent)) {
      CD.sfx.play("green");
    }
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function" && !(m.silent)) {
      CD.career.journal.add({
        category: "Hitos",
        title: "Logro: " + item.title,
        detail: item.desc
      });
    }
    return true;
  }

  function getProgress() {
    var c = ensureState();
    var u = (c && c.achievements && c.achievements.unlocked) || {};
    var quick = readQuickProfile();
    var count = 0;
    for (var i = 0; i < CATALOG.length; i++) {
      var id = CATALOG[i].id;
      if (u[id] || (quick.unlocked && quick.unlocked[id])) count++;
    }
    return { unlocked: count, total: CATALOG.length };
  }

  function listAll(categoryFilter) {
    var c = ensureState();
    var u = (c && c.achievements && c.achievements.unlocked) || {};
    var quick = readQuickProfile();
    return CATALOG.filter(function (a) {
      return !categoryFilter || categoryFilter === "Todas" || a.cat === categoryFilter;
    }).map(function (a) {
      var rec = u[a.id] || (quick.unlocked && quick.unlocked[a.id]) || null;
      return Object.assign({}, a, { unlocked: !!rec, record: rec });
    });
  }

  function readQuickProfile() {
    try {
      var raw = localStorage.getItem(QUICK_KEY);
      if (!raw) return { btWins: 0, tpBest: 0, unlocked: {} };
      var p = JSON.parse(raw);
      return (p && typeof p === "object") ? p : { btWins: 0, tpBest: 0, unlocked: {} };
    } catch (e) {
      return { btWins: 0, tpBest: 0, unlocked: {} };
    }
  }

  function writeQuickProfile(data) {
    try { localStorage.setItem(QUICK_KEY, JSON.stringify(data)); } catch (e) {}
  }

  // Solo invocar desde UI interactiva de Blacktop (nunca en simulaciones QA)
  function recordQuickBlacktopWin() {
    var p = readQuickProfile();
    p.btWins = (p.btWins || 0) + 1;
    p.unlocked = p.unlocked || {};
    if (p.btWins >= 1) p.unlocked.bt_win_1 = { season: "Modo Rápido", label: "Blacktop 3v3" };
    if (p.btWins >= 5) p.unlocked.bt_win_5 = { season: "Modo Rápido", label: "Blacktop 3v3 x5" };
    writeQuickProfile(p);
    return p;
  }

  // Solo invocar desde UI interactiva del Concurso de Triples rápido
  function recordQuickThreePoint(won, bestScore) {
    var p = readQuickProfile();
    p.tpBest = Math.max(p.tpBest || 0, Number(bestScore) || 0);
    p.unlocked = p.unlocked || {};
    if (won) p.unlocked.tp_champ = { season: "Modo Rápido", label: "Concurso rápido" };
    if (bestScore >= 30) p.unlocked.tp_score_30 = { season: "Modo Rápido", label: bestScore + " pts" };
    writeQuickProfile(p);
    return p;
  }

  function recordThreePointResult(info) {
    var c = ensureState();
    if (!c || !info || info.mode !== "career") return;
    if (info.qualified) unlock("tp_qualify");
    if (info.won) unlock("tp_champ");
    if ((info.bestScore || 0) >= 30) unlock("tp_score_30");
  }

  function updateRecordBook3PT(score, holderName, mode) {
    if (mode !== "career") return false;
    var c = ensureState();
    if (!c) return false;
    var rb = c.recordBook;
    var broken = false;
    if (score > (rb.personal.tpContest || 0)) {
      rb.personal.tpContest = score;
      broken = true;
    }
    if (score > (rb.league.game.tpContest.val || 0)) {
      rb.league.game.tpContest = { val: score, holder: holderName || c.name, teamId: c.teamId, season: (CD.state.season && CD.state.season.label) || "2026-27" };
      broken = true;
      if (CD.ui && CD.ui.toast) CD.ui.toast("¡RÉCORD DE LIGA! Concurso de Triples: " + score + " pts");
    }
    return broken;
  }

  function checkCareerMilestones() {
    var c = ensureState();
    if (!c) return;
    if ((c.ovr || 0) >= 80) unlock("ovr_80");
    if ((c.ovr || 0) >= 90) unlock("ovr_90");
    if ((c.wins || 0) >= 1) unlock("first_win");
    if ((c.lifetimeFundsEarned || c.funds || 0) >= 50000) unlock("funds_50k");

    var myP = CD.getMyPlayer && CD.getMyPlayer();
    if (myP && Array.isArray(myP.badges) && myP.badges.some(function (b) { return (b.tier || 0) >= 4; })) {
      unlock("badge_hof_4");
    }
    if (c.relations) {
      var highCount = 0;
      ["coach", "teammates", "gm", "fans", "media", "mentor", "agent"].forEach(function (k) {
        if ((c.relations[k] || 0) >= 85) highCount++;
      });
      if (highCount >= 3) unlock("relations_3_85");
    }
    if (c.sponsors && Array.isArray(c.sponsors.active) && c.sponsors.active.length >= 3) {
      unlock("sponsors_3_active");
    }
    if ((c.achievements.counters.consequencesResolved || 0) >= 5) unlock("consequences_5");
    if ((c.achievements.counters.rumorsHandled || 0) >= 3) unlock("rumors_3");
    if (c.rivalries) {
      for (var rid in c.rivalries) {
        if (Object.prototype.hasOwnProperty.call(c.rivalries, rid) && (c.rivalries[rid].heat || 0) >= 75) {
          unlock("rivalry_nemesis");
          break;
        }
      }
    }
  }

  function updateStatRecord(scopeObj, statKey, val, holder, teamId, seasonLbl, announcePrefix) {
    if (!Number.isFinite(val) || val <= 0) return false;
    var cur = scopeObj[statKey];
    var curVal = (cur && typeof cur === "object") ? (cur.val || 0) : (Number(cur) || 0);
    if (val > curVal) {
      if (cur && typeof cur === "object") {
        scopeObj[statKey] = { val: val, holder: holder, teamId: teamId, season: seasonLbl };
      } else {
        scopeObj[statKey] = val;
      }
      if (announcePrefix && CD.ui && CD.ui.toast) {
        CD.ui.toast(announcePrefix + " " + statKey.toUpperCase() + ": " + val);
      }
      return true;
    }
    return false;
  }

  // Actualizar Libro de Récords y Logros SOLO en partidos reales de carrera (nunca QA ni Blacktop)
  function checkPostGame(g, career, season) {
    if (!g || !career || !g.isCareerUserGame || g._isQa || g._isBlacktop) return { broken: [] };
    var c = ensureState();
    if (!c) return { broken: [] };
    var line = g.box && g.box[g.userPlayerId];
    if (!line) return { broken: [] };

    var rb = c.recordBook;
    var tid = c.teamId;
    var sLbl = (season && season.label) || "2026-27";
    var holder = c.name || "Mi Jugador";
    var broken = [];

    if (!rb.franchise[tid]) {
      rb.franchise[tid] = {
        game: { pts: { val: 0, holder: "-", season: "-" }, reb: { val: 0, holder: "-", season: "-" }, ast: { val: 0, holder: "-", season: "-" }, tpm: { val: 0, holder: "-", season: "-" }, stl: { val: 0, holder: "-", season: "-" }, blk: { val: 0, holder: "-", season: "-" } },
        season: { pts: { val: 0, holder: "-", season: "-" }, reb: { val: 0, holder: "-", season: "-" }, ast: { val: 0, holder: "-", season: "-" }, tpm: { val: 0, holder: "-", season: "-" } }
      };
    }

    var statMap = { pts: line.pts || 0, reb: line.reb || 0, ast: line.ast || 0, tpm: line.tpm || 0, stl: line.stl || 0, blk: line.blk || 0 };
    c.lifetimeStats.gp = (c.lifetimeStats.gp || 0) + 1;
    Object.keys(statMap).forEach(function (k) {
      var v = statMap[k];
      c.lifetimeStats[k] = (c.lifetimeStats[k] || 0) + v;
      if (updateStatRecord(rb.league.game, k, v, holder, tid, sLbl, "¡RÉCORD DE LIGA!")) broken.push("league_game_" + k);
      updateStatRecord(rb.franchise[tid].game, k, v, holder, tid, sLbl, null);
      if (updateStatRecord(rb.personal.game, k, v, holder, tid, sLbl, "¡RÉCORD PERSONAL!")) broken.push("personal_game_" + k);
    });

    if (broken.length && CD.career && CD.career.journal && CD.career.journal.add) {
      CD.career.journal.add({
        category: "Hitos",
        title: "¡Nuevo récord registrado!",
        detail: "Partida vs " + g.awayTeam.id + ": " + line.pts + " PTS / " + line.reb + " REB / " + line.ast + " AST."
      });
    }

    // Evaluar logros de partido
    if (statMap.pts >= 20) unlock("pts_20");
    if (statMap.pts >= 30) unlock("pts_30");
    if (statMap.pts >= 40) unlock("pts_40");
    if (statMap.pts >= 50) unlock("pts_50");
    var cats10 = [statMap.pts, statMap.reb, statMap.ast, statMap.stl, statMap.blk].filter(function (n) { return n >= 10; }).length;
    if (cats10 >= 2) unlock("double_double");
    if (cats10 >= 3) unlock("triple_double");
    if (statMap.stl + statMap.blk >= 5) unlock("def_5_stocks");
    if ((line.fta || 0) >= 6 && (line.ftm || 0) === (line.fta || 0)) unlock("ft_perfect_6");
    if (g.quarter > 4 && g.winner === "home") unlock("ot_win");
    if (g.lastBanner && String(g.lastBanner.text || "").toUpperCase().indexOf("BUZZER") >= 0) unlock("buzzer_beater");
    if (Array.isArray(g.challenges) && g.challenges.length >= 3 && g.challenges.every(function (ch) { return ch.completed; })) {
      unlock("challenges_sweep_3");
    }
    var green3Count = (g.greenThreesUser || 0);
    if (green3Count >= 5) unlock("green_threes_5");
    if (season && season.standings && season.standings[tid] && season.standings[tid].streak >= 5) {
      unlock("win_streak_5");
    }
    checkCareerMilestones();
    return { broken: broken };
  }

  function checkSeasonEnd(season, career) {
    if (!season || !career) return;
    var c = ensureState();
    if (!c) return;
    var line = season.playerStats && season.playerStats[c.playerId];
    var rb = c.recordBook;
    var tid = c.teamId;
    var sLbl = season.label || "2026-27";
    var holder = c.name || "Mi Jugador";
    if (line) {
      ["pts", "reb", "ast", "tpm"].forEach(function (k) {
        updateStatRecord(rb.league.season, k, line[k] || 0, holder, tid, sLbl, "¡RÉCORD DE LIGA!");
        updateStatRecord(rb.personal.season, k, line[k] || 0, holder, tid, sLbl, null);
      });
    }
    if (season.champion === tid) {
      c.lifetimeStats.rings = (c.lifetimeStats.rings || 0) + 1;
      unlock("mvp_or_ring", { season: sLbl, label: "Campeón " + sLbl });
    }
    if (season.awards && season.awards.mvp && season.awards.mvp.playerId === c.playerId) {
      c.lifetimeStats.mvps = (c.lifetimeStats.mvps || 0) + 1;
      unlock("mvp_or_ring", { season: sLbl, label: "MVP " + sLbl });
    }
    ["pts", "reb", "ast", "tpm", "rings", "mvps"].forEach(function (k) {
      var val = c.lifetimeStats[k] || 0;
      updateStatRecord(rb.personal.career, k, val, holder, tid, sLbl, null);
      updateStatRecord(rb.league.career, k, val, holder, tid, sLbl, "¡RÉCORD HISTÓRICO!");
    });
    checkCareerMilestones();
  }

  return {
    CATALOG: CATALOG,
    CATEGORIES: CATEGORIES,
    QUICK_KEY: QUICK_KEY,
    createDefaultRecordBook: createDefaultRecordBook,
    init: init,
    unlock: unlock,
    getProgress: getProgress,
    listAll: listAll,
    recordQuickBlacktopWin: recordQuickBlacktopWin,
    recordQuickThreePoint: recordQuickThreePoint,
    recordThreePointResult: recordThreePointResult,
    updateRecordBook3PT: updateRecordBook3PT,
    checkCareerMilestones: checkCareerMilestones,
    checkPostGame: checkPostGame,
    checkSeasonEnd: checkSeasonEnd
  };
})();
