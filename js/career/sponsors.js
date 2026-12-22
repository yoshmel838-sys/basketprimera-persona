window.CD = window.CD || {};
CD.career = CD.career || {};

// Subfase 5.4: Patrocinios y Agente (marcas ficticias originales, sin logos registrados).
CD.career.sponsors = (function () {
  var MAX_ACTIVE = 3;
  var AGENT_ARCHETYPES = [
    { id: "local", name: "Representante Local", desc: "Estable y cercano. Sin comisiones extra.", payoutMult: 1.0, campDiscount: 0 },
    { id: "boutique", name: "Agencia Boutique", desc: "-15% en Campamento Privado y ofertas accesibles.", payoutMult: 1.05, campDiscount: 0.15 },
    { id: "mega", name: "Mega-Agencia Global", desc: "+15% pagos de patrocinio y ofertas de élite.", payoutMult: 1.15, campDiscount: 0 }
  ];

  var BRAND_CATALOG = [
    { id: "b_apex_local", name: "Tienda Aro Urbano", tier: "Local", minOvr: 65, minFollowers: 0, weeklyPay: 350, durationWeeks: 8, signingBonus: 300 },
    { id: "b_hydra_fuel", name: "VoltHydro", tier: "Bebida", minOvr: 70, minFollowers: 250, weeklyPay: 600, durationWeeks: 10, signingBonus: 500 },
    { id: "b_stride_kicks", name: "StrideX", tier: "Zapatillas", minOvr: 74, minFollowers: 600, weeklyPay: 950, durationWeeks: 12, signingBonus: 1200 },
    { id: "b_pulse_tech", name: "PulseAudio", tier: "Tecnología", minOvr: 78, minFollowers: 1200, weeklyPay: 1400, durationWeeks: 12, signingBonus: 1800 },
    { id: "b_north_apparel", name: "Krono Wear", tier: "Moda", minOvr: 82, minFollowers: 2200, weeklyPay: 1900, durationWeeks: 14, signingBonus: 2500 },
    { id: "b_apex_luxury", name: "Aureus Time", tier: "Lujo", minOvr: 88, minFollowers: 4000, weeklyPay: 2800, durationWeeks: 16, signingBonus: 4000 }
  ];

  function getCareer() {
    return (CD.state && CD.state.career) ? CD.state.career : null;
  }

  function ensureState() {
    var c = getCareer();
    if (!c) return null;
    if (!c.sponsors || typeof c.sponsors !== "object") {
      c.sponsors = { active: [], offers: [], history: [] };
    } else {
      if (!Array.isArray(c.sponsors.active)) c.sponsors.active = [];
      if (!Array.isArray(c.sponsors.offers)) c.sponsors.offers = [];
      if (!Array.isArray(c.sponsors.history)) c.sponsors.history = [];
    }
    if (!c.agent || typeof c.agent !== "object") {
      c.agent = { archetypeId: "local", hiredWeek: 1, cooldowns: {}, lastSwitchWeek: -99 };
    } else {
      if (!c.agent.archetypeId) c.agent.archetypeId = "local";
      if (!c.agent.cooldowns || typeof c.agent.cooldowns !== "object") c.agent.cooldowns = {};
      if (!Number.isFinite(Number(c.agent.lastSwitchWeek))) c.agent.lastSwitchWeek = -99;
    }
    return c;
  }

  function getAgentMeta(id) {
    for (var i = 0; i < AGENT_ARCHETYPES.length; i++) {
      if (AGENT_ARCHETYPES[i].id === id) return AGENT_ARCHETYPES[i];
    }
    return AGENT_ARCHETYPES[0];
  }

  function logJ(cat, title, detail) {
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({ category: cat, title: title, detail: detail });
    }
  }

  function effectiveCooldown(baseWeeks) {
    var agentRel = (CD.career && CD.career.relations) ? CD.career.relations.get("agent") : 60;
    return agentRel >= 75 ? Math.max(1, baseWeeks - 1) : baseWeeks;
  }

  function generateOffers(forceOne) {
    var c = ensureState();
    if (!c) return [];
    var agentMeta = getAgentMeta(c.agent.archetypeId);
    var ovr = c.ovr || 75;
    var fol = c.followers || 0;
    var activeIds = {};
    var offerIds = {};
    var i;
    for (i = 0; i < c.sponsors.active.length; i++) activeIds[c.sponsors.active[i].brandId] = true;
    for (i = 0; i < c.sponsors.offers.length; i++) offerIds[c.sponsors.offers[i].brandId] = true;

    var eligible = BRAND_CATALOG.filter(function (b) {
      if (activeIds[b.id] || offerIds[b.id]) return false;
      var ovrGate = c.agent.archetypeId === "boutique" ? b.minOvr - 2 : b.minOvr;
      var folGate = c.agent.archetypeId === "boutique" ? Math.round(b.minFollowers * 0.8) : b.minFollowers;
      return ovr >= ovrGate && fol >= folGate;
    });
    if (!eligible.length && forceOne) {
      eligible = BRAND_CATALOG.filter(function (b) { return !activeIds[b.id] && !offerIds[b.id]; });
    }
    if (!eligible.length) return c.sponsors.offers;

    var chosen = CD.rng.pick(eligible);
    if (chosen && c.sponsors.offers.length < 3) {
      var offer = {
        id: "off_" + Date.now() + "_" + Math.floor(CD.rng.next() * 1000),
        brandId: chosen.id,
        name: chosen.name,
        tier: chosen.tier,
        weeklyPay: Math.round(chosen.weeklyPay * agentMeta.payoutMult),
        signingBonus: Math.round(chosen.signingBonus * agentMeta.payoutMult),
        durationWeeks: chosen.durationWeeks,
        createdWeek: c.week || 1
      };
      c.sponsors.offers.push(offer);
      logJ("Patrocinios", "Nueva oferta: " + offer.name, offer.tier + " · $" + offer.weeklyPay + "/sem + $" + offer.signingBonus + " bono.");
    }
    return c.sponsors.offers;
  }

  function acceptOffer(offerId) {
    var c = ensureState();
    if (!c) return { ok: false, error: "Sin carrera." };
    if (c.sponsors.active.length >= MAX_ACTIVE) return { ok: false, error: "Máximo " + MAX_ACTIVE + " patrocinios activos." };
    var idx = -1;
    for (var i = 0; i < c.sponsors.offers.length; i++) {
      if (c.sponsors.offers[i].id === offerId) { idx = i; break; }
    }
    if (idx < 0) return { ok: false, error: "Oferta no encontrada." };
    var off = c.sponsors.offers.splice(idx, 1)[0];
    c.sponsors.active.push({
      id: off.id,
      brandId: off.brandId,
      name: off.name,
      tier: off.tier,
      weeklyPay: off.weeklyPay,
      weeksLeft: off.durationWeeks,
      totalEarned: off.signingBonus
    });
    c.funds = (c.funds || 0) + off.signingBonus;
    if (CD.career && CD.career.relations) {
      CD.career.relations.adjust("agent", 3, "Firma patrocinio " + off.name, { log: false });
    }
    logJ("Patrocinios", "Patrocinio firmado: " + off.name, "Bono +$" + off.signingBonus + " · $" + off.weeklyPay + "/sem por " + off.durationWeeks + " sem.");
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, sponsor: off };
  }

  function declineOffer(offerId) {
    var c = ensureState();
    if (!c) return { ok: false };
    c.sponsors.offers = c.sponsors.offers.filter(function (o) { return o.id !== offerId; });
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true };
  }

  function cancelSponsor(id) {
    var c = ensureState();
    if (!c) return { ok: false };
    var idx = -1;
    for (var i = 0; i < c.sponsors.active.length; i++) {
      if (c.sponsors.active[i].id === id) { idx = i; break; }
    }
    if (idx < 0) return { ok: false };
    var rem = c.sponsors.active.splice(idx, 1)[0];
    c.sponsors.history.unshift({ name: rem.name, tier: rem.tier, earned: rem.totalEarned, endedWeek: c.week || 1, reason: "Cancelado" });
    if (c.sponsors.history.length > 20) c.sponsors.history.pop();
    logJ("Patrocinios", "Contrato terminado: " + rem.name, "Total cobrado: $" + rem.totalEarned + ".");
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true };
  }

  function getSwitchCooldownLeft() {
    var c = ensureState();
    if (!c) return 0;
    var cdWeeks = effectiveCooldown(4);
    var lastSw = Number.isFinite(c.agent.lastSwitchWeek) ? c.agent.lastSwitchWeek : -99;
    var elapsed = (c.week || 1) - lastSw;
    return Math.max(0, cdWeeks - elapsed);
  }

  function getActionCooldownLeft(actionId) {
    var c = ensureState();
    if (!c) return 0;
    var wk = c.week || 1;
    var cds = c.agent.cooldowns;
    var reqCd = effectiveCooldown(actionId === "boost_pr" ? 3 : 2);
    var lastAct = Number.isFinite(cds[actionId]) ? cds[actionId] : -99;
    return Math.max(0, reqCd - (wk - lastAct));
  }

  function switchAgent(archetypeId) {
    var c = ensureState();
    if (!c) return { ok: false, error: "Sin carrera." };
    var found = false;
    for (var i = 0; i < AGENT_ARCHETYPES.length; i++) {
      if (AGENT_ARCHETYPES[i].id === archetypeId) { found = true; break; }
    }
    if (!found) return { ok: false, error: "Perfil de agente desconocido." };
    if (c.agent.archetypeId === archetypeId) return { ok: false, error: "Ya trabajas con ese perfil." };
    var left = getSwitchCooldownLeft();
    if (left > 0) {
      return { ok: false, error: "Espera " + left + " semana(s) para cambiar de agente." };
    }
    var meta = getAgentMeta(archetypeId);
    c.agent.archetypeId = meta.id;
    c.agent.hiredWeek = c.week || 1;
    c.agent.lastSwitchWeek = c.week || 1;
    logJ("Agente", "Nuevo agente: " + meta.name, meta.desc);
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, agent: meta };
  }

  function runAgentAction(actionId) {
    var c = ensureState();
    if (!c) return { ok: false, error: "Sin carrera." };
    var wk = c.week || 1;
    var cds = c.agent.cooldowns;
    var left = getActionCooldownLeft(actionId);
    if (left > 0) {
      return { ok: false, error: "En enfriamiento (" + left + " sem)." };
    }
    cds[actionId] = wk;
    var msg = "";
    if (actionId === "negotiate_sponsor") {
      generateOffers(true);
      msg = "Tu agente consiguió revisar nuevas ofertas de patrocinio.";
    } else if (actionId === "boost_pr") {
      var gain = CD.rng.int(200, 400);
      c.followers = (c.followers || 0) + gain;
      if (CD.career && CD.career.relations) {
        CD.career.relations.adjust("media", 4, "Campaña PR", { log: false });
        CD.career.relations.adjust("fans", 4, "Campaña PR", { log: false });
      }
      msg = "Campaña PR exitosa: +" + gain + " seguidores, +4 Medios, +4 Afición.";
    } else if (actionId === "check_gm") {
      if (CD.career && CD.career.relations) {
        CD.career.relations.adjust("gm", 5, "Gestión de agente", { log: false });
      }
      if (CD.career && CD.career.rumors && CD.career.rumors.coolAll) {
        CD.career.rumors.coolAll(15);
      }
      msg = "Reunión con la directiva: +5 GM y menor presión de rumores.";
    } else {
      return { ok: false, error: "Acción desconocida." };
    }
    logJ("Agente", "Acción de agente", msg);
    if (CD.state.activeSlot) try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    return { ok: true, message: msg };
  }

  function onWeekAdvanced(newWeek) {
    var c = ensureState();
    if (!c) return { paid: 0, expired: 0 };
    var paid = 0;
    var remaining = [];
    var expired = 0;
    for (var i = 0; i < c.sponsors.active.length; i++) {
      var sp = c.sponsors.active[i];
      paid += sp.weeklyPay;
      sp.totalEarned = (sp.totalEarned || 0) + sp.weeklyPay;
      sp.weeksLeft -= 1;
      if (sp.weeksLeft <= 0) {
        c.sponsors.history.unshift({ name: sp.name, tier: sp.tier, earned: sp.totalEarned, endedWeek: newWeek, reason: "Completado" });
        if (c.sponsors.history.length > 20) c.sponsors.history.pop();
        logJ("Patrocinios", "Contrato completado: " + sp.name, "Total cobrado: $" + (sp.totalEarned || 0).toLocaleString("en-US") + ".");
        expired++;
      } else {
        remaining.push(sp);
      }
    }
    c.sponsors.active = remaining;
    if (paid > 0) {
      c.funds = (c.funds || 0) + paid;
      logJ("Patrocinios", "Pagos semanales recibidos", "+$" + paid.toLocaleString("en-US") + " de patrocinios activos.");
    }
    if (c.sponsors.offers.length < 2 && CD.rng.chance(0.45)) {
      generateOffers(false);
    }
    return { paid: paid, expired: expired };
  }

  function init() {
    var c = ensureState();
    if (c && c.sponsors.offers.length === 0 && c.sponsors.active.length === 0) {
      generateOffers(true);
    }
  }

  return {
    MAX_ACTIVE: MAX_ACTIVE,
    AGENT_ARCHETYPES: AGENT_ARCHETYPES,
    init: init,
    ensureState: ensureState,
    getAgentMeta: getAgentMeta,
    effectiveCooldown: effectiveCooldown,
    getSwitchCooldownLeft: getSwitchCooldownLeft,
    getActionCooldownLeft: getActionCooldownLeft,
    generateOffers: generateOffers,
    acceptOffer: acceptOffer,
    declineOffer: declineOffer,
    cancelSponsor: cancelSponsor,
    switchAgent: switchAgent,
    runAgentAction: runAgentAction,
    onWeekAdvanced: onWeekAdvanced
  };
})();
