window.CD = window.CD || {};

CD.state = {
  saveVersion: 5,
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
    tutorialSeen: false
  },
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
  return teams[0] || null;
};

CD.getAllPlayers = function () {
  var base = (CD.data && CD.data.players) || [];
  var overrides = (CD.state.overrides && CD.state.overrides.players) || {};
  var custom = (CD.state.overrides && CD.state.overrides.customPlayers) || [];
  var result = [];
  for (var i = 0; i < base.length; i++) {
    var p = base[i];
    if (overrides[p.id]) {
      var merged = Object.assign({}, p, overrides[p.id]);
      if (p.attr && overrides[p.id].attr) {
        merged.attr = Object.assign({}, p.attr, overrides[p.id].attr);
      }
      if (p.badges && !overrides[p.id].badges) {
        merged.badges = p.badges;
      }
      result.push(merged);
    } else {
      result.push(p);
    }
  }
  for (var j = 0; j < custom.length; j++) {
    result.push(custom[j]);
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
  return c;
};
