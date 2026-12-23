window.CD = window.CD || {};

// Fase 3: Validador al arrancar (no bloquea el juego).
// Revisa: 30 equipos, sin jugadores duplicados, 12..15 jugadores estándar por equipo y atributos 25..99.
CD.validator = (function () {
  var lastReport = null;

  function isStandardContract(p) {
    if (!p || !p.contract) return true;
    return p.contract.type !== "two_way" && p.contract.type !== "ten_day";
  }

  function run() {
    var teams = (CD.data && CD.data.teams) || [];
    var players = CD.getAllPlayers ? CD.getAllPlayers() : ((CD.data && CD.data.players) || []);
    var attrMin = (CD.data && CD.data.rules && CD.data.rules.attrMin) || 25;
    var attrMax = (CD.data && CD.data.rules && CD.data.rules.attrMax) || 99;

    var errors = [];
    var warnings = [];
    var teamIds = {};
    var rosterCounts = {};

    // 1. Verificar 30 equipos y sin IDs duplicados
    if (teams.length !== 30) {
      errors.push("Equipos: se esperan 30 y hay " + teams.length + ".");
    }
    for (var i = 0; i < teams.length; i++) {
      var t = teams[i];
      if (!t || !t.id) {
        errors.push("Equipo sin ID en índice " + i + ".");
        continue;
      }
      if (teamIds[t.id]) {
        errors.push("Equipo duplicado: " + t.id + ".");
      }
      teamIds[t.id] = true;
      rosterCounts[t.id] = 0;
    }

    // 2. Verificar jugadores duplicados y atributos en [25, 99]
    var seenIds = {};
    var seenNames = {};
    var unverifiedCount = 0;
    var attrErrors = 0;

    for (var j = 0; j < players.length; j++) {
      var p = players[j];
      if (!p || !p.id) {
        errors.push("Jugador sin ID en índice " + j + ".");
        continue;
      }
      if (seenIds[p.id]) {
        errors.push("Jugador duplicado por ID: " + p.id + " (" + p.name + ").");
      }
      seenIds[p.id] = true;

      var normName = String(p.name || "").trim().toLowerCase();
      if (normName && seenNames[normName] && p.id.indexOf("p_user_") !== 0) {
        errors.push("Jugador duplicado por nombre: " + p.name + " (" + seenNames[normName] + " y " + p.id + ").");
      }
      if (normName) seenNames[normName] = p.id;

      if (!p.verified) unverifiedCount++;

      if (p.teamId && teamIds[p.teamId]) {
        if (isStandardContract(p)) rosterCounts[p.teamId]++;
      } else if (p.teamId && p.teamId !== "FA") {
        errors.push("Jugador " + p.name + " apunta a equipo inexistente: " + p.teamId + ".");
      }

      if (!p.attr || typeof p.attr !== "object") {
        errors.push("Jugador sin bloque attr: " + p.name + ".");
        attrErrors++;
      } else {
        for (var ak in p.attr) {
          if (!Object.prototype.hasOwnProperty.call(p.attr, ak)) continue;
          var val = p.attr[ak];
          if (typeof val !== "number" || !Number.isFinite(val) || val < attrMin || val > attrMax) {
            if (attrErrors < 15) {
              errors.push("Atributo fuera de rango (" + attrMin + "-" + attrMax + "): " + p.name + "." + ak + "=" + val);
            }
            attrErrors++;
          }
        }
      }
    }

    // 3. Verificar 12 a 15 jugadores con contrato estándar por equipo
    var incompleteTeams = [];
    var overTeams = [];
    var readyTeams = 0;
    for (var tid in rosterCounts) {
      if (!Object.prototype.hasOwnProperty.call(rosterCounts, tid)) continue;
      var cnt = rosterCounts[tid];
      if (cnt < 12) {
        incompleteTeams.push(tid + " (" + cnt + ")");
      } else if (cnt > 15) {
        overTeams.push(tid + " (" + cnt + ")");
      } else {
        readyTeams++;
      }
    }
    if (incompleteTeams.length) {
      warnings.push("Equipos con menos de 12 jugadores estándar (" + incompleteTeams.length + "): " + incompleteTeams.join(", ") + ".");
    }
    if (overTeams.length) {
      errors.push("Equipos con más de 15 jugadores estándar (" + overTeams.length + "): " + overTeams.join(", ") + ".");
    }

    lastReport = {
      ok: errors.length === 0 && incompleteTeams.length === 0,
      blockingErrors: errors.length,
      teamCount: teams.length,
      playerCount: players.length,
      readyTeams: readyTeams,
      unverifiedCount: unverifiedCount,
      rosterCounts: rosterCounts,
      errors: errors,
      warnings: warnings
    };
    return lastReport;
  }

  function getLastReport() {
    return lastReport || run();
  }

  function renderSummaryHtml() {
    var r = getLastReport();
    var lines = [];
    var statusColor = r.ok ? "#2ec27e" : (r.errors.length ? "#e5484d" : "#f5a623");
    var statusLabel = r.ok
      ? "Liga válida (30/30 equipos listos)"
      : (r.errors.length
        ? "Validador: " + r.errors.length + " error(es), " + r.readyTeams + "/30 plantillas completas"
        : "Validador: " + r.readyTeams + "/30 plantillas completas (" + (30 - r.readyTeams) + " pendientes)");

    lines.push('<div class="card" style="border-color:' + statusColor + ';padding:12px 14px">');
    lines.push('<div class="flex justify-between items-center flex-wrap gap-8">' +
      '<strong style="color:' + statusColor + '">' + statusLabel + '</strong>' +
      '<span class="pill">Equipos: ' + r.teamCount + '/30 · Jugadores: ' + r.playerCount + ' · verified:false: ' + r.unverifiedCount + '</span>' +
      '</div>');
    if (r.errors.length) {
      lines.push('<div class="mt-8" style="font-size:12px;color:#ffd1d4">' +
        r.errors.slice(0, 6).map(function (e) { return "• " + e; }).join("<br>") + '</div>');
    }
    if (r.warnings.length) {
      lines.push('<div class="mt-8 muted" style="font-size:12px">' +
        r.warnings.map(function (w) { return "• " + w; }).join("<br>") + '</div>');
    }
    lines.push('</div>');
    return lines.join("");
  }

  return {
    run: run,
    getLastReport: getLastReport,
    renderSummaryHtml: renderSummaryHtml
  };
})();
