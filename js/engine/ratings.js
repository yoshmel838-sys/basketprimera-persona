window.CD = window.CD || {};
CD.engine = CD.engine || {};

CD.engine.ratings = (function () {
  function clamp(x, min, max) {
    return x < min ? min : (x > max ? max : x);
  }

  function calcOvr(player) {
    if (!player || !player.attr) return 70;
    var a = player.attr;
    var pos = player.pos || "SG";
    var weights;
    if (pos === "PG") {
      weights = { handle: 0.16, pass: 0.16, three: 0.12, mid: 0.08, layup: 0.10, speed: 0.10, perimeterD: 0.08, steal: 0.06, iq: 0.10, stamina: 0.04 };
    } else if (pos === "SG") {
      weights = { three: 0.16, mid: 0.12, layup: 0.12, handle: 0.10, perimeterD: 0.10, speed: 0.08, dunk: 0.06, pass: 0.06, iq: 0.08, ft: 0.06, stamina: 0.06 };
    } else if (pos === "SF") {
      weights = { three: 0.12, mid: 0.10, layup: 0.10, dunk: 0.08, perimeterD: 0.12, interiorD: 0.06, defReb: 0.08, speed: 0.08, strength: 0.06, pass: 0.06, iq: 0.08, stamina: 0.06 };
    } else if (pos === "PF") {
      weights = { interiorD: 0.12, defReb: 0.12, closeShot: 0.10, dunk: 0.10, post: 0.10, mid: 0.08, three: 0.08, block: 0.08, strength: 0.10, iq: 0.06, stamina: 0.06 };
    } else {
      weights = { interiorD: 0.16, defReb: 0.14, offReb: 0.08, block: 0.12, closeShot: 0.12, dunk: 0.10, post: 0.10, strength: 0.10, iq: 0.04, stamina: 0.04 };
    }
    var sum = 0;
    var wSum = 0;
    for (var k in weights) {
      if (Object.prototype.hasOwnProperty.call(weights, k)) {
        sum += (a[k] || 60) * weights[k];
        wSum += weights[k];
      }
    }
    var ovr = wSum > 0 ? sum / wSum : 70;
    // Pack Editor: integrar suavemente los 9 sub-atributos (peso acotado 8% para delta OVR <= ±1 en liga existente)
    if (CD.data && CD.data.editorCatalog && CD.data.editorCatalog.deriveSubAttrs) {
      var sub = CD.data.editorCatalog.deriveSubAttrs(a);
      var subAvg = (
        (Number.isFinite(Number(a.drawFoul)) ? Number(a.drawFoul) : sub.drawFoul) +
        (Number.isFinite(Number(a.contactFinish)) ? Number(a.contactFinish) : sub.contactFinish) +
        (Number.isFinite(Number(a.pullUp)) ? Number(a.pullUp) : sub.pullUp) +
        (Number.isFinite(Number(a.postFade)) ? Number(a.postFade) : sub.postFade) +
        (Number.isFinite(Number(a.speedWithBall)) ? Number(a.speedWithBall) : sub.speedWithBall) +
        (Number.isFinite(Number(a.ballSecurity)) ? Number(a.ballSecurity) : sub.ballSecurity) +
        (Number.isFinite(Number(a.lateralQuickness)) ? Number(a.lateralQuickness) : sub.lateralQuickness) +
        (Number.isFinite(Number(a.helpD)) ? Number(a.helpD) : sub.helpD) +
        (Number.isFinite(Number(a.hustle)) ? Number(a.hustle) : sub.hustle)
      ) / 9;
      ovr = ovr * 0.92 + subAvg * 0.08;
    }
    var badgeBonus = Math.min(3, ((player.badges && player.badges.length) || 0) * 0.6);
    return Math.round(clamp(ovr + badgeBonus, 25, 99));
  }

  // Penalización continua de fatiga basada en Energía (0..100).
  // 75..100 => 0 | 50 => ~0.043 | 30 => ~0.098 | 0 => 0.200
  function fatiguePenalty(energy) {
    var fCfg = CD.data.rules.fatigue;
    var e = clamp(typeof energy === "number" ? energy : 100, 0, 100);
    if (e >= fCfg.energyPenaltyThreshold) return 0;
    return Math.pow((fCfg.energyPenaltyThreshold - e) / fCfg.energyPenaltyThreshold, fCfg.energyPenaltyExponent) * fCfg.energyPenaltyMax;
  }

  // Helper listo para Parte 3: curva lineal de +3% (en energía 50) a +14% (en energía 0)
  function fatigueFoulExtra(energy) {
    var fCfg = CD.data.rules.fatigue;
    var e = clamp(typeof energy === "number" ? energy : 100, 0, 100);
    if (e >= fCfg.foulExtraThreshold) return 0;
    var ratio = (fCfg.foulExtraThreshold - e) / fCfg.foulExtraThreshold;
    return fCfg.foulExtraMin + ratio * (fCfg.foulExtraMax - fCfg.foulExtraMin);
  }

  // Helper lineal: +6% (en energía 30) a +12% (en energía 0)
  function fatigueTurnoverExtra(energy) {
    var fCfg = CD.data.rules.fatigue;
    var e = clamp(typeof energy === "number" ? energy : 100, 0, 100);
    if (e >= fCfg.tovExtraThreshold) return 0;
    var ratio = (fCfg.tovExtraThreshold - e) / fCfg.tovExtraThreshold;
    return fCfg.tovExtraMin + ratio * (fCfg.tovExtraMax - fCfg.tovExtraMin);
  }

  function effectiveAttr(attrVal, fatigue, badgeBonus, takeoverBonus, moraleBonus) {
    var f = clamp(fatigue || 0, 0, 100);
    var energy = 100 - f;
    var penPct = fatiguePenalty(energy); // 0..0.20
    var scaledAttr = (attrVal + (badgeBonus || 0) + (takeoverBonus || 0) + (moraleBonus || 0)) * (1 - penPct);
    return clamp(scaledAttr, 25, 99);
  }

  function contestValue(proximity, defAttr, defHeightCm, offHeightCm, defFatigue) {
    var heightFactor = clamp(0.5 + (defHeightCm - offHeightCm) / 50, 0, 1);
    var defEnergy = 100 - clamp(defFatigue || 0, 0, 100);
    var defPen = fatiguePenalty(defEnergy);
    var raw = proximity * (0.6 * (defAttr / 99) + 0.4 * heightFactor) * (1 - defPen);
    return clamp(raw, 0, 1);
  }

  function greenWindowWidth(aef, contest, fatigue, badgeW, takeoverActive, diffMult) {
    var t = CD.data.rules.timing;
    var energy = 100 - clamp(fatigue || 0, 0, 100);
    var fPen = fatiguePenalty(energy);
    var cNorm = contest > 1 ? contest / 100 : contest;
    var w = t.greenBase + 0.0012 * (aef - 60) + (badgeW || 0) - 0.07 * cNorm - fPen * 0.18 + (takeoverActive ? 0.03 : 0);
    if (typeof diffMult === "number" && diffMult > 0) w *= diffMult;
    return clamp(w, t.greenMin, t.greenMax);
  }

  // Fórmula exacta Parte 2 — Contestación (0 a 100)
  function calcContestV2(opts) {
    var defAttr = opts.defAttr || 70;
    var speedAttr = opts.speedAttr || 70;
    var helpBonus = opts.helpBonus || 0;
    var readBonus = opts.readBonus || 0;
    var defMult = opts.defMult || 1.0;
    var separation = opts.separation || 0;
    var defEnergy = clamp(typeof opts.defEnergy === "number" ? opts.defEnergy : 100, 0, 100);
    var desgasteDef = 100 - defEnergy;
    var raw = (defAttr * 0.55 + speedAttr * 0.20 + helpBonus + readBonus) * defMult - separation * 0.45 - desgasteDef * 0.25;
    return clamp(raw, 0, 100);
  }

  // Fórmula exacta Parte 2 — Probabilidad de acierto en tiro de campo
  function calcShotProbV2(opts) {
    var bases = CD.data.rules.shotBasesV2 || { rim: 0.56, mid: 0.42, three: 0.36, three_moving: 0.31 };
    var base = bases[opts.shotType] !== undefined ? bases[opts.shotType] : (bases.mid || 0.42);
    var attrVal = opts.shotAttr || 70;
    var tRes = opts.tRes || { t: 0.5, green: false };
    var badgeCap = CD.data.rules.badgeBonusCap || 0.18;
    var badgeBonus = Math.min(badgeCap, opts.badgeBonus || 0);
    var takeoverBonus = opts.takeoverBonus || 0;
    var contest = clamp(opts.contest || 0, 0, 100);
    var contestPen = (contest / 100) * 0.30;
    var offEnergy = clamp(typeof opts.offEnergy === "number" ? opts.offEnergy : 100, 0, 100);
    var fPen = fatiguePenalty(offEnergy);

    if (tRes.green) {
      // Verde perfecto: 0.97–1.00 salvo tapón excepcional en tiro interior muy ahogado
      var greenP = (opts.shotType === "rim" && contest >= 92) ? 0.92 : 0.985;
      return clamp(greenP, 0.05, 0.99);
    }
    var timingBonus;
    if (typeof opts.timingBonus === "number") {
      timingBonus = opts.timingBonus;
    } else if (tRes.t >= 0.65) {
      timingBonus = 0.08; // Bueno
    } else if (tRes.t >= 0.35) {
      timingBonus = 0.0; // Regular
    } else {
      timingBonus = -0.22; // Malo
    }
    var p = base + (attrVal - 50) * 0.005 + timingBonus + badgeBonus + takeoverBonus - contestPen - fPen;
    return clamp(p, 0.05, 0.96);
  }

  function timingQuality(cursor, center, greenWidth) {
    var e = Math.abs(cursor - center);
    var green = e <= greenWidth / 2;
    var t = green ? 1 : Math.max(0, 1 - (e - greenWidth / 2) / CD.data.rules.timing.falloffWidth);
    return { t: t, green: green, error: e };
  }

  function shotMakeProb(zone, aef, contest, tRes, clutchTime, clutchAttr, extraBonus) {
    var rules = CD.data.rules;
    var base = rules.baseMakePct[zone] || 0.42;
    var p = base + 0.006 * (aef - 70) - 0.25 * contest + (extraBonus || 0) + (tRes.green ? rules.timing.greenBonus : rules.timing.timingScale * tRes.t - rules.timing.missPenalty);
    if (clutchTime) p += 0.001 * ((clutchAttr || 70) - 70);
    return clamp(p, 0.02, 0.95);
  }

  // Fórmula exacta Parte 3 — Probabilidad de falta (0.03..0.45)
  function calcFoulProbV2(opts) {
    var base = typeof opts.base === "number" ? opts.base : 0.10;
    var contact = typeof opts.contact === "number" ? opts.contact : 0;
    var agg = clamp(typeof opts.aggression === "number" ? opts.aggression : 0.30, 0, 1);
    var defEnergy = clamp(typeof opts.defEnergy === "number" ? opts.defEnergy : 100, 0, 100);
    var desgasteNorm = (100 - defEnergy) / 100;
    var disc = clamp(typeof opts.discipline === "number" ? opts.discipline : 0.65, 0, 1);
    var intentional = opts.intentional ? 0.40 : 0;
    var p = base + contact + agg * 0.12 + desgasteNorm * 0.08 - disc * 0.06 + intentional;
    return clamp(p, 0.03, 0.45);
  }

  // Fórmula exacta Parte 3 — Probabilidad de tiro libre
  function calcFreeThrowProbV2(opts) {
    var ft = clamp(typeof opts.ftAttr === "number" ? opts.ftAttr : 75, 25, 99);
    var tRes = opts.tRes || { t: 0.7, green: false };
    var energy = clamp(typeof opts.energy === "number" ? opts.energy : 100, 0, 100);
    var clutch = !!opts.clutch;
    var hasClutchBadge = !!opts.hasClutchBadge;

    if (tRes.green) return 0.985;
    if (tRes.t >= 0.65) {
      var fatPen = energy < 75 ? (fatiguePenalty(energy) * 0.93) : 0; // ~0.04 en energía 45
      var clutchPen = clutch ? (hasClutchBadge ? 0.01 : 0.04) : 0;
      return clamp((ft / 100) * 0.90 + 0.12 - fatPen - clutchPen, 0.45, 0.96);
    }
    if (tRes.t >= 0.35) {
      return clamp((ft / 100) * 0.65, 0.20, 0.72);
    }
    return clamp((ft / 100) * 0.25, 0.05, 0.28);
  }

  function freeThrowProb(ftAttr, tRes) {
    return calcFreeThrowProbV2({ ftAttr: ftAttr, tRes: tRes, energy: 100, clutch: false });
  }

  function stealProb(stealAttr, handleAttr, tVal) {
    return clamp(0.08 + 0.004 * (stealAttr - handleAttr) + 0.10 * (tVal - 0.5), 0.02, 0.35);
  }

  function reboundWeight(rebAttr, heightCm, boxOut, tVal) {
    return rebAttr * (1 + (heightCm - 200) / 100) * (boxOut ? 1.25 : 1) * (0.8 + 0.4 * tVal);
  }

  return {
    clamp: clamp,
    calcOvr: calcOvr,
    fatiguePenalty: fatiguePenalty,
    fatigueFoulExtra: fatigueFoulExtra,
    fatigueTurnoverExtra: fatigueTurnoverExtra,
    effectiveAttr: effectiveAttr,
    contestValue: contestValue,
    greenWindowWidth: greenWindowWidth,
    calcContestV2: calcContestV2,
    calcShotProbV2: calcShotProbV2,
    timingQuality: timingQuality,
    shotMakeProb: shotMakeProb,
    calcFoulProbV2: calcFoulProbV2,
    calcFreeThrowProbV2: calcFreeThrowProbV2,
    freeThrowProb: freeThrowProb,
    stealProb: stealProb,
    reboundWeight: reboundWeight
  };
})();
