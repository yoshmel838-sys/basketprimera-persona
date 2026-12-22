window.CD = window.CD || {};
CD.ui = CD.ui || {};

// Pack 6 (P6.3 & P6.4): Temas de cancha 2D (5 duelas procedurales), Ficha de Jugador
// con analítica avanzada (TS%, eFG%, AST/TO, GmSc) y Gráfico SVG de evolución.
CD.ui.playerModal = (function () {
  var COURT_THEMES = {
    classic_wood: { id: "classic_wood", label: "Madera Clásica", floor: "#5b3b20", paint: "#3f2713", line: "#f8fafc", rim: "#f97316", text: "#f8fafc" },
    light_maple: { id: "light_maple", label: "Arce Claro", floor: "#b99362", paint: "#8c6239", line: "#0f172a", rim: "#ea580c", text: "#0f172a" },
    neon_night: { id: "neon_night", label: "Noche Neón", floor: "#0b132b", paint: "#1c2541", line: "#38bdf8", rim: "#f9a01b", text: "#e0f2fe" },
    street_asphalt: { id: "street_asphalt", label: "Asfalto Callejero", floor: "#1f2937", paint: "#374151", line: "#e5e7eb", rim: "#f97316", text: "#e5e7eb" },
    cup_gold: { id: "cup_gold", label: "Copa Dorada", floor: "#1b2638", paint: "#b45309", line: "#fde047", rim: "#f9a01b", text: "#fef08a", banner: "COPA DE TEMPORADA" }
  };

  var modal = null;
  var keyHandler = null;
  var returnFocus = null;

  function getCourtTheme(overrideId) {
    var tid = overrideId || (CD.state && CD.state.settings && CD.state.settings.courtTheme) || "classic_wood";
    return COURT_THEMES[tid] || COURT_THEMES.classic_wood;
  }

  function renderEvolutionSvg(points, metricKey) {
    var key = metricKey || "ovr";
    var list = Array.isArray(points) ? points : [];
    if (list.length < 2) {
      return '<div class="muted" style="font-size:12px;padding:12px;text-align:center">Juega una 2.ª temporada para ver tu curva de evolución.</div>';
    }
    var vals = list.map(function (pt) { return Number(pt[key]) || 0; });
    var minV = Math.min.apply(null, vals);
    var maxV = Math.max.apply(null, vals);
    if (minV === maxV) { minV -= 1; maxV += 1; }
    var W = 320, H = 140, padX = 32, padY = 22;
    var plotW = W - padX * 2, plotH = H - padY * 2;
    var esc = CD.ui.escapeHtml || String;

    var coords = vals.map(function (v, idx) {
      var x = padX + (idx / (vals.length - 1)) * plotW;
      var y = padY + plotH - ((v - minV) / (maxV - minV)) * plotH;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)), v: v, lbl: list[idx].label || ("T" + (idx + 1)) };
    });
    var poly = coords.map(function (c) { return c.x + "," + c.y; }).join(" ");
    var color = (CD.state && CD.state.settings && CD.state.settings.colorblindMode) ? "#38bdf8" : "#f9a01b";

    var svg = [
      '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;display:block" role="img" aria-label="Evolución de ' + esc(key.toUpperCase()) + '">',
      '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="8" fill="#0b0f17"/>',
      '<line x1="' + padX + '" y1="' + (padY + plotH) + '" x2="' + (W - padX) + '" y2="' + (padY + plotH) + '" stroke="#334155" stroke-width="1"/>',
      '<polyline fill="none" stroke="' + color + '" stroke-width="2.5" points="' + poly + '"/>'
    ];
    coords.forEach(function (c) {
      svg.push('<circle cx="' + c.x + '" cy="' + c.y + '" r="3.5" fill="' + color + '"/>');
      svg.push('<text x="' + c.x + '" y="' + (c.y - 7) + '" text-anchor="middle" fill="#f8fafc" font-size="9" font-weight="700">' + c.v + '</text>');
      svg.push('<text x="' + c.x + '" y="' + (H - 6) + '" text-anchor="middle" fill="#94a3b8" font-size="8">' + esc(String(c.lbl).slice(-5)) + '</text>');
    });
    svg.push('</svg>');
    return svg.join("");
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

  function open(playerId, triggerEl) {
    if (typeof document === "undefined" || !document.createElement) return false;
    close();
    var all = (CD.getAllPlayers && CD.getAllPlayers()) || [];
    var p = null;
    for (var i = 0; i < all.length; i++) if (all[i].id === playerId) { p = all[i]; break; }
    if (!p && CD.state.market && CD.state.market.draftClass && Array.isArray(CD.state.market.draftClass.prospects)) {
      var prs = CD.state.market.draftClass.prospects;
      for (var j = 0; j < prs.length; j++) if (prs[j].id === playerId) { p = prs[j]; break; }
    }
    if (!p) return false;

    returnFocus = triggerEl || document.activeElement;
    var esc = CD.ui.escapeHtml || String;
    var isUser = !!(CD.state.career && CD.state.career.playerId === p.id);
    var sLine = CD.state.season && CD.state.season.playerStats && CD.state.season.playerStats[p.id];
    var adv = (sLine && CD.engine && CD.engine.stats && CD.engine.stats.calcAdvancedMetrics)
      ? CD.engine.stats.calcAdvancedMetrics(sLine)
      : { tsStr: "—", efgStr: "—", astToStr: "—", gmScStr: "—" };
    var gp = (sLine && sLine.gp) || 0;
    var avgTxt = gp ? ((sLine.pts / gp).toFixed(1) + " PTS · " + (sLine.reb / gp).toFixed(1) + " REB · " + (sLine.ast / gp).toFixed(1) + " AST") : "Sin partidos registrados";
    var styleNum = (isUser && CD.state.career && CD.state.career.style) ? CD.state.career.style.jerseyNumber : (p.number || 0);
    var attr = p.attr || {};
    var avgG = function (keys) {
      var sum = 0, cnt = 0;
      keys.forEach(function (k) { if (Number.isFinite(Number(attr[k]))) { sum += Number(attr[k]); cnt++; } });
      return cnt ? Math.round(sum / cnt) : 0;
    };

    var overlay = document.createElement("div");
    overlay.className = "tutorial-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Ficha de jugador");
    overlay.innerHTML = '<div class="tutorial-card" style="max-width:480px">' +
      '<div class="flex justify-between items-center gap-8 mb-8">' +
      '<div><strong>#' + styleNum + ' ' + esc(p.name) + '</strong> <span class="pill pill-accent">OVR ' + (p.ovr || 72) + '</span>' +
      '<div class="muted" style="font-size:12px">' + esc(p.teamId || "FA") + ' · ' + esc(p.pos) + ' · ' + (p.age || 24) + ' años</div></div>' +
      '<button id="pm-close" class="btn btn-sm" type="button" aria-label="Cerrar ficha">Cerrar</button></div>' +
      '<div class="card" style="padding:10px;margin-bottom:8px">' +
      '<div style="font-size:12px;margin-bottom:4px"><strong>Promedios:</strong> ' + avgTxt + '</div>' +
      '<div class="grid grid-2" style="font-size:12px">' +
      '<div>TS%: <strong>' + adv.tsStr + '</strong></div><div>eFG%: <strong>' + adv.efgStr + '</strong></div>' +
      '<div>AST/TO: <strong>' + adv.astToStr + '</strong></div><div>GmSc: <strong>' + adv.gmScStr + '</strong></div></div></div>' +
      '<div class="grid grid-3 mb-8" style="font-size:11px;text-align:center">' +
      '<div class="tutorial-item">Fin.<br><strong>' + avgG(["closeShot", "layup", "dunk", "post"]) + '</strong></div>' +
      '<div class="tutorial-item">Tiro<br><strong>' + avgG(["mid", "three", "ft"]) + '</strong></div>' +
      '<div class="tutorial-item">Creación<br><strong>' + avgG(["handle", "pass", "offBall"]) + '</strong></div>' +
      '<div class="tutorial-item">Defensa<br><strong>' + avgG(["perimeterD", "interiorD", "steal", "block"]) + '</strong></div>' +
      '<div class="tutorial-item">Rebote<br><strong>' + avgG(["offReb", "defReb"]) + '</strong></div>' +
      '<div class="tutorial-item">Físico/IQ<br><strong>' + avgG(["speed", "strength", "vertical", "stamina", "durability", "clutch", "iq"]) + '</strong></div></div>' +
      '<div class="muted mb-8" style="font-size:11px"><strong>Insignias:</strong> ' +
      ((Array.isArray(p.badges) && p.badges.length) ? p.badges.map(function (b) { return esc(b.id) + " T" + (b.tier || 1); }).join(", ") : "Ninguna") + '</div>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="pm-compare" class="btn btn-sm btn-primary" type="button">⚖️ Comparar</button>' +
      (isUser ? '<button id="pm-card" class="btn btn-sm btn-success" type="button">🖼️ Tarjeta PNG</button>' : '') +
      '</div></div>';
    document.body.appendChild(overlay);
    modal = overlay;

    overlay.querySelector("#pm-close").addEventListener("click", close);
    overlay.querySelector("#pm-compare").addEventListener("click", function () {
      var id = p.id;
      close();
      if (CD.ui && CD.ui.comparator) CD.ui.comparator.open(id, null, returnFocus);
    });
    var pcBtn = overlay.querySelector("#pm-card");
    if (pcBtn) {
      pcBtn.addEventListener("click", function () {
        close();
        if (CD.ui && CD.ui.playerCard) CD.ui.playerCard.open("profile", returnFocus);
      });
    }
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
    keyHandler = function (ev) { if (ev.key === "Escape") { ev.preventDefault(); close(); } };
    window.addEventListener("keydown", keyHandler);
    overlay.querySelector("#pm-close").focus();
    return true;
  }

  return {
    COURT_THEMES: COURT_THEMES,
    getCourtTheme: getCourtTheme,
    renderEvolutionSvg: renderEvolutionSvg,
    open: open,
    close: close
  };
})();
