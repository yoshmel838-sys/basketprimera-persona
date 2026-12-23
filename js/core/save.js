window.CD = window.CD || {};

CD.save = (function () {
  var PREFIX = "court_destiny_slot_";
  var VERSION = 5;

  function key(slot) {
    return PREFIX + slot;
  }

  function normalizeDifficulty(diff) {
    var valid = (CD.data && CD.data.rules && CD.data.rules.validDifficulties) || ["rookie", "pro", "star", "hof"];
    if (diff === "normal" || !diff) return "pro";
    if (valid.indexOf(diff) >= 0) return diff;
    return "pro";
  }

  function normalizeAnimSpeed(spd) {
    var valid = (CD.data && CD.data.rules && CD.data.rules.validAnimSpeeds) || ["normal", "fast", "instant"];
    if (valid.indexOf(spd) >= 0) return spd;
    return "normal";
  }

  function migrateLastMatch(lm) {
    if (!lm || typeof lm !== "object") return null;
    var ml = (lm.myLine && typeof lm.myLine === "object") ? lm.myLine : {};
    return Object.assign({}, lm, {
      date: lm.date || new Date().toISOString(),
      home: lm.home || "MIA",
      away: lm.away || "PHI",
      homeScore: Number.isFinite(Number(lm.homeScore)) ? Number(lm.homeScore) : 0,
      awayScore: Number.isFinite(Number(lm.awayScore)) ? Number(lm.awayScore) : 0,
      myLine: Object.assign({
        pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tov: 0, pf: 0,
        fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0
      }, ml)
    });
  }

  function clampInt(val, min, max) {
    var n = Number.isFinite(Number(val)) ? Math.round(Number(val)) : min;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  function ensureRelations(obj) {
    var def = { coach: 55, teammates: 55, gm: 50, fans: 45, media: 50, mentor: 70, agent: 60 };
    if (!obj || typeof obj !== "object") return def;
    var out = {};
    for (var k in def) {
      if (Object.prototype.hasOwnProperty.call(def, k)) {
        out[k] = clampInt(obj[k], 0, 100);
        if (!Number.isFinite(out[k])) out[k] = def[k];
      }
    }
    if (typeof obj._lastDriftWeek === "number" && Number.isFinite(obj._lastDriftWeek)) {
      out._lastDriftWeek = Math.floor(obj._lastDriftWeek);
    }
    return out;
  }

  function ensureArray(arr) {
    return Array.isArray(arr) ? arr : [];
  }

  function ensureObject(obj, def) {
    return (obj && typeof obj === "object") ? obj : (def || {});
  }

  function migrateSave(raw) {
    if (!raw || typeof raw !== "object") return null;
    var data = Object.assign({}, raw);
    var inSettings = (data.settings && typeof data.settings === "object") ? data.settings : {};
    data.settings = {
      quarterMinutes: Number(inSettings.quarterMinutes) || 3,
      timingSpeed: Number(inSettings.timingSpeed) || 1.0,
      timingAssist: !!inSettings.timingAssist,
      difficulty: normalizeDifficulty(inSettings.difficulty),
      animSpeed: normalizeAnimSpeed(inSettings.animSpeed),
      autoSubUser: !!inSettings.autoSubUser,
      matchView: inSettings.matchView === "3d" ? "3d" : "tactical",
      soundEnabled: inSettings.soundEnabled !== false,
      tutorialSeen: !!inSettings.tutorialSeen
    };

    // Preservar íntegramente overrides.players, customPlayers e insignias
    var inOv = (data.overrides && typeof data.overrides === "object") ? data.overrides : {};
    data.overrides = {
      players: (inOv.players && typeof inOv.players === "object") ? inOv.players : {},
      customPlayers: Array.isArray(inOv.customPlayers) ? inOv.customPlayers : []
    };

    if (data.career && typeof data.career === "object") {
      var c = Object.assign({}, data.career);
      c.wins = Number.isFinite(Number(c.wins)) ? Number(c.wins) : 0;
      c.losses = Number.isFinite(Number(c.losses)) ? Number(c.losses) : 0;
      c.gamesPlayed = Number.isFinite(Number(c.gamesPlayed)) ? Number(c.gamesPlayed) : (c.wins + c.losses);
      // Preservar career.badges si existe (NO duplicar en career.badges - player.badges[] es la fuente única)
      if (data.career.badges !== undefined) {
        c.badges = data.career.badges;
      }

      // --- v3 → v4: nuevos campos con valores por defecto seguros (solo si faltan o inválidos) ---
      c.funds = clampInt(c.funds, 0, 999999999);
      c.followers = clampInt(c.followers, 0, 999999999);

      var season = data.season;
      var day = (season && typeof season.dayIndex === "number") ? season.dayIndex : 0;
      var derivedWeek = Math.max(1, Math.floor(day / 7) + 1);
      var hasWeek = c.week !== undefined && c.week !== null && Number.isFinite(Number(c.week)) && Number(c.week) >= 1;
      c.week = hasWeek ? clampInt(c.week, 1, 999) : derivedWeek;

      c.relations = ensureRelations(c.relations);
      c.pendingConsequences = ensureArray(c.pendingConsequences);
      c.eventHistory = ensureObject(c.eventHistory, {
        recentIds: [],
        cooldowns: {},
        lastEventWeek: 0,
        lastEventGame: 0
      });
      c.weeklyLoad = clampInt(c.weeklyLoad, 0, 100);
      var rawTr = ensureObject(c.training, {});
      var rawBuffs = ensureObject(rawTr.nextGameBuffs, {});
      var hasTrWeek = rawTr.weekNumber !== undefined && rawTr.weekNumber !== null && Number.isFinite(Number(rawTr.weekNumber)) && Number(rawTr.weekNumber) >= 1;
      var trWeek = hasTrWeek ? clampInt(rawTr.weekNumber, 1, 999) : c.week;
      c.training = {
        weekNumber: trWeek,
        apMax: 5,
        apLeft: clampInt(rawTr.apLeft !== undefined ? rawTr.apLeft : 5, 0, 5),
        physioUsedThisWeek: !!rawTr.physioUsedThisWeek,
        xp: ensureObject(rawTr.xp, {}),
        badgeXp: ensureObject(rawTr.badgeXp, {}),
        log: ensureArray(rawTr.log),
        nextGameBuffs: {
          scoutingBonus: Number.isFinite(Number(rawBuffs.scoutingBonus)) ? Number(rawBuffs.scoutingBonus) : 0,
          overloadSpeedPenalty: Number.isFinite(Number(rawBuffs.overloadSpeedPenalty)) ? Number(rawBuffs.overloadSpeedPenalty) : 0,
          overloadActive: !!rawBuffs.overloadActive
        }
      };
      c.week = trWeek;
      c.sponsors = ensureObject(c.sponsors, {
        active: [],
        offers: [],
        history: []
      });
      c.agent = ensureObject(c.agent, {
        archetypeId: "local",
        hiredWeek: 1,
        cooldowns: {},
        lastSwitchWeek: -99
      });
      c.rumors = ensureObject(c.rumors, {
        active: [],
        resolved: []
      });
      c.journal = ensureObject(c.journal, {
        nextSeq: 1,
        entries: []
      });

      data.career = c;
    }

    // v4 -> v5: estado de Mercado (picks, waivers, traspasos recientes, draft, contratos garantizados)
    var inMkt = (data.market && typeof data.market === "object") ? data.market : null;
    data.market = inMkt ? Object.assign({
      pickOwners: {},
      pickMeta: {},
      tradeLog: [],
      recentTeamTrades: {},
      waivers: [],
      contractsGuaranteed: false,
      draftDoneYears: [],
      draftClass: null,
      draftResults: [],
      pendingUserRequest: null,
      freeAgencyOffers: [],
      userOptionPending: null,
      lastAiMarketWeek: 0
    }, inMkt) : null;

    data.lastMatch = migrateLastMatch(data.lastMatch);
    data.season = (data.season && typeof data.season === "object" && Array.isArray(data.season.schedule)) ? data.season : null;
    data.saveVersion = VERSION;
    return data;
  }

  function buildPayload() {
    return {
      saveVersion: VERSION,
      savedAt: new Date().toISOString(),
      rngSeed: CD.rng.getSeed(),
      career: CD.state.career,
      season: CD.state.season,
      market: CD.state.market,
      settings: CD.state.settings,
      overrides: CD.state.overrides,
      lastMatch: CD.state.lastMatch
    };
  }

  function write(slot) {
    try {
      var payload = buildPayload();
      localStorage.setItem(key(slot), JSON.stringify(payload));
      CD.state.activeSlot = slot;
      return { ok: true };
    } catch (e) {
      return { ok: false, error: e.message || "Error al guardar" };
    }
  }

  function read(slot) {
    try {
      var raw = localStorage.getItem(key(slot));
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function load(slot) {
    var raw = read(slot);
    if (!raw) return false;
    var data = migrateSave(raw);
    if (!data) return false;
    CD.state.activeSlot = slot;
    CD.state.saveVersion = data.saveVersion;
    CD.state.career = data.career || null;
    CD.state.season = data.season || null;
    CD.state.market = data.market || null;
    CD.state.settings = data.settings;
    CD.state.overrides = data.overrides;
    CD.state.lastMatch = data.lastMatch || null;
    if (data.rngSeed) CD.rng.setSeed(data.rngSeed);
    if (CD.state.career && CD.state.career.teamId) {
      CD.applyTeamTheme(CD.getTeamById(CD.state.career.teamId));
    }
    return true;
  }

  function remove(slot) {
    try {
      localStorage.removeItem(key(slot));
      if (CD.state.activeSlot === slot) CD.state.activeSlot = null;
      return true;
    } catch (e) {
      return false;
    }
  }

  function listSlots() {
    var list = [];
    for (var i = 1; i <= 3; i++) {
      list.push({ slot: i, data: read(i) });
    }
    return list;
  }

  function exportJson(slot) {
    var data = slot ? read(slot) : buildPayload();
    if (!data) return null;
    return JSON.stringify(data, null, 2);
  }

  function importJson(slot, jsonText) {
    try {
      var parsed = JSON.parse(jsonText);
      if (!parsed || !parsed.career) {
        return { ok: false, error: "El JSON no contiene una carrera válida." };
      }
      var migrated = migrateSave(parsed);
      localStorage.setItem(key(slot), JSON.stringify(migrated));
      return { ok: true, saveVersion: migrated.saveVersion };
    } catch (e) {
      return { ok: false, error: "JSON inválido: " + e.message };
    }
  }

  return {
    VERSION: VERSION,
    migrateSave: migrateSave,
    write: write,
    read: read,
    load: load,
    remove: remove,
    listSlots: listSlots,
    exportJson: exportJson,
    importJson: importJson
  };
})();
