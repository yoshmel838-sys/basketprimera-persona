window.CD = window.CD || {};
CD.career = CD.career || {};

// Pack 10: Sistema de Rol Dinámico y Gestión de Oportunidades en Cancha
CD.career.roleSystem = (function () {
  var ROLES = [
    { id: "rookie", label: "Novato / Proyecto de Banca", minScore: 0, maxScore: 61.99, targetMin: 9, usage: 0.12, desc: "Pocos minutos y balones contados. ¡Aprovecha cada toque!" },
    { id: "energy", label: "Suplente de Energía", minScore: 62, maxScore: 69.99, targetMin: 16, usage: 0.16, desc: "Minutos de impacto desde el banquillo y segunda unidad." },
    { id: "sixth", label: "Sexto Hombre / Rotación", minScore: 70, maxScore: 77.99, targetMin: 23, usage: 0.20, desc: "Líder de la rotación secundaria con alta participación." },
    { id: "starter", label: "Titular de Rol", minScore: 78, maxScore: 85.99, targetMin: 29, usage: 0.19, desc: "Titular estable que ejecuta el sistema táctico del equipo." },
    { id: "co_star", label: "Segunda Opción / Co-Estrella", minScore: 86, maxScore: 93.99, targetMin: 33, usage: 0.25, desc: "Protagonismo ofensivo y cierre de partidos junto a la estrella." },
    { id: "franchise", label: "Estrella / Jugador Franquicia", minScore: 94, maxScore: 999, targetMin: 36, usage: 0.32, desc: "Líder indiscutible. Balón en posesiones clave y cierres de Q4/OT." }
  ];

  function getBestOtherAtPosOvr(teamId, userPos, userId) {
    var roster = (typeof CD.getTeamRoster === "function") ? (CD.getTeamRoster(teamId) || []) : [];
    var best = 65;
    for (var i = 0; i < roster.length; i++) {
      var p = roster[i];
      if (p.id === userId) continue;
      if (p.pos === userPos && (p.ovr || 70) > best) {
        best = p.ovr || 70;
      }
    }
    return best;
  }

  function getTeamTop5AvgOvr(teamId, userId) {
    var roster = (typeof CD.getTeamRoster === "function") ? (CD.getTeamRoster(teamId) || []).slice() : [];
    var filtered = roster.filter(function (p) { return p.id !== userId; });
    filtered.sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
    if (!filtered.length) return 72;
    var topCount = Math.min(5, filtered.length);
    var sum = 0;
    for (var i = 0; i < topCount; i++) {
      sum += (filtered[i].ovr || 70);
    }
    return Math.round(sum / topCount);
  }

  function calcStatusScore(career, player, teamId) {
    if (!career || !player) return 70;
    var ovr = player.ovr || career.ovr || 72;
    var yearsPro = career.yearsPro || 0;
    var coach = (career.relations && career.relations.coach !== undefined) ? career.relations.coach : 50;
    var avgGrade = career.avgGradeScore !== undefined ? career.avgGradeScore : 50;

    var expBonus = Math.min(8, yearsPro * 1.5);
    var coachBonus = (coach - 50) * 0.18;
    var formBonus = Math.max(-4, Math.min(5, (avgGrade - 50) * 0.12));

    var top5Avg = getTeamTop5AvgOvr(teamId || career.teamId || "MIA", player.id);
    var bestPosOvr = getBestOtherAtPosOvr(teamId || career.teamId || "MIA", player.pos || "PG", player.id);

    var teamPenalty = Math.max(0, (top5Avg - ovr) * 0.55);
    var posPenalty = Math.max(0, (bestPosOvr - ovr) * 0.35);

    var score = ovr + expBonus + coachBonus + formBonus - teamPenalty - posPenalty;
    return Math.max(40, Math.min(110, Math.round(score * 100) / 100));
  }

  function getRoleByScore(score) {
    for (var i = 0; i < ROLES.length; i++) {
      if (score >= ROLES[i].minScore && score <= ROLES[i].maxScore) {
        return ROLES[i];
      }
    }
    return ROLES[0];
  }

  function evaluateCareerRole(career, player, teamId) {
    var score = calcStatusScore(career, player, teamId);
    var role = getRoleByScore(score);
    return {
      statusScore: score,
      role: role,
      targetMinutes: role.targetMin,
      usage: role.usage
    };
  }

  function verifyTestCases() {
    var scoreA = 72 + 0 + 0 + 0 - Math.max(0, (87 - 72) * 0.55) - Math.max(0, (90 - 72) * 0.35);
    var roleA = getRoleByScore(scoreA);

    var scoreB = 72 + 0 + 0 + 0 - 0 - 0;
    var roleB = getRoleByScore(scoreB);

    var scoreC = 78 + 1.5 + 3.24 + 2.52 - Math.max(0, (86 - 78) * 0.55) - Math.max(0, (88 - 78) * 0.35);
    var roleC = getRoleByScore(scoreC);

    var scoreD = 91 + 7.5 + 6.3 + 3.0 - 0 - 0;
    var roleD = getRoleByScore(scoreD);

    return {
      caseA: { score: Math.round(scoreA * 100) / 100, roleId: roleA.id, expected: "rookie" },
      caseB: { score: Math.round(scoreB * 100) / 100, roleId: roleB.id, expected: "sixth" },
      caseC: { score: Math.round(scoreC * 100) / 100, roleId: roleC.id, expected: "sixth" },
      caseD: { score: Math.round(scoreD * 100) / 100, roleId: roleD.id, expected: "franchise" }
    };
  }

  return {
    ROLES: ROLES,
    calcStatusScore: calcStatusScore,
    getRoleByScore: getRoleByScore,
    evaluateCareerRole: evaluateCareerRole,
    verifyTestCases: verifyTestCases
  };
})();