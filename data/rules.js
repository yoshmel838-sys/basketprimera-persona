window.CD = window.CD || {};
CD.data = CD.data || {};

CD.data.rules = {
  season: "2026-27",
  salaryCap: 164.961,
  luxuryTax: 200.428,
  firstApron: 209.015,
  secondApron: 221.686,
  attrMin: 25,
  attrMax: 99,
  shotClockSeconds: 24,
  shotClockResetShort: 14,
  foulOutLimit: 6,
  teamFoulsBonus: 5,
  validDifficulties: ["rookie", "pro", "star", "hof"],
  validAnimSpeeds: ["normal", "fast", "instant"],
  difficultyLabels: {
    rookie: "Novato",
    pro: "Pro",
    star: "Estrella",
    hof: "Salón de la Fama"
  },
  difficulties: {
    rookie: {
      id: "rookie",
      label: "Novato",
      defMult: 0.80,
      closeoutProb: 0.35,
      stealTend: 0.08,
      helpTend: 0.25,
      greenWidthMult: 1.12,
      repeatReadBonus: 0,
      repeatInterceptBonus: 0,
      doubleTeamAllowed: false
    },
    pro: {
      id: "pro",
      label: "Pro",
      defMult: 0.95,
      closeoutProb: 0.55,
      stealTend: 0.13,
      helpTend: 0.45,
      greenWidthMult: 1.00,
      repeatReadBonus: 8,
      repeatInterceptBonus: 0.06,
      doubleTeamAllowed: false
    },
    star: {
      id: "star",
      label: "Estrella",
      defMult: 1.05,
      closeoutProb: 0.72,
      stealTend: 0.19,
      helpTend: 0.65,
      greenWidthMult: 0.92,
      repeatReadBonus: 12,
      repeatInterceptBonus: 0.12,
      doubleTeamAllowed: true
    },
    hof: {
      id: "hof",
      label: "Salón de la Fama",
      defMult: 1.18,
      closeoutProb: 0.88,
      stealTend: 0.26,
      helpTend: 0.82,
      greenWidthMult: 0.85,
      repeatReadBonus: 15,
      repeatInterceptBonus: 0.18,
      doubleTeamAllowed: true
    }
  },
  defenseProfiles: {
    lockdown: { id: "lockdown", label: "Candado Perimetral", perimBonus: 10, intBonus: 0, stealBonus: 0.04, helpBonus: 0, interceptBonus: 0, cornerThreeGap: 0, contestBonus: 0, foulBonus: 0 },
    rim_protector: { id: "rim_protector", label: "Protector de Aro", perimBonus: 0, intBonus: 12, stealBonus: 0, helpBonus: 6, interceptBonus: 0, cornerThreeGap: 0, contestBonus: 0, foulBonus: 0 },
    interceptor: { id: "interceptor", label: "Ladrón de Líneas", perimBonus: 0, intBonus: 0, stealBonus: 0.02, helpBonus: 0, interceptBonus: 0.07, cornerThreeGap: 0, contestBonus: 0, foulBonus: 0 },
    helper: { id: "helper", label: "Ayudante / Flotante", perimBonus: 0, intBonus: 0, stealBonus: 0, helpBonus: 8, interceptBonus: 0, cornerThreeGap: -4, contestBonus: 0, foulBonus: 0 },
    physical: { id: "physical", label: "Físico / Agresivo", perimBonus: 0, intBonus: 0, stealBonus: 0, helpBonus: 0, interceptBonus: 0, cornerThreeGap: 0, contestBonus: 6, foulBonus: 0.08 }
  },
  shotBasesV2: {
    rim: 0.56,
    mid: 0.42,
    three: 0.37,
    three_open: 0.37,
    three_moving: 0.32
  },
  badgeBonusCap: 0.18,
  badgeTierBonus: { 1: 0.03, 2: 0.06, 3: 0.10, 4: 0.14 },
  badgeTierNames: { 1: "Bronce", 2: "Plata", 3: "Oro", 4: "Salón de la Fama" },
  badges: [
    { id: "posterizer", name: "Mate Feroz", trigger: "dunk", desc: "Aumenta eficacia en volcadas y contacto al aro." },
    { id: "dimer", name: "Base Organizador", trigger: "pass", desc: "Mejora el tiro del compañero tras tu pase." },
    { id: "sharpshooter", name: "Francotirador", trigger: "three", desc: "Bonus en triples abiertos o tras bloqueo." },
    { id: "mid_magician", name: "Anotador de Media", trigger: "mid", desc: "Bonus en tiros de media distancia y fadeaway." },
    { id: "finisher", name: "Finalizador", trigger: "rim", desc: "Mejora bandejas y floaters cerca del aro." },
    { id: "ankle_breaker", name: "Rompetobillos", trigger: "iso", desc: "Mejora separación y tiro tras bote." },
    { id: "clamps", name: "Muro Perimetral", trigger: "perim_d", desc: "Aumenta contestación exterior." },
    { id: "interceptor", name: "Ladrón", trigger: "steal", desc: "Aumenta probabilidad de robo." },
    { id: "rim_protector", name: "Protector del Aro", trigger: "block", desc: "Aumenta tapones y defensa interior." },
    { id: "rebound_chaser", name: "Imán de Rebotes", trigger: "rebound", desc: "Aumenta peso en el rebote." },
    { id: "tireless", name: "Motor Incansable", trigger: "stamina", desc: "Reduce el drenaje de fatiga." },
    { id: "clutch_shooter", name: "Sangre Fría", trigger: "clutch", desc: "Bonus en momentos clutch y TL decisivos." },
    { id: "corner_spec", name: "Especialista Esquina", trigger: "three", desc: "Extra en triples tras pase." },
    { id: "post_spin", name: "Técnico de Poste", trigger: "post", desc: "Bonus en gancho y movimientos de poste." },
    { id: "lob_city", name: "Socio de Alley-Oop", trigger: "alley_oop", desc: "Bonus en alley-oops." },
    { id: "giant_slayer", name: "Matagigantes", trigger: "rim", desc: "Reduce contestación rival en penetración." },
    { id: "floor_general", name: "General de Pista", trigger: "pass", desc: "Mejora la eficiencia ofensiva tras pase." },
    { id: "pogo_stick", name: "Muelle", trigger: "rebound", desc: "Recupera antes en rebotes y tapones." },
    { id: "pick_pocket", name: "Carterista", trigger: "steal", desc: "Robos al bote con menor falta." },
    { id: "green_machine", name: "Máquina Verde", trigger: "green", desc: "Extra de confianza al encadenar tiros." }
  ],
  takeover: {
    max: 100,
    durationPossessions: 5,
    cooldownPossessions: 2,
    drainPerPossession: 20,
    bonusExtendMax: 5,
    attrBonus: 9,
    greenWidthMult: 1.15,
    gains: {
      make2: 10,
      make3: 15,
      greenBonus2: 4,
      greenBonus3: 5,
      assist: 10,
      defReb: 5,
      offReb: 8,
      steal: 18,
      block: 16,
      goodContest: 7,
      ftMade: 3
    },
    losses: {
      miss: 6,
      turnover: 14,
      foul: 10,
      easyAllowed: 5,
      inactivity: 2
    }
  },
  getDifficultyConfig: function (diffId) {
    var d = diffId === "normal" ? "pro" : diffId;
    return this.difficulties[d] || this.difficulties.pro;
  },
  baseMakePct: {
    rim: 0.58,
    mid: 0.42,
    three: 0.35
  },
  timing: {
    greenBase: 0.070,
    goodExtra: 0.140,
    greenMin: 0.025,
    greenMax: 0.120,
    goodMax: 0.300,
    assistGoodMax: 0.340,
    stealBase: { rookie: 0.055, pro: 0.040, star: 0.030, hof: 0.022 },
    stealGoodCaps: { rookie: 0.160, pro: 0.125, star: 0.100, hof: 0.080 },
    falloffWidth: 0.25,
    greenBonus: 0.20,
    missPenalty: 0.12,
    timingScale: 0.15
  },
  fatigue: {
    // Mantenidas para compatibilidad de lectura legacy
    penaltyStart: 30,
    penaltyFactor: 0.25,
    // Escala Parte 1 (Energía 0..100)
    energyPenaltyThreshold: 75,
    energyPenaltyMax: 0.20,
    energyPenaltyExponent: 1.4,
    drainMin: 0.2,
    drainMax: 6.0,
    drainBase: 0.9,
    drainUsageBonus: 0.4,
    drainPressBonus: 0.3,
    drainStaminaFactor: 0.4,
    drainTakeoverMult: 0.5,
    benchRecoveryBase: 2.5,
    quarterRecovery: 12,
    halftimeRecovery: 25,
    timeoutRecovery: 14,
    autoSubEnergyThreshold: 35,
    // Curva lineal preparada para Parte 3 (faltas) y pérdidas por baja energía:
    // faltas < 50: +3% (en 50) -> +14% (en 0); pérdidas < 30: +6% (en 30) -> +12% (en 0)
    foulExtraThreshold: 50,
    foulExtraMin: 0.03,
    foulExtraMax: 0.14,
    tovExtraThreshold: 30,
    tovExtraMin: 0.06,
    tovExtraMax: 0.12
  },
  timeoutBoosts: {
    lockdown: {
      id: "lockdown",
      name: "Cerrojo defensivo",
      desc: "+8% contestación durante 3 posesiones",
      contestBonus: 0.08,
      shotBonus: 0,
      tovMult: 1.0,
      possessions: 3
    },
    execution: {
      id: "execution",
      name: "Ejecución ofensiva",
      desc: "+6% acierto en tiros de jugada durante 3 posesiones",
      contestBonus: 0,
      shotBonus: 0.06,
      tovMult: 1.0,
      possessions: 3
    },
    ballcare: {
      id: "ballcare",
      name: "Cuidar el balón",
      desc: "-20% probabilidad de pérdida durante 3 posesiones",
      contestBonus: 0,
      shotBonus: 0,
      tovMult: 0.80,
      possessions: 3
    }
  },
  pacing: {
    // Objetivo ~14.4s por posesión individual => ~100 pos/equipo en 48 min, ~25 en 12 min (3 min/cuarto)
    targetSecondsPerPossession: 14.4
  },
  getScaledRules: function (quarterMinutes) {
    var qMin = Number(quarterMinutes) || 3;
    if (qMin < 1) qMin = 1;
    var quarterSeconds = Math.round(qMin * 60);
    var otSeconds = Math.max(60, Math.round(quarterSeconds * (5 / 12)));
    var ventanaFinal2 = Math.max(30, Math.round(quarterSeconds * (2 / 12)));
    var ventanaFinal3 = Math.max(45, Math.round(quarterSeconds * (3 / 12)));

    var timeoutsTotales = Math.max(3, Math.round(7 * (qMin / 12)));
    var timeoutsQ4Max = Math.min(timeoutsTotales, Math.max(2, Math.round(4 * (qMin / 12))));
    var timeoutsFinal3Max = 2;
    var timeoutsOTMax = 2;

    var bonusQuarter, bonusOT;
    if (qMin >= 12) {
      bonusQuarter = 5;
      bonusOT = 4;
    } else if (qMin >= 4) {
      bonusQuarter = 4;
      bonusOT = 3;
    } else {
      bonusQuarter = 3;
      bonusOT = 2;
    }

    var estimatedPoss = Math.max(15, Math.round(100 * (qMin / 12)));
    var escalaPos = 100 / estimatedPoss;

    return {
      quarterMinutes: qMin,
      quarterSeconds: quarterSeconds,
      otSeconds: otSeconds,
      ventanaFinal2: ventanaFinal2,
      ventanaFinal3: ventanaFinal3,
      timeoutsTotales: timeoutsTotales,
      timeoutsQ4Max: timeoutsQ4Max,
      timeoutsFinal3Max: timeoutsFinal3Max,
      timeoutsOTMax: timeoutsOTMax,
      bonusQuarter: bonusQuarter,
      bonusOT: bonusOT,
      bonusFinal2: 2,
      estimatedPoss: estimatedPoss,
      escalaPos: escalaPos
    };
  },
  calendar: [
    { date: "2026-10-20", label: "Inicio de temporada" },
    { date: "2026-12-15", label: "Agentes libres traspasables" },
    { date: "2027-01-05", label: "Contratos de 10 días" },
    { date: "2027-01-10", label: "Contratos garantizados" },
    { date: "2027-02-11", label: "Trade Deadline" },
    { date: "2027-03-01", label: "Límite waivers playoffs" },
    { date: "2027-04-11", label: "Fin temporada regular" },
    { date: "2027-04-13", label: "Inicio Play-In" }
  ],
  archetypes: [
    {
      id: "creator",
      name: "Creador de juego",
      desc: "Excelente bote, pase y tiro exterior.",
      bonus: { handle: 8, pass: 8, three: 4, iq: 4 }
    },
    {
      id: "scorer",
      name: "Anotador puro",
      desc: "Dominante en media distancia, triples y finalización.",
      bonus: { mid: 8, three: 6, layup: 5, clutch: 5 }
    },
    {
      id: "slasher",
      name: "Finalizador explosivo",
      desc: "Velocidad, salto y volcadas imparables.",
      bonus: { dunk: 10, layup: 6, speed: 5, vertical: 5 }
    },
    {
      id: "twoway",
      name: "Dos vías",
      desc: "Equilibrio entre defensa perimetral y tiro.",
      bonus: { perimeterD: 8, steal: 6, three: 5, stamina: 5 }
    },
    {
      id: "interior",
      name: "Fuerza interior",
      desc: "Rebote, tapones y dominio en la pintura.",
      bonus: { post: 7, interiorD: 7, defReb: 6, block: 6, strength: 5 }
    }
  ],
  positions: ["PG", "SG", "SF", "PF", "C"],

  // Pack 2 + Pack Editor: 8 Arquetipos de Takeover elegibles
  takeoverArchetypes: [
    { id: "sharpshooter", name: "Tirador Élite", icon: "🎯", short: "Tiro", color: "#38bdf8", bonuses: { three: 9, mid: 8, offBall: 7 } },
    { id: "slasher", name: "Finalizador", icon: "⚡", short: "Aro", color: "#f97316", bonuses: { dunk: 9, layup: 9, speed: 7, vertical: 6 } },
    { id: "playmaker", name: "Director de Juego", icon: "🧠", short: "Pase", color: "#a78bfa", bonuses: { pass: 9, handle: 9, speed: 6, iq: 5 } },
    { id: "lockdown", name: "Candado Perimetral", icon: "🔒", short: "Def.", color: "#2ec27e", bonuses: { perimeterD: 9, steal: 9, speed: 7, strength: 5 } },
    { id: "rim_protector", name: "Protector de Aro", icon: "🛡️", short: "Aro D.", color: "#f5c518", bonuses: { interiorD: 9, block: 9, defReb: 8, strength: 6 } },
    { id: "shot_creator", name: "Creador de Tiros", icon: "✨", short: "PullUp", color: "#ec4899", bonuses: { pullUp: 9, mid: 8, handle: 7, postFade: 6 } },
    { id: "glass_cleaner", name: "Dominador de Tableros", icon: "🧱", short: "Reb.", color: "#14b8a6", bonuses: { offReb: 9, defReb: 9, strength: 7, hustle: 6 } },
    { id: "post_scorer", name: "Artista del Poste", icon: "🏹", short: "Poste", color: "#eab308", bonuses: { post: 9, postFade: 8, closeShot: 8, strength: 6 } }
  ],
  getTakeoverArchetype: function (id) {
    var list = this.takeoverArchetypes || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return list[0] || { id: "sharpshooter", name: "Tirador Élite", icon: "🎯", short: "Tiro", color: "#38bdf8", bonuses: { three: 9, mid: 8, offBall: 7 } };
  },
  recommendTakeoverArchetype: function (player) {
    if (!player || !player.attr) return "sharpshooter";
    var a = player.attr;
    var scores = {
      sharpshooter: (a.three || 60) + (a.mid || 60) * 0.8 + (a.offBall || 60) * 0.5,
      slasher: (a.dunk || 60) + (a.layup || 60) * 0.9 + (a.vertical || 60) * 0.4,
      playmaker: (a.pass || 60) + (a.handle || 60) * 0.9 + (a.iq || 60) * 0.4,
      lockdown: (a.perimeterD || 60) + (a.steal || 60) * 0.9 + (a.speed || 60) * 0.4,
      rim_protector: (a.interiorD || 60) + (a.block || 60) * 0.9 + (a.defReb || 60) * 0.5
    };
    var bestId = "sharpshooter";
    var bestVal = -1;
    for (var k in scores) {
      if (Object.prototype.hasOwnProperty.call(scores, k) && scores[k] > bestVal) {
        bestVal = scores[k];
        bestId = k;
      }
    }
    return bestId;
  },

  // Pack 2 (P2.1): Tendencias personales de simulación (suma exacta = 100 enteros)
  simTendencyPresets: [
    { id: "balanced", name: "Equilibrado", values: { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 } },
    { id: "shooter", name: "Tirador Exterior", values: { drive: 12, three: 48, mid: 18, post: 5, pass: 17, foul: 25, gamble: 30 } },
    { id: "playmaker", name: "Director / Pasador", values: { drive: 20, three: 20, mid: 15, post: 5, pass: 40, foul: 24, gamble: 34 } },
    { id: "slasher", name: "Explosivo al Aro", values: { drive: 48, three: 14, mid: 14, post: 10, pass: 14, foul: 34, gamble: 38 } },
    { id: "interior", name: "Dominio Interior", values: { drive: 26, three: 6, mid: 16, post: 40, pass: 12, foul: 42, gamble: 22 } },
    { id: "shot_creator", name: "Creador de Tiros", values: { drive: 20, three: 32, mid: 28, post: 8, pass: 12, foul: 26, gamble: 30 } },
    { id: "three_d", name: "3 & D", values: { drive: 16, three: 44, mid: 14, post: 6, pass: 20, foul: 30, gamble: 34 } },
    { id: "point_big", name: "Point Center", values: { drive: 18, three: 14, mid: 18, post: 26, pass: 24, foul: 32, gamble: 22 } }
  ],
  normalizeSimTendencies: function (raw) {
    var keys = ["drive", "three", "mid", "post", "pass"];
    var def = { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 };
    var src = (raw && typeof raw === "object") ? raw : def;
    var clamped = {};
    var sum = 0;
    var i, k, v;
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      v = Number(src[k]);
      if (!Number.isFinite(v)) v = def[k];
      if (v < 5) v = 5;
      if (v > 85) v = 85;
      clamped[k] = v;
      sum += v;
    }
    var floors = {};
    var rems = [];
    var floorSum = 0;
    for (i = 0; i < keys.length; i++) {
      k = keys[i];
      var exact = (clamped[k] / sum) * 100;
      var fl = Math.floor(exact);
      floors[k] = fl;
      floorSum += fl;
      rems.push({ key: k, rem: exact - fl, raw: clamped[k] });
    }
    rems.sort(function (a, b) {
      if (Math.abs(b.rem - a.rem) > 1e-9) return b.rem - a.rem;
      return b.raw - a.raw;
    });
    var leftover = 100 - floorSum;
    for (i = 0; i < leftover; i++) {
      floors[rems[i % rems.length].key] += 1;
    }
    var foul = Number(src.foul);
    if (!Number.isFinite(foul)) foul = 30;
    foul = Math.round(Math.max(10, Math.min(80, foul)));
    var gamble = Number(src.gamble);
    if (!Number.isFinite(gamble)) gamble = 30;
    gamble = Math.round(Math.max(10, Math.min(80, gamble)));
    return {
      drive: floors.drive,
      three: floors.three,
      mid: floors.mid,
      post: floors.post,
      pass: floors.pass,
      foul: foul,
      gamble: gamble
    };
  }
};
