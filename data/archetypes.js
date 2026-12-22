window.CD = window.CD || {};
CD.data = CD.data || {};

// Pack Editor Ampliado (PE.1 & PE.2):
// 32 atributos (23 base + 9 sub-atributos reales), 18 arquetipos + Modo Híbrido (60/40),
// Perfil físico con topes reales, Paquetes de Firmas, Presets rápidos y Radar SVG de 6 ejes.
(function () {
  function clamp(v, min, max) {
    var n = Number(v);
    if (!Number.isFinite(n)) return min;
    return n < min ? min : (n > max ? max : n);
  }
  function ri(v, min, max) { return Math.round(clamp(v, min, max)); }

  var BASE_ATTR_KEYS = [
    "closeShot", "layup", "dunk", "post", "mid", "three", "ft",
    "handle", "pass", "offBall", "offReb", "defReb",
    "perimeterD", "interiorD", "steal", "block",
    "speed", "strength", "vertical", "stamina", "durability", "clutch", "iq"
  ];

  var SUB_ATTR_DEFS = [
    { key: "drawFoul", block: "Finalización", label: "Provocar faltas" },
    { key: "contactFinish", block: "Finalización", label: "Finalización en contacto" },
    { key: "pullUp", block: "Tiro", label: "Tiro tras bote" },
    { key: "postFade", block: "Tiro", label: "Tiro en retirada (poste)" },
    { key: "speedWithBall", block: "Creación", label: "Velocidad con balón" },
    { key: "ballSecurity", block: "Creación", label: "Seguridad de balón" },
    { key: "lateralQuickness", block: "Defensa", label: "Rapidez lateral" },
    { key: "helpD", block: "Defensa", label: "Defensa de ayuda" },
    { key: "hustle", block: "Físico / Mental", label: "Esfuerzo / Lucha" }
  ];

  var ALL_ATTR_META = [
    { key: "closeShot", block: "Finalización", label: "Tiro cercano", sub: false },
    { key: "layup", block: "Finalización", label: "Bandeja", sub: false },
    { key: "dunk", block: "Finalización", label: "Volcada / Mate", sub: false },
    { key: "post", block: "Finalización", label: "Juego en poste", sub: false },
    { key: "drawFoul", block: "Finalización", label: "Provocar faltas", sub: true },
    { key: "contactFinish", block: "Finalización", label: "Fin. en contacto", sub: true },
    { key: "mid", block: "Tiro", label: "Media distancia", sub: false },
    { key: "three", block: "Tiro", label: "Triple", sub: false },
    { key: "ft", block: "Tiro", label: "Tiro libre", sub: false },
    { key: "pullUp", block: "Tiro", label: "Tiro tras bote", sub: true },
    { key: "postFade", block: "Tiro", label: "Retirada (poste)", sub: true },
    { key: "handle", block: "Creación", label: "Manejo de balón", sub: false },
    { key: "pass", block: "Creación", label: "Pase / Visión", sub: false },
    { key: "offBall", block: "Creación", label: "Mov. sin balón", sub: false },
    { key: "speedWithBall", block: "Creación", label: "Vel. con balón", sub: true },
    { key: "ballSecurity", block: "Creación", label: "Seg. de balón", sub: true },
    { key: "perimeterD", block: "Defensa", label: "Def. perimetral", sub: false },
    { key: "interiorD", block: "Defensa", label: "Def. interior", sub: false },
    { key: "steal", block: "Defensa", label: "Robo", sub: false },
    { key: "block", block: "Defensa", label: "Tapón", sub: false },
    { key: "lateralQuickness", block: "Defensa", label: "Rapidez lateral", sub: true },
    { key: "helpD", block: "Defensa", label: "Def. de ayuda", sub: true },
    { key: "offReb", block: "Rebote", label: "Rebote ofensivo", sub: false },
    { key: "defReb", block: "Rebote", label: "Rebote defensivo", sub: false },
    { key: "speed", block: "Físico / Mental", label: "Velocidad", sub: false },
    { key: "strength", block: "Físico / Mental", label: "Fuerza", sub: false },
    { key: "vertical", block: "Físico / Mental", label: "Salto vertical", sub: false },
    { key: "stamina", block: "Físico / Mental", label: "Resistencia", sub: false },
    { key: "durability", block: "Físico / Mental", label: "Durabilidad", sub: false },
    { key: "clutch", block: "Físico / Mental", label: "Clutch", sub: false },
    { key: "iq", block: "Físico / Mental", label: "IQ Baloncesto", sub: false },
    { key: "hustle", block: "Físico / Mental", label: "Esfuerzo / Lucha", sub: true }
  ];

  // Derivación exacta de los 9 sub-atributos (clamp 25..99)
  function deriveSubAttrs(attr) {
    var a = attr || {};
    var g = function (k, d) { var v = Number(a[k]); return Number.isFinite(v) ? v : (d || 65); };
    return {
      drawFoul: ri(g("layup") * 0.50 + g("strength") * 0.30 + g("iq") * 0.20, 25, 99),
      contactFinish: ri(g("dunk") * 0.35 + g("layup") * 0.30 + g("strength") * 0.20 + g("vertical") * 0.15, 25, 99),
      pullUp: ri(g("mid") * 0.40 + g("three") * 0.30 + g("handle") * 0.30, 25, 99),
      postFade: ri(g("post") * 0.50 + g("mid") * 0.35 + g("closeShot") * 0.15, 25, 99),
      speedWithBall: ri(g("speed") * 0.60 + g("handle") * 0.40, 25, 99),
      ballSecurity: ri(g("handle") * 0.50 + g("pass") * 0.30 + g("strength") * 0.20, 25, 99),
      lateralQuickness: ri(g("perimeterD") * 0.60 + g("speed") * 0.40, 25, 99),
      helpD: ri(g("iq") * 0.40 + g("perimeterD") * 0.35 + g("interiorD") * 0.25, 25, 99),
      hustle: ri(g("stamina") * 0.45 + g("strength") * 0.30 + g("offReb") * 0.25, 25, 99)
    };
  }

  function ensureAll32Attrs(attr, forceDeriveMissingOnly) {
    var out = Object.assign({}, attr || {});
    var derived = deriveSubAttrs(out);
    for (var k in derived) {
      if (!Object.prototype.hasOwnProperty.call(derived, k)) continue;
      if (!forceDeriveMissingOnly || !Number.isFinite(Number(out[k]))) {
        out[k] = derived[k];
      } else {
        out[k] = ri(out[k], 25, 99);
      }
    }
    return out;
  }

  // Perfil físico -> modificadores de topes (caps)
  function cmToFeetInches(cm) {
    var totalIn = Math.round((Number(cm) || 198) / 2.54);
    return Math.floor(totalIn / 12) + "'" + (totalIn % 12) + '"';
  }

  function neutralWeightForHeight(heightCm) {
    return Math.round(clamp((Number(heightCm) || 198) - 105, 74, 130));
  }

  function calcPhysicalCapMods(bio) {
    var b = bio || {};
    var h = clamp(Number(b.heightCm) || 198, 175, 224);
    var neutralWing = h + 5;
    var wing = clamp(Number(b.wingspanCm) || neutralWing, h - 8, h + 20);
    var wingDelta = wing - neutralWing;
    var wingSteps = clamp(Math.trunc(wingDelta / 4), -4, 4);

    var nWeight = neutralWeightForHeight(h);
    var w = clamp(Number(b.weightKg) || nWeight, 74, 138);
    var wDelta = w - nWeight;

    var mods = {};
    if (wingSteps !== 0) {
      mods.block = (mods.block || 0) + wingSteps;
      mods.steal = (mods.steal || 0) + wingSteps;
      mods.interiorD = (mods.interiorD || 0) + wingSteps;
      mods.defReb = (mods.defReb || 0) + wingSteps;
      mods.offReb = (mods.offReb || 0) + wingSteps;
      mods.three = (mods.three || 0) - wingSteps;
      mods.mid = (mods.mid || 0) - wingSteps;
      mods.ft = (mods.ft || 0) - wingSteps;
    }
    if (wDelta >= 10) {
      mods.strength = (mods.strength || 0) + 2;
      mods.post = (mods.post || 0) + 2;
      mods.interiorD = (mods.interiorD || 0) + 1;
      mods.defReb = (mods.defReb || 0) + 1;
      mods.speed = (mods.speed || 0) - 2;
      mods.vertical = (mods.vertical || 0) - 1;
      mods.lateralQuickness = (mods.lateralQuickness || 0) - 1;
    } else if (wDelta <= -8) {
      mods.speed = (mods.speed || 0) + 2;
      mods.vertical = (mods.vertical || 0) + 1;
      mods.lateralQuickness = (mods.lateralQuickness || 0) + 1;
      mods.strength = (mods.strength || 0) - 2;
      mods.post = (mods.post || 0) - 1;
      mods.interiorD = (mods.interiorD || 0) - 1;
    }
    return { mods: mods, wingSteps: wingSteps, weightDelta: wDelta, neutralWingspan: neutralWing, neutralWeight: nWeight };
  }

  function makeCapProfile(overrides) {
    var base = {
      closeShot: 78, layup: 78, dunk: 74, post: 66, drawFoul: 76, contactFinish: 74,
      mid: 78, three: 76, ft: 80, pullUp: 76, postFade: 68,
      handle: 76, pass: 76, offBall: 78, speedWithBall: 76, ballSecurity: 76,
      perimeterD: 76, interiorD: 68, steal: 74, block: 64, lateralQuickness: 76, helpD: 76,
      offReb: 64, defReb: 72,
      speed: 80, strength: 72, vertical: 78, stamina: 86, durability: 90, clutch: 80, iq: 82, hustle: 78
    };
    return Object.assign(base, overrides || {});
  }

  function makeBaseFromCaps(caps, offset) {
    var d = offset || 14;
    var out = {};
    for (var i = 0; i < ALL_ATTR_META.length; i++) {
      var k = ALL_ATTR_META[i].key;
      out[k] = ri((caps[k] || 72) - d, 48, 80);
    }
    return out;
  }

  function archDef(id, name, shortName, category, posRec, desc, badges, to, tend, capOv) {
    var caps = makeCapProfile(capOv);
    return {
      id: id,
      name: name,
      shortName: shortName,
      category: category,
      positionsRecommended: posRec,
      shortDesc: desc,
      badgeAffinity: badges,
      defaultTakeover: to,
      defaultTendencies: tend,
      capAttr: caps,
      baseAttr: makeBaseFromCaps(caps, 14)
    };
  }

  // 18 arquetipos curados (8 Guards + 4 Wings + 6 Bigs) usando IDs reales de CD.data.badges
  var ARCHETYPES = [
    // Guards (8)
    archDef("sharpshooter", "Francotirador de Rango Ilimitado", "Tirador", "Guard", ["PG", "SG"], "Élite en triple, pull-up y espaciado; defensa justa.", ["sharpshooter", "corner_spec", "green_machine"], "sharpshooter", { drive: 12, three: 48, mid: 18, post: 5, pass: 17, foul: 24, gamble: 28 }, { three: 96, pullUp: 92, offBall: 94, ft: 95, mid: 88, perimeterD: 76, lateralQuickness: 76, block: 55, interiorD: 56 }),
    archDef("shot_creator", "Creador de Tiros", "Creador", "Guard", ["PG", "SG"], "Letal tras bote con media distancia, triple y fadeaway.", ["mid_magician", "ankle_breaker", "clutch_shooter"], "shot_creator", { drive: 20, three: 32, mid: 28, post: 8, pass: 12, foul: 26, gamble: 30 }, { pullUp: 95, mid: 95, handle: 92, postFade: 89, three: 88, speedWithBall: 90, offBall: 86, interiorD: 58 }),
    archDef("floor_general", "Director de Juego", "Director", "Guard", ["PG"], "Pase, manejo, seguridad de balón e IQ de élite.", ["dimer", "floor_general", "ankle_breaker"], "playmaker", { drive: 18, three: 20, mid: 16, post: 5, pass: 41, foul: 22, gamble: 32 }, { pass: 96, handle: 95, ballSecurity: 94, iq: 95, speedWithBall: 92, three: 84, steal: 84, post: 58, block: 54 }),
    archDef("pure_slasher", "Finalizador Explosivo", "Finalizador", "Guard", ["PG", "SG"], "Ataque imparable al aro con mates y contacto.", ["posterizer", "finisher", "lob_city"], "slasher", { drive: 50, three: 14, mid: 14, post: 8, pass: 14, foul: 34, gamble: 36 }, { dunk: 96, layup: 94, contactFinish: 95, vertical: 95, speedWithBall: 93, speed: 93, drawFoul: 90, three: 75 }),
    archDef("perimeter_lock", "Candado Perimetral", "Candado", "Guard", ["PG", "SG"], "Especialista defensivo exterior, rapidez lateral y robos.", ["clamps", "interceptor", "pick_pocket"], "lockdown", { drive: 24, three: 26, mid: 14, post: 6, pass: 30, foul: 36, gamble: 42 }, { perimeterD: 95, lateralQuickness: 95, steal: 94, helpD: 92, speed: 90, hustle: 90, three: 79, handle: 78 }),
    archDef("three_and_d_guard", "Especialista 3 & D", "3 & D", "Guard", ["SG", "SF"], "Triple en esquina y defensa exterior confiable.", ["sharpshooter", "corner_spec", "clamps"], "lockdown", { drive: 18, three: 44, mid: 14, post: 5, pass: 19, foul: 28, gamble: 32 }, { three: 90, perimeterD: 91, lateralQuickness: 89, offBall: 88, steal: 85, hustle: 88, handle: 76, post: 60 }),
    archDef("all_around_pg", "Base Híbrido / Estrella Total", "Estrella", "Guard", ["PG", "SG"], "Equilibrio completo en tiro, creación, aro y defensa.", ["dimer", "finisher", "clutch_shooter"], "playmaker", { drive: 26, three: 26, mid: 18, post: 8, pass: 22, foul: 28, gamble: 32 }, { three: 87, mid: 86, layup: 87, dunk: 82, handle: 89, pass: 88, speedWithBall: 88, perimeterD: 84, lateralQuickness: 84, speed: 88, iq: 88 }),
    archDef("two_way_slasher", "Slasher de Dos Vías", "Slasher 2V", "Guard", ["SG", "SF"], "Penetración explosiva más defensa agresiva en perímetro.", ["posterizer", "clamps", "giant_slayer"], "slasher", { drive: 40, three: 18, mid: 14, post: 8, pass: 20, foul: 34, gamble: 38 }, { dunk: 91, layup: 90, contactFinish: 89, perimeterD: 90, lateralQuickness: 90, steal: 88, speed: 90, vertical: 90, three: 76 }),

    // Wings (4)
    archDef("two_way_sharp", "Tirador de Dos Vías", "Tirador 2V", "Wing", ["SG", "SF"], "Espaciado élite combinado con sólida defensa perimetral.", ["sharpshooter", "clamps", "green_machine"], "sharpshooter", { drive: 18, three: 42, mid: 16, post: 6, pass: 18, foul: 26, gamble: 28 }, { three: 92, mid: 86, offBall: 90, perimeterD: 88, lateralQuickness: 86, helpD: 86, ft: 90, interiorD: 72 }),
    archDef("point_forward", "Alero Punto / Creador Total", "Point Fwd", "Wing", ["SF", "PF"], "Visión, manejo y rebote desde el puesto de alero.", ["dimer", "floor_general", "rebound_chaser"], "playmaker", { drive: 26, three: 22, mid: 16, post: 10, pass: 26, foul: 26, gamble: 28 }, { pass: 92, handle: 88, iq: 92, ballSecurity: 88, defReb: 84, layup: 85, perimeterD: 82, three: 82, strength: 80 }),
    archDef("three_level_scorer", "Anotador de Tres Niveles", "3 Niveles", "Wing", ["SF", "SG"], "Peligrando en aro, media distancia, poste y triple.", ["mid_magician", "sharpshooter", "finisher"], "shot_creator", { drive: 24, three: 28, mid: 24, post: 12, pass: 12, foul: 26, gamble: 26 }, { closeShot: 88, mid: 92, pullUp: 90, three: 89, postFade: 88, layup: 87, ft: 88, clutch: 90, interiorD: 70 }),
    archDef("swiss_army_wing", "Alero Versátil / Pegamento", "Versátil", "Wing", ["SF", "PF"], "Ayuda defensiva, esfuerzo, rebote, pase y tiro estable.", ["tireless", "rebound_chaser", "clamps"], "lockdown", { drive: 22, three: 24, mid: 16, post: 10, pass: 28, foul: 28, gamble: 30 }, { helpD: 92, hustle: 94, defReb: 85, perimeterD: 86, interiorD: 80, pass: 84, three: 83, iq: 90, stamina: 92 }),

    // Bigs (6)
    archDef("point_center", "Pívot Creador (Point Center)", "Point C", "Big", ["C", "PF"], "Motor ofensivo interior: pase, poste, IQ y media.", ["dimer", "post_spin", "rebound_chaser"], "playmaker", { drive: 18, three: 16, mid: 20, post: 24, pass: 22, foul: 30, gamble: 22 }, { pass: 92, iq: 94, post: 91, postFade: 90, defReb: 90, closeShot: 90, mid: 85, strength: 88, speed: 68, handle: 78 }),
    archDef("stretch_big", "Unicornio Exterior (Stretch Big)", "Stretch", "Big", ["PF", "C"], "Abre la pista con triple y protege el aro.", ["sharpshooter", "rim_protector", "corner_spec"], "sharpshooter", { drive: 18, three: 40, mid: 20, post: 10, pass: 12, foul: 30, gamble: 22 }, { three: 90, mid: 87, ft: 88, defReb: 86, interiorD: 84, block: 84, closeShot: 82, vertical: 78, handle: 70 }),
    archDef("paint_beast", "Bestia de Pintura", "Pintura", "Big", ["C", "PF"], "Mates, fuerza y dominio absoluto en ambos tableros.", ["posterizer", "rebound_chaser", "pogo_stick"], "glass_cleaner", { drive: 34, three: 5, mid: 10, post: 36, pass: 15, foul: 40, gamble: 22 }, { dunk: 95, contactFinish: 94, offReb: 94, defReb: 94, strength: 95, closeShot: 92, vertical: 86, three: 60, handle: 62 }),
    archDef("rim_protector", "Protector de Aro / Muralla", "Muralla", "Big", ["C", "PF"], "Tapón, defensa interior, ayudas y rebote élite.", ["rim_protector", "pogo_stick", "rebound_chaser"], "rim_protector", { drive: 26, three: 8, mid: 12, post: 28, pass: 26, foul: 38, gamble: 20 }, { block: 96, interiorD: 96, helpD: 94, defReb: 92, vertical: 88, strength: 90, hustle: 90, three: 66 }),
    archDef("post_scorer", "Artista del Poste", "Poste", "Big", ["C", "PF"], "Ganchos, fadeaways, fuerza y capacidad de sacar faltas.", ["post_spin", "mid_magician", "clutch_shooter"], "post_scorer", { drive: 20, three: 8, mid: 22, post: 40, pass: 10, foul: 32, gamble: 20 }, { post: 96, postFade: 95, closeShot: 94, drawFoul: 90, strength: 92, mid: 86, defReb: 84, speed: 68 }),
    archDef("two_way_glass", "Interior de Dos Vías (Glass)", "Glass 2V", "Big", ["PF", "C"], "Rebote, esfuerzo, defensa interior y triple de esquina.", ["rebound_chaser", "rim_protector", "tireless"], "glass_cleaner", { drive: 22, three: 20, mid: 12, post: 24, pass: 22, foul: 36, gamble: 24 }, { offReb: 92, defReb: 95, interiorD: 89, hustle: 94, strength: 88, three: 81, block: 85, helpD: 88 })
  ];

  function getArchetypeById(id) {
    for (var i = 0; i < ARCHETYPES.length; i++) if (ARCHETYPES[i].id === id) return ARCHETYPES[i];
    return ARCHETYPES[0];
  }

  // Modo Híbrido: 60% Primario + 40% Secundario + modificadores físicos
  function computeHybridArchetype(primaryId, secondaryId, bio) {
    var prim = getArchetypeById(primaryId);
    var sec = secondaryId && secondaryId !== primaryId ? getArchetypeById(secondaryId) : null;
    var phys = calcPhysicalCapMods(bio);
    var caps = {};
    var base = {};
    for (var i = 0; i < ALL_ATTR_META.length; i++) {
      var k = ALL_ATTR_META[i].key;
      var rawCap = sec
        ? (prim.capAttr[k] * 0.60 + sec.capAttr[k] * 0.40)
        : prim.capAttr[k];
      caps[k] = ri(rawCap + (phys.mods[k] || 0), 50, 99);
      var rawBase = sec
        ? (prim.baseAttr[k] * 0.60 + sec.baseAttr[k] * 0.40)
        : prim.baseAttr[k];
      base[k] = ri(rawBase, 48, Math.min(82, caps[k]));
    }
    var compositeName = sec ? (prim.shortName + " / " + sec.shortName) : prim.name;
    var badges = prim.badgeAffinity.slice();
    if (sec) {
      sec.badgeAffinity.forEach(function (bid) {
        if (badges.indexOf(bid) < 0) badges.push(bid);
      });
    }
    return {
      primaryId: prim.id,
      secondaryId: sec ? sec.id : null,
      name: compositeName,
      capAttr: caps,
      baseAttr: base,
      physicalMods: phys,
      badgeAffinity: badges,
      defaultTakeover: prim.defaultTakeover,
      defaultTendencies: prim.defaultTendencies
    };
  }

  // Paquetes de Firmas (20 Shot Bases, 15 Dunk Packages, 6 Dribble Styles, 6 Celebrations)
  var SHOT_BASES = [
    { id: 1, label: "Estándar Equilibrada", feel: "equilibrada" },
    { id: 2, label: "Rápida Compacta", feel: "rápida" },
    { id: 3, label: "Salto Alto Clásica", feel: "equilibrada" },
    { id: 4, label: "Arco Elevado", feel: "pausada" },
    { id: 5, label: "Set Shot Preciso", feel: "pausada" },
    { id: 6, label: "Release Lateral", feel: "rápida" },
    { id: 7, label: "Retroceso Suave", feel: "equilibrada" },
    { id: 8, label: "Látigo Rápido", feel: "rápida" },
    { id: 9, label: "Parada y Tiro", feel: "equilibrada" },
    { id: 10, label: "Alta sobre Defensa", feel: "pausada" },
    { id: 11, label: "Tiro en Esquina", feel: "rápida" },
    { id: 12, label: "Mecánica de Alero", feel: "equilibrada" },
    { id: 13, label: "Arco de Pívot", feel: "pausada" },
    { id: 14, label: "Catch & Shoot", feel: "rápida" },
    { id: 15, label: "Fluida de Base", feel: "rápida" },
    { id: 16, label: "Pausa en el Aire", feel: "pausada" },
    { id: 17, label: "Tiro de Dos Tiempos", feel: "equilibrada" },
    { id: 18, label: "Fadeaway Clásico", feel: "pausada" },
    { id: 19, label: "One-Motion Moderna", feel: "rápida" },
    { id: 20, label: "Firma de Leyenda", feel: "equilibrada" }
  ];

  var DUNK_PACKAGES = [
    { id: 1, label: "Una mano básica" },
    { id: 2, label: "Dos manos potente" },
    { id: 3, label: "Tomahawk" },
    { id: 4, label: "Windmill" },
    { id: 5, label: "Reverse" },
    { id: 6, label: "360" },
    { id: 7, label: "Between the Legs" },
    { id: 8, label: "Cradle" },
    { id: 9, label: "Honey Dip" },
    { id: 10, label: "Colgado del aro" },
    { id: 11, label: "Alley-Oop explosivo" },
    { id: 12, label: "Dos pies de potencia" },
    { id: 13, label: "Cockback aéreo" },
    { id: 14, label: "Pump Reverse" },
    { id: 15, label: "Showtime Aéreo" }
  ];

  var DRIBBLE_STYLES = [
    { id: "fundamental", label: "Fundamental" },
    { id: "shifty", label: "Shifty" },
    { id: "powerful", label: "Potente" },
    { id: "elastic", label: "Elástico" },
    { id: "patient", label: "Pausado" },
    { id: "quick", label: "Veloz" }
  ];

  var CELEBRATIONS = [
    { id: "ice", label: "Frío" },
    { id: "flex", label: "Flexión" },
    { id: "three_fingers", label: "Tres dedos" },
    { id: "chest_pound", label: "Golpe al pecho" },
    { id: "shush", label: "Silencio" },
    { id: "sky_scream", label: "Grito al cielo" }
  ];

  // Presets rápidos de Editor Libre (incluye 99 OVR)
  function fillAttrs(val) {
    var o = {};
    for (var i = 0; i < ALL_ATTR_META.length; i++) o[ALL_ATTR_META[i].key] = val;
    return o;
  }
  var QUICK_PRESETS = [
    { id: "star_90", label: "Estrella (90 OVR)", apply: function () { return fillAttrs(89); } },
    { id: "legend_95", label: "Leyenda (95 OVR)", apply: function () { return fillAttrs(94); } },
    { id: "max_99", label: "Máximo (99 OVR)", apply: function () { return fillAttrs(99); } },
    { id: "prospect_72", label: "Promesa (72 OVR)", apply: function () { return fillAttrs(72); } },
    { id: "def_spec", label: "Defensor Especialista", apply: function () { return Object.assign(fillAttrs(72), { perimeterD: 96, interiorD: 88, steal: 94, block: 86, lateralQuickness: 95, helpD: 94, hustle: 94, speed: 88 }); } },
    { id: "pure_shooter", label: "Tirador Puro", apply: function () { return Object.assign(fillAttrs(72), { three: 98, mid: 95, ft: 96, pullUp: 94, offBall: 94, iq: 86 }); } },
    { id: "triple_double", label: "Triple-Doble", apply: function () { return Object.assign(fillAttrs(82), { pass: 95, handle: 92, ballSecurity: 90, offReb: 84, defReb: 92, layup: 90, iq: 94, stamina: 94 }); } }
  ];

  // Radar SVG ligero de 6 ejes
  function renderRadarSvg(attr) {
    var a = attr || {};
    var avg = function (keys) {
      var s = 0, c = 0;
      for (var i = 0; i < keys.length; i++) {
        if (Number.isFinite(Number(a[keys[i]]))) { s += Number(a[keys[i]]); c++; }
      }
      return c ? s / c : 60;
    };
    var axes = [
      { label: "FIN", val: avg(["closeShot", "layup", "dunk", "post", "drawFoul", "contactFinish"]) },
      { label: "TIRO", val: avg(["mid", "three", "ft", "pullUp", "postFade"]) },
      { label: "CRE", val: avg(["handle", "pass", "offBall", "speedWithBall", "ballSecurity"]) },
      { label: "DEF", val: avg(["perimeterD", "interiorD", "steal", "block", "lateralQuickness", "helpD"]) },
      { label: "REB", val: avg(["offReb", "defReb"]) },
      { label: "FÍS", val: avg(["speed", "strength", "vertical", "stamina", "hustle"]) }
    ];
    var cx = 110, cy = 96, R = 64;
    var pt = function (idx, ratio) {
      var ang = (-Math.PI / 2) + (idx * (Math.PI * 2 / 6));
      return (cx + Math.cos(ang) * R * ratio).toFixed(1) + "," + (cy + Math.sin(ang) * R * ratio).toFixed(1);
    };
    var ring = function (r) {
      var p = [];
      for (var i = 0; i < 6; i++) p.push(pt(i, r));
      return p.join(" ");
    };
    var dataPts = axes.map(function (ax, i) { return pt(i, clamp(ax.val / 100, 0.25, 1)); }).join(" ");
    var color = (CD.state && CD.state.settings && CD.state.settings.colorblindMode) ? "#38bdf8" : "#f9a01b";
    var out = [
      '<svg viewBox="0 0 220 192" style="width:100%;max-width:220px;height:auto;display:block;margin:0 auto" role="img" aria-label="Radar de atributos">',
      '<polygon points="' + ring(1) + '" fill="rgba(255,255,255,0.03)" stroke="#334155" stroke-width="1"/>',
      '<polygon points="' + ring(0.66) + '" fill="none" stroke="#334155" stroke-width="0.8"/>',
      '<polygon points="' + ring(0.33) + '" fill="none" stroke="#334155" stroke-width="0.6"/>',
      '<polygon points="' + dataPts + '" fill="' + color + '" fill-opacity="0.32" stroke="' + color + '" stroke-width="2"/>'
    ];
    for (var i = 0; i < 6; i++) {
      var ang = (-Math.PI / 2) + (i * (Math.PI * 2 / 6));
      var lx = (cx + Math.cos(ang) * (R + 18)).toFixed(1);
      var ly = (cy + Math.sin(ang) * (R + 15)).toFixed(1);
      out.push('<text x="' + lx + '" y="' + ly + '" text-anchor="middle" dominant-baseline="middle" fill="#cbd5e1" font-size="9" font-weight="700">' + axes[i].label + ' ' + Math.round(axes[i].val) + '</text>');
    }
    out.push('</svg>');
    return out.join("");
  }

  CD.data.archetypes = ARCHETYPES;
  CD.data.signatures = {
    shotBases: SHOT_BASES,
    dunkPackages: DUNK_PACKAGES,
    dribbleStyles: DRIBBLE_STYLES,
    celebrations: CELEBRATIONS
  };
  CD.data.editorCatalog = {
    BASE_ATTR_KEYS: BASE_ATTR_KEYS,
    SUB_ATTR_DEFS: SUB_ATTR_DEFS,
    ALL_ATTR_META: ALL_ATTR_META,
    QUICK_PRESETS: QUICK_PRESETS,
    deriveSubAttrs: deriveSubAttrs,
    ensureAll32Attrs: ensureAll32Attrs,
    cmToFeetInches: cmToFeetInches,
    neutralWeightForHeight: neutralWeightForHeight,
    calcPhysicalCapMods: calcPhysicalCapMods,
    getArchetypeById: getArchetypeById,
    computeHybridArchetype: computeHybridArchetype,
    renderRadarSvg: renderRadarSvg
  };
})();
