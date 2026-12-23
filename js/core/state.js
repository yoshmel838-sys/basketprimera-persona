window.CD = window.CD || {};

CD.state = {
  saveVersion: 14,
  activeSlot: null,
  currentScreen: "home",
  career: null,
  season: null,
  market: null,
  settings: {
    quarterMinutes: 3,
    timingSpeed: 1.0,
    timingAssist: false,
    difficulty: "pro",
    animSpeed: "normal",
    autoSubUser: false,
    matchView: "tactical",
    soundEnabled: true,
    sfxEnabled: true,
    sfxVolume: 0.6,
    crowdEnabled: true,
    hapticsEnabled: true,
    colorblindMode: false,
    timingLabels: true,
    textScale: "normal",
    tutorialSeen: false,
    onboardingDone: false,
    courtTheme: "classic_wood",
    timingOffsetMs: 0,
    coachMode: false
  },
  customDraftClass: null,
  // Diffs sobre datos base
  overrides: {
    players: {},
    customPlayers: []
  },
  lastMatch: null
};

CD.getTeamById = function (teamId) {
  var teams = (CD.data && CD.data.teams) || [];
  for (var i = 0; i < teams.length; i++) {
    if (teams[i].id === teamId) return teams[i];
  }
  if (CD.engine && CD.engine.franchise && CD.engine.franchise.EXPANSION_TEAMS) {
    var exp = CD.engine.franchise.EXPANSION_TEAMS;
    for (var j = 0; j < exp.length; j++) {
      if (exp[j].id === teamId) return exp[j];
    }
  }
  return teams[0] || null;
};

CD.getAllPlayers = function () {
  var base = (CD.data && CD.data.players) || [];
  var overrides = (CD.state.overrides && CD.state.overrides.players) || {};
  var custom = (CD.state.overrides && CD.state.overrides.customPlayers) || [];
  var result = [];
  var ensure32 = (CD.data && CD.data.editorCatalog && CD.data.editorCatalog.ensureAll32Attrs);
  for (var i = 0; i < base.length; i++) {
    var p = base[i];
    var obj;
    if (overrides[p.id]) {
      obj = Object.assign({}, p, overrides[p.id]);
      if (p.attr && overrides[p.id].attr) {
        obj.attr = Object.assign({}, p.attr, overrides[p.id].attr);
      }
      if (p.badges && !overrides[p.id].badges) {
        obj.badges = p.badges;
      }
    } else {
      obj = p;
    }
    if (ensure32 && obj.attr && obj.attr.drawFoul === undefined) {
      obj = Object.assign({}, obj, { attr: ensure32(obj.attr, true) });
    }
    result.push(obj);
  }
  for (var j = 0; j < custom.length; j++) {
    var cp = custom[j];
    if (ensure32 && cp.attr && cp.attr.drawFoul === undefined) {
      cp = Object.assign({}, cp, { attr: ensure32(cp.attr, true) });
    }
    result.push(cp);
  }
  return result;
};

CD.getTeamRoster = function (teamId) {
  var all = CD.getAllPlayers();
  var roster = [];
  for (var i = 0; i < all.length; i++) {
    if (all[i].teamId === teamId) roster.push(all[i]);
  }
  roster.sort(function (a, b) {
    return (b.ovr || 0) - (a.ovr || 0);
  });
  return roster;
};

CD.getMyPlayer = function () {
  if (!CD.state.career || !CD.state.career.playerId) return null;
  var all = CD.getAllPlayers();
  for (var i = 0; i < all.length; i++) {
    if (all[i].id === CD.state.career.playerId) return all[i];
  }
  return null;
};

CD.applyTeamTheme = function (team) {
  if (!team || !team.colors) return;
  var root = document.documentElement;
  root.style.setProperty("--accent", team.colors.secondary || team.colors.primary || "#f9a01b");
  var hex = (team.colors.secondary || team.colors.primary || "#f9a01b").replace("#", "");
  if (hex.length === 6) {
    var r = parseInt(hex.slice(0, 2), 16);
    var g = parseInt(hex.slice(2, 4), 16);
    var b = parseInt(hex.slice(4, 6), 16);
    var luma = (0.299 * r + 0.587 * g + 0.114 * b);
    root.style.setProperty("--accent-contrast", luma > 140 ? "#0b0f17" : "#ffffff");
  }
};

CD.resetCareerState = function () {
  CD.state.career = null;
  CD.state.season = null;
  CD.state.market = null;
  CD.state.overrides = { players: {}, customPlayers: [] };
  CD.state.lastMatch = null;
};

CD.initFreshCareer = function (baseCareer) {
  var c = Object.assign({}, baseCareer);
  var season = CD.state.season;
  var day = (season && typeof season.dayIndex === "number") ? season.dayIndex : 0;
  var derivedWeek = Math.max(1, Math.floor(day / 7) + 1);
  c.funds = 0;
  c.followers = 0;
  c.week = derivedWeek;
  c.relations = {
    coach: 55,
    teammates: 55,
    gm: 50,
    fans: 45,
    media: 50,
    mentor: 70,
    agent: 60
  };
  c.pendingConsequences = [];
  c.eventHistory = {
    recentIds: [],
    cooldowns: {},
    lastEventWeek: 0,
    lastEventGame: 0
  };
  c.weeklyLoad = 0;
  c.training = {
    weekNumber: derivedWeek,
    apMax: 5,
    apLeft: 5,
    physioUsedThisWeek: false,
    xp: {},
    badgeXp: {},
    log: [],
    nextGameBuffs: {
      scoutingBonus: 0,
      overloadSpeedPenalty: 0,
      overloadActive: false
    }
  };
  c.sponsors = {
    active: [],
    offers: [],
    history: []
  };
  c.agent = {
    archetypeId: "local",
    hiredWeek: 1,
    cooldowns: {},
    lastSwitchWeek: -99
  };
  c.rumors = {
    active: [],
    resolved: []
  };
  c.journal = {
    nextSeq: 1,
    entries: []
  };
  // Pack 2 (P2.1 & P2.2): Rivalidades, Arquetipo Takeover y Tendencias de simulación
  c.rivalries = {};
  c.takeoverArchetype = (CD.data && CD.data.rules && CD.data.rules.recommendTakeoverArchetype)
    ? CD.data.rules.recommendTakeoverArchetype(CD.getMyPlayer && CD.getMyPlayer())
    : "sharpshooter";
  c.simTendencies = (CD.data && CD.data.rules && CD.data.rules.normalizeSimTendencies)
    ? CD.data.rules.normalizeSimTendencies(null)
    : { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 };
  // Pack 3: Liga (4/12/30), historial compacto, Salón de la Fama y contrato anual separado
  if (!c.leagueSize) c.leagueSize = 30;
  c.leagueHistory = [];
  c.hallOfFame = [];
  c.teamRetiredJerseys = {};
  c.retirementPrompt = false;
  c.yearsPro = 0;
  c.salaryAnnual = 3000000;
  c.contractYearsLeft = 2;
  // Pack 4: All-Star, ganancias acumuladas, estadísticas de por vida, logros y libro de récords
  c.allStarSeasons = 0;
  c.lifetimeFundsEarned = 0;
  c.lifetimeStats = { gp: 0, pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, tpm: 0, rings: 0, mvps: 0 };
  c.achievements = { unlocked: {}, counters: {} };
  c.recordBook = (CD.career && CD.career.achievements && CD.career.achievements.createDefaultRecordBook)
    ? CD.career.achievements.createDefaultRecordBook()
    : null;
  // Pack 5: Identidad táctica, Teammate Grade, Química de Quintetos, Power Rankings y League Feed
  c.coachingProfile = (CD.career && CD.career.tactics)
    ? CD.career.tactics.getTeamCoachingProfile(c.teamId).id
    : "balanced";
  c.gameplan = { pace: "balanced", shotFocus: "balanced", reboundMode: "balanced", rotationMode: "balanced" };
  c.lineupChemistry = {};
  c.seriesAdjustment = null;
  c.powerRankings = [];
  c.leagueFeed = [];
  c.avgGradeScore = 50;
  c.gradeGames = 0;
  c.bestGradeScore = 50;
  // Pack 6: Copa de Mitad de Temporada, Load Management y estilo personal 2D/PNG
  c.cupTitles = 0;
  c.cupMvps = 0;
  c.restGames = 0;
  c.prevPlayedDay = null;
  c.style = { jerseyNumber: 23, headband: false, armSleeve: "none" };
  c.editedInSandbox = false;
  // Pack Vestuario (v14): Autoridad del DT, Oficina (DT/Directiva), Promesas, Reclamos Formales y Dirección del Club
  c.coachProfiles = {};
  c.coachDirectives = [];
  c.disciplineStrikes = 0;
  c.promises = [];
  c.grievanceCases = [];
  c.clubDirection = {};
  c.officeState = {
    lastDirectiveWeek: 0, lastPetitionDay: {}, lastGrievanceDay: -99,
    suspendedGames: 0, minutesPenalty: null, activeRoleAssignment: null,
    positionOverride: null, pendingProveIt: null, lowMinutesHighGradeStreak: 0,
    talkedCoachDay: -99, activeScouts: [], marketLog: [], tradeRequest: null, history: []
  };
  return c;
};
