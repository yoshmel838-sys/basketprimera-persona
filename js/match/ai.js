window.CD = window.CD || {};
CD.match = CD.match || {};

CD.match.ai = (function () {
  function getDifficultyConfig(diffOverride) {
    var diffId = diffOverride || (CD.state.settings && CD.state.settings.difficulty) || "pro";
    return CD.data.rules.getDifficultyConfig(diffId);
  }

  // Perfil defensivo principal derivado de los atributos y tendencias reales del jugador
  function getDefenseProfile(player) {
    var profiles = CD.data.rules.defenseProfiles;
    if (!player || !player.attr) return profiles.helper;
    if (player.defProfile && profiles[player.defProfile]) return profiles[player.defProfile];
    var a = player.attr;
    var t = player.tendencies || {};
    // Pack 2 (P2.1): usar foul/gamble personales del usuario cuando la IA lo controla
    if (CD.state && CD.state.career && player.id === CD.state.career.playerId && CD.state.career.simTendencies) {
      t = Object.assign({}, t, CD.state.career.simTendencies);
    }
    if ((a.block || 0) >= 80 || ((a.interiorD || 0) >= 82 && (player.pos === "C" || player.pos === "PF"))) {
      return profiles.rim_protector;
    }
    if ((a.perimeterD || 0) >= 82 && (a.steal || 0) >= 75) {
      return profiles.lockdown;
    }
    if ((t.gamble || 0) >= 34 || (a.steal || 0) >= 78) {
      return profiles.interceptor;
    }
    if ((t.foul || 0) >= 34 || (a.strength || 0) >= 86) {
      return profiles.physical;
    }
    return profiles.helper;
  }

  // Normaliza las 5 tendencias ofensivas (triple, penetración, media, poste, pase) para sumar 100%
  function getNormalizedTendencies(player) {
    if (player && CD.state && CD.state.career && player.id === CD.state.career.playerId && CD.state.career.simTendencies && CD.data && CD.data.rules && CD.data.rules.normalizeSimTendencies) {
      return CD.data.rules.normalizeSimTendencies(CD.state.career.simTendencies);
    }
    var t = (player && player.tendencies) || {};
    var raw = {
      three: Math.max(1, Number(t.three) || 30),
      drive: Math.max(1, Number(t.drive) || 35),
      mid: Math.max(1, Number(t.mid) || 25),
      post: Math.max(1, Number(t.post) || 15),
      pass: Math.max(1, Number(t.pass) || 25)
    };
    var sum = raw.three + raw.drive + raw.mid + raw.post + raw.pass;
    return {
      three: (raw.three / sum) * 100,
      drive: (raw.drive / sum) * 100,
      mid: (raw.mid / sum) * 100,
      post: (raw.post / sum) * 100,
      pass: (raw.pass / sum) * 100
    };
  }

  function aiTiming(attrVal, iqVal, diffOverride) {
    var diff = getDifficultyConfig(diffOverride);
    var diffShift = (diff.defMult - 0.95) * 0.18;
    var base = 0.42 + ((attrVal || 70) - 60) * 0.004 + ((iqVal || 70) - 60) * 0.002 + diffShift;
    var noise = CD.rng.range(-0.22, 0.22);
    var t = CD.engine.ratings.clamp(base + noise, 0.1, 1.0);
    return { t: t, green: t > 0.91 };
  }

  function choosePlay(teamLineup, isOffense, actor) {
    if (isOffense) {
      var p = actor || pickShooter(teamLineup);
      var tend = getNormalizedTendencies(p);
      var roll = CD.rng.next() * 100;
      if (roll < tend.three) return "shot_three";
      roll -= tend.three;
      if (roll < tend.drive) return "drive_rim";
      roll -= tend.drive;
      if (roll < tend.mid) return "shot_mid";
      roll -= tend.mid;
      if (roll < tend.post) return "drive_rim";
      return "shot_mid";
    }
    var diff = getDifficultyConfig();
    return CD.rng.chance(diff.stealTend) ? "def_steal" : "def_contest";
  }

  function pickShooter(lineup) {
    var best = [];
    for (var i = 0; i < lineup.length; i++) {
      var w = Math.max(1, (lineup[i].ovr || 70) - 55);
      for (var k = 0; k < w; k++) best.push(lineup[i]);
    }
    return CD.rng.pick(best) || lineup[0];
  }

  // Memoria anti-spam: ¿se repitió la jugada 3+ veces en las últimas 5 posesiones?
  function countPlayRepeats(recentPlays, playId) {
    var count = 0;
    for (var i = 0; i < recentPlays.length; i++) {
      if (recentPlays[i] === playId) count++;
    }
    return count;
  }

  function pickDefenseReaction(play, recentPlays, ctx) {
    var diff = getDifficultyConfig(ctx && ctx.difficulty);
    var repeats = countPlayRepeats(recentPlays || [], play.id);
    var isRead = repeats >= 3;
    var scheme = "man";

    // Doble marca dinámica en Estrella / Salón de la Fama si racha >= 8 pts o Takeover activo
    var isMainPlay = ["iso", "pnr_attack", "hook_shot", "step_back", "fadeaway", "dunk"].indexOf(play.id) >= 0;
    var hotUser = ctx && ((ctx.userStreakPts || 0) >= 8 || ctx.userTakeoverActive);
    var doubleProb = diff.id === "hof" ? 0.40 : (diff.id === "star" ? 0.25 : 0);
    if (diff.doubleTeamAllowed && hotUser && isMainPlay && CD.rng.chance(doubleProb)) {
      return { scheme: "double", isRead: isRead, isDoubleDynamic: true, repeats: repeats };
    }

    if (isRead && diff.repeatReadBonus > 0) {
      scheme = (play.weakVs && play.weakVs.length) ? CD.rng.pick(play.weakVs) : "double";
      return { scheme: scheme, isRead: true, isDoubleDynamic: false, repeats: repeats };
    }

    var schemes = ["man", "drop", "switch", "zone", "press"];
    if (CD.rng.chance(diff.helpTend * 0.45)) {
      scheme = "zone";
    } else if (play.id === "pnr_attack" && CD.rng.chance(diff.closeoutProb * 0.5)) {
      scheme = "switch";
    } else {
      scheme = CD.rng.pick(schemes);
    }
    return { scheme: scheme, isRead: isRead, isDoubleDynamic: false, repeats: repeats };
  }

  return {
    getDifficultyConfig: getDifficultyConfig,
    getDefenseProfile: getDefenseProfile,
    getNormalizedTendencies: getNormalizedTendencies,
    countPlayRepeats: countPlayRepeats,
    aiTiming: aiTiming,
    choosePlay: choosePlay,
    pickShooter: pickShooter,
    pickDefenseReaction: pickDefenseReaction
  };
})();
