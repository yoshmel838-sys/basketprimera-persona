window.CD = window.CD || {};
CD.career = CD.career || {};

// Subfase 5.3: Motor de eventos narrativos, seguimientos y cola pendingConsequences.
CD.career.events = (function () {
  var RECENT_LIMIT = 10;

  function getCareer() {
    return (CD.state && CD.state.career) ? CD.state.career : null;
  }

  function ensureState() {
    var c = getCareer();
    if (!c) return null;
    if (!c.eventHistory || typeof c.eventHistory !== "object") {
      c.eventHistory = { recentIds: [], cooldowns: {}, lastEventWeek: 0, lastEventGame: 0, pendingFollowUpId: null };
    } else {
      if (!Array.isArray(c.eventHistory.recentIds)) c.eventHistory.recentIds = [];
      if (!c.eventHistory.cooldowns || typeof c.eventHistory.cooldowns !== "object") c.eventHistory.cooldowns = {};
      if (!Number.isFinite(Number(c.eventHistory.lastEventWeek))) c.eventHistory.lastEventWeek = 0;
      if (!Number.isFinite(Number(c.eventHistory.lastEventGame))) c.eventHistory.lastEventGame = 0;
      if (c.eventHistory.pendingFollowUpId === undefined) c.eventHistory.pendingFollowUpId = null;
    }
    if (!Array.isArray(c.pendingConsequences)) c.pendingConsequences = [];
    if (c.activeEvent === undefined) c.activeEvent = null;
    return c;
  }

  function getEventById(id) {
    var list = (CD.data && CD.data.events) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function countMainEvents() {
    var list = (CD.data && CD.data.events) || [];
    return list.filter(function (e) { return !e.followUp; }).length;
  }

  function countFollowUpEvents() {
    var list = (CD.data && CD.data.events) || [];
    return list.filter(function (e) { return !!e.followUp; }).length;
  }

  function applyEffects(effects, sourceTitle, sourceEventId) {
    var c = ensureState();
    if (!c || !effects) return [];
    var parts = [];
    var relKeys = ["coach", "teammates", "gm", "fans", "media", "mentor", "agent"];

    for (var i = 0; i < relKeys.length; i++) {
      var rk = relKeys[i];
      if (typeof effects[rk] === "number" && effects[rk] !== 0 && CD.career && CD.career.relations) {
        var rRes = CD.career.relations.adjust(rk, effects[rk], sourceTitle, { log: false });
        if (rRes.changed) parts.push(rk + " " + (rRes.delta > 0 ? "+" : "") + rRes.delta);
      }
    }
    if (typeof effects.funds === "number" && effects.funds !== 0) {
      c.funds = Math.max(0, (c.funds || 0) + Math.round(effects.funds));
      parts.push((effects.funds > 0 ? "+$" : "-$") + Math.abs(Math.round(effects.funds)));
    }
    if (typeof effects.followers === "number" && effects.followers !== 0) {
      c.followers = Math.max(0, (c.followers || 0) + Math.round(effects.followers));
      parts.push((effects.followers > 0 ? "+" : "") + Math.round(effects.followers) + " seg.");
    }
    if (typeof effects.weeklyLoad === "number" && effects.weeklyLoad !== 0) {
      c.weeklyLoad = Math.max(0, Math.min(100, (c.weeklyLoad || 0) + Math.round(effects.weeklyLoad)));
      parts.push("carga " + (effects.weeklyLoad > 0 ? "+" : "") + Math.round(effects.weeklyLoad));
    }
    if (typeof effects.xp === "number" && effects.xp > 0 && CD.career && CD.career.training) {
      var grpId = effects.xpGroup || "shooting";
      var grp = CD.career.training.GROUPS && CD.career.training.GROUPS[grpId];
      var myP = CD.getMyPlayer && CD.getMyPlayer();
      if (grp && myP && myP.attr) {
        var tr = CD.career.training.ensureTraining();
        var per = Math.max(1, Math.floor(effects.xp / grp.attrs.length));
        for (var a = 0; a < grp.attrs.length; a++) {
          var ak = grp.attrs[a];
          tr.xp[ak] = (tr.xp[ak] || 0) + per;
        }
        parts.push("+" + effects.xp + " XP (" + grp.label + ")");
      }
    }
    if (CD.career && CD.career.journal && typeof CD.career.journal.add === "function") {
      CD.career.journal.add({
        category: "Decisiones",
        title: sourceTitle || "Decisión",
        detail: parts.length ? parts.join(" · ") : "Sin cambios inmediatos.",
        impactSummary: sourceEventId ? "Evento: " + sourceEventId : "",
        sourceEventId: sourceEventId || null
      });
    }
    return parts;
  }

  function processDueConsequences(currentWeek) {
    var c = ensureState();
    if (!c) return { applied: 0, queuedFollowUp: null };
    var wk = typeof currentWeek === "number" ? currentWeek : (c.week || 1);
    var remaining = [];
    var applied = 0;
    var queuedFollowUp = null;

    for (var i = 0; i < c.pendingConsequences.length; i++) {
      var item = c.pendingConsequences[i];
      if (!item || typeof item !== "object") continue;
      if ((item.dueWeek || 1) <= wk) {
        applied++;
        if (item.effects) {
          applyEffects(item.effects, "Consecuencia: " + (item.title || "Diferida"), item.sourceEventId || null);
        } else if (CD.career && CD.career.journal) {
          CD.career.journal.add({
            category: "Decisiones",
            title: "Consecuencia: " + (item.title || "Seguimiento"),
            detail: item.note || "Una decisión previa tiene repercusiones.",
            sourceEventId: item.sourceEventId || null
          });
        }
        if (item.followUpId && !c.eventHistory.pendingFollowUpId) {
          c.eventHistory.pendingFollowUpId = item.followUpId;
          queuedFollowUp = item.followUpId;
        }
      } else {
        remaining.push(item);
      }
    }
    c.pendingConsequences = remaining;
    return { applied: applied, queuedFollowUp: queuedFollowUp };
  }

  function isEligible(ev, c) {
    if (!ev || ev.followUp) return false;
    var wk = c.week || 1;
    var gp = c.gamesPlayed || 0;
    var tr = ev.trigger || {};
    if (tr.minGames && gp < tr.minGames) return false;
    if (tr.minWeek && wk < tr.minWeek) return false;
    if (tr.minLoad && (c.weeklyLoad || 0) < tr.minLoad) return false;
    if (tr.minOvr && (c.ovr || 75) < tr.minOvr) return false;
    if (tr.minFunds && (c.funds || 0) < tr.minFunds) return false;
    var lastDone = c.eventHistory.cooldowns[ev.id] || -999;
    if (wk - lastDone < (ev.cooldown || 8)) return false;
    if (c.eventHistory.recentIds.indexOf(ev.id) >= 0) return false;
    return true;
  }

  function rollWeeklyEvent(force) {
    var c = ensureState();
    if (!c) return null;
    if (c.activeEvent) return getEventById(c.activeEvent);

    // Priorizar evento de seguimiento si hay uno en cola
    if (c.eventHistory.pendingFollowUpId) {
      var fuId = c.eventHistory.pendingFollowUpId;
      c.eventHistory.pendingFollowUpId = null;
      var fuEv = getEventById(fuId);
      if (fuEv) {
        c.activeEvent = fuEv.id;
        c.eventHistory.lastEventWeek = c.week || 1;
        return fuEv;
      }
    }

    if (!force && c.eventHistory.lastEventWeek === (c.week || 1)) return null;
    var pool = ((CD.data && CD.data.events) || []).filter(function (e) { return isEligible(e, c); });
    if (!pool.length) {
      // Fallback: permitir eventos principales fuera de cooldown estricto
      pool = ((CD.data && CD.data.events) || []).filter(function (e) { return !e.followUp; });
    }
    if (!pool.length) return null;
    var picked = CD.rng.pick(pool) || pool[0];
    c.activeEvent = picked.id;
    c.eventHistory.lastEventWeek = c.week || 1;
    c.eventHistory.lastEventGame = c.gamesPlayed || 0;
    return picked;
  }

  function getActiveEvent() {
    var c = ensureState();
    if (!c || !c.activeEvent) return null;
    return getEventById(c.activeEvent);
  }

  function choose(choiceIndex) {
    var c = ensureState();
    if (!c || !c.activeEvent) return { ok: false, error: "No hay evento activo." };
    var ev = getEventById(c.activeEvent);
    if (!ev || !ev.choices || !ev.choices[choiceIndex]) {
      return { ok: false, error: "Opción inválida." };
    }
    var ch = ev.choices[choiceIndex];
    if (ch.requiresFunds && (c.funds || 0) < ch.requiresFunds) {
      return { ok: false, error: "Requiere $" + ch.requiresFunds.toLocaleString("en-US") };
    }

    var appliedParts = applyEffects(ch.effects || {}, ev.title + " — " + ch.label, ev.id);

    // Encolar consecuencias diferidas
    var scheduledCount = 0;
    if (Array.isArray(ch.delayed)) {
      for (var i = 0; i < ch.delayed.length; i++) {
        var d = ch.delayed[i];
        c.pendingConsequences.push({
          id: "pc_" + Date.now() + "_" + i + "_" + Math.floor(CD.rng.next() * 1000),
          dueWeek: (c.week || 1) + Math.max(1, d.inWeeks || 2),
          sourceEventId: ev.id,
          followUpId: d.followUpId || null,
          title: d.title || ev.title,
          note: d.note || "",
          effects: d.effects || null
        });
        scheduledCount++;
      }
    }

    c.eventHistory.cooldowns[ev.id] = c.week || 1;
    c.eventHistory.recentIds.push(ev.id);
    if (c.eventHistory.recentIds.length > RECENT_LIMIT) c.eventHistory.recentIds.shift();
    c.activeEvent = null;

    if (CD.state.activeSlot) {
      try { CD.save.write(CD.state.activeSlot); } catch (e) {}
    }
    return { ok: true, eventTitle: ev.title, choiceLabel: ch.label, summary: appliedParts.join(" · "), scheduledCount: scheduledCount };
  }

  function onWeekAdvanced(newWeek) {
    var consRes = processDueConsequences(newWeek);
    var ev = null;
    var c = ensureState();
    if (c && !c.activeEvent) {
      if (c.eventHistory.pendingFollowUpId || CD.rng.chance(0.65)) {
        ev = rollWeeklyEvent(false);
      }
    }
    return { consequencesApplied: consRes.applied, newEvent: ev ? ev.id : null };
  }

  function getPendingList() {
    var c = ensureState();
    if (!c) return [];
    return c.pendingConsequences.slice().sort(function (a, b) { return (a.dueWeek || 0) - (b.dueWeek || 0); });
  }

  function init() {
    ensureState();
  }

  return {
    init: init,
    getEventById: getEventById,
    countMainEvents: countMainEvents,
    countFollowUpEvents: countFollowUpEvents,
    processDueConsequences: processDueConsequences,
    rollWeeklyEvent: rollWeeklyEvent,
    getActiveEvent: getActiveEvent,
    choose: choose,
    onWeekAdvanced: onWeekAdvanced,
    getPendingList: getPendingList
  };
})();
