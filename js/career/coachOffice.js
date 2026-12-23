window.CD = window.CD || {};
CD.career = CD.career || {};

// Pack Vestuario: Autoridad del DT (directivas semanales con Aceptar/Negociar/Rechazar),
// Oficina (DT & Directiva), Peticiones (acceptScore), Promesas diferidas y Reclamo Formal (Grievance).
CD.career.coachOffice = (function () {
  var PERSONALITIES = {
    developer: {
      id: "developer", label: "Desarrollador de Jóvenes",
      desc: "Paciente con jugadores jóvenes (≤22) y alto potencial.",
      rejectPenalty: 5, roleBumpMod: 5, minMod: 4
    },
    conservative: {
      id: "conservative", label: "Veterano Conservador",
      desc: "Cuida la jerarquía; le cuesta adelantar novatos o tolerar desobediencia.",
      rejectPenalty: 10, roleBumpMod: -6, minMod: -5
    },
    demanding: {
      id: "demanding", label: "Exigente / Win-Now",
      desc: "Exige defensa, Teammate Grade y disciplina sin excusas.",
      rejectPenalty: 9, roleBumpMod: -3, minMod: -3
    },
    tactical: {
      id: "tactical", label: "Táctico / Sistema",
      desc: "Prioriza pase compartido, encaje y obediencia posicional.",
      rejectPenalty: 7, roleBumpMod: 0, minMod: 0
    },
    pro_star: {
      id: "pro_star", label: "Flexible / Pro-Estrellas",
      desc: "Escucha más a las estrellas consolidadas (statusScore ≥ 85).",
      rejectPenalty: 6, roleBumpMod: 3, minMod: 3
    }
  };

  var TEAM_PERSONALITY = {
    MIA: "demanding", PHI: "conservative", BOS: "tactical", LAL: "pro_star",
    VLD: "developer", MRD: "developer", KST: "demanding", SLV: "tactical",
    NVA: "conservative", CRV: "developer", PCO: "tactical", ARC: "pro_star"
  };

  var ALT_COACH_NAMES = ["R. Domínguez", "V. Serrano", "M. Paredes", "G. Cabrera", "D. Navarro", "A. Molina", "J. Castillo", "K. Harper"];
  var ADJ_POS = { PG: ["SG"], SG: ["PG", "SF"], SF: ["SG", "PF"], PF: ["SF", "C"], C: ["PF"] };
  var ACT_LABELS = { shooting: "Tiro", finishing: "Finalización", defense: "Defensa", playmaking: "Creación", film: "Video", chemistry: "Química", rest: "Descanso", media: "Prensa" };
  var PETITION_BASE = {
    more_minutes: 34, role_bump: 25, rest: 42, gameplan_tweak: 32, team_need: 38,
    club_direction: 48, reinforcement: 30, mediation: 36, trade_request: 22
  };
  var GRIEVANCE_WINDOW_DAYS = 30;
  var GRIEVANCE_COOLDOWN_DAYS = 20;

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function getCareer() { return (CD.state && CD.state.career) ? CD.state.career : null; }
  function getDay() { return (CD.state && CD.state.season && Number.isFinite(Number(CD.state.season.dayIndex))) ? Math.floor(Number(CD.state.season.dayIndex)) : 0; }
  function getRel(k) { return (CD.career && CD.career.relations && CD.career.relations.get) ? CD.career.relations.get(k) : 50; }
  function adjRel(k, delta, reason) {
    if (CD.career && CD.career.relations && CD.career.relations.adjust) {
      return CD.career.relations.adjust(k, delta, reason, { log: Math.abs(delta) >= 3 });
    }
    return { changed: false, value: getRel(k) };
  }
  function logJournal(cat, title, detail, impact) {
    if (CD.career && CD.career.journal && CD.career.journal.add) {
      CD.career.journal.add({ category: cat, title: title, detail: detail, impactSummary: impact || "" });
    }
  }
  function pushFeed(tag, text) {
    var c = getCareer();
    if (c && CD.career && CD.career.tactics && CD.career.tactics.pushLeagueFeed) {
      CD.career.tactics.pushLeagueFeed(c, { date: (CD.state.season && CD.state.season.date) || "", tag: tag, text: text });
    }
  }
  function saveNow() {
    if (CD.state && CD.state.activeSlot && CD.save && CD.save.write) {
      try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    }
  }

  function hashStr(s) {
    var h = 2166136261 >>> 0;
    var str = String(s || "MIA");
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }

  function ensureState() {
    var c = getCareer();
    if (!c) return null;
    if (!c.coachProfiles || typeof c.coachProfiles !== "object") c.coachProfiles = {};
    if (!Array.isArray(c.coachDirectives)) c.coachDirectives = [];
    if (!Number.isFinite(Number(c.disciplineStrikes))) c.disciplineStrikes = 0;
    if (!Array.isArray(c.promises)) c.promises = [];
    if (!Array.isArray(c.grievanceCases)) c.grievanceCases = [];
    if (!c.clubDirection || typeof c.clubDirection !== "object") c.clubDirection = {};
    if (!c.officeState || typeof c.officeState !== "object") {
      c.officeState = {
        lastDirectiveWeek: 0,
        lastPetitionDay: {},
        lastGrievanceDay: -99,
        suspendedGames: 0,
        minutesPenalty: null,
        activeRoleAssignment: null,
        positionOverride: null,
        pendingProveIt: null,
        lowMinutesHighGradeStreak: 0,
        talkedCoachDay: -99,
        activeScouts: [],
        marketLog: [],
        tradeRequest: null,
        history: []
      };
    }
    var os = c.officeState;
    if (!os.lastPetitionDay || typeof os.lastPetitionDay !== "object") os.lastPetitionDay = {};
    if (!Array.isArray(os.activeScouts)) os.activeScouts = [];
    if (!Array.isArray(os.marketLog)) os.marketLog = [];
    if (!Array.isArray(os.history)) os.history = [];
    if (!Number.isFinite(Number(os.suspendedGames))) os.suspendedGames = 0;
    if (!Number.isFinite(Number(os.lastGrievanceDay))) os.lastGrievanceDay = -99;
    if (!Number.isFinite(Number(os.talkedCoachDay))) os.talkedCoachDay = -99;
    if (!Number.isFinite(Number(os.lowMinutesHighGradeStreak))) os.lowMinutesHighGradeStreak = 0;
    return c;
  }

  function pushHistory(text) {
    var c = ensureState();
    if (!c) return;
    c.officeState.history.unshift({ day: getDay(), week: c.week || 1, text: String(text).slice(0, 180) });
    if (c.officeState.history.length > 20) c.officeState.history.length = 20;
  }

  function getCoachProfile(teamId) {
    var c = ensureState();
    var tid = teamId || (c && c.teamId) || "MIA";
    if (c && c.coachProfiles[tid] && c.coachProfiles[tid].personality) return c.coachProfiles[tid];
    var keys = Object.keys(PERSONALITIES);
    var pId = TEAM_PERSONALITY[tid] || keys[hashStr(tid) % keys.length];
    var tac = (CD.career && CD.career.tactics && CD.career.tactics.getTeamCoachingProfile)
      ? CD.career.tactics.getTeamCoachingProfile(tid)
      : { coachName: "Coach " + tid, id: "balanced", name: "Equilibrado" };
    var prof = {
      teamId: tid,
      name: tac.coachName || ("Coach " + tid),
      style: tac.id || "balanced",
      styleName: tac.name || "Equilibrado",
      personality: pId,
      patience: 45 + (hashStr(tid + "_p") % 36),
      jobSecurity: 65
    };
    if (c) c.coachProfiles[tid] = prof;
    return prof;
  }

  function getPersonality(teamId) {
    var prof = getCoachProfile(teamId);
    return PERSONALITIES[prof.personality] || PERSONALITIES.tactical;
  }

  function getClubDirection(teamId) {
    var c = ensureState();
    var tid = teamId || (c && c.teamId) || "MIA";
    var st = CD.state.season && CD.state.season.standings && CD.state.season.standings[tid];
    var gp = st ? (st.w || 0) + (st.l || 0) : 0;
    var winPct = gp >= 6 ? (st.w / gp) : 0.5;
    var dir = winPct >= 0.55 ? "Contender" : (winPct < 0.40 ? "Reconstrucción" : "Competir / Retool");
    var rec = { teamId: tid, mode: dir, winPct: Math.round(winPct * 1000) / 1000, capTier: "Normal" };
    if (CD.market && CD.market.organic) {
      var ctx = CD.market.organic.teamContext(tid, CD.getAllPlayers(), (CD.state.season && CD.state.season.standings) || {});
      rec.payroll = ctx.payroll;
      rec.stars = ctx.stars;
      rec.capTier = ctx.overSecondApron ? "Sobre 2.º Apron" : (ctx.overTax ? "Impuesto de Lujo" : "Bajo Tope");
    }
    if (c) c.clubDirection[tid] = rec;
    return rec;
  }

  function getUserStatusScore() {
    var c = getCareer();
    var p = CD.getMyPlayer && CD.getMyPlayer();
    if (!c || !p) return 65;
    if (CD.career && CD.career.roleSystem && CD.career.roleSystem.calcStatusScore) {
      return CD.career.roleSystem.calcStatusScore(c, p, c.teamId);
    }
    return c.ovr || 70;
  }

  // --- Fórmula exacta acceptScore (0–100) ---
  function calcAcceptScore(args) {
    var a = args || {};
    var base = Number.isFinite(Number(a.base)) ? Number(a.base) : 25;
    var status = Number.isFinite(Number(a.statusScore)) ? Number(a.statusScore) : getUserStatusScore();
    var grade = Number.isFinite(Number(a.recentAvgGrade)) ? Number(a.recentAvgGrade) : ((getCareer() && getCareer().avgGradeScore) || 55);
    var rel = Number.isFinite(Number(a.targetRelation)) ? Number(a.targetRelation) : getRel("coach");
    var modP = Number.isFinite(Number(a.modPersonality)) ? Number(a.modPersonality) : 0;
    var penMom = Number.isFinite(Number(a.penMomento)) ? Number(a.penMomento) : 0;
    var penSpam = Number.isFinite(Number(a.penSpam)) ? Number(a.penSpam) : 0;
    var noise = (a.noise !== undefined) ? Number(a.noise) : (CD.rng ? (CD.rng.next() * 8 - 4) : 0);
    var raw = base + (status - 65) * 0.65 + (grade - 55) * 0.55 + (rel - 50) * 0.45 + modP - penMom - penSpam + noise;
    var score = Math.round(clamp(raw, 0, 100));
    var outcome = score >= 68 ? "accept" : (score >= 45 ? "promise" : "reject");
    return { score: score, raw: Math.round(raw * 100) / 100, outcome: outcome };
  }

  // --- Directivas semanales del DT (1–2 concretas) ---
  function makeId(prefix) {
    return prefix + "_" + getDay() + "_" + Math.floor((CD.rng ? CD.rng.next() : Math.random()) * 10000);
  }

  function generateWeeklyDirectives(weekNum, season, opts) {
    var c = ensureState();
    if (!c) return [];
    var wk = Number(weekNum) || c.week || 1;
    if (!(opts && opts.force) && c.officeState.lastDirectiveWeek === wk) return getActiveDirectives();
    c.officeState.lastDirectiveWeek = wk;

    // Caducar directivas pendientes antiguas
    for (var i = 0; i < c.coachDirectives.length; i++) {
      var old = c.coachDirectives[i];
      if (old.status === "pending" && old.week < wk) old.status = "expired";
    }
    var prof = getCoachProfile(c.teamId);
    var pers = getPersonality(c.teamId);
    var myP = CD.getMyPlayer && CD.getMyPlayer();
    var status = getUserStatusScore();
    var load = c.weeklyLoad || 0;
    var streak = 0;
    var st = season && season.standings && season.standings[c.teamId];
    if (st && Number.isFinite(Number(st.streak))) streak = st.streak;
    var created = [];

    // 1. Descanso obligatorio si sobrecarga alta
    if (load >= 88) {
      created.push({
        id: makeId("dir_rest"), week: wk, type: "mandatoryRest", status: "pending",
        title: "Descanso obligatorio (Carga " + load + "/100)",
        reason: prof.name + " exige bajar carga física antes de lesionarte.",
        payload: { minLoadTarget: 55, activities: ["rest"] }
      });
    } else {
      // Plan semanal (2–3 de 5 AP)
      var planActs = pers.id === "demanding" ? ["defense", "film", "rest"]
        : (pers.id === "tactical" ? ["playmaking", "film"]
          : (pers.id === "developer" ? ["shooting", "finishing"] : ["defense", "shooting"]));
      if (load >= 65 && planActs.indexOf("rest") < 0) planActs.push("rest");
      created.push({
        id: makeId("dir_plan"), week: wk, type: "weeklyPlan", status: "pending",
        title: "Plan semanal: " + planActs.map(function (a) { return ACT_LABELS[a] || a; }).join(" + "),
        reason: prof.name + " (" + pers.label + ") te pide enfocar " + planActs.length + " AP.",
        payload: { activities: planActs, completed: [], bonusAwarded: false }
      });
    }

    // 2. Directiva de rol o cambio de posición (según contexto)
    if (created.length < 2 && (opts && opts.forceType === "positionAssignment" || (myP && (wk % 3 === 0 || streak <= -3)))) {
      var curPos = (myP && myP.pos) || c.pos || "SG";
      var altPos = (myP && myP.bio && myP.bio.secondaryPosition && myP.bio.secondaryPosition !== "Ninguna")
        ? myP.bio.secondaryPosition
        : ((ADJ_POS[curPos] && ADJ_POS[curPos][0]) || "SF");
      created.push({
        id: makeId("dir_pos"), week: wk, type: "positionAssignment", status: "pending",
        title: "Ajuste posicional: jugar como " + altPos + " (3 partidos)",
        reason: streak <= -3 ? "Mala racha del equipo: el DT prueba quintetos distintos." : "Ajuste táctico del cuerpo técnico para los próximos duelos.",
        payload: { fromPos: curPos, targetPos: altPos, gamesLeft: 3 }
      });
    } else if (created.length < 2) {
      var roleOpt = status >= 86
        ? { mode: "closer", label: "Titular y líder de cierre", minDelta: 3 }
        : (status < 65 || streak <= -3
          ? { mode: "bench_unit", label: "Salir desde la banca (2.ª unidad)", minDelta: -4 }
          : (pers.id === "tactical"
            ? { mode: "facilitator", label: "Priorizar pase (≥5 AST) y no forzar", minDelta: 0 }
            : { mode: "off_ball", label: "Jugar sin balón / catch & shoot", minDelta: 0 }));
      created.push({
        id: makeId("dir_role"), week: wk, type: "roleAssignment", status: "pending",
        title: "Rol asignado: " + roleOpt.label,
        reason: prof.name + " define tu rol para el próximo tramo.",
        payload: { mode: roleOpt.mode, label: roleOpt.label, minDelta: roleOpt.minDelta, gamesLeft: 3 }
      });
    }

    for (var j = 0; j < created.length; j++) c.coachDirectives.unshift(created[j]);
    if (c.coachDirectives.length > 24) c.coachDirectives.length = 24;
    return created;
  }

  function getActiveDirectives() {
    var c = ensureState();
    if (!c) return [];
    return c.coachDirectives.filter(function (d) { return d.status === "pending" || d.status === "accepted" || d.status === "negotiated"; });
  }

  function getPendingDirectives() {
    var c = ensureState();
    if (!c) return [];
    return c.coachDirectives.filter(function (d) { return d.status === "pending"; });
  }

  function findDirective(id) {
    var c = ensureState();
    if (!c) return null;
    for (var i = 0; i < c.coachDirectives.length; i++) if (c.coachDirectives[i].id === id) return c.coachDirectives[i];
    return null;
  }

  function applyDirectiveEffect(d, negotiated) {
    var c = ensureState();
    var os = c.officeState;
    if (d.type === "positionAssignment") {
      os.positionOverride = {
        pos: d.payload.targetPos,
        fromPos: d.payload.fromPos,
        split: !!negotiated,
        gamesLeft: negotiated ? 2 : (d.payload.gamesLeft || 3)
      };
    } else if (d.type === "roleAssignment") {
      os.activeRoleAssignment = {
        mode: d.payload.mode,
        label: negotiated ? (d.payload.label + " (parcial)") : d.payload.label,
        minDelta: negotiated ? Math.round((d.payload.minDelta || 0) / 2) : (d.payload.minDelta || 0),
        gamesLeft: d.payload.gamesLeft || 3
      };
    } else if (d.type === "mandatoryRest") {
      os.forcedRestDue = true;
    }
  }

  // --- Respuesta real del jugador: accept | negotiate | reject ---
  function respondDirective(id, action, opts) {
    var c = ensureState();
    var d = findDirective(id);
    if (!c || !d) return { ok: false, error: "Directiva no encontrada." };
    if (d.status !== "pending") return { ok: false, error: "Esta directiva ya fue respondida." };
    var prof = getCoachProfile(c.teamId);
    var pers = getPersonality(c.teamId);
    var status = getUserStatusScore();
    var os = c.officeState;

    if (action === "accept") {
      d.status = "accepted";
      d.respondedDay = getDay();
      var boost = (pers.id === "conservative" || pers.id === "demanding") ? 5 : 4;
      adjRel("coach", boost, "Aceptó directiva del DT: " + d.title);
      adjRel("teammates", 1, "Disciplina de equipo");
      applyDirectiveEffect(d, false);
      d.outcome = "Aceptada (+" + boost + " DT, +1 Compañeros).";
      pushHistory("Aceptaste: " + d.title);
      saveNow();
      return { ok: true, action: "accept", directive: d, coachDelta: boost };
    }

    if (action === "negotiate") {
      var modP = (pers.id === "pro_star" && status >= 85) ? 10 : (pers.id === "conservative" ? -8 : 0);
      var res = calcAcceptScore({
        base: 38, statusScore: status, recentAvgGrade: c.avgGradeScore || 55,
        targetRelation: getRel("coach"), modPersonality: modP,
        noise: (opts && opts.noise !== undefined) ? opts.noise : undefined
      });
      if (res.score >= 55) {
        d.status = "negotiated";
        d.respondedDay = getDay();
        if (d.type === "weeklyPlan" && d.payload.activities && d.payload.activities.length > 2) {
          d.payload.activities = d.payload.activities.slice(0, d.payload.activities.length - 1);
        }
        applyDirectiveEffect(d, true);
        adjRel("coach", 1, "Término medio acordado");
        d.outcome = "Acuerdo intermedio (" + res.score + "/100). Se reduce la exigencia.";
        pushHistory("Negociaste acuerdo: " + d.title);
      } else {
        d.negotiateTried = true;
        d.outcome = prof.name + " rechazó negociar (" + res.score + "/100). Debes Aceptar o Rechazar.";
        pushHistory("DT mantuvo su orden en: " + d.title);
      }
      saveNow();
      return { ok: true, action: "negotiate", agreed: res.score >= 55, score: res.score, directive: d };
    }

    if (action === "reject") {
      d.status = "rejected";
      d.respondedDay = getDay();
      var pen = pers.rejectPenalty || 7;
      if (status < 65) pen += 2;
      if (status >= 88 && pers.id === "pro_star") pen = Math.max(3, pen - 3);
      pen = clamp(pen, 4, 12);
      var minDrop = status < 65 ? -6 : -3;
      adjRel("coach", -pen, "Rechazó directiva del DT: " + d.title);
      adjRel("teammates", -2, "Roce en vestuario por directiva rechazada");
      c.disciplineStrikes = (c.disciplineStrikes || 0) + 1;
      os.minutesPenalty = { delta: minDrop, gamesLeft: 3, directiveId: d.id, reason: "Rechazó: " + d.title };
      os.pendingProveIt = { directiveId: d.id, title: d.title, gamesLeft: 2 };
      d.outcome = "Rechazada (-" + pen + " DT, -2 Comp., " + minDrop + " min por 3 partidos). ¡Rinde ≥A- para frenar el castigo!";

      // Exposición médica si el usuario pidió descanso o tenía carga >= 92 y DT fuerza juego
      if (d.type === "mandatoryRest" && (c.weeklyLoad || 0) >= 92) {
        openGrievanceCase("medical_exposure", "Exposición física tras sobrecarga",
          "Carga semanal en " + c.weeklyLoad + "/100 sin protección médica del cuerpo técnico.", { weeklyLoad: c.weeklyLoad });
      }
      // Sanción injusta si coach < 30 o strikes >= 3 con buen Grade
      if (getRel("coach") < 30 && (c.avgGradeScore || 50) >= 75) {
        var fine = 1500;
        openGrievanceCase("unfair_sanction", "Multa interna desproporcionada ($" + fine + ")",
          prof.name + " impuso multa de $" + fine + " pese a tu rendimiento sólido (" + Math.round(c.avgGradeScore) + " Grade).",
          { fineAmount: fine, avgGrade: c.avgGradeScore });
        c.funds = Math.max(0, (c.funds || 0) - fine);
      }
      if (c.disciplineStrikes >= 2 && CD.career && CD.career.rumors && CD.career.rumors.spawnRumor) {
        CD.career.rumors.spawnRumor({ id: "rm_coach_clash", title: "Choque con el DT", type: "Vestuario", text: "Fuentes del equipo hablan de tensión por directivas rechazadas." });
      }
      logJournal("Decisiones", "Directiva rechazada: " + d.title, d.outcome, "DT -" + pen + " | " + minDrop + " min");
      pushHistory("Rechazaste: " + d.title + " (" + minDrop + " min)");
      saveNow();
      return { ok: true, action: "reject", directive: d, coachDelta: -pen, minutesDelta: minDrop, strikes: c.disciplineStrikes };
    }

    return { ok: false, error: "Acción inválida." };
  }

  // Track de actividades de training.js para el plan semanal asignado
  function onTrainingActivity(activityId) {
    var c = ensureState();
    if (!c) return null;
    for (var i = 0; i < c.coachDirectives.length; i++) {
      var d = c.coachDirectives[i];
      if (d.type !== "weeklyPlan" || (d.status !== "accepted" && d.status !== "negotiated") || d.payload.bonusAwarded) continue;
      if (d.payload.activities.indexOf(activityId) >= 0 && d.payload.completed.indexOf(activityId) < 0) {
        d.payload.completed.push(activityId);
        if (d.payload.completed.length >= d.payload.activities.length) {
          d.payload.bonusAwarded = true;
          d.status = "completed";
          d.outcome = "Plan completado (+5% XP bono, +15 XP IQ, +2 DT).";
          if (c.training && c.training.xp) c.training.xp.iq = (c.training.xp.iq || 0) + 15;
          adjRel("coach", 2, "Completó plan semanal asignado");
          logJournal("Entrenamiento", "Plan del DT completado", d.title + " cumplido al 100%.", "+15 XP bono · +2 DT");
          pushHistory("Plan semanal completado (+15 XP bono)");
          return { completed: true, directive: d };
        }
      }
    }
    return null;
  }

  // --- Promesas diferidas ---
  function addPromise(owner, title, metric, targetVal, gamesTotal, rewardType, rewardPayload) {
    var c = ensureState();
    var p = {
      id: makeId("pr"), owner: owner, title: title, metric: metric,
      targetVal: targetVal, gamesTotal: gamesTotal, gamesPlayed: 0,
      progressSum: 0, rewardType: rewardType || "role", rewardPayload: rewardPayload || {},
      status: "active", createdDay: getDay()
    };
    c.promises.unshift(p);
    if (c.promises.length > 15) c.promises.length = 15;
    return p;
  }

  // --- Causal verificable de Reclamo Formal (Grievance) ---
  function openGrievanceCase(cause, title, detail, evidence) {
    var c = ensureState();
    if (!c) return null;
    for (var i = 0; i < c.grievanceCases.length; i++) {
      var ex = c.grievanceCases[i];
      if (ex.status === "open" && ex.cause === cause) return ex;
    }
    var day = getDay();
    var gc = {
      id: makeId("grv"),
      cause: cause,
      title: title,
      detail: detail,
      createdDay: day,
      expiresDay: day + GRIEVANCE_WINDOW_DAYS,
      evidence: evidence || {},
      fineAmount: (evidence && Number(evidence.fineAmount)) || 0,
      talkedToCoach: (day - c.officeState.talkedCoachDay) <= 7,
      status: "open",
      resolvedOutcome: null
    };
    c.grievanceCases.unshift(gc);
    if (c.grievanceCases.length > 12) c.grievanceCases.length = 12;
    logJournal("Decisiones", "Causal de reclamo abierta: " + title, detail, "Ventana de 30 días en Oficina > Directiva");
    pushHistory("Causal de reclamo: " + title);
    return gc;
  }

  function getOpenGrievanceCases() {
    var c = ensureState();
    if (!c) return [];
    var day = getDay();
    var out = [];
    for (var i = 0; i < c.grievanceCases.length; i++) {
      var gc = c.grievanceCases[i];
      if (gc.status === "open" && day <= gc.expiresDay) out.push(gc);
      else if (gc.status === "open" && day > gc.expiresDay) gc.status = "expired";
    }
    return out;
  }

  function talkToCoach() {
    var c = ensureState();
    if (!c) return { ok: false };
    c.officeState.talkedCoachDay = getDay();
    var list = getOpenGrievanceCases();
    for (var i = 0; i < list.length; i++) list[i].talkedToCoach = true;
    pushHistory("Dialogaste con " + getCoachProfile(c.teamId).name + " sobre tus quejas.");
    saveNow();
    return { ok: true, unlockedCases: list.length };
  }

  function fileGrievance(caseId, opts) {
    var c = ensureState();
    if (!c) return { ok: false, error: "Sin carrera activa." };
    var day = getDay();
    if (day - c.officeState.lastGrievanceDay < GRIEVANCE_COOLDOWN_DAYS && !(opts && opts.ignoreCooldown)) {
      return { ok: false, error: "Debes esperar antes de presentar otro reclamo formal (" + (GRIEVANCE_COOLDOWN_DAYS - (day - c.officeState.lastGrievanceDay)) + " días)." };
    }
    var gc = null;
    for (var i = 0; i < c.grievanceCases.length; i++) if (c.grievanceCases[i].id === caseId) { gc = c.grievanceCases[i]; break; }
    if (!gc) return { ok: false, error: "No existe una causal verificable con ese ID." };
    if (gc.status !== "open") return { ok: false, error: "Este reclamo ya fue resuelto o expiró." };
    if (day > gc.expiresDay) { gc.status = "expired"; return { ok: false, error: "La ventana de 30 días para reclamar ya expiró." }; }
    if (!gc.talkedToCoach && gc.cause !== "medical_exposure") {
      return { ok: false, error: "Primero debes dialogar con el DT antes de escalar a la Directiva." };
    }

    var baseByCause = { broken_promise: 62, medical_exposure: 60, unfair_sanction: 52, hostile_treatment: 48 };
    var agentArch = (c.agent && c.agent.archetypeId) || "local";
    var agentBonus = agentArch === "mega" ? 10 : (agentArch === "boutique" ? 4 : 0);
    var evBonus = (gc.evidence && (gc.evidence.avgGrade >= 75 || gc.evidence.weeklyLoad >= 92 || gc.evidence.fulfilledPromise)) ? 8 : 0;
    var score = Math.round(clamp(
      (baseByCause[gc.cause] || 50) + evBonus + agentBonus
      + (getRel("gm") - 50) * 0.25 + (getRel("agent") - 50) * 0.15 + (getRel("mentor") - 50) * 0.12
      + ((opts && opts.noise !== undefined) ? opts.noise : (CD.rng ? CD.rng.next() * 10 - 5 : 0)),
      0, 100
    ));

    c.officeState.lastGrievanceDay = day;
    var outcome, msg, refunded = 0;
    if (score >= 65) {
      outcome = "favor";
      if (gc.fineAmount > 0) { refunded = gc.fineAmount; c.funds = (c.funds || 0) + refunded; }
      c.officeState.suspendedGames = 0;
      c.officeState.minutesPenalty = null;
      adjRel("coach", -8, "Directiva falló a favor del jugador");
      adjRel("gm", 2, "Reclamo con evidencia sólida");
      msg = "Fallo a tu favor (" + score + "/100): sanción anulada" + (refunded ? ", reembolso $" + refunded : "") + ". DT queda bajo presión.";
      pushFeed("Directiva", c.name + " ganó un reclamo formal ante la Directiva.");
    } else if (score >= 45) {
      outcome = "mediation";
      if (gc.fineAmount > 0) { refunded = Math.round(gc.fineAmount * 0.5); c.funds = (c.funds || 0) + refunded; }
      addPromise("gm", "Reevaluación de rol tras mediación", "grade_avg", 70, 3, "minutes", { delta: 3 });
      msg = "Mediación (" + score + "/100): " + (refunded ? "50% reembolsado ($" + refunded + "), " : "") + "reevaluación en 3 partidos.";
    } else {
      outcome = "dismissed";
      adjRel("coach", -6, "Reclamo desestimado");
      adjRel("gm", -4, "Reclamo sin respaldo suficiente");
      if (CD.career && CD.career.rumors && CD.career.rumors.spawnRumor) {
        CD.career.rumors.spawnRumor({ id: "rm_grv_lost", title: "Señalan al jugador", type: "Polémica", text: "Tras desestimarse su queja formal, crece el ruido de vestuario." });
      }
      msg = "Desestimado (" + score + "/100): la Directiva respalda al DT (-6 DT, -4 GM).";
    }
    gc.status = "resolved";
    gc.resolvedOutcome = outcome;
    gc.resolvedScore = score;
    gc.resolvedMsg = msg;
    logJournal("Decisiones", "Reclamo Formal: " + (outcome === "favor" ? "A tu favor" : (outcome === "mediation" ? "Mediación" : "Desestimado")), msg, "Score " + score + "/100");
    pushHistory("Reclamo resuelto: " + outcome);
    saveNow();
    return { ok: true, outcome: outcome, score: score, refunded: refunded, message: msg, caseItem: gc };
  }

  // --- Canal 1: Peticiones normales (DT o Directiva) ---
  function sendPetition(target, type, payload, opts) {
    var c = ensureState();
    if (!c) return { ok: false, error: "Sin carrera activa." };
    var pKey = target + ":" + type;
    var day = getDay();
    var lastDay = c.officeState.lastPetitionDay[pKey];
    var penSpam = (lastDay !== undefined && (day - lastDay) < 10) ? 12 : 0;
    c.officeState.lastPetitionDay[pKey] = day;

    var pers = getPersonality(c.teamId);
    var status = getUserStatusScore();
    var modP = type === "role_bump" ? pers.roleBumpMod : (type === "more_minutes" ? pers.minMod : 0);
    if (pers.id === "pro_star" && status >= 85) modP += 6;
    if (pers.id === "developer" && ((CD.getMyPlayer && CD.getMyPlayer() && CD.getMyPlayer().age) || 22) <= 22) modP += 4;
    var res = calcAcceptScore({
      base: PETITION_BASE[type] || 30,
      statusScore: status,
      recentAvgGrade: c.avgGradeScore || 55,
      targetRelation: getRel(target === "gm" ? "gm" : "coach"),
      modPersonality: modP,
      penSpam: penSpam,
      noise: (opts && opts.noise !== undefined) ? opts.noise : undefined
    });

    var msg = "";
    var extra = null;
    if (target === "gm" && type === "reinforcement") {
      if (res.outcome === "accept" || res.outcome === "promise") {
        var need = (payload && payload.need) || "any";
        extra = (CD.market && CD.market.organic) ? CD.market.organic.scoutReinforcement(c.teamId, need) : { options: [], blockedByGate: {} };
        c.officeState.activeScouts = extra.options || [];
        msg = extra.options.length
          ? "La Directiva busca opciones reales: " + extra.options.map(function (o) { return o.name + " (" + o.teamId + ", " + o.ovr + ")"; }).join(", ") + "."
          : "La Directiva exploró el mercado, pero no halló vendedores dispuestos o espacio bajo el apron.";
      } else {
        msg = "La Directiva no abrirá búsquedas de mercado ahora (" + res.score + "/100).";
      }
    } else if (target === "gm" && type === "trade_request") {
      if (res.outcome === "accept") {
        c.officeState.tradeRequest = { status: "listed", day: day };
        adjRel("gm", -6, "Petición formal de traspaso");
        msg = "La Directiva acepta escuchar ofertas orgánicas por ti antes del Trade Deadline.";
        pushFeed("Mercado", c.name + " solicitó explorar un traspaso.");
      } else if (res.outcome === "promise") {
        addPromise("gm", "Reevaluar rumbo / traspaso", "wins", 2, 4, "trade_eval", {});
        msg = "Condicional (" + res.score + "/100): reevaluarán la situación tras 4 partidos.";
      } else {
        adjRel("gm", -4, "Traspaso rechazado");
        msg = "Rechazado (" + res.score + "/100): la Directiva cuenta contigo aquí.";
      }
    } else if (res.outcome === "accept") {
      if (type === "more_minutes" || type === "role_bump") {
        c.officeState.minutesPenalty = null;
        c.officeState.activeRoleAssignment = { mode: "elevated", label: "Más protagonismo concedido", minDelta: 4, gamesLeft: 5 };
      } else if (type === "rest") {
        c.officeState.forcedRestDue = true;
      }
      adjRel(target === "gm" ? "gm" : "coach", 2, "Petición escuchada: " + type);
      msg = "Aceptada (" + res.score + "/100). El cuerpo técnico aplica el ajuste.";
    } else if (res.outcome === "promise") {
      var pr = addPromise(target, "Cumplir meta (" + type + ")", "grade_avg", 72, 3, type, {});
      msg = "Promesa (" + res.score + "/100): promedia ≥72 Grade en 3 partidos y conceden tu petición.";
      extra = pr;
    } else {
      if (penSpam > 0) adjRel(target === "gm" ? "gm" : "coach", -3, "Insistencia en petición");
      msg = "Rechazada (" + res.score + "/100)" + (penSpam > 0 ? " (penalización por insistir: -12)." : ".");
    }
    pushHistory("Petición (" + type + "): " + res.outcome.toUpperCase() + " (" + res.score + ")");
    saveNow();
    return { ok: true, outcome: res.outcome, score: res.score, message: msg, extra: extra };
  }

  // --- Hook post-partido: evaluar prove-it, promesas, sanciones injustas y trato hostil ---
  function onPostGame(g) {
    var c = ensureState();
    if (!c || !g || !g.isCareerUserGame || g._isQa || g._officePostDone) return null;
    g._officePostDone = true;
    var os = c.officeState;
    var grade = Number.isFinite(Number(g.gradeScore)) ? Number(g.gradeScore) : 50;
    var notes = [];

    // 1. Seguimiento de directiva rechazada (prove-it)
    if (os.pendingProveIt) {
      os.pendingProveIt.gamesLeft--;
      if (grade >= 86) {
        os.minutesPenalty = null;
        os.pendingProveIt = null;
        adjRel("coach", 3, "Respondió en cancha con Grade ≥A-");
        notes.push("El DT reconoce tu gran partido (Grade " + grade + ") y levanta el castigo de minutos.");
      } else if (grade <= 34) {
        c.disciplineStrikes = (c.disciplineStrikes || 0) + 1;
        os.pendingProveIt = null;
        var fine = c.disciplineStrikes >= 2 ? 2000 : 1000;
        c.funds = Math.max(0, (c.funds || 0) - fine);
        if (os.minutesPenalty) os.minutesPenalty.gamesLeft += 2;
        if (c.disciplineStrikes >= 3) os.suspendedGames = 1;
        notes.push("Mal partido (Grade " + grade + ") tras rechazar al DT: multa $" + fine + (c.disciplineStrikes >= 3 ? " y 1 partido de suspensión" : "") + ".");
      } else if (os.pendingProveIt.gamesLeft <= 0) {
        os.pendingProveIt = null;
      }
    }

    // 2. Reducir contadores de rol / posición / penalización
    if (os.minutesPenalty) {
      os.minutesPenalty.gamesLeft--;
      if (os.minutesPenalty.gamesLeft <= 0) os.minutesPenalty = null;
    }
    if (os.positionOverride) {
      os.positionOverride.gamesLeft--;
      if (os.positionOverride.gamesLeft <= 0) os.positionOverride = null;
    }
    if (os.activeRoleAssignment) {
      os.activeRoleAssignment.gamesLeft--;
      if (os.activeRoleAssignment.gamesLeft <= 0) os.activeRoleAssignment = null;
    }

    // 3. Evaluar promesas activas
    for (var i = 0; i < c.promises.length; i++) {
      var pr = c.promises[i];
      if (pr.status !== "active") continue;
      pr.gamesPlayed++;
      if (pr.metric === "grade_avg") pr.progressSum += grade;
      else if (pr.metric === "wins" && g.winner === "home") pr.progressSum += 1;
      if (pr.gamesPlayed >= pr.gamesTotal) {
        var avg = pr.metric === "grade_avg" ? (pr.progressSum / pr.gamesTotal) : pr.progressSum;
        if (avg >= pr.targetVal) {
          var broken = (getRel(pr.owner === "gm" ? "gm" : "coach") < 38) && CD.rng && CD.rng.chance(0.35);
          if (broken) {
            pr.status = "broken";
            openGrievanceCase("broken_promise", "Promesa incumplida: " + pr.title,
              "Cumpliste la meta (" + Math.round(avg) + " vs " + pr.targetVal + "), pero el club rompió el acuerdo.",
              { fulfilledPromise: true, avgGrade: avg });
            notes.push("¡Promesa incumplida! Se habilitó una causal de Reclamo Formal en Oficina.");
          } else {
            pr.status = "fulfilled";
            adjRel(pr.owner === "gm" ? "gm" : "coach", 5, "Cumplió promesa: " + pr.title);
            if (pr.rewardType === "more_minutes" || pr.rewardType === "role_bump" || pr.rewardType === "minutes") {
              os.minutesPenalty = null;
              os.activeRoleAssignment = { mode: "elevated", label: "Promesa cumplida (+3 min)", minDelta: 3, gamesLeft: 6 };
            }
            notes.push("Promesa cumplida: " + pr.title + " (+5 confianza).");
          }
        } else {
          pr.status = "failed";
          notes.push("No alcanzaste la meta de promesa: " + pr.title + ".");
        }
      }
    }

    // 4. Trato hostil sostenido (coach < 25 con Grade >= 75 durante 5 partidos)
    if (getRel("coach") < 25 && grade >= 75 && os.minutesPenalty) {
      os.lowMinutesHighGradeStreak++;
      if (os.lowMinutesHighGradeStreak >= 5) {
        os.lowMinutesHighGradeStreak = 0;
        openGrievanceCase("hostile_treatment", "Trato hostil y recorte injusto",
          "5 partidos seguidos con Grade ≥75 bajo recorte de minutos y relación hostil con el DT.",
          { avgGrade: grade });
      }
    } else {
      os.lowMinutesHighGradeStreak = 0;
    }

    if (notes.length) {
      pushHistory(notes[0]);
      g._officeNotes = notes;
    }
    return notes;
  }

  function getMatchModifiers() {
    var c = ensureState();
    if (!c) return { posOverride: null, roleLabel: null, minDelta: 0, suspended: false };
    var os = c.officeState;
    return {
      posOverride: os.positionOverride ? os.positionOverride.pos : null,
      roleLabel: os.activeRoleAssignment ? os.activeRoleAssignment.label : null,
      minDelta: (os.minutesPenalty ? os.minutesPenalty.delta : 0) + (os.activeRoleAssignment ? (os.activeRoleAssignment.minDelta || 0) : 0),
      suspended: (os.suspendedGames || 0) > 0
    };
  }

  function consumeSuspensionGame() {
    var c = ensureState();
    if (!c || (c.officeState.suspendedGames || 0) <= 0) return false;
    c.officeState.suspendedGames--;
    pushHistory("Cumpliste 1 partido de suspensión interna.");
    saveNow();
    return true;
  }

  function onWeekAdvanced(weekNumber, season) {
    ensureState();
    generateWeeklyDirectives(weekNumber, season, {});
  }

  function onTeamChanged(oldTeamId, newTeamId) {
    var c = ensureState();
    if (!c) return;
    c.officeState.minutesPenalty = null;
    c.officeState.positionOverride = null;
    c.officeState.activeRoleAssignment = null;
    c.officeState.pendingProveIt = null;
    c.officeState.suspendedGames = 0;
    getCoachProfile(newTeamId);
    pushHistory("Cambio de club: " + oldTeamId + " → " + newTeamId + ".");
  }

  function onOffseason(prevSeason, nextSeason) {
    var c = ensureState();
    if (!c) return;
    var st = prevSeason && prevSeason.standings && prevSeason.standings[c.teamId];
    var gp = st ? (st.w + st.l) : 0;
    var winPct = gp > 0 ? st.w / gp : 0.5;
    var prof = getCoachProfile(c.teamId);
    if (winPct < 0.30 || (winPct < 0.40 && getRel("coach") < 25)) {
      var oldName = prof.name;
      var newName = CD.rng ? CD.rng.pick(ALT_COACH_NAMES) : ALT_COACH_NAMES[0];
      var pKeys = Object.keys(PERSONALITIES);
      prof.name = newName;
      prof.personality = CD.rng ? CD.rng.pick(pKeys) : "developer";
      prof.jobSecurity = 75;
      adjRel("coach", 15, "Nuevo entrenador contratado");
      logJournal("Hitos", "Cambio de DT en " + c.teamId, oldName + " fue reemplazado por " + newName + ".", "");
      pushFeed("Banquillo", c.teamId + " despidió a " + oldName + " y fichó a " + newName + ".");
    } else {
      prof.jobSecurity = clamp(prof.jobSecurity + (winPct >= 0.55 ? 10 : -5), 15, 95);
    }
    c.disciplineStrikes = Math.max(0, (c.disciplineStrikes || 0) - 1);
    c.officeState.lastDirectiveWeek = 0;
    c.coachDirectives = [];
  }

  return {
    PERSONALITIES: PERSONALITIES,
    GRIEVANCE_WINDOW_DAYS: GRIEVANCE_WINDOW_DAYS,
    ensureState: ensureState,
    getCoachProfile: getCoachProfile,
    getPersonality: getPersonality,
    getClubDirection: getClubDirection,
    calcAcceptScore: calcAcceptScore,
    generateWeeklyDirectives: generateWeeklyDirectives,
    getActiveDirectives: getActiveDirectives,
    getPendingDirectives: getPendingDirectives,
    respondDirective: respondDirective,
    onTrainingActivity: onTrainingActivity,
    addPromise: addPromise,
    openGrievanceCase: openGrievanceCase,
    getOpenGrievanceCases: getOpenGrievanceCases,
    talkToCoach: talkToCoach,
    fileGrievance: fileGrievance,
    sendPetition: sendPetition,
    onPostGame: onPostGame,
    getMatchModifiers: getMatchModifiers,
    consumeSuspensionGame: consumeSuspensionGame,
    onWeekAdvanced: onWeekAdvanced,
    onTeamChanged: onTeamChanged,
    onOffseason: onOffseason
  };
})();
