window.CD = window.CD || {};
CD.career = CD.career || {};

// Subfase 5.2: Semana de entrenamiento (5 AP, 10 actividades, CostoXP, badgeXp, weeklyLoad y Semana rápida).
CD.career.training = (function () {
  var AP_MAX = 5;
  var PRIVATE_CAMP_BASE_COST = 1500;
  var BOUTIQUE_DISCOUNT = 0.15;
  var PHYSIO_COST = 800;
  var BADGE_XP_THRESHOLDS = { 1: 150, 2: 220, 3: 300 }; // 1->2, 2->3, 3->4
  var OVR_MILESTONES = [80, 85, 90, 95];

  var GROUPS = {
    shooting: {
      id: "shooting",
      label: "Tiro / Mecánica",
      attrs: ["three", "mid", "ft"],
      badges: ["sharpshooter", "mid_magician", "corner_spec", "green_machine"]
    },
    finishing: {
      id: "finishing",
      label: "Finalización y Físico",
      attrs: ["closeShot", "layup", "dunk", "strength", "vertical"],
      badges: ["posterizer", "finisher", "giant_slayer", "lob_city"]
    },
    defense: {
      id: "defense",
      label: "Defensa y Lectura",
      attrs: ["perimeterD", "interiorD", "steal", "block", "iq"],
      badges: ["clamps", "rim_protector", "interceptor", "pick_pocket"]
    },
    playmaking: {
      id: "playmaking",
      label: "Manejo y Creación",
      attrs: ["handle", "pass", "offBall"],
      badges: ["dimer", "ankle_breaker", "floor_general"]
    }
  };

  var ATTR_LABELS = {
    closeShot: "Tiro corto", layup: "Bandeja", dunk: "Volcada", post: "Poste",
    mid: "Media", three: "Triple", ft: "Libres", handle: "Manejo",
    pass: "Pase", offBall: "Sin balón", offReb: "Reb. of.", defReb: "Reb. def.",
    perimeterD: "Def. perím.", interiorD: "Def. int.", steal: "Robo", block: "Tapón",
    speed: "Velocidad", strength: "Fuerza", vertical: "Salto", stamina: "Resistencia",
    durability: "Durabilidad", clutch: "Clutch", iq: "IQ"
  };

  var ACTIVITIES = [
    {
      id: "shooting", name: "Tiro / Mecánica", icon: "🎯", ap: 1, baseCost: 0, load: 12,
      desc: "+45 XP en Triple, Media y Libres + progreso insignia de tiro.",
      group: "shooting", xpTotal: 45, badgeXp: 25
    },
    {
      id: "finishing", name: "Finalización y Físico", icon: "💪", ap: 1, baseCost: 0, load: 18,
      desc: "+45 XP en Tiro corto, Bandeja, Volcada, Fuerza y Salto + insignia.",
      group: "finishing", xpTotal: 45, badgeXp: 25
    },
    {
      id: "defense", name: "Defensa y Lectura", icon: "🛡️", ap: 1, baseCost: 0, load: 15,
      desc: "+45 XP en Def. perím., Def. int., Robo, Tapón e IQ + insignia.",
      group: "defense", xpTotal: 45, badgeXp: 25
    },
    {
      id: "playmaking", name: "Manejo y Creación", icon: "🎮", ap: 1, baseCost: 0, load: 13,
      desc: "+45 XP en Manejo, Pase y Sin balón + insignia de creación.",
      group: "playmaking", xpTotal: 45, badgeXp: 25
    },
    {
      id: "film", name: "Sesión de Video", icon: "📹", ap: 1, baseCost: 0, load: 2,
      desc: "+30 XP en IQ, +3 Coach y +3% lectura rival en próximo partido.",
      xpMap: { iq: 30 }, rel: { coach: 3 }, scoutingBonus: 0.03
    },
    {
      id: "chemistry", name: "Química / Equipo", icon: "🤝", ap: 1, baseCost: 0, load: 8,
      desc: "+5 Compañeros, +3 Coach y +25 XP en Sin balón y Pase.",
      xpMap: { offBall: 13, pass: 12 }, rel: { teammates: 5, coach: 3 }
    },
    {
      id: "rest", name: "Recuperación / Descanso", icon: "😴", ap: 1, baseCost: 0, load: -30,
      desc: "-30 carga semanal (-33 si Mentor ≥ 75)."
    },
    {
      id: "media", name: "Prensa / Comunidad", icon: "🎤", ap: 1, baseCost: 0, load: 4,
      desc: "+5 Afición, +4 Medios y +80 a +250 seguidores."
    },
    {
      id: "privateCamp", name: "Campamento Privado", icon: "⭐", ap: 2, baseCost: PRIVATE_CAMP_BASE_COST, load: 16,
      desc: "+110 XP en el grupo elegido + bono extra de insignia (-15% con agente Boutique).",
      selectableGroup: true, xpTotal: 110, badgeXp: 55
    },
    {
      id: "physio", name: "Fisioterapia Express", icon: "🩹", ap: 0, baseCost: PHYSIO_COST, load: -35,
      desc: "-35 carga semanal al instante (máx. 1 vez por semana).",
      oncePerWeek: true
    }
  ];

  var QUICK_PROFILES = {
    balanced: { id: "balanced", label: "Equilibrada" },
    development: { id: "development", label: "Desarrollo" },
    rest: { id: "rest", label: "Descanso" }
  };

  function clamp(v, min, max) {
    if (v < min) return min;
    if (v > max) return max;
    return v;
  }

  function deriveWeek(dayIndex) {
    var d = (typeof dayIndex === "number" && Number.isFinite(dayIndex)) ? dayIndex : 0;
    return Math.max(1, Math.floor(Math.max(0, d) / 7) + 1);
  }

  // Costo exacto para subir +1 desde A hasta A+1 (tope 99)
  // 50->50, 60->91, 70->193, 80->346, 90->547, 95->665
  function xpCost(attrVal) {
    var a = clamp(Number(attrVal) || 50, 25, 99);
    return Math.round(50 + Math.pow(Math.max(0, a - 50), 1.8) * 0.65);
  }

  function getCareer() {
    return (CD.state && CD.state.career) ? CD.state.career : null;
  }

  function ensureTraining() {
    var c = getCareer();
    if (!c) return null;
    var season = CD.state.season;
    var dWeek = deriveWeek(season && typeof season.dayIndex === "number" ? season.dayIndex : 0);

    if (!c.training || typeof c.training !== "object") {
      c.training = {
        weekNumber: dWeek,
        apMax: AP_MAX,
        apLeft: AP_MAX,
        physioUsedThisWeek: false,
        xp: {},
        badgeXp: {},
        log: [],
        nextGameBuffs: { scoutingBonus: 0, overloadSpeedPenalty: 0, overloadActive: false }
      };
    } else {
      var tr = c.training;
      if (typeof tr.weekNumber !== "number" || !Number.isFinite(tr.weekNumber) || tr.weekNumber < 1) tr.weekNumber = dWeek;
      tr.apMax = AP_MAX;
      if (typeof tr.apLeft !== "number" || !Number.isFinite(tr.apLeft)) tr.apLeft = AP_MAX;
      tr.apLeft = clamp(Math.round(tr.apLeft), 0, AP_MAX);
      tr.physioUsedThisWeek = !!tr.physioUsedThisWeek;
      if (!tr.xp || typeof tr.xp !== "object") tr.xp = {};
      if (!tr.badgeXp || typeof tr.badgeXp !== "object") tr.badgeXp = {};
      if (!Array.isArray(tr.log)) tr.log = [];
      if (!tr.nextGameBuffs || typeof tr.nextGameBuffs !== "object") {
        tr.nextGameBuffs = { scoutingBonus: 0, overloadSpeedPenalty: 0, overloadActive: false };
      } else {
        tr.nextGameBuffs.scoutingBonus = Number.isFinite(Number(tr.nextGameBuffs.scoutingBonus)) ? Number(tr.nextGameBuffs.scoutingBonus) : 0;
        tr.nextGameBuffs.overloadSpeedPenalty = Number.isFinite(Number(tr.nextGameBuffs.overloadSpeedPenalty)) ? Number(tr.nextGameBuffs.overloadSpeedPenalty) : 0;
        tr.nextGameBuffs.overloadActive = !!tr.nextGameBuffs.overloadActive;
      }
    }
    if (!Number.isFinite(Number(c.weeklyLoad))) c.weeklyLoad = 0;
    c.weeklyLoad = clamp(Math.round(Number(c.weeklyLoad)), 0, 100);
    if (!Number.isFinite(Number(c.funds))) c.funds = 0;
    if (!Number.isFinite(Number(c.followers))) c.followers = 0;
    c.week = c.training.weekNumber;
    return c.training;
  }

  function getActivityCost(activityId) {
    var act = getActivityById(activityId);
    if (!act) return 0;
    if (act.id === "privateCamp") {
      var c = getCareer();
      var isBoutique = !!(c && c.agent && c.agent.archetypeId === "boutique");
      return isBoutique ? Math.round(act.baseCost * (1 - BOUTIQUE_DISCOUNT)) : act.baseCost;
    }
    return act.baseCost || 0;
  }

  function getActivityById(id) {
    for (var i = 0; i < ACTIVITIES.length; i++) {
      if (ACTIVITIES[i].id === id) return ACTIVITIES[i];
    }
    return null;
  }

  function getBadgeName(id) {
    var list = (CD.data && CD.data.rules && CD.data.rules.badges) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i].name;
    }
    return id;
  }

  function writeBackPlayer(player) {
    if (!player || !CD.state || !CD.state.overrides) return;
    var customs = CD.state.overrides.customPlayers || [];
    for (var i = 0; i < customs.length; i++) {
      if (customs[i].id === player.id) {
        customs[i].attr = Object.assign({}, player.attr);
        customs[i].badges = Array.isArray(player.badges) ? player.badges.slice() : [];
        customs[i].ovr = player.ovr;
        return;
      }
    }
    if (!CD.state.overrides.players) CD.state.overrides.players = {};
    CD.state.overrides.players[player.id] = Object.assign({}, CD.state.overrides.players[player.id] || {}, {
      attr: Object.assign({}, player.attr),
      badges: Array.isArray(player.badges) ? player.badges.slice() : [],
      ovr: player.ovr
    });
  }

  function logJournal(cat, title, detail, impact) {
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({
        category: cat,
        title: title,
        detail: detail,
        impactSummary: impact || ""
      });
    }
  }

  function recalcAndPersistOvr(player, reason) {
    var c = getCareer();
    if (!player || !c || !CD.engine || !CD.engine.ratings) return { changed: false, ovr: c ? c.ovr : 75 };
    var oldOvr = player.ovr || c.ovr || 75;
    var newOvr = CD.engine.ratings.calcOvr(player);
    player.ovr = newOvr;
    c.ovr = newOvr;
    writeBackPlayer(player);

    if (newOvr > oldOvr) {
      for (var i = 0; i < OVR_MILESTONES.length; i++) {
        var ms = OVR_MILESTONES[i];
        if (oldOvr < ms && newOvr >= ms) {
          logJournal("Hitos", "¡OVR " + ms + " alcanzado!", "Tu valoración global subió de " + oldOvr + " a " + newOvr + " (" + reason + ").", "Nuevo hito de carrera.");
        }
      }
    }
    return { changed: newOvr !== oldOvr, oldOvr: oldOvr, ovr: newOvr };
  }

  function splitXpAcrossGroup(totalXp, attrs, player) {
    var available = [];
    for (var i = 0; i < attrs.length; i++) {
      var cur = (player.attr && player.attr[attrs[i]]) || 60;
      if (cur < 99) available.push(attrs[i]);
    }
    if (!available.length) return {};
    var base = Math.floor(totalXp / available.length);
    var rem = totalXp - base * available.length;
    var out = {};
    for (var j = 0; j < available.length; j++) {
      out[available[j]] = base + (j < rem ? 1 : 0);
    }
    return out;
  }

  function addXpToAttr(player, attrKey, amount, fallbackGroup) {
    var tr = ensureTraining();
    if (!tr || !player || !player.attr || amount <= 0) return { upgrades: [], wasted: amount };

    var targetKey = attrKey;
    if ((player.attr[targetKey] || 60) >= 99 && fallbackGroup) {
      var alt = null;
      for (var f = 0; f < fallbackGroup.length; f++) {
        if ((player.attr[fallbackGroup[f]] || 60) < 99) { alt = fallbackGroup[f]; break; }
      }
      if (!alt) return { upgrades: [], wasted: amount, maxed: true };
      targetKey = alt;
    }
    if ((player.attr[targetKey] || 60) >= 99) return { upgrades: [], wasted: amount, maxed: true };

    var upgrades = [];
    tr.xp[targetKey] = (tr.xp[targetKey] || 0) + amount;

    var guard = 0;
    while (guard < 40) {
      guard++;
      var curVal = player.attr[targetKey] || 60;
      if (curVal >= 99) {
        var leftover = tr.xp[targetKey] || 0;
        tr.xp[targetKey] = 0;
        // Redirigir XP sobrante a otro atributo < 99 del mismo grupo
        if (leftover > 0 && fallbackGroup) {
          var nextAlt = null;
          for (var g = 0; g < fallbackGroup.length; g++) {
            if ((player.attr[fallbackGroup[g]] || 60) < 99) { nextAlt = fallbackGroup[g]; break; }
          }
          if (nextAlt) {
            targetKey = nextAlt;
            tr.xp[targetKey] = (tr.xp[targetKey] || 0) + leftover;
            continue;
          }
        }
        break;
      }
      var cost = xpCost(curVal);
      if (tr.xp[targetKey] >= cost) {
        tr.xp[targetKey] -= cost;
        player.attr[targetKey] = curVal + 1;
        upgrades.push({ attr: targetKey, from: curVal, to: curVal + 1 });
      } else {
        break;
      }
    }
    return { upgrades: upgrades, wasted: 0 };
  }

  function addBadgeXpForGroup(player, groupId, amount) {
    var tr = ensureTraining();
    var grp = GROUPS[groupId];
    if (!tr || !player || !Array.isArray(player.badges) || !grp || !amount) return [];
    var promoted = [];
    for (var i = 0; i < player.badges.length; i++) {
      var b = player.badges[i];
      if (!b || grp.badges.indexOf(b.id) < 0 || b.tier >= 4) continue;
      tr.badgeXp[b.id] = (tr.badgeXp[b.id] || 0) + amount;
      var needed = BADGE_XP_THRESHOLDS[b.tier] || 300;
      if (tr.badgeXp[b.id] >= needed && b.tier < 4) {
        tr.badgeXp[b.id] -= needed;
        var oldTier = b.tier;
        b.tier = Math.min(4, b.tier + 1);
        promoted.push({ id: b.id, name: getBadgeName(b.id), from: oldTier, to: b.tier });
      }
    }
    return promoted;
  }

  function computeStartEnergy(weeklyLoad) {
    var wl = clamp(Number.isFinite(Number(weeklyLoad)) ? Number(weeklyLoad) : 0, 0, 100);
    if (wl <= 50) return { startEnergy: 100, penalty: 0, overloaded: false, speedPenalty: 0 };
    var rawPen = Math.round((wl - 50) * 0.35);
    if (wl >= 90) {
      var capped = Math.min(18, rawPen);
      return { startEnergy: 100 - capped, penalty: capped, overloaded: true, speedPenalty: 0.03 };
    }
    return { startEnergy: 100 - rawPen, penalty: rawPen, overloaded: false, speedPenalty: 0 };
  }

  function updateOverloadBuff() {
    var c = getCareer();
    var tr = ensureTraining();
    if (!c || !tr) return;
    var info = computeStartEnergy(c.weeklyLoad);
    tr.nextGameBuffs.overloadActive = info.overloaded;
    tr.nextGameBuffs.overloadSpeedPenalty = info.speedPenalty;
  }

  function getRestRecovery() {
    var mentorVal = (CD.career && CD.career.relations) ? CD.career.relations.get("mentor") : 70;
    return mentorVal >= 75 ? -33 : -30;
  }

  function canRunActivity(activityId) {
    var c = getCareer();
    var tr = ensureTraining();
    var act = getActivityById(activityId);
    if (!c || !tr || !act) return { ok: false, reason: "Actividad no disponible" };
    if (tr.apLeft < act.ap) return { ok: false, reason: "Necesita " + act.ap + " AP (tienes " + tr.apLeft + ")" };
    if (act.oncePerWeek && tr.physioUsedThisWeek) return { ok: false, reason: "Ya usada esta semana (máx. 1)" };
    var cost = getActivityCost(activityId);
    if (cost > 0 && c.funds < cost) return { ok: false, reason: "Requiere $" + cost.toLocaleString("en-US") };
    return { ok: true, reason: null, cost: cost };
  }

  function runActivity(activityId, opts) {
    var check = canRunActivity(activityId);
    if (!check.ok) return { ok: false, error: check.reason };
    var c = getCareer();
    var tr = ensureTraining();
    var act = getActivityById(activityId);
    var player = CD.getMyPlayer();
    var options = opts || {};

    tr.apLeft = clamp(tr.apLeft - act.ap, 0, AP_MAX);
    var cost = check.cost || 0;
    if (cost > 0) c.funds = Math.max(0, c.funds - cost);
    if (act.oncePerWeek) tr.physioUsedThisWeek = true;

    var loadDelta = act.id === "rest" ? getRestRecovery() : (act.load || 0);
    var prevLoad = c.weeklyLoad;
    c.weeklyLoad = clamp(c.weeklyLoad + loadDelta, 0, 100);
    updateOverloadBuff();

    var allUpgrades = [];
    var badgePromos = [];
    var xpSummary = [];
    var relChanges = [];
    var followersGain = 0;

    // XP por grupo o mapa fijo
    var targetGroupId = act.selectableGroup ? (GROUPS[options.group] ? options.group : "shooting") : act.group;
    if (act.xpTotal && targetGroupId && GROUPS[targetGroupId] && player) {
      var grp = GROUPS[targetGroupId];
      var split = splitXpAcrossGroup(act.xpTotal, grp.attrs, player);
      var anyXp = false;
      for (var ak in split) {
        if (!Object.prototype.hasOwnProperty.call(split, ak)) continue;
        anyXp = true;
        var res = addXpToAttr(player, ak, split[ak], grp.attrs);
        allUpgrades = allUpgrades.concat(res.upgrades);
        xpSummary.push((ATTR_LABELS[ak] || ak) + " +" + split[ak]);
      }
      if (!anyXp) xpSummary.push("Grupo al máximo (99)");
      if (act.badgeXp) {
        badgePromos = addBadgeXpForGroup(player, targetGroupId, act.badgeXp);
      }
    } else if (act.xpMap && player) {
      for (var xk in act.xpMap) {
        if (!Object.prototype.hasOwnProperty.call(act.xpMap, xk)) continue;
        var rx = addXpToAttr(player, xk, act.xpMap[xk], [xk]);
        allUpgrades = allUpgrades.concat(rx.upgrades);
        xpSummary.push((ATTR_LABELS[xk] || xk) + " +" + act.xpMap[xk]);
      }
    }

    // Buff scouting (Session de Video)
    if (act.scoutingBonus) {
      tr.nextGameBuffs.scoutingBonus = clamp(Math.round((tr.nextGameBuffs.scoutingBonus + act.scoutingBonus) * 100) / 100, 0, 0.06);
    }

    // Relaciones
    if (act.rel && CD.career && CD.career.relations) {
      for (var rk in act.rel) {
        if (!Object.prototype.hasOwnProperty.call(act.rel, rk)) continue;
        var rRes = CD.career.relations.adjust(rk, act.rel[rk], act.name, { log: false });
        if (rRes.changed) relChanges.push(rk + " " + (rRes.delta > 0 ? "+" : "") + rRes.delta);
      }
    }

    // Prensa / Comunidad
    if (act.id === "media") {
      if (CD.career && CD.career.relations) {
        var fansRes = CD.career.relations.adjust("fans", 5, "Prensa / Comunidad", { log: false });
        var medRes = CD.career.relations.adjust("media", 4, "Prensa / Comunidad", { log: false });
        if (fansRes.changed) relChanges.push("fans +" + fansRes.delta);
        if (medRes.changed) relChanges.push("media +" + medRes.delta);
      }
      var rawFollowers = CD.rng.int(80, 250);
      var fansVal = (CD.career && CD.career.relations) ? CD.career.relations.get("fans") : 50;
      followersGain = fansVal >= 80 ? Math.round(rawFollowers * 1.15) : rawFollowers;
      c.followers = (c.followers || 0) + followersGain;
    }

    // Recálculo oficial de OVR si subió algún atributo o insignia
    var ovrInfo = { changed: false, ovr: c.ovr };
    if (player && (allUpgrades.length > 0 || badgePromos.length > 0)) {
      ovrInfo = recalcAndPersistOvr(player, act.name);
      if (allUpgrades.length > 0) {
        logJournal(
          "Entrenamiento",
          "Mejora en " + act.name,
          allUpgrades.map(function (u) { return (ATTR_LABELS[u.attr] || u.attr) + " " + u.from + "→" + u.to; }).join(", ") + ".",
          ovrInfo.changed ? "OVR " + ovrInfo.oldOvr + "→" + ovrInfo.ovr : "Progresión semanal."
        );
      }
      if (badgePromos.length > 0) {
        logJournal(
          "Entrenamiento",
          "Insignia mejorada",
          badgePromos.map(function (b) { return b.name + " (Nivel " + b.from + "→" + b.to + ")"; }).join(", ") + ".",
          "OVR actual: " + ovrInfo.ovr
        );
      }
    }

    var summaryParts = [];
    if (xpSummary.length) summaryParts.push(xpSummary.join(", "));
    if (allUpgrades.length) summaryParts.push("↑ " + allUpgrades.map(function (u) { return (ATTR_LABELS[u.attr] || u.attr) + " " + u.to; }).join(", "));
    if (badgePromos.length) summaryParts.push("★ " + badgePromos.map(function (b) { return b.name + " N" + b.to; }).join(", "));
    if (followersGain > 0) summaryParts.push("+" + followersGain + " seguidores");
    if (relChanges.length) summaryParts.push(relChanges.join(", "));
    if (act.scoutingBonus) summaryParts.push("Lectura rival +" + Math.round(tr.nextGameBuffs.scoutingBonus * 100) + "%");
    summaryParts.push("Carga " + prevLoad + "→" + c.weeklyLoad);

    var entry = {
      week: tr.weekNumber,
      activityId: act.id,
      name: act.name,
      cost: cost,
      ap: act.ap,
      summary: summaryParts.join(" · ")
    };
    tr.log.unshift(entry);
    if (tr.log.length > 25) tr.log.pop();

    if (CD.career && CD.career.coachOffice && typeof CD.career.coachOffice.onTrainingActivity === "function") {
      CD.career.coachOffice.onTrainingActivity(act.id);
    }

    if (!options.skipSave && CD.state.activeSlot) {
      try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    }

    return {
      ok: true,
      entry: entry,
      upgrades: allUpgrades,
      badgePromos: badgePromos,
      followersGain: followersGain,
      loadDelta: c.weeklyLoad - prevLoad,
      weeklyLoad: c.weeklyLoad,
      ovrInfo: ovrInfo
    };
  }

  function runQuickWeek(profileId) {
    var tr = ensureTraining();
    var c = getCareer();
    if (!tr || !c) return { ok: false, error: "Sin carrera activa" };
    if (tr.apLeft <= 0) return { ok: false, error: "No te quedan AP esta semana." };

    var actions = [];
    var guard = 0;
    while (tr.apLeft > 0 && guard < 10) {
      guard++;
      var nextAct = "rest";
      if (profileId === "rest") {
        if (c.weeklyLoad > 20) nextAct = "rest";
        else if (actions.indexOf("film") < 0) nextAct = "film";
        else nextAct = "chemistry";
      } else if (profileId === "development") {
        if (tr.apLeft === 1 && c.weeklyLoad >= 45) nextAct = "rest";
        else if (tr.apLeft === 1) nextAct = "film";
        else {
          var devPool = ["shooting", "finishing", "defense", "playmaking"];
          nextAct = devPool[actions.length % devPool.length];
        }
      } else {
        // balanced
        if (c.weeklyLoad >= 60) nextAct = "rest";
        else {
          var balPool = ["shooting", "defense", "playmaking", "film", "rest"];
          nextAct = balPool[actions.length % balPool.length];
        }
      }
      var res = runActivity(nextAct, { skipSave: true });
      if (!res.ok) break;
      actions.push(res.entry.name + " (" + res.entry.summary + ")");
    }

    var prof = QUICK_PROFILES[profileId] || QUICK_PROFILES.balanced;
    logJournal(
      "Entrenamiento",
      "Semana rápida: " + prof.label,
      actions.length + " actividades completadas. Carga actual: " + c.weeklyLoad + "/100.",
      "AP restantes: " + tr.apLeft + "/" + tr.apMax
    );
    if (CD.state.activeSlot) {
      try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    }
    return { ok: true, profile: prof.label, count: actions.length, actions: actions, weeklyLoad: c.weeklyLoad };
  }

  // Cierre semanal único (llamado por season.js hook)
  function endWeek() {
    var c = getCareer();
    var tr = ensureTraining();
    if (!c || !tr) return null;
    var unusedAp = tr.apLeft || 0;
    var recovery = unusedAp * 5;
    if (recovery > 0) {
      c.weeklyLoad = clamp(c.weeklyLoad - recovery, 0, 100);
      updateOverloadBuff();
    }
    tr.apLeft = AP_MAX;
    tr.physioUsedThisWeek = false;
    var summary = { weekClosed: tr.weekNumber, unusedAp: unusedAp, loadRecovered: recovery, weeklyLoad: c.weeklyLoad };
    tr.log.unshift({
      week: tr.weekNumber,
      activityId: "week_end",
      name: "Cierre semanal",
      cost: 0,
      ap: 0,
      summary: "AP recargados (5/5)" + (recovery > 0 ? " · Recuperación pasiva -" + recovery + " carga" : "")
    });
    if (tr.log.length > 25) tr.log.pop();
    return summary;
  }

  // Hook único llamado por season.js cada vez que avanza season.dayIndex
  function syncWeek(dayIndex) {
    var c = getCareer();
    var tr = ensureTraining();
    if (!c || !tr) return { weeksClosed: 0, weekNumber: 1 };
    var newWeek = deriveWeek(dayIndex);
    var closed = 0;
    var guard = 0;
    while (tr.weekNumber < newWeek && guard < 52) {
      guard++;
      endWeek();
      var nextW = tr.weekNumber + 1;
      if (CD.career && CD.career.relations && typeof CD.career.relations.applyNaturalDrift === "function") {
        CD.career.relations.applyNaturalDrift(nextW);
      }
      tr.weekNumber = nextW;
      c.week = nextW;
      closed++;
    }
    return { weeksClosed: closed, weekNumber: tr.weekNumber };
  }

  function resetForNewSeason() {
    var c = getCareer();
    var tr = ensureTraining();
    if (!c || !tr) return;
    tr.weekNumber = 1;
    tr.apLeft = AP_MAX;
    tr.physioUsedThisWeek = false;
    c.week = 1;
    c.weeklyLoad = 0;
    tr.nextGameBuffs = { scoutingBonus: 0, overloadSpeedPenalty: 0, overloadActive: false };
    if (CD.career && CD.career.relations) {
      var rel = c.relations;
      if (rel && typeof rel === "object") rel._lastDriftWeek = 0;
    }
  }

  // Al terminar un partido de carrera: limpia buffs consumidos y reduce carga 35% (+5% extra si durability >= 80)
  function onGameFinished(player) {
    var c = getCareer();
    var tr = ensureTraining();
    if (!c || !tr) return null;
    var myP = player || CD.getMyPlayer();
    var dur = (myP && myP.attr && myP.attr.durability) || 75;
    var reduction = dur >= 80 ? 0.40 : 0.35;
    var before = c.weeklyLoad;
    c.weeklyLoad = Math.max(0, Math.round(before * (1 - reduction)));
    tr.nextGameBuffs = { scoutingBonus: 0, overloadSpeedPenalty: 0, overloadActive: false };
    updateOverloadBuff();
    return { loadBefore: before, loadAfter: c.weeklyLoad, reductionPct: Math.round(reduction * 100) };
  }

  function getNextGameModifiers() {
    var c = getCareer();
    var tr = ensureTraining();
    if (!c || !tr) return { startEnergy: 100, penalty: 0, overloaded: false, speedPenalty: 0, scoutingBonus: 0 };
    var en = computeStartEnergy(c.weeklyLoad);
    return {
      startEnergy: en.startEnergy,
      penalty: en.penalty,
      overloaded: en.overloaded,
      speedPenalty: en.speedPenalty,
      scoutingBonus: (tr.nextGameBuffs && tr.nextGameBuffs.scoutingBonus) || 0
    };
  }

  function getAttrProgressList(player) {
    var tr = ensureTraining();
    var p = player || CD.getMyPlayer();
    if (!tr || !p || !p.attr) return [];
    var order = ["three", "mid", "ft", "layup", "dunk", "closeShot", "handle", "pass", "offBall", "perimeterD", "interiorD", "steal", "block", "iq", "strength", "vertical"];
    var out = [];
    for (var i = 0; i < order.length; i++) {
      var k = order[i];
      var val = p.attr[k] || 60;
      var xp = tr.xp[k] || 0;
      var cost = val >= 99 ? 0 : xpCost(val);
      out.push({ key: k, label: ATTR_LABELS[k] || k, value: val, xp: xp, cost: cost, maxed: val >= 99 });
    }
    return out;
  }

  function init() {
    ensureTraining();
  }

  return {
    AP_MAX: AP_MAX,
    ACTIVITIES: ACTIVITIES,
    GROUPS: GROUPS,
    ATTR_LABELS: ATTR_LABELS,
    QUICK_PROFILES: QUICK_PROFILES,
    init: init,
    deriveWeek: deriveWeek,
    xpCost: xpCost,
    ensureTraining: ensureTraining,
    getActivityById: getActivityById,
    getActivityCost: getActivityCost,
    getRestRecovery: getRestRecovery,
    computeStartEnergy: computeStartEnergy,
    canRunActivity: canRunActivity,
    runActivity: runActivity,
    runQuickWeek: runQuickWeek,
    endWeek: endWeek,
    syncWeek: syncWeek,
    resetForNewSeason: resetForNewSeason,
    onGameFinished: onGameFinished,
    getNextGameModifiers: getNextGameModifiers,
    getAttrProgressList: getAttrProgressList
  };
})();
