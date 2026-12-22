window.CD = window.CD || {};
CD.career = CD.career || {};

// Pack 5 (P5.1 & P5.2): Teammate Grade (F -> A+), Coaching Profile, Gameplan,
// Química de Quintetos (<= 25), Ajustes de Playoffs, Power Rankings y League Feed (<= 25).
CD.career.tactics = (function () {
  var MAX_LINEUPS = 25;
  var MAX_FEED = 25;

  var GRADE_BANDS = [
    { min: 0, max: 19, letter: "F", xpMult: 0.50, coach: -6, teammates: -4, color: "#e5484d" },
    { min: 20, max: 34, letter: "D", xpMult: 0.70, coach: -4, teammates: -2, color: "#f97316" },
    { min: 35, max: 44, letter: "C-", xpMult: 0.85, coach: -1, teammates: 0, color: "#f59e0b" },
    { min: 45, max: 54, letter: "C", xpMult: 1.00, coach: 0, teammates: 0, color: "#cbd5e1" },
    { min: 55, max: 64, letter: "C+", xpMult: 1.10, coach: 1, teammates: 1, color: "#a3e635" },
    { min: 65, max: 72, letter: "B-", xpMult: 1.20, coach: 2, teammates: 2, color: "#4ade80" },
    { min: 73, max: 79, letter: "B", xpMult: 1.30, coach: 3, teammates: 2, color: "#2ec27e" },
    { min: 80, max: 85, letter: "B+", xpMult: 1.40, coach: 4, teammates: 3, color: "#2dd4bf" },
    { min: 86, max: 90, letter: "A-", xpMult: 1.55, coach: 4, teammates: 4, color: "#38bdf8" },
    { min: 91, max: 95, letter: "A", xpMult: 1.70, coach: 6, teammates: 5, color: "#818cf8" },
    { min: 96, max: 100, letter: "A+", xpMult: 1.85, coach: 8, teammates: 6, color: "#f9a01b" }
  ];

  var GRADE_DELTAS = {
    assist: { delta: 7, label: "Asistencia" },
    steal: { delta: 8, label: "Robo" },
    block: { delta: 8, label: "Tapón" },
    andOne: { delta: 6, label: "And-One" },
    offReb: { delta: 5, label: "Rebote ofensivo" },
    madeShot: { delta: 4, label: "Canasta" },
    greenShot: { delta: 2, label: "Release verde" },
    goodDefense: { delta: 4, label: "Buena defensa" },
    goodRead: { delta: 4, label: "Buena lectura" },
    defReb: { delta: 3, label: "Rebote defensivo" },
    madeFt: { delta: 1, label: "Tiro libre anotado" },
    turnover: { delta: -8, label: "Pérdida" },
    shotClock: { delta: -7, label: "Violación 24s" },
    badShot: { delta: -6, label: "Tiro forzado fallado" },
    foul: { delta: -6, label: "Falta evitable" },
    openOpp: { delta: -5, label: "Rival abierto" },
    badChain: { delta: -4, label: "Mala decisión" }
  };

  var COACH_PROFILES = {
    pace_space: { id: "pace_space", name: "Ritmo y Espacio", desc: "Prioriza triples, espaciado y circulación rápida.", pace: "fast", shotFocus: "outside" },
    grit_grind: { id: "grit_grind", name: "Garra Defensiva", desc: "Ritmo pausado, rebote duro y defensa física.", pace: "slow", shotFocus: "inside" },
    showtime: { id: "showtime", name: "Transición Rápida", desc: "Corre la cancha tras cada parada defensiva.", pace: "fast", shotFocus: "balanced" },
    post_play: { id: "post_play", name: "Juego en el Poste", desc: "Construye ventajas interiores y tiros cercanos.", pace: "slow", shotFocus: "inside" },
    switchable: { id: "switchable", name: "Defensa Cambiable", desc: "Versatilidad en perímetro y ayudas constantes.", pace: "balanced", shotFocus: "balanced" },
    balanced: { id: "balanced", name: "Equilibrado", desc: "Sin sesgo extremo; se adapta al rival.", pace: "balanced", shotFocus: "balanced" }
  };

  var TEAM_COACH_MAP = {
    MIA: "grit_grind", PHI: "post_play", BOS: "pace_space", LAL: "showtime",
    VLD: "pace_space", MRD: "grit_grind", KST: "showtime", SLV: "switchable",
    NVA: "balanced", CRV: "post_play", PCO: "pace_space", ARC: "switchable"
  };

  var COACH_NAMES = {
    MIA: "M. Salgado", PHI: "R. Navarro", BOS: "D. Kowalski", LAL: "E. Morales",
    VLD: "J. Herrero", MRD: "C. Delgado", KST: "A. Brooks", SLV: "T. Ibáñez",
    NVA: "L. Benítez", CRV: "P. Ortega", PCO: "S. Vega", ARC: "H. Takeda"
  };

  var DEFAULT_GAMEPLAN = {
    pace: "balanced",
    shotFocus: "balanced",
    reboundMode: "balanced",
    rotationMode: "balanced"
  };

  var SERIES_ADJUSTMENTS = [
    { id: "stop_star", label: "Frenar a su estrella", desc: "+5% contestación al líder anotador rival, -2% al resto.", starContestBonus: 0.05, otherContestBonus: -0.02 },
    { id: "crash_glass", label: "Cerrar el rebote", desc: "+5% rebote defensivo, -3% velocidad en transición.", defRebBonus: 0.05, fastbreakPenalty: 0.03 },
    { id: "push_pace", label: "Acelerar transición", desc: "+4% acierto en contraataque, +4% drenaje de energía.", fastbreakBonus: 0.04, drainPenalty: 0.04 },
    { id: "guard_three", label: "Cuidar la línea de triple", desc: "+4% contestación exterior, -3% protección del aro.", threeContestBonus: 0.04, rimPenalty: 0.03 }
  ];

  function clamp(min, max, val) {
    var n = Number(val);
    if (!Number.isFinite(n)) return min;
    return n < min ? min : (n > max ? max : n);
  }

  // --- 1A. Teammate Grade ---
  function getGradeBand(score) {
    var s = clamp(0, 100, Math.round(score !== undefined ? score : 50));
    var band = GRADE_BANDS[3];
    for (var i = 0; i < GRADE_BANDS.length; i++) {
      if (s >= GRADE_BANDS[i].min && s <= GRADE_BANDS[i].max) {
        band = GRADE_BANDS[i];
        break;
      }
    }
    var span = Math.max(1, band.max - band.min + 1);
    var pct = Math.min(100, Math.round(((s - band.min) / span) * 100));
    return Object.assign({}, band, { score: s, progressPct: pct });
  }

  function initMatchGrade(g) {
    if (!g) return 50;
    g.gradeScore = 50;
    g.gradeEvents = [];
    g.gradeRewardClaimed = false;
    g.lastGradeToast = null;
    return g.gradeScore;
  }

  function applyGradeEvent(g, actionKey, customLabel) {
    if (!g || g._isQa || (g.keyMoments && g.keyMoments.isSimming)) return null;
    var spec = GRADE_DELTAS[actionKey];
    if (!spec) return null;
    var prev = Number.isFinite(g.gradeScore) ? g.gradeScore : 50;
    var next = clamp(0, 100, prev + spec.delta);
    g.gradeScore = next;
    var band = getGradeBand(next);
    var ev = {
      id: Date.now() + "_" + ((g.gradeEvents && g.gradeEvents.length) || 0),
      key: actionKey,
      delta: spec.delta,
      label: customLabel || spec.label,
      score: next,
      letter: band.letter
    };
    if (!Array.isArray(g.gradeEvents)) g.gradeEvents = [];
    g.gradeEvents.push(ev);
    if (g.gradeEvents.length > 40) g.gradeEvents.shift();
    g.lastGradeToast = ev;
    return ev;
  }

  function calcMatchXp(baseXp, gradeScore) {
    var base = Number.isFinite(Number(baseXp)) ? Number(baseXp) : 40;
    var band = getGradeBand(gradeScore);
    return Math.round(base * band.xpMult);
  }

  function claimPostGameGradeRewards(g, career) {
    if (!g || !career || !g.isCareerUserGame || g._isQa) return null;
    if (g.gradeRewardClaimed) return g._gradeRewardSummary || null;
    g.gradeRewardClaimed = true;
    var score = clamp(0, 100, Number.isFinite(g.gradeScore) ? g.gradeScore : 50);
    var band = getGradeBand(score);
    var xp = calcMatchXp(40, score);

    // Sumar XP a entrenamiento (sin duplicar lógica si existe training.js)
    if (career.training && career.training.xp && typeof career.training.xp === "object") {
      var targetAttr = "iq";
      career.training.xp[targetAttr] = (career.training.xp[targetAttr] || 0) + xp;
    }
    if (CD.career && CD.career.relations && typeof CD.career.relations.applyDelta === "function") {
      if (band.coach !== 0) CD.career.relations.applyDelta("coach", band.coach, "Nota partido " + band.letter);
      if (band.teammates !== 0) CD.career.relations.applyDelta("teammates", band.teammates, "Nota partido " + band.letter);
    }
    var games = Number.isFinite(career.gradeGames) ? career.gradeGames : 0;
    var prevAvg = Number.isFinite(career.avgGradeScore) ? career.avgGradeScore : 50;
    career.avgGradeScore = Number((((prevAvg * games) + score) / (games + 1)).toFixed(1));
    career.gradeGames = games + 1;
    career.bestGradeScore = Math.max(Number(career.bestGradeScore) || 0, score);

    var summary = { score: score, letter: band.letter, xp: xp, xpMult: band.xpMult, coachDelta: band.coach, teammatesDelta: band.teammates };
    g._gradeRewardSummary = summary;
    return summary;
  }

  // --- 1B. Coaching Profile & Gameplan ---
  function getTeamCoachingProfile(teamId) {
    var keys = Object.keys(COACH_PROFILES);
    var styleId = TEAM_COACH_MAP[teamId];
    if (!styleId) {
      var sum = 0;
      var s = String(teamId || "MIA");
      for (var i = 0; i < s.length; i++) sum += s.charCodeAt(i);
      styleId = keys[sum % keys.length];
    }
    var prof = COACH_PROFILES[styleId] || COACH_PROFILES.balanced;
    return Object.assign({ coachName: COACH_NAMES[teamId] || ("Coach " + (teamId || "NBA")) }, prof);
  }

  function normalizeGameplan(gp) {
    var src = (gp && typeof gp === "object") ? gp : {};
    return {
      pace: ["slow", "balanced", "fast"].indexOf(src.pace) >= 0 ? src.pace : "balanced",
      shotFocus: ["inside", "balanced", "outside"].indexOf(src.shotFocus) >= 0 ? src.shotFocus : "balanced",
      reboundMode: ["offensive", "balanced", "defensive"].indexOf(src.reboundMode) >= 0 ? src.reboundMode : "balanced",
      rotationMode: ["stars", "balanced", "deep"].indexOf(src.rotationMode) >= 0 ? src.rotationMode : "balanced"
    };
  }

  function getGameplanEffects(gp) {
    var g = normalizeGameplan(gp);
    return {
      paceClockDelta: g.pace === "fast" ? -1.0 : (g.pace === "slow" ? 1.0 : 0),
      insideBias: g.shotFocus === "inside" ? 0.08 : (g.shotFocus === "outside" ? -0.08 : 0),
      outsideBias: g.shotFocus === "outside" ? 0.08 : (g.shotFocus === "inside" ? -0.08 : 0),
      offRebDelta: g.reboundMode === "offensive" ? 0.04 : (g.reboundMode === "defensive" ? -0.02 : 0),
      oppFastbreakDelta: g.reboundMode === "offensive" ? 0.03 : (g.reboundMode === "defensive" ? -0.03 : 0),
      subEnergyThreshold: g.rotationMode === "stars" ? 30 : (g.rotationMode === "deep" ? 45 : 35)
    };
  }

  function canEditGameplan(career) {
    var coach = (career && career.relations && Number.isFinite(Number(career.relations.coach))) ? Number(career.relations.coach) : 55;
    return {
      allowed: true,
      coachTrust: coach >= 65,
      warning: coach < 45 ? "Confianza baja con el entrenador (" + coach + "/100): aplica cambios con cautela." : null
    };
  }

  // --- 1C. Química de Quintetos (máx. 25 entradas, tope absoluto +4%) ---
  function lineupKey(lineup) {
    if (!Array.isArray(lineup) || !lineup.length) return "";
    return lineup.map(function (p) { return typeof p === "string" ? p : (p && p.id ? p.id : ""); })
      .filter(Boolean).sort().join("|");
  }

  function pruneLineupChemistry(map) {
    if (!map || typeof map !== "object") return {};
    var entries = Object.keys(map).map(function (k) {
      var v = map[k];
      return { key: k, poss: (v && Number.isFinite(Number(v.poss))) ? Math.max(0, Math.floor(Number(v.poss))) : Math.max(0, Math.floor(Number(v) || 0)) };
    }).filter(function (e) { return e.key && e.poss > 0; });
    entries.sort(function (a, b) { return b.poss - a.poss; });
    var out = {};
    for (var i = 0; i < Math.min(MAX_LINEUPS, entries.length); i++) {
      out[entries[i].key] = entries[i].poss;
    }
    return out;
  }

  function recordLineupPossession(career, lineup) {
    if (!career) return null;
    var k = lineupKey(lineup);
    if (!k) return null;
    if (!career.lineupChemistry || typeof career.lineupChemistry !== "object") career.lineupChemistry = {};
    career.lineupChemistry[k] = (Number(career.lineupChemistry[k]) || 0) + 1;
    if (Object.keys(career.lineupChemistry).length > MAX_LINEUPS) {
      career.lineupChemistry = pruneLineupChemistry(career.lineupChemistry);
    }
    return career.lineupChemistry[k];
  }

  function evaluateLineupSynergy(lineup, possTogether) {
    var list = Array.isArray(lineup) ? lineup : [];
    var poss = Math.max(0, Number(possTogether) || 0);
    var cohesionBonus = clamp(0, 0.025, (poss / 120) * 0.025);
    var cThree = 0, cLock = 0, cTwin = 0, cSpeed = 0, cCreate = 0;
    for (var i = 0; i < list.length; i++) {
      var a = (list[i] && list[i].attr) || {};
      if ((a.three || 0) >= 78) cThree++;
      if ((a.perimeterD || 0) >= 80 || (a.interiorD || 0) >= 80) cLock++;
      if ((a.interiorD || 0) >= 78 && (a.defReb || 0) >= 78) cTwin++;
      if ((a.speed || 0) >= 80) cSpeed++;
      if ((a.pass || 0) >= 80 && (a.handle || 0) >= 76) cCreate++;
    }
    var tags = [];
    var rawSyn = 0;
    if (cThree >= 3) { tags.push("Espaciado"); rawSyn += 0.010; }
    if (cLock >= 2) { tags.push("Cerrojo"); rawSyn += 0.010; }
    if (cTwin >= 2) { tags.push("Doble Torre"); rawSyn += 0.012; }
    if (cSpeed >= 3) { tags.push("Transición"); rawSyn += 0.010; }
    if (cCreate >= 2) { tags.push("Creadores"); rawSyn += 0.010; }
    var synergyBonus = Math.min(0.015, rawSyn);
    var totalBonus = Math.min(0.04, Number((cohesionBonus + synergyBonus).toFixed(5)));
    var pctStr = (totalBonus * 100).toFixed(1) + "%";
    return {
      key: lineupKey(list),
      possTogether: poss,
      cohesionBonus: Number(cohesionBonus.toFixed(5)),
      synergyBonus: Number(synergyBonus.toFixed(5)),
      totalBonus: totalBonus,
      tags: tags,
      summary: (tags.length ? tags.join(" · ") + " · " : "") + "Cohesión +" + (cohesionBonus * 100).toFixed(2) + "% (Total +" + pctStr + ")"
    };
  }

  function resetLineupChemistryForNewSeason(career) {
    if (!career || !career.lineupChemistry) return {};
    var kept = {};
    var keys = Object.keys(career.lineupChemistry);
    for (var i = 0; i < keys.length; i++) {
      var val = Math.round((Number(career.lineupChemistry[keys[i]]) || 0) * 0.2);
      if (val > 0) kept[keys[i]] = val;
    }
    career.lineupChemistry = pruneLineupChemistry(kept);
    return career.lineupChemistry;
  }

  // --- 2A. Ajustes de Serie (Playoffs) ---
  function getSeriesAdjustmentById(id) {
    for (var i = 0; i < SERIES_ADJUSTMENTS.length; i++) {
      if (SERIES_ADJUSTMENTS[i].id === id) return SERIES_ADJUSTMENTS[i];
    }
    return null;
  }

  function detectPlayoffContext(season, userTeamId) {
    if (!season || season.phase !== "playoffs" || !season.playoffs || !userTeamId) return null;
    var po = season.playoffs;
    var all = [];
    ["East", "West"].forEach(function (cf) {
      if (!po[cf]) return;
      if (Array.isArray(po[cf].r1)) all.push.apply(all, po[cf].r1);
      if (Array.isArray(po[cf].r2)) all.push.apply(all, po[cf].r2);
      if (po[cf].cf) all.push(po[cf].cf);
    });
    if (po.finals) all.push(po.finals);
    for (var i = 0; i < all.length; i++) {
      var s = all[i];
      if (!s || s.winnerId) continue;
      if (s.highId === userTeamId || s.lowId === userTeamId) {
        var gameNum = (s.highWins || 0) + (s.lowWins || 0) + 1;
        var isElim = (s.highWins === 3 || s.lowWins === 3);
        var isGame7 = (s.highWins === 3 && s.lowWins === 3);
        return {
          seriesId: s.id,
          gameNumber: gameNum,
          highId: s.highId,
          lowId: s.lowId,
          highWins: s.highWins || 0,
          lowWins: s.lowWins || 0,
          oppId: s.highId === userTeamId ? s.lowId : s.highId,
          isElimination: isElim,
          isGame7: isGame7,
          isFinals: s === po.finals
        };
      }
    }
    return null;
  }

  // --- 2B. Power Rankings ---
  function calcPowerScore(info) {
    var x = info || {};
    var winPct = Number(x.winPct) || 0;
    var netRating = clamp(-15, 15, Number(x.netRatingPerGame) || 0);
    var streak = clamp(-5, 5, Number(x.streakSigned) || 0);
    var last10 = Number(x.last10WinPct) || 0;
    return Number((winPct * 60 + netRating * 1.6 + streak * 2.2 + last10 * 15).toFixed(1));
  }

  function computePowerRankings(season, prevRankings) {
    if (!season || !season.standings) return [];
    var prevMap = {};
    if (Array.isArray(prevRankings)) {
      for (var i = 0; i < prevRankings.length; i++) prevMap[prevRankings[i].teamId] = prevRankings[i].rank;
    }
    var list = Object.keys(season.standings).map(function (tid) {
      var st = season.standings[tid];
      var gp = st.gp || 0;
      var winPct = gp > 0 ? st.w / gp : 0.5;
      var net = gp > 0 ? (st.ptsFor - st.ptsAgainst) / gp : 0;
      var l10Arr = Array.isArray(st.last10) ? st.last10 : [];
      var l10W = l10Arr.filter(function (ch) { return ch === "W"; }).length;
      var l10Pct = l10Arr.length > 0 ? l10W / l10Arr.length : winPct;
      return {
        teamId: tid,
        score: calcPowerScore({ winPct: winPct, netRatingPerGame: net, streakSigned: st.streak || 0, last10WinPct: l10Pct }),
        w: st.w || 0,
        l: st.l || 0
      };
    });
    list.sort(function (a, b) { return b.score - a.score || b.w - a.w; });
    return list.map(function (it, idx) {
      var rank = idx + 1;
      var prev = prevMap[it.teamId] || rank;
      return {
        teamId: it.teamId,
        rank: rank,
        prevRank: prev,
        delta: prev - rank, // positivo = subió
        score: it.score
      };
    });
  }

  // --- 2C. League Feed (máx. 25 titulares) ---
  function pushLeagueFeed(career, entry) {
    if (!career || !entry || !entry.text) return false;
    if (!Array.isArray(career.leagueFeed)) career.leagueFeed = [];
    career.leagueFeed.unshift({
      date: String(entry.date || (CD.state && CD.state.season && CD.state.season.date) || "").slice(0, 12),
      tag: String(entry.tag || "Liga").slice(0, 18),
      text: String(entry.text).slice(0, 140)
    });
    if (career.leagueFeed.length > MAX_FEED) {
      career.leagueFeed = career.leagueFeed.slice(0, MAX_FEED);
    }
    return true;
  }

  return {
    MAX_LINEUPS: MAX_LINEUPS,
    MAX_FEED: MAX_FEED,
    GRADE_BANDS: GRADE_BANDS,
    GRADE_DELTAS: GRADE_DELTAS,
    COACH_PROFILES: COACH_PROFILES,
    DEFAULT_GAMEPLAN: DEFAULT_GAMEPLAN,
    SERIES_ADJUSTMENTS: SERIES_ADJUSTMENTS,
    getGradeBand: getGradeBand,
    initMatchGrade: initMatchGrade,
    applyGradeEvent: applyGradeEvent,
    calcMatchXp: calcMatchXp,
    claimPostGameGradeRewards: claimPostGameGradeRewards,
    getTeamCoachingProfile: getTeamCoachingProfile,
    normalizeGameplan: normalizeGameplan,
    getGameplanEffects: getGameplanEffects,
    canEditGameplan: canEditGameplan,
    lineupKey: lineupKey,
    pruneLineupChemistry: pruneLineupChemistry,
    recordLineupPossession: recordLineupPossession,
    evaluateLineupSynergy: evaluateLineupSynergy,
    resetLineupChemistryForNewSeason: resetLineupChemistryForNewSeason,
    getSeriesAdjustmentById: getSeriesAdjustmentById,
    detectPlayoffContext: detectPlayoffContext,
    calcPowerScore: calcPowerScore,
    computePowerRankings: computePowerRankings,
    pushLeagueFeed: pushLeagueFeed
  };
})();
