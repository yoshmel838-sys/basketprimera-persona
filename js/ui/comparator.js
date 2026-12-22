window.CD = window.CD || {};
CD.ui = CD.ui || {};

// Pack 4 (P4.3): Comparador de jugadores lado a lado (3 columnas en móvil 390x844)
CD.ui.comparator = (function () {
  var modal = null;
  var keyHandler = null;
  var returnFocus = null;

  var GROUPS = [
    { key: "finishing", label: "Finalización", attrs: ["closeShot", "layup", "dunk", "post"] },
    { key: "shooting", label: "Tiro", attrs: ["mid", "three", "ft"] },
    { key: "playmaking", label: "Creación", attrs: ["handle", "pass", "offBall"] },
    { key: "defense", label: "Defensa", attrs: ["perimeterD", "interiorD", "steal", "block"] },
    { key: "rebounding", label: "Rebote", attrs: ["offReb", "defReb"] },
    { key: "physical", label: "Físico / IQ", attrs: ["speed", "strength", "vertical", "stamina", "durability", "clutch", "iq"] }
  ];

  function getPool() {
    var list = (CD.getAllPlayers && CD.getAllPlayers()) ? CD.getAllPlayers().slice() : [];
    var m = CD.state && CD.state.market;
    if (m && m.draftClass && Array.isArray(m.draftClass.prospects)) {
      for (var i = 0; i < m.draftClass.prospects.length; i++) {
        var pr = m.draftClass.prospects[i];
        list.push(Object.assign({}, pr, { teamId: "DRAFT" }));
      }
    }
    list.sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });
    return list;
  }

  function avgGroup(player, attrs) {
    if (!player || !player.attr) return 0;
    var sum = 0;
    var cnt = 0;
    for (var i = 0; i < attrs.length; i++) {
      var v = Number(player.attr[attrs[i]]);
      if (Number.isFinite(v)) { sum += v; cnt++; }
    }
    return cnt ? Math.round(sum / cnt) : 0;
  }

  function getSeasonAvgText(player) {
    var s = CD.state && CD.state.season;
    var l = s && s.playerStats && player && s.playerStats[player.id];
    if (!l || !l.gp) return "—";
    var fg = l.fga ? ((l.fgm / l.fga) * 100).toFixed(0) : "0";
    return (l.pts / l.gp).toFixed(1) + "/" + (l.reb / l.gp).toFixed(1) + "/" + (l.ast / l.gp).toFixed(1) + " · " + fg + "%";
  }

  function getSalaryText(player) {
    if (!player || !player.contract) return "—";
    if (player.contract.salaryAnnual) {
      return "$" + (player.contract.salaryAnnual / 1e6).toFixed(1) + "M (" + (player.contract.yearsLeft || 1) + "a)";
    }
    if (player.contract.salaries && player.contract.salaries["2026-27"]) {
      return "$" + Number(player.contract.salaries["2026-27"]).toFixed(1) + "M";
    }
    return "—";
  }

  function badgeText(player) {
    if (!player || !Array.isArray(player.badges) || !player.badges.length) return "Sin insignias";
    return player.badges.slice(0, 3).map(function (b) { return b.id + " T" + (b.tier || 1); }).join(", ");
  }

  function close() {
    if (keyHandler && typeof window !== "undefined" && window.removeEventListener) {
      window.removeEventListener("keydown", keyHandler);
      keyHandler = null;
    }
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    modal = null;
    if (returnFocus && typeof returnFocus.focus === "function") {
      try { returnFocus.focus(); } catch (e) {}
    }
    returnFocus = null;
  }

  function open(playerAId, playerBId, triggerEl) {
    if (typeof document === "undefined" || !document.createElement) return false;
    close();
    var pool = getPool();
    if (!pool.length) return false;
    returnFocus = triggerEl || document.activeElement;
    var myP = CD.getMyPlayer ? CD.getMyPlayer() : null;
    var idA = playerAId || (myP ? myP.id : pool[0].id);
    var idB = playerBId || (pool.find(function (x) { return x.id !== idA; }) || pool[0]).id;

    var overlay = document.createElement("div");
    overlay.className = "tutorial-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Comparador de jugadores");
    document.body.appendChild(overlay);
    modal = overlay;

    function findP(id) {
      for (var i = 0; i < pool.length; i++) if (pool[i].id === id) return pool[i];
      return pool[0];
    }

    function diffCell(valA, valB, side) {
      var cb = !!(CD.state.settings && CD.state.settings.colorblindMode);
      var diff = side === "A" ? valA - valB : valB - valA;
      var cls = diff > 0 ? "cmp-win" : (diff < 0 ? "cmp-lose" : "");
      var icon = diff > 0 ? "▲ " : (diff < 0 ? "▼ " : (cb ? "= " : ""));
      return '<td class="num ' + cls + '">' + icon + valA_or_B(valA, valB, side) + '</td>';
    }

    function valA_or_B(a, b, side) { return side === "A" ? a : b; }

    function render() {
      var esc = (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml : String;
      var pA = findP(idA);
      var pB = findP(idB);
      var optsHtml = function (selId) {
        return pool.slice(0, 120).map(function (p) {
          return '<option value="' + esc(p.id) + '"' + (p.id === selId ? " selected" : "") + '>' +
            esc(p.name) + ' (' + p.pos + ' · ' + (p.ovr || 70) + ' · ' + p.teamId + ')</option>';
        }).join("");
      };

      var rows = [];
      rows.push('<tr>' + diffCell(pA.ovr || 0, pB.ovr || 0, "A") + '<th class="cmp-mid">OVR</th>' + diffCell(pA.ovr || 0, pB.ovr || 0, "B") + '</tr>');
      rows.push('<tr><td class="num">' + (pA.age || "-") + '</td><th class="cmp-mid">Edad</th><td class="num">' + (pB.age || "-") + '</td></tr>');
      rows.push('<tr><td class="num">' + esc(pA.pos) + ' · ' + esc(pA.teamId) + '</td><th class="cmp-mid">Pos / Eq</th><td class="num">' + esc(pB.pos) + ' · ' + esc(pB.teamId) + '</td></tr>');
      rows.push('<tr><td class="num">' + esc(getSalaryText(pA)) + '</td><th class="cmp-mid">Salario</th><td class="num">' + esc(getSalaryText(pB)) + '</td></tr>');
      for (var gi = 0; gi < GROUPS.length; gi++) {
        var gr = GROUPS[gi];
        var vA = avgGroup(pA, gr.attrs);
        var vB = avgGroup(pB, gr.attrs);
        rows.push('<tr>' + diffCell(vA, vB, "A") + '<th class="cmp-mid">' + gr.label + '</th>' + diffCell(vA, vB, "B") + '</tr>');
      }
      rows.push('<tr><td class="num" style="font-size:11px">' + esc(getSeasonAvgText(pA)) + '</td><th class="cmp-mid">P/R/A·TC</th><td class="num" style="font-size:11px">' + esc(getSeasonAvgText(pB)) + '</td></tr>');
      rows.push('<tr><td style="font-size:11px">' + esc(badgeText(pA)) + '</td><th class="cmp-mid">Insignias</th><td style="font-size:11px">' + esc(badgeText(pB)) + '</td></tr>');

      overlay.innerHTML = '<div class="tutorial-card" style="max-width:560px">' +
        '<div class="flex justify-between items-center gap-8 mb-8">' +
        '<strong>⚖️ Comparador de Jugadores</strong>' +
        '<button id="cmp-close" class="btn btn-sm" type="button" aria-label="Cerrar comparador">Cerrar</button></div>' +
        '<div class="grid grid-2 gap-8 mb-8">' +
        '<select id="cmp-sel-a" class="select" aria-label="Jugador A">' + optsHtml(idA) + '</select>' +
        '<select id="cmp-sel-b" class="select" aria-label="Jugador B">' + optsHtml(idB) + '</select></div>' +
        '<div class="table-wrap"><table class="cmp-table"><thead><tr><th>' + esc(pA.name) + '</th><th class="cmp-mid">Dato</th><th>' + esc(pB.name) + '</th></tr></thead>' +
        '<tbody>' + rows.join("") + '</tbody></table></div></div>';

      overlay.querySelector("#cmp-close").addEventListener("click", close);
      overlay.querySelector("#cmp-sel-a").addEventListener("change", function (e) { idA = e.target.value; render(); });
      overlay.querySelector("#cmp-sel-b").addEventListener("change", function (e) { idB = e.target.value; render(); });
    }

    render();
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
    keyHandler = function (ev) { if (ev.key === "Escape") { ev.preventDefault(); close(); } };
    window.addEventListener("keydown", keyHandler);
    var cBtn = overlay.querySelector("#cmp-close");
    if (cBtn) cBtn.focus();
    return true;
  }

  return {
    GROUPS: GROUPS,
    getPool: getPool,
    open: open,
    close: close
  };
})();
