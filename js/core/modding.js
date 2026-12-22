window.CD = window.CD || {};

// Pack 6 (P6.4): Modding ligero — Exportar/Importar Roster Packs y Draft Classes en JSON
// Validación estricta (<= 2 MB, type exacto, attr 25..99, <= 16 jugadores/equipo, 0 duplicados)
// + respaldo automático previo court_destiny_backup_last.
CD.modding = (function () {
  var MAX_PACK_BYTES = 2 * 1024 * 1024;
  var ROSTER_TYPE = "court_destiny_roster_pack";
  var DRAFT_TYPE = "court_destiny_draft_class";
  var VALID_POS = ["PG", "SG", "SF", "PF", "C"];

  function byteLen(str) {
    if (typeof TextEncoder !== "undefined") {
      try { return new TextEncoder().encode(str).length; } catch (e) {}
    }
    return str.length * 2;
  }

  function sanitizeText(s, maxLen) {
    return String(s || "").replace(/\s+/g, " ").trim().slice(0, maxLen || 40);
  }

  function exportRosterPack() {
    var players = (CD.getAllPlayers && CD.getAllPlayers()) || [];
    var teams = (CD.data && CD.data.teams) || [];
    return JSON.stringify({
      type: ROSTER_TYPE,
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      teams: teams.map(function (t) {
        return { id: t.id, city: t.city, name: t.name, conference: t.conference, colors: t.colors };
      }),
      players: players.map(function (p) {
        return {
          id: p.id, name: p.name, teamId: p.teamId, pos: p.pos,
          age: p.age || 25, ovr: p.ovr || 72, potential: p.potential || 76,
          heightCm: p.heightCm || 198, attr: p.attr || {}
        };
      })
    }, null, 2);
  }

  function validateRosterPack(jsonText) {
    if (typeof jsonText !== "string" || !jsonText.trim()) return { ok: false, error: "Pack JSON vacío." };
    if (jsonText.length * 2 > MAX_PACK_BYTES || byteLen(jsonText) > MAX_PACK_BYTES) {
      return { ok: false, error: "El Roster Pack supera el límite de 2 MB." };
    }
    var parsed;
    try { parsed = JSON.parse(jsonText); }
    catch (e) { return { ok: false, error: "JSON inválido: " + e.message }; }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "La raíz del pack debe ser un objeto." };
    }
    if (parsed.type !== ROSTER_TYPE) {
      return { ok: false, error: "Tipo inválido (se esperaba " + ROSTER_TYPE + ")." };
    }
    if (!Array.isArray(parsed.players) || !parsed.players.length) {
      return { ok: false, error: "El pack no contiene una lista válida de jugadores." };
    }
    var seenIds = {};
    var teamCounts = {};
    var cleanPlayers = [];
    for (var i = 0; i < parsed.players.length; i++) {
      var p = parsed.players[i];
      if (!p || typeof p !== "object" || !p.id || !p.name || !p.teamId) {
        return { ok: false, error: "Jugador inválido en posición " + i + "." };
      }
      var pid = sanitizeText(p.id, 48);
      if (seenIds[pid]) return { ok: false, error: "playerId duplicado detectado: " + pid };
      seenIds[pid] = true;

      var tid = sanitizeText(p.teamId, 10);
      if (tid !== "FA") {
        teamCounts[tid] = (teamCounts[tid] || 0) + 1;
        if (teamCounts[tid] > 16) {
          return { ok: false, error: "El equipo " + tid + " supera el máximo de 16 jugadores." };
        }
      }
      var cleanAttr = {};
      if (p.attr && typeof p.attr === "object") {
        for (var ak in p.attr) {
          if (!Object.prototype.hasOwnProperty.call(p.attr, ak)) continue;
          var val = Number(p.attr[ak]);
          if (!Number.isInteger(val) || val < 25 || val > 99) {
            return { ok: false, error: "Atributo '" + ak + "' fuera de rango [25, 99] en " + pid + "." };
          }
          cleanAttr[ak] = val;
        }
      }
      cleanPlayers.push({
        id: pid,
        name: sanitizeText(p.name, 40),
        teamId: tid,
        pos: VALID_POS.indexOf(p.pos) >= 0 ? p.pos : "SF",
        age: Math.max(18, Math.min(44, Math.floor(Number(p.age) || 24))),
        ovr: Math.max(50, Math.min(99, Math.floor(Number(p.ovr) || 72))),
        potential: Math.max(50, Math.min(99, Math.floor(Number(p.potential) || 76))),
        heightCm: Math.max(170, Math.min(230, Math.floor(Number(p.heightCm) || 198))),
        attr: cleanAttr
      });
    }
    return {
      ok: true,
      teamCount: Object.keys(teamCounts).length,
      playerCount: cleanPlayers.length,
      pack: { type: ROSTER_TYPE, formatVersion: 1, players: cleanPlayers }
    };
  }

  function applyRosterPack(jsonText) {
    var val = validateRosterPack(jsonText);
    if (!val.ok) return val;
    if (CD.save && CD.save.createAutoBackup) {
      CD.save.createAutoBackup("roster_pack_import");
    }
    CD.state.overrides = CD.state.overrides || { players: {}, customPlayers: [] };
    CD.state.overrides.players = CD.state.overrides.players || {};
    var applied = 0;
    for (var i = 0; i < val.pack.players.length; i++) {
      var pl = val.pack.players[i];
      CD.state.overrides.players[pl.id] = {
        name: pl.name,
        teamId: pl.teamId,
        pos: pl.pos,
        age: pl.age,
        ovr: pl.ovr,
        potential: pl.potential,
        attr: pl.attr
      };
      applied++;
    }
    if (CD.state.activeSlot && CD.save) CD.save.write(CD.state.activeSlot);
    return { ok: true, applied: applied, teamCount: val.teamCount };
  }

  // --- Draft Classes ---
  function exportDraftClass(prospects) {
    var list = Array.isArray(prospects) ? prospects : ((CD.state.market && CD.state.market.draftClass && CD.state.market.draftClass.prospects) || []);
    return JSON.stringify({
      type: DRAFT_TYPE,
      formatVersion: 1,
      prospects: list.slice(0, 30)
    }, null, 2);
  }

  function validateDraftClass(jsonText) {
    if (typeof jsonText !== "string" || !jsonText.trim()) return { ok: false, error: "Draft Class JSON vacío." };
    if (jsonText.length * 2 > MAX_PACK_BYTES || byteLen(jsonText) > MAX_PACK_BYTES) {
      return { ok: false, error: "La Clase de Draft supera 2 MB." };
    }
    var parsed;
    try { parsed = JSON.parse(jsonText); }
    catch (e) { return { ok: false, error: "JSON inválido: " + e.message }; }
    if (!parsed || parsed.type !== DRAFT_TYPE || !Array.isArray(parsed.prospects) || !parsed.prospects.length) {
      return { ok: false, error: "Formato de Clase de Draft inválido." };
    }
    if (parsed.prospects.length > 30) {
      return { ok: false, error: "Máximo 30 prospectos por Clase de Draft." };
    }
    var seen = {};
    var clean = [];
    for (var i = 0; i < parsed.prospects.length; i++) {
      var pr = parsed.prospects[i];
      if (!pr || typeof pr !== "object" || !pr.name) return { ok: false, error: "Prospecto inválido #" + (i + 1) };
      var pid = sanitizeText(pr.id || ("cdp_" + (i + 1)), 48);
      if (seen[pid]) return { ok: false, error: "ID duplicado en Draft Class: " + pid };
      seen[pid] = true;
      var age = Math.floor(Number(pr.age) || 20);
      if (age < 19 || age > 22) return { ok: false, error: "Edad fuera de [19, 22] para " + pr.name };
      var attr = {};
      if (pr.attr && typeof pr.attr === "object") {
        for (var k in pr.attr) {
          if (!Object.prototype.hasOwnProperty.call(pr.attr, k)) continue;
          var av = Number(pr.attr[k]);
          if (!Number.isInteger(av) || av < 25 || av > 99) return { ok: false, error: "Atributo '" + k + "' fuera de [25, 99]." };
          attr[k] = av;
        }
      }
      clean.push({
        id: pid,
        name: sanitizeText(pr.name, 40),
        pos: VALID_POS.indexOf(pr.pos) >= 0 ? pr.pos : "SG",
        age: age,
        ovr: Math.max(55, Math.min(88, Math.floor(Number(pr.ovr) || 70))),
        potential: Math.max(60, Math.min(96, Math.floor(Number(pr.potential) || 82))),
        heightCm: Math.max(175, Math.min(228, Math.floor(Number(pr.heightCm) || 198))),
        archetype: sanitizeText(pr.archetype || "Prospecto Custom", 32),
        rank: i + 1,
        attr: attr
      });
    }
    return { ok: true, count: clean.length, prospects: clean };
  }

  function applyDraftClass(jsonText) {
    var val = validateDraftClass(jsonText);
    if (!val.ok) return val;
    if (CD.save && CD.save.createAutoBackup) CD.save.createAutoBackup("draft_class_import");
    CD.state.customDraftClass = val.prospects;
    if (CD.state.activeSlot && CD.save) CD.save.write(CD.state.activeSlot);
    return { ok: true, count: val.count };
  }

  return {
    MAX_PACK_BYTES: MAX_PACK_BYTES,
    ROSTER_TYPE: ROSTER_TYPE,
    DRAFT_TYPE: DRAFT_TYPE,
    exportRosterPack: exportRosterPack,
    validateRosterPack: validateRosterPack,
    applyRosterPack: applyRosterPack,
    exportDraftClass: exportDraftClass,
    validateDraftClass: validateDraftClass,
    applyDraftClass: applyDraftClass
  };
})();
