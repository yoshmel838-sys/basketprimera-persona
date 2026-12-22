window.CD = window.CD || {};
CD.ui = CD.ui || {};

// Pack 5 (P5.2): Tarjeta PNG 1080x1350 (3 plantillas: profile, boxscore, champion)
// Canvas 2D puro, cero imágenes externas, texto seguro vía fillText.
CD.ui.playerCard = (function () {
  var CARD_W = 1080;
  var CARD_H = 1350;
  var modal = null;
  var keyHandler = null;
  var returnFocus = null;

  function drawTrophy(ctx, cx, cy, scale) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.fillStyle = "#f9a01b";
    ctx.beginPath();
    ctx.moveTo(-48, -60);
    ctx.lineTo(48, -60);
    ctx.quadraticCurveTo(44, 10, 0, 26);
    ctx.quadraticCurveTo(-44, 10, -48, -60);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#fff3b0";
    ctx.lineWidth = 4;
    ctx.stroke();
    // Base
    ctx.fillStyle = "#d97706";
    ctx.fillRect(-10, 26, 20, 32);
    ctx.fillStyle = "#f59e0b";
    ctx.fillRect(-38, 58, 76, 18);
    ctx.fillStyle = "#92400e";
    ctx.fillRect(-46, 76, 92, 16);
    // Balón superior
    ctx.beginPath();
    ctx.arc(0, -68, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#fde047";
    ctx.fill();
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }

  function renderToCanvas(canvas, template, dataOverride) {
    if (!canvas || !canvas.getContext) return false;
    var tpl = (template === "boxscore" || template === "champion") ? template : "profile";
    canvas.width = CARD_W;
    canvas.height = CARD_H;
    var ctx = canvas.getContext("2d");
    if (!ctx) return false;

    var c = (dataOverride && dataOverride.career) || CD.state.career || { name: "Mi Jugador", teamId: "MIA", pos: "PG", ovr: 75, wins: 0, losses: 0 };
    var season = (dataOverride && dataOverride.season) || CD.state.season || { label: "2026-27" };
    var team = (CD.getTeamById && CD.getTeamById(c.teamId)) || { id: c.teamId || "MIA", city: "Miami", name: "Heat", colors: { primary: "#98002e", secondary: "#f9a01b" } };
    var pri = (team.colors && team.colors.primary) || "#1e293b";
    var sec = (team.colors && team.colors.secondary) || "#f9a01b";

    // Fondo
    ctx.fillStyle = "#0b0f17";
    ctx.fillRect(0, 0, CARD_W, CARD_H);
    ctx.fillStyle = pri;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(0, 0, CARD_W, 420);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = sec;
    ctx.lineWidth = 10;
    ctx.strokeRect(24, 24, CARD_W - 48, CARD_H - 48);

    // Encabezado
    ctx.fillStyle = sec;
    ctx.font = "bold 36px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("COURT DESTINY · CAREER MODE", 64, 96);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 74px system-ui, sans-serif";
    ctx.fillText(String(c.name || "Jugador").slice(0, 20), 64, 198);

    ctx.fillStyle = "#cbd5e1";
    ctx.font = "bold 38px system-ui, sans-serif";
    var stInfo = (c.style && c.style.jerseyNumber !== undefined) ? (" · #" + c.style.jerseyNumber) : "";
    ctx.fillText((team.city || "") + " " + (team.name || c.teamId) + " · " + (c.pos || "PG") + stInfo, 64, 256);
    if (c.style && (c.style.headband || (c.style.armSleeve && c.style.armSleeve !== "none"))) {
      ctx.font = "26px system-ui, sans-serif";
      ctx.fillStyle = "#94a3b8";
      ctx.fillText((c.style.headband ? "Cinta: Sí  " : "") + (c.style.armSleeve && c.style.armSleeve !== "none" ? ("Manga: " + c.style.armSleeve) : ""), 64, 294);
    }

    ctx.fillStyle = sec;
    ctx.font = "bold 92px system-ui, sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(String(c.ovr || 75), CARD_W - 64, 210);
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("OVR", CARD_W - 64, 248);
    ctx.textAlign = "left";

    if (tpl === "profile") {
      var myLine = season.playerStats && season.playerStats[c.playerId];
      var gp = (myLine && myLine.gp) || 0;
      var ppg = gp ? (myLine.pts / gp).toFixed(1) : "0.0";
      var rpg = gp ? (myLine.reb / gp).toFixed(1) : "0.0";
      var apg = gp ? (myLine.ast / gp).toFixed(1) : "0.0";
      var achProg = (CD.career && CD.career.achievements && CD.career.achievements.getProgress) ? CD.career.achievements.getProgress() : { unlocked: 0, total: 30 };
      var gradeBand = (CD.career && CD.career.tactics) ? CD.career.tactics.getGradeBand(c.avgGradeScore || 50) : { letter: "C" };

      ctx.fillStyle = "#162032";
      ctx.fillRect(64, 340, CARD_W - 128, 300);
      ctx.fillStyle = sec;
      ctx.font = "bold 32px system-ui, sans-serif";
      ctx.fillText("PROMEDIOS TEMPORADA " + (season.label || "2026-27"), 100, 405);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 66px system-ui, sans-serif";
      ctx.fillText(ppg + " PTS", 100, 505);
      ctx.fillText(rpg + " REB", 420, 505);
      ctx.fillText(apg + " AST", 740, 505);
      ctx.fillStyle = "#94a3b8";
      ctx.font = "bold 32px system-ui, sans-serif";
      ctx.fillText("Récord equipo: " + (c.wins || 0) + "-" + (c.losses || 0) + "  ·  Nota media: " + gradeBand.letter, 100, 590);

      ctx.fillStyle = "#162032";
      ctx.fillRect(64, 690, CARD_W - 128, 280);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px system-ui, sans-serif";
      ctx.fillText("Logros desbloqueados: " + achProg.unlocked + " / " + achProg.total, 100, 770);
      ctx.fillText("Seguidores: " + (c.followers || 0).toLocaleString("en-US"), 100, 845);
      ctx.fillText("All-Star: " + (c.allStarSeasons || 0) + " selección(es)", 100, 920);
    } else if (tpl === "boxscore") {
      var lm = (dataOverride && dataOverride.lastMatch) || CD.state.lastMatch || { home: c.teamId, away: "PHI", homeScore: 0, awayScore: 0, myLine: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0 } };
      var ml = lm.myLine || {};
      var fgPct = ml.fga ? ((ml.fgm / ml.fga) * 100).toFixed(1) : "0.0";
      var gb = (CD.career && CD.career.tactics) ? CD.career.tactics.getGradeBand(c.bestGradeScore || 50) : { letter: "B" };

      ctx.fillStyle = "#162032";
      ctx.fillRect(64, 340, CARD_W - 128, 220);
      ctx.fillStyle = sec;
      ctx.font = "bold 36px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("RESULTADO FINAL", CARD_W / 2, 405);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 78px system-ui, sans-serif";
      ctx.fillText(lm.home + "  " + lm.homeScore + " - " + lm.awayScore + "  " + lm.away, CARD_W / 2, 505);

      ctx.textAlign = "left";
      ctx.fillStyle = "#162032";
      ctx.fillRect(64, 620, CARD_W - 128, 420);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 54px system-ui, sans-serif";
      ctx.fillText("PTS: " + (ml.pts || 0) + "   REB: " + (ml.reb || 0), 110, 725);
      ctx.fillText("AST: " + (ml.ast || 0) + "   ROB: " + (ml.stl || 0), 110, 815);
      ctx.fillText("TAP: " + (ml.blk || 0) + "   TC: " + fgPct + "%", 110, 905);
      ctx.fillStyle = sec;
      ctx.fillText("Mejor Nota Compañero: " + gb.letter, 110, 995);
    } else {
      // Plantilla 3: Tarjeta de Campeón / Resumen de Temporada
      var isChamp = season.champion && season.champion === c.teamId;
      var hist = (c.leagueHistory && c.leagueHistory[0]) || null;
      var mvpName = (season.awards && season.awards.mvp && season.awards.mvp.name) || (hist && hist.mvpName) || "-";
      var fmvpName = (season.awards && season.awards.finalsMvp && season.awards.finalsMvp.name) || (hist && hist.finalsMvpName) || "-";
      var recTxt = (hist && hist.userRecord) || ((c.wins || 0) + "-" + (c.losses || 0));

      drawTrophy(ctx, CARD_W / 2, 510, 1.5);
      ctx.textAlign = "center";
      ctx.fillStyle = sec;
      ctx.font = "bold 52px system-ui, sans-serif";
      ctx.fillText(isChamp ? "¡CAMPEÓN " + (season.label || "") + "!" : "RESUMEN TEMPORADA " + (season.label || ""), CARD_W / 2, 710);

      ctx.fillStyle = "#162032";
      ctx.fillRect(64, 760, CARD_W - 128, 380);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 40px system-ui, sans-serif";
      ctx.fillText("Equipo: " + team.city + " " + team.name + " (" + recTxt + ")", CARD_W / 2, 845);
      ctx.fillText("Campeón de Liga: " + (season.champion || (hist && hist.championTeamId) || "-"), CARD_W / 2, 920);
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "bold 34px system-ui, sans-serif";
      ctx.fillText("MVP: " + String(mvpName).slice(0, 26), CARD_W / 2, 995);
      ctx.fillText("MVP Finales: " + String(fmvpName).slice(0, 26), CARD_W / 2, 1055);
      ctx.fillText("All-Star acumulados: " + (c.allStarSeasons || 0), CARD_W / 2, 1110);
      ctx.textAlign = "left";
    }

    // Pie de página
    ctx.fillStyle = "#64748b";
    ctx.font = "28px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Generado localmente · Court Destiny v1.0", CARD_W / 2, CARD_H - 64);
    ctx.textAlign = "left";
    return true;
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

  function open(initialTemplate, triggerEl) {
    if (typeof document === "undefined" || !document.createElement) return false;
    close();
    var tpl = initialTemplate || "profile";
    returnFocus = triggerEl || document.activeElement;
    var overlay = document.createElement("div");
    overlay.className = "tutorial-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Tarjeta PNG de Jugador");
    overlay.innerHTML = '<div class="tutorial-card" style="max-width:460px">' +
      '<div class="flex justify-between items-center gap-8 mb-8">' +
      '<strong>🖼️ Tarjeta PNG (1080×1350)</strong>' +
      '<button id="pc-close" class="btn btn-sm" type="button" aria-label="Cerrar tarjeta">Cerrar</button></div>' +
      '<div class="flex gap-8 flex-wrap mb-8">' +
      '<button class="btn btn-sm" data-pc-tpl="profile" type="button">Perfil</button>' +
      '<button class="btn btn-sm" data-pc-tpl="boxscore" type="button">Box Score</button>' +
      '<button class="btn btn-sm" data-pc-tpl="champion" type="button">Temporada / Campeón</button></div>' +
      '<canvas id="pc-canvas" style="width:100%;height:auto;border-radius:10px;border:1px solid var(--border)"></canvas>' +
      '<div class="flex gap-8 mt-12">' +
      '<button id="pc-dl" class="btn btn-primary btn-block" type="button">Descargar PNG</button></div></div>';
    document.body.appendChild(overlay);
    modal = overlay;
    var canvas = overlay.querySelector("#pc-canvas");

    function update() {
      renderToCanvas(canvas, tpl);
      var btns = overlay.querySelectorAll("[data-pc-tpl]");
      for (var i = 0; i < btns.length; i++) {
        if (btns[i].getAttribute("data-pc-tpl") === tpl) btns[i].classList.add("btn-primary");
        else btns[i].classList.remove("btn-primary");
      }
    }
    update();

    overlay.querySelector("#pc-close").addEventListener("click", close);
    overlay.querySelector("#pc-dl").addEventListener("click", function () {
      try {
        var url = canvas.toDataURL("image/png");
        var a = document.createElement("a");
        a.href = url;
        a.download = "court-destiny-" + tpl + ".png";
        a.click();
        if (CD.ui && CD.ui.toast) CD.ui.toast("Tarjeta PNG generada");
      } catch (e) {
        if (CD.ui && CD.ui.toast) CD.ui.toast("No se pudo descargar el PNG");
      }
    });
    var tBtns = overlay.querySelectorAll("[data-pc-tpl]");
    for (var i = 0; i < tBtns.length; i++) {
      tBtns[i].addEventListener("click", function (ev) {
        tpl = ev.currentTarget.getAttribute("data-pc-tpl");
        update();
      });
    }
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
    keyHandler = function (ev) { if (ev.key === "Escape") { ev.preventDefault(); close(); } };
    window.addEventListener("keydown", keyHandler);
    overlay.querySelector("#pc-close").focus();
    return true;
  }

  return {
    CARD_W: CARD_W,
    CARD_H: CARD_H,
    TEMPLATES: ["profile", "boxscore", "champion"],
    renderToCanvas: renderToCanvas,
    open: open,
    close: close
  };
})();
