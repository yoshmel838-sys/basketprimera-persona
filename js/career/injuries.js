window.CD = window.CD || {};
CD.career = CD.career || {};

// Fase 4: Sistema de lesiones basado en la fórmula exacta del Prompt Maestro:
// riesgo por partido = 0.004 * (1 + fatigue/50) * (1.5 - durability/100)
CD.career.injuries = (function () {
  var SEVERITIES = [
    {
      id: "mild",
      label: "Leve",
      weight: 0.62,
      minGames: 1,
      maxGames: 4,
      types: ["Esguince leve de tobillo", "Sobrecarga muscular", "Contusión en la rodilla", "Molestia en el hombro"]
    },
    {
      id: "moderate",
      label: "Media",
      weight: 0.28,
      minGames: 5,
      maxGames: 14,
      types: ["Esguince grado II de tobillo", "Distensión en isquiotibiales", "Esguince de muñeca", "Tirón en gemelo"]
    },
    {
      id: "severe",
      label: "Grave",
      weight: 0.10,
      minGames: 15,
      maxGames: 38,
      types: ["Desgarro muscular", "Lesión de menisco", "Fractura por estrés", "Rotura parcial de ligamento"]
    }
  ];

  function calcRisk(fatigue, durability) {
    var f = CD.engine.ratings.clamp(typeof fatigue === "number" ? fatigue : 25, 0, 100);
    var d = CD.engine.ratings.clamp(typeof durability === "number" ? durability : 80, 25, 99);
    return 0.004 * (1 + f / 50) * (1.5 - d / 100);
  }

  function pickSeverity() {
    var r = CD.rng.next();
    var acc = 0;
    for (var i = 0; i < SEVERITIES.length; i++) {
      acc += SEVERITIES[i].weight;
      if (r <= acc) return SEVERITIES[i];
    }
    return SEVERITIES[0];
  }

  function rollForPlayer(player, fatigue, injuriesMap) {
    if (!player || !injuriesMap || injuriesMap[player.id]) return null;
    var dur = (player.attr && player.attr.durability) || 80;
    var risk = calcRisk(fatigue, dur);
    if (!CD.rng.chance(risk)) return null;
    var sev = pickSeverity();
    var gamesOut = CD.rng.int(sev.minGames, sev.maxGames);
    var desc = CD.rng.pick(sev.types) || "Lesión";
    var entry = {
      playerId: player.id,
      name: player.name,
      teamId: player.teamId,
      severity: sev.id,
      severityLabel: sev.label,
      type: desc,
      gamesOut: gamesOut,
      totalGames: gamesOut
    };
    injuriesMap[player.id] = entry;
    return entry;
  }

  function tickTeamRecovery(teamId, injuriesMap) {
    if (!injuriesMap) return [];
    var recovered = [];
    for (var id in injuriesMap) {
      if (!Object.prototype.hasOwnProperty.call(injuriesMap, id)) continue;
      var inj = injuriesMap[id];
      if (inj.teamId !== teamId) continue;
      inj.gamesOut -= 1;
      if (inj.gamesOut <= 0) {
        recovered.push(inj);
        delete injuriesMap[id];
      }
    }
    return recovered;
  }

  function isInjured(playerId, injuriesMap) {
    return !!(injuriesMap && injuriesMap[playerId] && injuriesMap[playerId].gamesOut > 0);
  }

  function listActive(injuriesMap, teamId) {
    var list = [];
    if (!injuriesMap) return list;
    for (var id in injuriesMap) {
      if (!Object.prototype.hasOwnProperty.call(injuriesMap, id)) continue;
      var inj = injuriesMap[id];
      if (!teamId || inj.teamId === teamId) list.push(inj);
    }
    list.sort(function (a, b) { return b.gamesOut - a.gamesOut; });
    return list;
  }

  return {
    SEVERITIES: SEVERITIES,
    calcRisk: calcRisk,
    rollForPlayer: rollForPlayer,
    tickTeamRecovery: tickTeamRecovery,
    isInjured: isInjured,
    listActive: listActive
  };
})();
