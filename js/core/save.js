window.CD = window.CD || {};

CD.save = (function () {
  var PREFIX = "court_destiny_slot_";
  var BACKUP_KEY = "court_destiny_backup_last";
  var MAX_IMPORT_BYTES = 4 * 1024 * 1024;
  var VERSION = 14;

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
      sfxEnabled: inSettings.sfxEnabled !== false,
      sfxVolume: Math.max(0, Math.min(1, Number.isFinite(Number(inSettings.sfxVolume)) ? Number(inSettings.sfxVolume) : 0.6)),
      crowdEnabled: inSettings.crowdEnabled !== false,
      hapticsEnabled: inSettings.hapticsEnabled !== false,
      colorblindMode: !!inSettings.colorblindMode,
      timingLabels: inSettings.timingLabels !== false,
      textScale: inSettings.textScale === "large" ? "large" : "normal",
      tutorialSeen: !!inSettings.tutorialSeen,
      onboardingDone: inSettings.onboardingDone !== undefined ? !!inSettings.onboardingDone : !!inSettings.tutorialSeen,
      courtTheme: ["classic_wood", "light_maple", "neon_night", "street_asphalt", "cup_gold"].indexOf(inSettings.courtTheme) >= 0 ? inSettings.courtTheme : "classic_wood",
      coachMode: !!inSettings.coachMode,
      uiTheme: ["arena_dark", "hardwood_warm", "midnight_neon", "high_contrast"].indexOf(inSettings.uiTheme) >= 0 ? inSettings.uiTheme : "arena_dark"
    };

    // Preservar íntegramente overrides.players, customPlayers e insignias (+ derivación segura de 9 sub-atributos v13)
    var inOv = (data.overrides && typeof data.overrides === "object") ? data.overrides : {};
    var ovPlayers = (inOv.players && typeof inOv.players === "object") ? inOv.players : {};
    var ovCustom = Array.isArray(inOv.customPlayers) ? inOv.customPlayers : [];
    var ens32 = CD.data && CD.data.editorCatalog && CD.data.editorCatalog.ensureAll32Attrs;
    if (ens32) {
      for (var ok in ovPlayers) {
        if (Object.prototype.hasOwnProperty.call(ovPlayers, ok) && ovPlayers[ok] && ovPlayers[ok].attr) {
          ovPlayers[ok].attr = ens32(ovPlayers[ok].attr, true);
        }
      }
      for (var oi = 0; oi < ovCustom.length; oi++) {
        if (ovCustom[oi] && ovCustom[oi].attr) ovCustom[oi].attr = ens32(ovCustom[oi].attr, true);
      }
    }
    var ensTraits = CD.market && CD.market.organic && CD.market.organic.ensureTraits;
    if (ensTraits) {
      for (var ok2 in ovPlayers) {
        if (Object.prototype.hasOwnProperty.call(ovPlayers, ok2) && ovPlayers[ok2] && ovPlayers[ok2].id) ensTraits(ovPlayers[ok2]);
      }
      for (var oi2 = 0; oi2 < ovCustom.length; oi2++) {
        if (ovCustom[oi2] && ovCustom[oi2].id) ensTraits(ovCustom[oi2]);
      }
    }
    data.overrides = {
      players: ovPlayers,
      customPlayers: ovCustom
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

      // v6 -> v7 (Pack 2): rivalidades, arquetipo de Takeover y tendencias de simulación normalizadas
      c.rivalries = ensureObject(c.rivalries, {});
      var validArch = (CD.data && CD.data.rules && CD.data.rules.takeoverArchetypes)
        ? CD.data.rules.takeoverArchetypes.map(function (a) { return a.id; })
        : ["sharpshooter", "slasher", "playmaker", "lockdown", "rim_protector"];
      if (!c.takeoverArchetype || validArch.indexOf(c.takeoverArchetype) < 0) {
        c.takeoverArchetype = "sharpshooter";
      }
      c.simTendencies = (CD.data && CD.data.rules && CD.data.rules.normalizeSimTendencies)
        ? CD.data.rules.normalizeSimTendencies(c.simTendencies)
        : ensureObject(c.simTendencies, { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 });

      // v7 -> v8 (Pack 3): tamaño de liga, historial compacto, HOF, camisetas retiradas y contrato anual
      if (c.leagueSize !== 4 && c.leagueSize !== 12 && c.leagueSize !== 30) {
        c.leagueSize = (data.season && data.season.standings && Object.keys(data.season.standings).length <= 4) ? 4 : 30;
      }
      c.leagueHistory = ensureArray(c.leagueHistory);
      c.hallOfFame = ensureArray(c.hallOfFame);
      c.teamRetiredJerseys = ensureObject(c.teamRetiredJerseys, {});
      c.retirementPrompt = !!c.retirementPrompt;
      c.yearsPro = Number.isFinite(Number(c.yearsPro)) ? Math.max(0, Math.floor(Number(c.yearsPro))) : 0;
      c.salaryAnnual = Number.isFinite(Number(c.salaryAnnual)) && Number(c.salaryAnnual) > 0 ? Math.round(Number(c.salaryAnnual)) : 3000000;
      c.contractYearsLeft = Number.isFinite(Number(c.contractYearsLeft)) ? Math.max(0, Math.floor(Number(c.contractYearsLeft))) : 2;

      // v8 -> v9 (Pack 4): All-Star, ganancias acumuladas, estadísticas vitalicias, logros y récords
      c.allStarSeasons = clampInt(c.allStarSeasons, 0, 99);
      c.lifetimeFundsEarned = clampInt(c.lifetimeFundsEarned !== undefined ? c.lifetimeFundsEarned : c.funds, 0, 999999999);
      c.lifetimeStats = Object.assign(
        { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tpm: 0, rings: 0, mvps: 0 },
        ensureObject(c.lifetimeStats, {})
      );
      var rawAch = ensureObject(c.achievements, { unlocked: {}, counters: {} });
      c.achievements = {
        unlocked: ensureObject(rawAch.unlocked, {}),
        counters: ensureObject(rawAch.counters, {})
      };
      if (!c.recordBook || !c.recordBook.league) {
        c.recordBook = (CD.career && CD.career.achievements && CD.career.achievements.createDefaultRecordBook)
          ? CD.career.achievements.createDefaultRecordBook()
          : { league: { game: {}, season: {}, career: {} }, franchise: {}, personal: { game: {}, season: {}, career: {}, tpContest: 0 } };
      }

      // v9 -> v10 (Pack 5): coaching, gameplan, química de quintetos (<=25), ajustes de serie, Power Rankings, feed (<=25) y Teammate Grade
      var T = CD.career && CD.career.tactics;
      c.coachingProfile = c.coachingProfile || (T ? T.getTeamCoachingProfile(c.teamId).id : "balanced");
      c.gameplan = T ? T.normalizeGameplan(c.gameplan) : ensureObject(c.gameplan, { pace: "balanced", shotFocus: "balanced", reboundMode: "balanced", rotationMode: "balanced" });
      c.lineupChemistry = T ? T.pruneLineupChemistry(ensureObject(c.lineupChemistry, {})) : ensureObject(c.lineupChemistry, {});
      c.seriesAdjustment = (c.seriesAdjustment && typeof c.seriesAdjustment === "object") ? c.seriesAdjustment : null;
      c.powerRankings = ensureArray(c.powerRankings);
      c.leagueFeed = ensureArray(c.leagueFeed).slice(0, 25);
      c.avgGradeScore = Number.isFinite(Number(c.avgGradeScore)) ? Number(c.avgGradeScore) : 50;
      c.gradeGames = clampInt(c.gradeGames, 0, 99999);
      c.bestGradeScore = clampInt(c.bestGradeScore !== undefined ? c.bestGradeScore : 50, 0, 100);

      // v10 -> v11 (Pack 6): Copa de temporada, Load Management y estilo personal
      c.cupTitles = clampInt(c.cupTitles, 0, 99);
      c.cupMvps = clampInt(c.cupMvps, 0, 99);
      c.restGames = clampInt(c.restGames, 0, 9999);
      c.prevPlayedDay = (c.prevPlayedDay !== undefined && c.prevPlayedDay !== null && Number.isFinite(Number(c.prevPlayedDay))) ? Math.floor(Number(c.prevPlayedDay)) : null;
      var rawStyle = ensureObject(c.style, {});
      c.style = {
        jerseyNumber: clampInt(rawStyle.jerseyNumber !== undefined ? rawStyle.jerseyNumber : 23, 0, 99),
        headband: !!rawStyle.headband,
        armSleeve: ["none", "left", "right", "both"].indexOf(rawStyle.armSleeve) >= 0 ? rawStyle.armSleeve : "none"
      };
      // v12 -> v13 (Pack Editor Ampliado): flag informativo Sandbox + derivación de 9 sub-atributos
      c.editedInSandbox = !!c.editedInSandbox;
      // v13 -> v14 (Pack Vestuario): DT, directivas, promesas, reclamos formales, dirección del club
      c.coachProfiles = ensureObject(c.coachProfiles, {});
      c.coachDirectives = ensureArray(c.coachDirectives).slice(0, 24);
      c.disciplineStrikes = clampInt(c.disciplineStrikes, 0, 99);
      c.promises = ensureArray(c.promises).slice(0, 15);
      c.grievanceCases = ensureArray(c.grievanceCases).slice(0, 12);
      c.clubDirection = ensureObject(c.clubDirection, {});
      c.officeState = Object.assign({
        lastDirectiveWeek: 0, lastPetitionDay: {}, lastGrievanceDay: -99,
        suspendedGames: 0, minutesPenalty: null, activeRoleAssignment: null,
        positionOverride: null, pendingProveIt: null, lowMinutesHighGradeStreak: 0,
        talkedCoachDay: -99, activeScouts: [], marketLog: [], tradeRequest: null, history: []
      }, ensureObject(c.officeState, {}));
      if (!Array.isArray(c.officeState.activeScouts)) c.officeState.activeScouts = [];
      if (!Array.isArray(c.officeState.marketLog)) c.officeState.marketLog = [];
      if (!Array.isArray(c.officeState.history)) c.officeState.history = [];
      if (!c.officeState.lastPetitionDay || typeof c.officeState.lastPetitionDay !== "object") c.officeState.lastPetitionDay = {};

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
    if (data.season) {
      data.season.allStarDone = !!data.season.allStarDone;
      if (data.season.allStarSummary === undefined) data.season.allStarSummary = null;
      if (data.season.midSeasonCup === undefined) data.season.midSeasonCup = null;
    }
    data.customDraftClass = Array.isArray(data.customDraftClass) ? data.customDraftClass.slice(0, 30) : null;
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
      lastMatch: CD.state.lastMatch,
      customDraftClass: CD.state.customDraftClass || null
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

  function createAutoBackup(reason, payloadOverride) {
    try {
      var data = payloadOverride || buildPayload();
      if (!data || typeof data !== "object") return { ok: false };
      var wrap = {
        backedUpAt: new Date().toISOString(),
        reason: String(reason || "manual"),
        saveVersion: data.saveVersion || VERSION,
        payload: data
      };
      localStorage.setItem(BACKUP_KEY, JSON.stringify(wrap));
      return { ok: true, backedUpAt: wrap.backedUpAt };
    } catch (e) {
      return { ok: false, quota: true, error: e.message || "Sin cuota para respaldo" };
    }
  }

  function getBackupInfo() {
    try {
      var raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.payload || !parsed.payload.career) return null;
      return {
        backedUpAt: parsed.backedUpAt || "-",
        reason: parsed.reason || "-",
        saveVersion: parsed.saveVersion || parsed.payload.saveVersion || 0,
        name: parsed.payload.career.name || "-"
      };
    } catch (e) {
      return null;
    }
  }

  function restoreLastBackup(slot) {
    try {
      var raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return { ok: false, error: "No hay respaldo automático guardado." };
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.payload || !parsed.payload.career) {
        return { ok: false, error: "El respaldo guardado está corrupto." };
      }
      var migrated = migrateSave(parsed.payload);
      var targetSlot = slot || CD.state.activeSlot || 1;
      localStorage.setItem(key(targetSlot), JSON.stringify(migrated));
      load(targetSlot);
      return { ok: true, slot: targetSlot, backedUpAt: parsed.backedUpAt || "" };
    } catch (e) {
      return { ok: false, error: "No se pudo restaurar el respaldo: " + (e.message || e) };
    }
  }

  function downloadBackupJson() {
    try {
      var json = exportJson(CD.state.activeSlot) || exportJson(null);
      if (!json || typeof Blob === "undefined" || typeof document === "undefined") return false;
      var blob = new Blob([json], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "court-destiny-backup-v" + VERSION + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
      return true;
    } catch (e) {
      return false;
    }
  }

  function load(slot) {
    var raw = read(slot);
    if (!raw) return false;
    if (Number.isInteger(raw.saveVersion) && raw.saveVersion < VERSION) {
      createAutoBackup("migrate_v" + raw.saveVersion + "_to_v" + VERSION, raw);
    }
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
    CD.state.customDraftClass = data.customDraftClass || null;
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

  function byteLenUtf8(str) {
    if (typeof TextEncoder !== "undefined") {
      try { return new TextEncoder().encode(str).length; } catch (e) {}
    }
    return str.length * 2;
  }

  function importJson(slot, jsonText) {
    if (typeof jsonText !== "string" || !jsonText.trim()) {
      return { ok: false, error: "Archivo JSON vacío o no válido." };
    }
    if (jsonText.length * 2 > MAX_IMPORT_BYTES || byteLenUtf8(jsonText) > MAX_IMPORT_BYTES) {
      return { ok: false, error: "El archivo supera el límite de 4 MB." };
    }
    var parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (e) {
      return { ok: false, error: "JSON corrupto o truncado: " + e.message };
    }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "La raíz del JSON debe ser un objeto válido." };
    }
    if (!Number.isInteger(parsed.saveVersion) || parsed.saveVersion < 1) {
      return { ok: false, error: "Campo saveVersion inválido o ausente." };
    }
    if (parsed.saveVersion > VERSION) {
      return { ok: false, error: "Versión de guardado futura no soportada (v" + parsed.saveVersion + " > v" + VERSION + ")." };
    }
    if (!parsed.career || typeof parsed.career !== "object" || Array.isArray(parsed.career)) {
      return { ok: false, error: "El JSON no contiene un objeto career válido." };
    }
    if (!parsed.settings || typeof parsed.settings !== "object" || Array.isArray(parsed.settings)) {
      return { ok: false, error: "El JSON no contiene un objeto settings válido." };
    }
    if (parsed.season !== undefined && parsed.season !== null) {
      if (typeof parsed.season !== "object" || Array.isArray(parsed.season) || !Array.isArray(parsed.season.schedule)) {
        return { ok: false, error: "Estructura de temporada (season.schedule) corrupta." };
      }
    }
    if (parsed.overrides && parsed.overrides.customPlayers !== undefined && !Array.isArray(parsed.overrides.customPlayers)) {
      return { ok: false, error: "El arreglo overrides.customPlayers está corrupto." };
    }
    try {
      var prevSlotData = read(slot);
      if (prevSlotData) createAutoBackup("import_json", prevSlotData);
      var fromVer = parsed.saveVersion;
      var migrated = migrateSave(parsed);
      localStorage.setItem(key(slot), JSON.stringify(migrated));
      return {
        ok: true,
        fromVersion: fromVer,
        saveVersion: migrated.saveVersion,
        message: fromVer < VERSION
          ? ("Importado y migrado desde v" + fromVer + " a v" + VERSION)
          : ("Importado correctamente (v" + VERSION + ")")
      };
    } catch (e) {
      return { ok: false, error: "Error al guardar importación: " + e.message };
    }
  }

  function getStorageSizeInfo(slot) {
    try {
      var raw = slot ? localStorage.getItem(key(slot)) : JSON.stringify(buildPayload());
      var str = raw || "";
      var utf16Bytes = str.length * 2;
      var utf8Bytes = str.length;
      if (typeof TextEncoder !== "undefined") {
        utf8Bytes = new TextEncoder().encode(str).length;
      }
      var mb = utf16Bytes / (1024 * 1024);
      var status = mb > 3.0 ? "danger" : (mb > 1.5 ? "warn" : "ok");
      return { utf8Bytes: utf8Bytes, utf16Bytes: utf16Bytes, kb: Math.round(utf16Bytes / 1024), status: status };
    } catch (e) {
      return { utf8Bytes: 0, utf16Bytes: 0, kb: 0, status: "ok" };
    }
  }

  return {
    VERSION: VERSION,
    BACKUP_KEY: BACKUP_KEY,
    MAX_IMPORT_BYTES: MAX_IMPORT_BYTES,
    migrateSave: migrateSave,
    getStorageSizeInfo: getStorageSizeInfo,
    createAutoBackup: createAutoBackup,
    getBackupInfo: getBackupInfo,
    hasBackup: function () { return !!getBackupInfo(); },
    restoreLastBackup: restoreLastBackup,
    downloadBackupJson: downloadBackupJson,
    write: write,
    read: read,
    load: load,
    remove: remove,
    listSlots: listSlots,
    exportJson: exportJson,
    importJson: importJson
  };
})();
