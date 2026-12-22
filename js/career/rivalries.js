window.CD = window.CD || {};
CD.career = CD.career || {};

// Pack 2 (P2.2): Rivalidades cara a cara (Head-to-Head) y Metas/retos dinámicos en partido.
CD.career.rivalries = (function () {
  var MAX_PROFILES = 40;
  var DIFF_MULT = { rookie: 0.8, pro: 1.0, star: 1.25, hof: 1.5 };

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function getCareer() {
    return (CD.state && CD.state.career) ? CD.state.career : null;
  }

  function ensureState() {
    var c = getCareer();
    if (!c) return null;
    if (!c.rivalries || typeof c.rivalries !== "object" || Array.isArray(c.rivalries)) {
      c.rivalries = {};
    }
    return c.rivalries;
  }

  function getBand(heat) {
    var h = Number(heat) || 0;
    if (h >= 75) return { id: "nemesis", label: "Némesis", icon: "🔥", color: "#e5484d", min: 75 };
    if (h >= 50) return { id: "active", label: "Rivalidad activa", icon: "⚔️", color: "#f97316", min: 50 };
    if (h >= 25) return { id: "spark", label: "Pique", icon: "⚡", color: "#f5c518", min: 25 };
    return { id: "none", label: "Sin rivalidad", icon: "•", color: "#98a6bd", min: 0 };
  }

  function getRival(rivalId) {
    var map = ensureState();
    return (map && rivalId && map[rivalId]) ? map[rivalId] : null;
  }

  function findPrimaryRival(oppTeamId, userPos) {
    var roster = CD.getTeamRoster ? CD.getTeamRoster(oppTeamId) : [];
    if (!roster.length) return null;
    var best = null;
    for (var i = 0; i < roster.length; i++) {
      var p = roster[i];
      if (p.pos === userPos && (!best || (p.ovr || 0) > (best.ovr || 0))) {
        best = p;
      }
    }
    if (!best) {
      best = roster[0];
      for (var j = 1; j < roster.length; j++) {
        if ((roster[j].ovr || 0) > (best.ovr || 0)) best = roster[j];
      }
    }
    return best;
  }

  function pruneIfNeeded(map) {
    var keys = Object.keys(map);
    if (keys.length <= MAX_PROFILES) return;
    var entries = keys.map(function (k) { return map[k]; });
    entries.sort(function (a, b) {
      var aLow = (a.heat || 0) < 15 ? 0 : 1;
      var bLow = (b.heat || 0) < 15 ? 0 : 1;
      if (aLow !== bLow) return aLow - bLow;
      if ((a.heat || 0) !== (b.heat || 0)) return (a.heat || 0) - (b.heat || 0);
      if ((a.lastSeason || 0) !== (b.lastSeason || 0)) return (a.lastSeason || 0) - (b.lastSeason || 0);
      return (a.lastGameNumber || 0) - (b.lastGameNumber || 0);
    });
    while (entries.length > MAX_PROFILES) {
      var drop = entries.shift();
      if (drop && drop.rivalId) delete map[drop.rivalId];
    }
  }

  function recordGameOutcome(opts) {
    var c = getCareer();
    var map = ensureState();
    if (!c || !map || !opts || !opts.rival) return null;
    var rv = opts.rival;
    var id = rv.id || rv.rivalId;
    if (!id) return null;

    var seasonNum = (CD.state.season && CD.state.season.number) || 1;
    var gameNum = (c.gamesPlayed || 0) + 1;
    var rec = map[id];
    var prevHeat = rec ? (rec.heat || 0) : 0;

    if (!rec) {
      rec = {
        rivalId: id,
        name: rv.name || id,
        teamId: rv.teamId || "",
        pos: rv.pos || "PG",
        games: 0,
        wins: 0,
        losses: 0,
        heat: 0,
        lastSeason: seasonNum,
        lastGameNumber: gameNum,
        userPtsTotal: 0,
        rivalPtsTotal: 0,
        lastMargin: 0,
        notes: []
      };
      map[id] = rec;
    }

    var teamMargin = Number(opts.teamMargin) || 0;
    var userPts = Number(opts.userPts) || 0;
    var rivalPts = Number(opts.rivalPts) || 0;
    var delta = 0;
    var tags = [];
    if (Math.abs(teamMargin) <= 6) { delta += 10; tags.push("partido cerrado"); }
    if (Math.abs(userPts - rivalPts) >= 8) { delta += 12; tags.push("duelo intenso"); }
    if (opts.isPostseason) { delta += 8; tags.push("Playoffs/Play-In"); }
    if (opts.trashTalk) { delta += 6; tags.push("cruce verbal"); }
    if (delta === 0) { delta = 3; tags.push("partido regular"); }

    var newHeat = clamp(prevHeat + delta, 0, 100);
    rec.name = rv.name || rec.name;
    rec.teamId = rv.teamId || rec.teamId;
    rec.pos = rv.pos || rec.pos;
    rec.games = (rec.games || 0) + 1;
    if (opts.userWon) rec.wins = (rec.wins || 0) + 1;
    else rec.losses = (rec.losses || 0) + 1;
    rec.heat = newHeat;
    rec.lastSeason = seasonNum;
    rec.lastGameNumber = gameNum;
    rec.userPtsTotal = (rec.userPtsTotal || 0) + userPts;
    rec.rivalPtsTotal = (rec.rivalPtsTotal || 0) + rivalPts;
    rec.lastMargin = teamMargin;
    if (!Array.isArray(rec.notes)) rec.notes = [];
    rec.notes.unshift("T" + seasonNum + ": " + (opts.userWon ? "G" : "P") + " (" + userPts + " vs " + rivalPts + " pts)");
    if (rec.notes.length > 5) rec.notes.pop();

    pruneIfNeeded(map);

    // Registrar hito en Diario al subir de tramo (25, 50, 75)
    var prevBand = getBand(prevHeat);
    var nextBand = getBand(newHeat);
    if (nextBand.min > prevBand.min && CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({
        category: "Hitos",
        title: nextBand.label + " vs " + rec.name,
        detail: "Calor de rivalidad subió de " + prevHeat + " a " + newHeat + " (" + tags.join(", ") + ").",
        impactSummary: nextBand.min >= 75 ? "+10% Takeover al anotar/robar/taponar frente a este rival." : "Activa duelos especiales en Momentos clave."
      });
    }

    return { record: rec, prevHeat: prevHeat, newHeat: newHeat, delta: newHeat - prevHeat, band: nextBand, tags: tags };
  }

  function applyOffseasonCooldown(currentSeasonNumber) {
    var map = ensureState();
    if (!map) return 0;
    var yr = Number(currentSeasonNumber) || 2;
    var cooled = 0;
    for (var id in map) {
      if (!Object.prototype.hasOwnProperty.call(map, id)) continue;
      var rec = map[id];
      if (!rec) continue;
      if ((rec.lastSeason || 1) < yr && (rec.heat || 0) > 0) {
        rec.heat = clamp(rec.heat - 4, 0, 100);
        cooled++;
      }
    }
    return cooled;
  }

  function getTopRivals(limit) {
    var map = ensureState();
    if (!map) return [];
    var list = [];
    for (var id in map) {
      if (Object.prototype.hasOwnProperty.call(map, id) && map[id]) {
        list.push(map[id]);
      }
    }
    list.sort(function (a, b) {
      if ((b.heat || 0) !== (a.heat || 0)) return (b.heat || 0) - (a.heat || 0);
      return (b.games || 0) - (a.games || 0);
    });
    return list.slice(0, Math.max(1, limit || 3));
  }

  // --- Metas / Retos dinámicos en partido ---
  function scaleTarget(base12, quarterMinutes) {
    var qm = Math.max(1, Number(quarterMinutes) || 3);
    return Math.max(1, Math.round(base12 * (0.28 + 0.72 * (qm / 12))));
  }

  function getDiffMult(diffId) {
    var d = diffId === "normal" ? "pro" : (diffId || "pro");
    return DIFF_MULT[d] || 1.0;
  }

  function makeReward(diffId, xpGroup, relKey) {
    var mult = getDiffMult(diffId);
    return {
      xp: Math.round(40 * mult),
      xpGroup: xpGroup || "shooting",
      followers: Math.round(120 * mult),
      funds: Math.round(160 * mult),
      relKey: relKey || "fans",
      relDelta: 2,
      liveTakeover: 10
    };
  }

  function generateMatchChallenges(opts) {
    var o = opts || {};
    var qm = Math.max(1, Number(o.quarterMinutes) || 3);
    var diffId = o.difficulty || "pro";
    var rival = o.rival || null;
    var heat = Number(o.rivalryHeat) || 0;
    var pos = o.pos || "PG";
    var isKeyMoments = !!o.isKeyMoments;
    var bigMan = pos === "PF" || pos === "C";

    var pool = [
      { id: "pts", label: "Anotar " + scaleTarget(24, qm) + " PTS", target: scaleTarget(24, qm), base12: 24, reward: makeReward(diffId, "shooting", "fans") },
      { id: "ast", label: "Repartir " + Math.max(2, scaleTarget(7, qm)) + " AST", target: Math.max(2, scaleTarget(7, qm)), base12: 7, reward: makeReward(diffId, "playmaking", "coach") },
      { id: "reb", label: "Capturar " + Math.max(2, scaleTarget(bigMan ? 9 : 6, qm)) + " REB", target: Math.max(2, scaleTarget(bigMan ? 9 : 6, qm)), base12: bigMan ? 9 : 6, reward: makeReward(diffId, "finishing", "coach") },
      { id: "def_play", label: "Lograr " + (qm >= 6 ? 2 : 1) + "+ robo(s) o tapón(es)", target: qm >= 6 ? 2 : 1, base12: 2, reward: makeReward(diffId, "defense", "coach") },
      { id: "fg_eff", label: "≥50% TC (mín. " + (qm <= 4 ? 4 : 8) + " tiros)", target: qm <= 4 ? 4 : 8, minPct: 50, reward: makeReward(diffId, "shooting", "fans") },
      { id: "clean_q4", label: qm >= 12 ? "≤1 pérdida en Q4" : "0 pérdidas en Q4", target: qm >= 12 ? 1 : 0, reward: makeReward(diffId, "playmaking", "coach") },
      { id: "streak", label: (qm <= 5 ? 2 : 3) + " canastas seguidas", target: qm <= 5 ? 2 : 3, reward: makeReward(diffId, "shooting", "fans") },
      { id: "low_fouls", label: "Terminar con ≤3 faltas", target: 3, reward: makeReward(diffId, "defense", "coach") }
    ];
    if (rival && heat >= 25) {
      pool.push({ id: "duel_win", label: "Superar a " + rival.name + " en PTS", target: 1, reward: makeReward(diffId, "shooting", "fans") });
    }
    if (isKeyMoments) {
      pool.push({ id: "win_q4", label: "Ganar el parcial del Q4", target: 1, reward: makeReward(diffId, "defense", "coach") });
    }

    var chosen = [];
    var used = {};
    // Priorizar reto de duelo si hay rivalidad activa (>= 50)
    if (rival && heat >= 50) {
      for (var d = 0; d < pool.length; d++) {
        if (pool[d].id === "duel_win") { chosen.push(pool[d]); used.duel_win = true; break; }
      }
    }
    if (isKeyMoments) {
      for (var w = 0; w < pool.length; w++) {
        if (pool[w].id === "win_q4") { chosen.push(pool[w]); used.win_q4 = true; break; }
      }
    }
    var count = CD.rng && typeof CD.rng.int === "function" ? CD.rng.int(2, 3) : 2;
    var guard = 0;
    while (chosen.length < count && guard < 30) {
      guard++;
      var pick = (CD.rng && CD.rng.pick) ? CD.rng.pick(pool) : pool[guard % pool.length];
      if (!pick || used[pick.id]) continue;
      used[pick.id] = true;
      chosen.push(pick);
    }

    return chosen.map(function (ch) {
      return Object.assign({}, ch, {
        progress: 0,
        text: ch.label,
        completed: false,
        liveTakeoverClaimed: false,
        rewardClaimed: false
      });
    });
  }

  function evaluateChallengeState(g, ch, isFinal) {
    if (!g || !ch) return ch;
    var line = (g.box && g.box[g.userPlayerId]) || { pts: 0, ast: 0, reb: 0, stl: 0, blk: 0, fgm: 0, fga: 0, pf: 0, tov: 0 };
    var rivalLine = (g.primaryRival && g.box && g.box[g.primaryRival.id]) || { pts: 0 };
    var met = false;

    if (ch.id === "pts") {
      ch.progress = line.pts || 0;
      met = ch.progress >= ch.target;
    } else if (ch.id === "ast") {
      ch.progress = line.ast || 0;
      met = ch.progress >= ch.target;
    } else if (ch.id === "reb") {
      ch.progress = line.reb || 0;
      met = ch.progress >= ch.target;
    } else if (ch.id === "def_play") {
      ch.progress = (line.stl || 0) + (line.blk || 0);
      met = ch.progress >= ch.target;
    } else if (ch.id === "fg_eff") {
      ch.progress = line.fga || 0;
      var pct = line.fga > 0 ? (line.fgm / line.fga) * 100 : 0;
      met = (line.fga || 0) >= ch.target && pct >= (ch.minPct || 50);
    } else if (ch.id === "clean_q4") {
      var q4Tov = (g.quarter >= 4 && typeof g.q4StartTov === "number") ? Math.max(0, (line.tov || 0) - g.q4StartTov) : 0;
      ch.progress = q4Tov;
      met = isFinal && g.quarter >= 4 && q4Tov <= ch.target;
    } else if (ch.id === "streak") {
      ch.progress = Math.max(ch.progress || 0, g.userBestStreakMakes || g.userConsecutiveMakes || 0);
      met = ch.progress >= ch.target;
    } else if (ch.id === "low_fouls") {
      ch.progress = line.pf || 0;
      met = isFinal && (line.pf || 0) <= ch.target;
    } else if (ch.id === "duel_win") {
      ch.progress = (line.pts || 0) - (rivalLine.pts || 0);
      met = isFinal && (line.pts || 0) > (rivalLine.pts || 0);
    } else if (ch.id === "win_q4") {
      var diffNow = (g.score.home - g.score.away);
      var diffStart = (g.q4StartScore ? (g.q4StartScore.home - g.q4StartScore.away) : 0);
      ch.progress = diffNow - diffStart;
      met = isFinal && g.quarter >= 4 && ch.progress > 0;
    }

    if (met && !ch.completed) {
      ch.completed = true;
    }
    return ch;
  }

  function evaluateChallenges(g, isFinal) {
    if (!g || !Array.isArray(g.challenges)) return [];
    var newlyCompleted = [];
    for (var i = 0; i < g.challenges.length; i++) {
      var ch = g.challenges[i];
      var wasDone = !!ch.completed;
      evaluateChallengeState(g, ch, !!isFinal);
      if (ch.completed && !wasDone) {
        newlyCompleted.push(ch);
      }
      if (ch.completed && !isFinal && !ch.liveTakeoverClaimed && CD.match && CD.match.core && CD.match.core.addTakeover) {
        ch.liveTakeoverClaimed = true;
        if (!g.takeoverActive.home) {
          CD.match.core.addTakeover("home", (ch.reward && ch.reward.liveTakeover) || 10, false);
        }
      }
    }
    return newlyCompleted;
  }

  function formatChallengeProgress(ch) {
    if (!ch) return "";
    if (ch.completed) return "✓";
    if (ch.id === "fg_eff") return (ch.progress || 0) + "/" + ch.target + " FGA";
    if (ch.id === "low_fouls") return (ch.progress || 0) + "/≤" + ch.target + " PF";
    if (ch.id === "clean_q4") return (ch.progress || 0) + "/≤" + ch.target + " TOV";
    if (ch.id === "duel_win" || ch.id === "win_q4") return (ch.progress >= 0 ? "+" : "") + ch.progress;
    return (ch.progress || 0) + "/" + ch.target;
  }

  function claimChallengeRewards(g) {
    var c = getCareer();
    if (!g || !c || !Array.isArray(g.challenges)) return { claimed: 0, xp: 0, funds: 0, followers: 0, items: [] };
    evaluateChallenges(g, true);

    var totXp = 0, totFunds = 0, totFol = 0, claimed = 0;
    var items = [];
    for (var i = 0; i < g.challenges.length; i++) {
      var ch = g.challenges[i];
      if (!ch.completed || ch.rewardClaimed) continue;
      ch.rewardClaimed = true; // Idempotencia estricta antes de sumar
      var rw = ch.reward || {};
      var xp = Math.max(0, Math.round(rw.xp || 0));
      var funds = Math.max(0, Math.round(rw.funds || 0));
      var fol = Math.max(0, Math.round(rw.followers || 0));
      totXp += xp;
      totFunds += funds;
      totFol += fol;
      claimed++;

      c.funds = (c.funds || 0) + funds;
      c.followers = (c.followers || 0) + fol;
      if (xp > 0 && CD.career && CD.career.training && typeof CD.career.training.ensureTraining === "function") {
        var tr = CD.career.training.ensureTraining();
        var grp = (CD.career.training.GROUPS && CD.career.training.GROUPS[rw.xpGroup || "shooting"]) || null;
        var attrs = grp && Array.isArray(grp.attrs) && grp.attrs.length ? grp.attrs : ["mid"];
        var per = Math.max(1, Math.floor(xp / attrs.length));
        for (var a = 0; a < attrs.length; a++) {
          tr.xp[attrs[a]] = (tr.xp[attrs[a]] || 0) + per;
        }
      }
      if (rw.relKey && rw.relDelta && CD.career && CD.career.relations && typeof CD.career.relations.adjust === "function") {
        CD.career.relations.adjust(rw.relKey, rw.relDelta, "Reto cumplido: " + ch.label, { log: false });
      }
      items.push({ label: ch.label, xp: xp, funds: funds, followers: fol });
    }

    if (claimed > 0 && CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({
        category: "Partidos",
        title: claimed + " reto(s) de partido cumplido(s)",
        detail: "+" + totXp + " XP · +$" + totFunds + " · +" + totFol + " seguidores."
      });
    }
    return { claimed: claimed, xp: totXp, funds: totFunds, followers: totFol, items: items };
  }

  function init() {
    ensureState();
  }

  return {
    MAX_PROFILES: MAX_PROFILES,
    DIFF_MULT: DIFF_MULT,
    init: init,
    ensureState: ensureState,
    getBand: getBand,
    getRival: getRival,
    findPrimaryRival: findPrimaryRival,
    recordGameOutcome: recordGameOutcome,
    applyOffseasonCooldown: applyOffseasonCooldown,
    getTopRivals: getTopRivals,
    scaleTarget: scaleTarget,
    generateMatchChallenges: generateMatchChallenges,
    evaluateChallenges: evaluateChallenges,
    formatChallengeProgress: formatChallengeProgress,
    claimChallengeRewards: claimChallengeRewards
  };
})();
