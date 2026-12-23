window.CD = window.CD || {};
CD.ui = CD.ui || {};

CD.ui.registerScreens = function () {
  // --- INICIO Y RANURAS ---
  CD.router.register("home", function (root) {
    var slots = CD.save.listSlots();
    var html = [];
    html.push('<div class="hero"><h1>Court <span>Destiny</span></h1><p>Career Mode · Temporada 2026-27 · Fase 1 (Base jugable)</p></div>');
    html.push('<div class="grid grid-3">');

    for (var i = 0; i < slots.length; i++) {
      var s = slots[i];
      html.push('<div class="card slot-card">');
      html.push('<div class="flex justify-between items-center"><strong>Ranura ' + s.slot + '</strong>' +
        (s.data ? '<span class="pill pill-accent">Guardada</span>' : '<span class="pill">Vacía</span>') + '</div>');
      if (s.data && s.data.career) {
        var c = s.data.career;
        var team = CD.getTeamById(c.teamId);
        html.push('<div><div style="font-size:17px;font-weight:800">' + c.name + '</div>' +
          '<div class="muted">' + (team ? team.city + " " + team.name : c.teamId) + ' · ' + c.pos + ' · OVR ' + (c.ovr || 75) + '</div>' +
          '<div class="muted" style="font-size:12px">Récord: ' + (c.wins || 0) + '-' + (c.losses || 0) + '</div></div>');
        html.push('<div class="slot-actions">' +
          '<button class="btn btn-primary" data-load="' + s.slot + '" type="button">Continuar</button>' +
          '<button class="btn btn-sm" data-export="' + s.slot + '" type="button">Exportar</button>' +
          '<button class="btn btn-sm btn-danger" data-del="' + s.slot + '" type="button">Borrar</button>' +
          '</div>');
      } else {
        html.push('<p class="muted">Sin partida guardada en esta ranura.</p>');
        html.push('<div class="slot-actions">' +
          '<button class="btn btn-primary btn-block" data-new="' + s.slot + '" type="button">Nueva carrera</button>' +
          '<button class="btn btn-sm btn-block" data-import="' + s.slot + '" type="button">Importar JSON</button>' +
          '</div>');
      }
      html.push('</div>');
    }
    html.push('</div>');
    if (CD.validator) {
      html.push('<div class="mt-12">' + CD.validator.renderSummaryHtml() + '</div>');
    }
    html.push('<div class="card mt-12"><div class="flex justify-between items-center flex-wrap gap-8">' +
      '<div><div class="card-title" style="margin:0">Modos rápidos y herramientas</div>' +
      '<p class="muted">30 franquicias, Blacktop 3v3, Concurso de Triples aislado y editor JSON.</p></div>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="home-open-blacktop" class="btn btn-success" type="button">🏀 Blacktop 3v3</button>' +
      '<button id="home-open-3pt" class="btn btn-primary" type="button">🎯 Concurso de Triples</button>' +
      '<button id="home-open-lab" class="btn" type="button">⏱️ Timing Lab</button>' +
      '<button id="home-open-editor" class="btn" type="button">Editor de datos</button>' +
      '</div></div></div>');

    root.innerHTML = html.join("");
    var homeBtBtn = document.getElementById("home-open-blacktop");
    if (homeBtBtn) {
      homeBtBtn.addEventListener("click", function () { CD.router.go("blacktop"); });
    }
    var home3ptBtn = document.getElementById("home-open-3pt");
    if (home3ptBtn) {
      home3ptBtn.addEventListener("click", function () { CD.router.go("threePoint", { mode: "quick" }); });
    }
    var homeLabBtn = document.getElementById("home-open-lab");
    if (homeLabBtn) {
      homeLabBtn.addEventListener("click", function () { CD.router.go("timingLab"); });
    }
    var homeEdBtn = document.getElementById("home-open-editor");
    if (homeEdBtn) {
      homeEdBtn.addEventListener("click", function () { CD.router.go("rosterEditor"); });
    }

    var bind = function (sel, fn) {
      var list = root.querySelectorAll(sel);
      for (var k = 0; k < list.length; k++) list[k].addEventListener("click", fn);
    };
    bind("[data-new]", function (ev) {
      var slot = Number(ev.currentTarget.getAttribute("data-new"));
      CD.resetCareerState();
      CD.state.activeSlot = slot;
      CD.router.go("creator", { slot: slot });
    });
    bind("[data-load]", function (ev) {
      var slot = Number(ev.currentTarget.getAttribute("data-load"));
      if (CD.save.load(slot)) {
        CD.ui.toast("Partida cargada (Ranura " + slot + ")");
        CD.initCareerSystems();
        CD.router.go("hub");
      }
    });
    bind("[data-del]", function (ev) {
      var slot = Number(ev.currentTarget.getAttribute("data-del"));
      CD.save.remove(slot);
      CD.ui.toast("Ranura " + slot + " borrada");
      CD.router.go("home");
    });
    bind("[data-export]", function (ev) {
      var slot = Number(ev.currentTarget.getAttribute("data-export"));
      var json = CD.save.exportJson(slot);
      if (!json) return;
      var blob = new Blob([json], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "court-destiny-slot-" + slot + ".json";
      a.click();
      URL.revokeObjectURL(a.href);
      CD.ui.toast("JSON exportado");
    });
    bind("[data-import]", function (ev) {
      var slot = Number(ev.currentTarget.getAttribute("data-import"));
      var input = document.createElement("input");
      input.type = "file";
      input.accept = "application/json";
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          var res = CD.save.importJson(slot, String(reader.result || ""));
          if (res.ok) {
            CD.ui.toast("Carrera importada en ranura " + slot);
            CD.initCareerSystems();
            CD.router.go("home");
          } else {
            CD.ui.toast(res.error);
          }
        };
        reader.readAsText(file);
      });
      input.click();
    });
  });

  // --- CREADOR DE JUGADOR ---
  CD.router.register("creator", function (root, params) {
    var slot = params.slot || CD.state.activeSlot || 1;
    var archetypes = (CD.data && CD.data.archetypes) || CD.data.rules.archetypes;
    var EC = CD.data && CD.data.editorCatalog;
    var teams = CD.data.teams;
    var pool = 40;
    var attrKeys = [
      { key: "three", label: "Triple" },
      { key: "mid", label: "Media dist." },
      { key: "layup", label: "Bandeja" },
      { key: "dunk", label: "Volcada" },
      { key: "handle", label: "Manejo" },
      { key: "pass", label: "Pase" },
      { key: "perimeterD", label: "Def. perím." },
      { key: "interiorD", label: "Def. interior" },
      { key: "defReb", label: "Rebote" },
      { key: "steal", label: "Robo" },
      { key: "speed", label: "Velocidad" },
      { key: "stamina", label: "Resistencia" }
    ];
    var alloc = {};
    attrKeys.forEach(function (a) { alloc[a.key] = 68; });

    var html = [];
    html.push('<div class="page-header"><div><h2 class="page-title">Crear jugador</h2><p class="page-subtitle">Ranura ' + slot + ' · Configura tu rookie</p></div>' +
      '<button id="cr-cancel" class="btn btn-ghost" type="button">Volver</button></div>');

    html.push('<div class="grid grid-2">');
    html.push('<div class="card"><div class="card-title">Datos básicos</div>');
    html.push('<div class="field"><label for="cr-name">Nombre completo</label><input id="cr-name" class="input" type="text" value="Alex Vega" maxlength="32"></div>');
    html.push('<div class="field"><label for="cr-country">País</label><input id="cr-country" class="input" type="text" value="España" maxlength="24"></div>');
    html.push('<div class="grid grid-2">');
    html.push('<div class="field"><label for="cr-pos">Posición</label><select id="cr-pos" class="select">' +
      CD.data.rules.positions.map(function (p) { return '<option value="' + p + '">' + p + '</option>'; }).join("") + '</select></div>');
    html.push('<div class="field"><label for="cr-team">Equipo inicial</label><select id="cr-team" class="select">' +
      teams.map(function (t) { return '<option value="' + t.id + '">' + t.city + ' ' + t.name + '</option>'; }).join("") + '</select></div>');
    html.push('</div>');
    html.push('<div class="grid grid-2">');
    html.push('<div class="field"><label for="cr-height">Altura (cm)</label><input id="cr-height" class="input" type="number" min="175" max="224" value="196"></div>');
    html.push('<div class="field"><label for="cr-weight">Peso (kg)</label><input id="cr-weight" class="input" type="number" min="74" max="138" value="91"></div>');
    html.push('</div>');
    html.push('<div class="grid grid-2">');
    html.push('<div class="field"><label for="cr-wing">Envergadura (cm)</label><input id="cr-wing" class="input" type="number" min="167" max="244" value="201"></div>');
    html.push('<div class="field"><label for="cr-pos2">Pos. secundaria</label><select id="cr-pos2" class="select"><option value="none">Ninguna</option>' +
      CD.data.rules.positions.map(function (p) { return '<option value="' + p + '">' + p + '</option>'; }).join("") + '</select></div>');
    html.push('</div>');
    html.push('<div class="grid grid-2">');
    html.push('<div class="field"><label for="cr-body">Complexión</label><select id="cr-body" class="select"><option value="Delgado">Delgado</option><option value="Atlético" selected>Atlético</option><option value="Sólido">Sólido</option><option value="Corpulento">Corpulento</option></select></div>');
    html.push('<div class="field"><label for="cr-hand">Mano</label><select id="cr-hand" class="select"><option value="Diestro">Diestro</option><option value="Zurdo">Zurdo</option></select></div>');
    html.push('</div>');
    html.push('<div class="field"><label for="cr-arch">Arquetipo Primario (60% · 18 disponibles)</label><select id="cr-arch" class="select">' +
      archetypes.map(function (a) { return '<option value="' + a.id + '">' + (a.category ? ('[' + a.category + '] ') : '') + a.name + '</option>'; }).join("") + '</select></div>');
    html.push('<div class="field"><label for="cr-arch2">Arquetipo Secundario Híbrido (40%, opcional)</label><select id="cr-arch2" class="select"><option value="">Ninguno (puro)</option>' +
      archetypes.map(function (a) { return '<option value="' + a.id + '">' + (a.category ? ('[' + a.category + '] ') : '') + a.name + '</option>'; }).join("") + '</select></div>');
    html.push('<div class="field"><label for="cr-league-size">Tamaño de liga</label><select id="cr-league-size" class="select">' +
      '<option value="12" selected>12 equipos (Liga completa · 492 juegos/año)</option>' +
      '<option value="30">30 equipos (NBA completa · 1230 juegos/año)</option>' +
      '<option value="4">4 equipos (Clásico: MIA/PHI/BOS/LAL)</option>' +
      '</select></div>');
    html.push('</div>');

    html.push('<div class="card"><div class="flex justify-between items-center mb-8"><div class="card-title" style="margin:0">Atributos</div><span id="cr-pool" class="pill pill-accent">Puntos: ' + pool + '</span></div>');
    html.push('<div id="cr-attrs"></div>');
    html.push('<div class="mt-12"><button id="cr-submit" class="btn btn-primary btn-lg btn-block" type="button">Iniciar carrera</button></div>');
    html.push('</div></div>');

    root.innerHTML = html.join("");

    function renderAttrs() {
      var wrap = document.getElementById("cr-attrs");
      var poolEl = document.getElementById("cr-pool");
      if (poolEl) poolEl.textContent = "Puntos: " + pool;
      var lines = [];
      for (var i = 0; i < attrKeys.length; i++) {
        var ak = attrKeys[i];
        var v = alloc[ak.key];
        lines.push('<div class="attr-row"><span>' + ak.label + '</span>' +
          '<div class="attr-bar"><div style="width:' + v + '%"></div></div>' +
          '<span class="attr-val">' + v + '</span>' +
          '<button class="btn btn-sm" data-minus="' + ak.key + '" type="button">-</button>' +
          '<button class="btn btn-sm btn-primary" data-plus="' + ak.key + '" type="button">+</button></div>');
      }
      wrap.innerHTML = lines.join("");
      var mBtns = wrap.querySelectorAll("[data-minus]");
      var pBtns = wrap.querySelectorAll("[data-plus]");
      for (var m = 0; m < mBtns.length; m++) {
        mBtns[m].addEventListener("click", function (ev) {
          var k = ev.currentTarget.getAttribute("data-minus");
          if (alloc[k] > 55) { alloc[k] -= 2; pool += 2; renderAttrs(); }
        });
      }
      for (var p = 0; p < pBtns.length; p++) {
        pBtns[p].addEventListener("click", function (ev) {
          var k = ev.currentTarget.getAttribute("data-plus");
          if (pool >= 2 && alloc[k] < 90) { alloc[k] += 2; pool -= 2; renderAttrs(); }
        });
      }
    }
    renderAttrs();

    document.getElementById("cr-cancel").addEventListener("click", function () { CD.router.go("home"); });
    document.getElementById("cr-submit").addEventListener("click", function () {
      var name = (document.getElementById("cr-name").value || "Rookie").trim();
      var country = (document.getElementById("cr-country").value || "España").trim();
      var pos = document.getElementById("cr-pos").value;
      var teamId = document.getElementById("cr-team").value;
      var heightCm = CD.engine.ratings.clamp(Number(document.getElementById("cr-height").value) || 196, 175, 224);
      var weightKg = CD.engine.ratings.clamp(Number(document.getElementById("cr-weight").value) || 91, 74, 138);
      var wingspanCm = CD.engine.ratings.clamp(Number((document.getElementById("cr-wing") && document.getElementById("cr-wing").value) || (heightCm + 5)), heightCm - 8, heightCm + 20);
      var pos2 = (document.getElementById("cr-pos2") && document.getElementById("cr-pos2").value) || "none";
      var bodyType = (document.getElementById("cr-body") && document.getElementById("cr-body").value) || "Atlético";
      var hand = (document.getElementById("cr-hand") && document.getElementById("cr-hand").value) || "Diestro";
      var archId = document.getElementById("cr-arch").value;
      var arch2Id = (document.getElementById("cr-arch2") && document.getElementById("cr-arch2").value) || "";
      var bioObj = { secondaryPosition: pos2, heightCm: heightCm, wingspanCm: wingspanCm, weightKg: weightKg, bodyType: bodyType, hand: hand, playStyleLabel: "" };
      var hyb = (EC && EC.computeHybridArchetype) ? EC.computeHybridArchetype(archId, arch2Id || null, bioObj) : null;
      var arch = archetypes[0];
      for (var i = 0; i < archetypes.length; i++) if (archetypes[i].id === archId) arch = archetypes[i];

      var fullAttr = {
        closeShot: 68, layup: alloc.layup, dunk: alloc.dunk, post: 60,
        mid: alloc.mid, three: alloc.three, ft: 75,
        handle: alloc.handle, pass: alloc.pass, offBall: 70,
        offReb: 55, defReb: alloc.defReb,
        perimeterD: alloc.perimeterD, interiorD: alloc.interiorD, steal: alloc.steal, block: 55,
        speed: alloc.speed, strength: 68, vertical: 72, stamina: alloc.stamina,
        durability: 88, clutch: 72, iq: 72
      };
      if (hyb && hyb.baseAttr) {
        for (var hk in hyb.baseAttr) {
          if (Object.prototype.hasOwnProperty.call(hyb.baseAttr, hk)) {
            fullAttr[hk] = CD.engine.ratings.clamp(Math.round((fullAttr[hk] || hyb.baseAttr[hk]) * 0.45 + hyb.baseAttr[hk] * 0.55), 25, hyb.capAttr[hk] || 99);
          }
        }
        fullAttr = EC.ensureAll32Attrs(fullAttr, true);
      } else if (arch && arch.bonus) {
        for (var bk in arch.bonus) {
          if (Object.prototype.hasOwnProperty.call(arch.bonus, bk)) {
            fullAttr[bk] = CD.engine.ratings.clamp((fullAttr[bk] || 65) + arch.bonus[bk], 25, 99);
          }
        }
      }
      var playerId = "p_user_" + Date.now();
      var myPlayer = {
        id: playerId,
        name: name,
        country: country,
        teamId: teamId,
        pos: pos,
        pos2: pos2 === "none" ? null : pos2,
        age: 19,
        heightCm: heightCm,
        weightKg: weightKg,
        bio: bioObj,
        number: 7,
        ovr: 75,
        potential: 94,
        archetype: hyb ? { primaryId: hyb.primaryId, secondaryId: hyb.secondaryId || "", name: hyb.name } : arch.name,
        attr: fullAttr,
        tendencies: (hyb && hyb.defaultTendencies && CD.data.rules.normalizeSimTendencies)
          ? CD.data.rules.normalizeSimTendencies(hyb.defaultTendencies)
          : { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 },
        signatures: { shotBase: 1, dunkPackage: 1, dribbleStyle: "fundamental", celebration: "ice" },
        takeoverArchetype: (hyb && hyb.defaultTakeover) || "sharpshooter",
        badges: [],
        contract: { salaries: { "2026-27": 4.2 }, option: null, guaranteed: true, birdYears: 0, noTrade: false, tradeEligibleFrom: "2026-12-15" },
        verified: true
      };
      myPlayer.ovr = CD.engine.ratings.calcOvr(myPlayer);

      var lSizeEl = document.getElementById("cr-league-size");
      var chosenSize = lSizeEl ? Number(lSizeEl.value) : 12;
      if (chosenSize !== 4 && chosenSize !== 12 && chosenSize !== 30) chosenSize = 12;
      CD.state.overrides.customPlayers = [myPlayer];
      CD.state.career = CD.initFreshCareer({
        playerId: playerId,
        name: name,
        teamId: teamId,
        pos: pos,
        ovr: myPlayer.ovr,
        wins: 0,
        losses: 0,
        gamesPlayed: 0,
        leagueSize: chosenSize
      });
      if (chosenSize === 12 && CD.engine && CD.engine.franchise) {
        CD.engine.franchise.ensureExpansionRosters(12);
      }
      CD.applyTeamTheme(CD.getTeamById(teamId));
      CD.save.write(slot);
      CD.initCareerSystems();
      CD.ui.toast("¡Carrera iniciada con " + teamId + "!");
      CD.router.go("hub");
    });
  });

  // --- HUB CENTRAL (Fase 4: Temporada + Subfase 5.1-5.4: Sub-pestañas) ---
  CD.router.register("hub", function (root, params) {
    var c = CD.state.career;
    if (!c) { CD.router.go("home"); return; }
    var team = CD.getTeamById(c.teamId);
    var myPlayer = CD.getMyPlayer();
    var season = CD.engine.season ? CD.engine.season.ensureActiveSeason() : null;
    var nextG = (season && season.phase === "regular") ? CD.engine.season.getNextUserGame(season, c.teamId) : null;
    var oppTeam = nextG ? CD.getTeamById(nextG.homeId === c.teamId ? nextG.awayId : nextG.homeId) : null;
    var myInj = (season && CD.career && CD.career.injuries) ? season.injuries[c.playerId] : null;
    var teamInjs = (season && CD.career && CD.career.injuries) ? CD.career.injuries.listActive(season.injuries, c.teamId) : [];
    var eastList = season ? CD.engine.season.getSortedConference(season, "East") : [];
    var westList = season ? CD.engine.season.getSortedConference(season, "West") : [];
    var confList = team.conference === "East" ? eastList : westList;
    var myStanding = null;
    for (var si = 0; si < confList.length; si++) {
      if (confList[si].teamId === c.teamId) { myStanding = confList[si]; break; }
    }
    var phaseLabels = { regular: "Temporada Regular", playin: "Torneo Play-In", playoffs: "Playoffs (Best-of-7)", offseason: "Temporada Finalizada" };

    // Relaciones y Diario para el resumen
    var relations = (CD.career && CD.career.relations) ? CD.career.relations.getAll() : {};
    var journalCounts = (CD.career && CD.career.journal) ? CD.career.journal.getCounts() : { total: 0, pinned: 0, unpinned: 0 };
    var lastJournalEntry = null;
    if (CD.career && CD.career.journal) {
      var entries = CD.career.journal.list({ limit: 1 });
      if (entries.length > 0) lastJournalEntry = entries[0];
    }

    var html = [];
    html.push('<div id="hub-shell">');
    html.push('<div class="page-header"><div class="flex items-center gap-8">' +
      '<div class="badge-team" style="background:' + team.colors.primary + '">' + team.id + '</div>' +
      '<div><h2 class="page-title">' + CD.ui.escapeHtml(c.name) + '</h2><p class="page-subtitle">' + team.city + ' ' + team.name + ' · ' + c.pos + ' · OVR ' + (myPlayer ? myPlayer.ovr : c.ovr) +
      ' · Récord ' + (myStanding ? myStanding.w + '-' + myStanding.l + ' (#' + myStanding.seed + ' ' + (team.conference === "East" ? "Este" : "Oeste") + ')' : (c.wins || 0) + '-' + (c.losses || 0)) + '</p></div></div>' +
      '<button id="hub-save-btn" class="btn" type="button">Guardar</button></div>');

    // Sub-pestañas
    html.push('<div class="hub-tabs" role="tablist" aria-label="Secciones del Hub de Carrera">');
    var tabs = [
      { id: "resumen", label: "Resumen", icon: "📋" },
      { id: "oficina", label: "Oficina", icon: "🏢" },
      { id: "relaciones", label: "Relaciones", icon: "🤝" },
      { id: "entrenamiento", label: "Entrenamiento", icon: "🏋️" },
      { id: "negocios", label: "Negocios", icon: "💼" },
      { id: "rumores", label: "Rumores", icon: "🗞️" },
      { id: "diario", label: "Diario", icon: "📓" }
    ];
    for (var ti = 0; ti < tabs.length; ti++) {
      var t = tabs[ti];
      html.push('<button class="hub-tab' + (ti === 0 ? ' active' : '') + '" data-hub-tab="' + t.id + '" role="tab" aria-selected="' + (ti === 0 ? 'true' : 'false') + '" type="button">' + t.icon + ' ' + t.label + '</button>');
    }
    html.push('</div>');

    // Panel: Resumen
    html.push('<div class="hub-panel active" id="hub-panel-resumen" role="tabpanel" aria-labelledby="hub-tab-resumen">');
    // Aviso compacto de directivas del DT / suspensión interna en Resumen
    if (CD.career && CD.career.coachOffice) {
      CD.career.coachOffice.ensureState();
      var pendDirs = CD.career.coachOffice.getPendingDirectives();
      var openGrvs = CD.career.coachOffice.getOpenGrievanceCases();
      var offMods = CD.career.coachOffice.getMatchModifiers();
      if (pendDirs.length || openGrvs.length || offMods.suspended) {
        html.push('<div class="card office-alert"><div class="flex justify-between items-center flex-wrap gap-8">' +
          '<div style="font-size:13px">' +
          (offMods.suspended ? '<strong style="color:#e5484d">⛔ Suspensión interna activa (1 partido). </strong>' : '') +
          (pendDirs.length ? '<strong>' + pendDirs.length + ' directiva(s) del DT pendiente(s).</strong> ' : '') +
          (openGrvs.length ? '<span class="pill pill-accent">Causal de Reclamo abierta</span>' : '') +
          '</div>' +
          '<button class="btn btn-sm btn-primary office-btn" data-go-office="1" type="button">Ir a Oficina</button>' +
          '</div></div>');
      }
    }
    // Evento narrativo activo o botón para revisar evento semanal (Subfase 5.3)
    if (CD.career && CD.career.events) {
      var activeEv = CD.career.events.getActiveEvent();
      var pendList = CD.career.events.getPendingList();
      if (activeEv) {
        html.push('<div class="card event-card">' +
          '<div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
          '<div class="card-title" style="margin:0">⚡ ' + CD.ui.escapeHtml(activeEv.title) + '</div>' +
          '<span class="pill pill-accent">' + (activeEv.followUp ? "Seguimiento" : activeEv.category) + '</span></div>' +
          '<p class="mb-8">' + CD.ui.escapeHtml(activeEv.text) + '</p>' +
          '<div class="event-choices">');
        for (var ci = 0; ci < activeEv.choices.length; ci++) {
          var ch = activeEv.choices[ci];
          var needF = ch.requiresFunds || 0;
          var locked = needF > 0 && (c.funds || 0) < needF;
          html.push('<button class="btn event-choice-btn" data-ev-choice="' + ci + '" type="button"' + (locked ? ' disabled' : '') + '>' +
            '<strong>' + CD.ui.escapeHtml(ch.label) + '</strong>' +
            '<span class="muted" style="font-size:11px">' + (locked ? ('Requiere $' + needF.toLocaleString("en-US")) : CD.ui.escapeHtml(ch.riskHint || "Decisión")) + '</span>' +
            '</button>');
        }
        html.push('</div></div>');
      } else {
        html.push('<div class="card" style="padding:10px 14px">' +
          '<div class="flex justify-between items-center flex-wrap gap-8">' +
          '<div style="font-size:13px"><strong>Eventos de carrera</strong> · <span class="muted">' +
          (pendList.length ? pendList.length + ' consecuencia(s) diferida(s) pendiente(s)' : 'Sin evento pendiente ahora') + '</span></div>' +
          '<button id="hub-roll-event" class="btn btn-sm btn-primary" type="button">Ver evento semanal</button>' +
          '</div></div>');
      }
    }
    var achProg = (CD.career && CD.career.achievements && CD.career.achievements.getProgress) ? CD.career.achievements.getProgress() : { unlocked: 0, total: 30 };
    html.push('<div class="card" style="padding:10px 14px"><div class="flex justify-between items-center flex-wrap gap-8">' +
      '<div style="font-size:13px"><strong>🏆 Sala de Trofeos:</strong> ' + achProg.unlocked + ' / ' + achProg.total + ' logros</div>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="hub-open-lab" class="btn btn-sm" type="button">⏱️ Calibrar tiro</button>' +
      '<button id="hub-open-card" class="btn btn-sm" type="button">🖼️ Tarjeta PNG</button>' +
      '<button id="hub-open-trophies" class="btn btn-sm" type="button">Trofeos y Récords</button></div></div></div>');

    // Pack 5: Identidad de entrenador + Gameplan + Ajuste de Serie (Playoffs)
    if (CD.career && CD.career.tactics) {
      var TAC = CD.career.tactics;
      var cp = TAC.getTeamCoachingProfile(c.teamId);
      var gp = TAC.normalizeGameplan(c.gameplan);
      var editInfo = TAC.canEditGameplan(c);
      var poCtx = season ? TAC.detectPlayoffContext(season, c.teamId) : null;
      if (poCtx && poCtx.gameNumber >= 2) {
        html.push('<div class="card allstar-banner">' +
          '<div class="card-title" style="margin-bottom:6px">📋 AJUSTE DE SERIE · Juego ' + poCtx.gameNumber + ' (' + poCtx.highWins + '–' + poCtx.lowWins + ')' +
          (poCtx.isGame7 ? ' · <span class="pill pill-accent">JUEGO 7</span>' : (poCtx.isElimination ? ' · <span class="pill pill-bonus">ELIMINACIÓN</span>' : '')) + '</div>' +
          '<p class="muted mb-8" style="font-size:12px">Elige 1 contra-ajuste táctico válido para el próximo partido ante ' + poCtx.oppId + '.</p>' +
          '<div class="flex gap-8 flex-wrap">' +
          TAC.SERIES_ADJUSTMENTS.map(function (sa) {
            var activeSa = c.seriesAdjustment && c.seriesAdjustment.id === sa.id;
            return '<button class="btn btn-sm ' + (activeSa ? "btn-primary" : "") + '" data-series-adj="' + sa.id + '" type="button" title="' + CD.ui.escapeHtml(sa.desc) + '">' + CD.ui.escapeHtml(sa.label) + '</button>';
          }).join("") + '</div></div>');
      }
      html.push('<details class="card" style="padding:10px 14px"><summary style="cursor:pointer;font-size:13px;font-weight:700">🧠 Entrenador: ' + CD.ui.escapeHtml(cp.coachName) + ' · ' + CD.ui.escapeHtml(cp.name) + '</summary>' +
        '<p class="muted mt-8 mb-8" style="font-size:12px">' + CD.ui.escapeHtml(cp.desc) + (editInfo.warning ? ' · ⚠️ ' + CD.ui.escapeHtml(editInfo.warning) : '') + '</p>' +
        '<div class="grid grid-2 gap-8" style="font-size:12px">' +
        '<label>Ritmo<select id="gp-pace" class="select"><option value="slow"' + (gp.pace === "slow" ? " selected" : "") + '>Lento</option><option value="balanced"' + (gp.pace === "balanced" ? " selected" : "") + '>Equilibrado</option><option value="fast"' + (gp.pace === "fast" ? " selected" : "") + '>Rápido</option></select></label>' +
        '<label>Enfoque tiro<select id="gp-shot" class="select"><option value="inside"' + (gp.shotFocus === "inside" ? " selected" : "") + '>Interior</option><option value="balanced"' + (gp.shotFocus === "balanced" ? " selected" : "") + '>Equilibrado</option><option value="outside"' + (gp.shotFocus === "outside" ? " selected" : "") + '>Exterior</option></select></label>' +
        '<label>Rebote<select id="gp-reb" class="select"><option value="offensive"' + (gp.reboundMode === "offensive" ? " selected" : "") + '>Ofensivo</option><option value="balanced"' + (gp.reboundMode === "balanced" ? " selected" : "") + '>Equilibrado</option><option value="defensive"' + (gp.reboundMode === "defensive" ? " selected" : "") + '>Balance Def.</option></select></label>' +
        '<label>Rotación<select id="gp-rot" class="select"><option value="stars"' + (gp.rotationMode === "stars" ? " selected" : "") + '>Estrellas</option><option value="balanced"' + (gp.rotationMode === "balanced" ? " selected" : "") + '>Equilibrada</option><option value="deep"' + (gp.rotationMode === "deep" ? " selected" : "") + '>Banca Profunda</option></select></label>' +
        '</div></details>');
      if (Array.isArray(c.leagueFeed) && c.leagueFeed.length) {
        html.push('<div class="card" style="padding:10px 14px"><div class="card-title" style="margin-bottom:4px">📡 League Feed (' + c.leagueFeed.length + '/25)</div>' +
          '<div style="font-size:12px;max-height:110px;overflow-y:auto">' +
          c.leagueFeed.slice(0, 6).map(function (lf) {
            return '<div style="padding:3px 0;border-bottom:1px solid rgba(255,255,255,0.06)"><span class="pill" style="font-size:10px">' + CD.ui.escapeHtml(lf.tag) + '</span> ' + CD.ui.escapeHtml(lf.text) + '</div>';
          }).join("") + '</div></div>');
      }
    }

    if (season && season.allStarReady && !season.allStarDone) {
      html.push('<div class="card allstar-banner">' +
        '<div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
        '<div class="card-title" style="margin:0">⭐ ¡Fin de Semana All-Star Disponible!</div>' +
        '<span class="pill pill-accent">Día ' + season.dayIndex + '</span></div>' +
        '<p class="muted mb-8" style="font-size:13px">Compite en el Concurso de Triples (40 pts máx.) y disputa el Juego de las Estrellas (no afecta el récord W/L).</p>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<button id="hub-as-3pt" class="btn btn-primary" type="button">🎯 Concurso de Triples</button>' +
        '<button id="hub-as-game" class="btn btn-success" type="button">⭐ Jugar / Simular All-Star</button>' +
        '</div></div>');
    }

    if (season) {
      html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
        '<div><strong>Temporada ' + season.label + '</strong> · <span class="pill pill-accent">' + (phaseLabels[season.phase] || season.phase) + '</span></div>' +
        '<span class="pill">Fecha: ' + season.date + '</span></div>');

      if (myInj) {
        html.push('<div class="card" style="border-color:#e5484d;background:#2b1114;padding:10px;margin-bottom:10px">' +
          '<strong>🚑 Lesionado (' + myInj.severityLabel + '):</strong> ' + myInj.type + ' — ' + myInj.gamesOut + ' partido(s) de baja.</div>');
      }

      var curDiff = (CD.state.settings && CD.state.settings.difficulty) || "pro";
      if (curDiff === "normal") curDiff = "pro";
      var diffLabels = (CD.data.rules && CD.data.rules.difficultyLabels) || { rookie: "Novato", pro: "Pro", star: "Estrella", hof: "Salón de la Fama" };
      var validDiffs = (CD.data.rules && CD.data.rules.validDifficulties) || ["rookie", "pro", "star", "hof"];

      if (season.phase === "regular" && nextG && oppTeam) {
        var isHome = nextG.homeId === c.teamId;
        html.push('<div class="grid grid-2 mb-8">');
        html.push('<div><div class="muted" style="font-size:12px">Próximo partido (' + nextG.date + ')</div>' +
          '<div style="font-size:19px;font-weight:800">' + (isHome ? "vs " : "@ ") + oppTeam.city + ' ' + oppTeam.name + ' (' + oppTeam.id + ')</div>' +
          '<div class="muted" style="font-size:12px">' + (isHome ? "Local" : "Visitante") + ' · ' + (myStanding ? myStanding.gp : 0) + '/82 jugados</div></div>');
        html.push('<div class="field" style="margin:0"><label for="hub-diff">Dificultad IA</label><select id="hub-diff" class="select">' +
          validDiffs.map(function (d) { return '<option value="' + d + '"' + (curDiff === d ? " selected" : "") + '>' + (diffLabels[d] || d) + '</option>'; }).join("") + '</select></div>');
        html.push('</div>');
        html.push('<div class="grid grid-2 gap-8">' +
          '<button id="hub-play-next" class="btn btn-primary btn-lg" type="button"' + (myInj ? ' disabled' : '') + '>' + (myInj ? 'Lesionado (simula)' : 'Jugar (Modo Táctico)') + '</button>' +
          '<button id="hub-play-key-moments" class="btn btn-success btn-lg" type="button"' + (myInj ? ' disabled' : '') + '>' + (myInj ? 'Lesionado' : '⚡ Momentos clave') + '</button>' +
          '</div>');
        if (CD.engine && CD.engine.cup && CD.engine.cup.canLoadManage) {
          var lmCheck = CD.engine.cup.canLoadManage(season, c, nextG, {});
          if (lmCheck.allowed) {
            html.push('<div class="mt-8"><button id="hub-load-mgmt" class="btn btn-sm btn-block" type="button">🛌 Descansar partido (Load Mgmt — ' + CD.ui.escapeHtml(lmCheck.reason) + ')</button></div>');
          }
        }
        if (CD.career && CD.career.rivalries) {
          var nextRiv = CD.career.rivalries.findPrimaryRival(oppTeam.id, c.pos);
          var nextRivRec = nextRiv ? CD.career.rivalries.getRival(nextRiv.id) : null;
          if (nextRiv && nextRivRec && (nextRivRec.heat || 0) >= 25) {
            var nb = CD.career.rivalries.getBand(nextRivRec.heat);
            html.push('<div class="mt-8" style="font-size:12px;color:' + nb.color + '"><strong>' + nb.icon + ' DUELO VS ' + CD.ui.escapeHtml(nextRiv.name) + ' · ' + nb.label + ' (' + nextRivRec.heat + '/100)</strong></div>');
          }
        }
        html.push('<div class="flex gap-8 flex-wrap mt-8">' +
          '<button id="hub-sim-next" class="btn btn-sm" type="button">Simular partido</button>' +
          '<button id="hub-sim-week" class="btn btn-sm" type="button">Simular semana (7d)</button>' +
          '<button id="hub-sim-reg" class="btn btn-sm" type="button">Simular hasta Play-In</button>' +
          '<button id="hub-sim-full" class="btn btn-sm btn-success" type="button">Simular toda la temporada</button>' +
          '<button id="hub-open-blacktop" class="btn btn-sm" type="button">🏀 Blacktop 3v3</button>' +
          '</div>');
      } else if (season.phase === "playin") {
        html.push('<p class="mb-8">La temporada regular ha finalizado. Disputa el <strong>Torneo Play-In (7.º a 10.º)</strong> para definir los últimos cupos de Playoffs.</p>' +
          '<div class="flex gap-8 flex-wrap">' +
          '<button id="hub-sim-playin" class="btn btn-primary" type="button">Simular Play-In</button>' +
          '<button id="hub-go-standings" class="btn" type="button">Ver Clasificación / Cuadro</button>' +
          '</div>');
      } else if (season.phase === "playoffs") {
        var rNames = { 1: "Primera Ronda", 2: "Semifinales de Conferencia", 3: "Finales de Conferencia", 4: "Finales NBA" };
        html.push('<p class="mb-8">Ronda actual: <strong>' + (rNames[season.playoffs.round] || "Playoffs") + '</strong> (al mejor de 7).</p>' +
          '<div class="flex gap-8 flex-wrap">' +
          '<button id="hub-adv-po" class="btn btn-primary" type="button">Simular ronda actual</button>' +
          '<button id="hub-sim-po-all" class="btn btn-success" type="button">Simular hasta el Campeón</button>' +
          '<button id="hub-go-standings" class="btn" type="button">Ver Cuadro de Playoffs</button>' +
          '</div>');
      } else {
        html.push('<div class="mb-8"><div style="font-size:20px;font-weight:900">🏆 Campeón ' + season.label + ': ' + (season.champion || "-") + '</div>' +
          '<p class="muted">MVP: ' + (season.awards && season.awards.mvp ? season.awards.mvp.name + ' (' + season.awards.mvp.teamId + ')' : '-') +
          ' · Finals MVP: ' + (season.awards && season.awards.finalsMvp ? season.awards.finalsMvp.name : '-') + '</p></div>' +
          '<div class="flex gap-8 flex-wrap">' +
          '<button id="hub-next-season" class="btn btn-primary btn-lg" type="button">Iniciar siguiente temporada</button>' +
          (c.leagueSize === 4 ? '<button id="hub-expand-12" class="btn btn-success btn-lg" type="button">Expandir liga a 12 equipos</button>' : '') +
          '<button id="hub-go-awards" class="btn" type="button">Ver Premios e Historia</button>' +
          '</div>');
        if (c.retirementPrompt) {
          html.push('<div class="card mt-8" style="border-color:var(--accent)"><div class="card-title">Decisión de carrera (38+ años)</div>' +
            '<p class="muted mb-8" style="font-size:13px">Puedes seguir jugando 1 temporada más o retirarte ahora para revisar tu legado en el Salón de la Fama.</p>' +
            '<div class="flex gap-8 flex-wrap">' +
            '<button id="hub-ret-stay" class="btn btn-primary" type="button">Seguir 1 temporada más</button>' +
            '<button id="hub-ret-done" class="btn btn-danger" type="button">Anunciar retiro y ver legado</button>' +
            '</div></div>');
        }
      }
      html.push('</div>');
    }

    // Resumen compacto: Fondos, Seguidores, Relaciones, Último hito
    html.push('<div class="grid grid-2 mb-8">');
    html.push('<div class="card" id="hub-resources-card"><div class="card-title">Recursos</div>' +
      '<div class="flex justify-between items-center mb-8">' +
      '<div><div class="muted" style="font-size:12px">Fondos</div><div id="hub-res-funds" style="font-size:22px;font-weight:800">$' + (typeof c.funds === "number" ? c.funds.toLocaleString("en-US") : "0") + '</div></div>' +
      '<div><div class="muted" style="font-size:12px">Seguidores</div><div id="hub-res-followers" style="font-size:22px;font-weight:800">' + (typeof c.followers === "number" ? c.followers.toLocaleString("en-US") : "0") + '</div></div>' +
      '</div></div>');
    var relKeys = ["coach", "teammates", "gm", "fans", "media", "mentor", "agent"];
    var relLabels = { coach: "Entrenador", teammates: "Compañeros", gm: "GM", fans: "Afición", media: "Medios", mentor: "Mentor", agent: "Agente" };
    html.push('<div class="card"><div class="card-title">Relaciones clave</div><div id="hub-res-rel-preview">');
    for (var ri = 0; ri < Math.min(3, relKeys.length); ri++) {
      var rk = relKeys[ri];
      var rv = relations[rk] || 50;
      var band = (CD.career && CD.career.relations) ? CD.career.relations.getBand(rv) : { color: "#f5c518", short: "Neutral" };
      html.push('<div class="relation-row" style="padding:6px 0;">' +
        '<span class="relation-label" style="font-size:13px">' + relLabels[rk] + '</span>' +
        '<div class="relation-bar-wrap"><div class="relation-bar"><div class="relation-fill" style="width:' + rv + '%;background:' + band.color + '"></div></div></div>' +
        '<span class="relation-value" style="color:' + band.color + '">' + rv + '</span>' +
        '</div>');
    }
    html.push('</div></div>');
    html.push('</div>');

    // Pack 2: Top 3 Rivalidades + Arquetipo de Takeover y Tendencias de Simulación
    if (CD.career && CD.career.rivalries) {
      var topRivs = CD.career.rivalries.getTopRivals(3);
      html.push('<div class="card"><div class="card-title">⚔️ Rivalidades principales</div>');
      if (!topRivs.length) {
        html.push('<p class="muted" style="font-size:13px">Juega partidos de carrera para encender rivalidades cara a cara.</p>');
      } else {
        for (var rvi = 0; rvi < topRivs.length; rvi++) {
          var rvItem = topRivs[rvi];
          var rvBand = CD.career.rivalries.getBand(rvItem.heat);
          html.push('<div class="flex justify-between items-center" style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px">' +
            '<div><strong>' + rvBand.icon + ' ' + CD.ui.escapeHtml(rvItem.name) + '</strong> <span class="muted">(' + rvItem.teamId + ' · ' + rvItem.pos + ' · ' + rvItem.wins + '-' + rvItem.losses + ')</span></div>' +
            '<span class="pill" style="border-color:' + rvBand.color + ';color:' + rvBand.color + '">' + rvBand.label + ' ' + rvItem.heat + '</span></div>');
        }
      }
      html.push('</div>');
    }

    if (CD.data && CD.data.rules && CD.data.rules.takeoverArchetypes) {
      var archList = CD.data.rules.takeoverArchetypes;
      var recArch = CD.data.rules.recommendTakeoverArchetype(myPlayer);
      var curArch = c.takeoverArchetype || recArch;
      html.push('<div class="card"><div class="card-title">🔥 Arquetipo de Takeover</div>' +
        '<div class="takeover-arch-grid">');
      for (var ai = 0; ai < archList.length; ai++) {
        var ar = archList[ai];
        var isAct = curArch === ar.id;
        var isRec = recArch === ar.id;
        var bTxt = Object.keys(ar.bonuses).map(function (k) { return "+" + ar.bonuses[k] + " " + k; }).join(" · ");
        html.push('<button class="btn takeover-arch-btn' + (isAct ? ' btn-primary' : '') + '" data-takeover-arch="' + ar.id + '" type="button">' +
          '<strong>' + ar.icon + ' ' + ar.name + (isRec ? ' · Recomendado' : '') + '</strong>' +
          '<span style="font-size:11px;opacity:0.85">' + bTxt + '</span></button>');
      }
      html.push('</div></div>');

      var curTend = CD.data.rules.normalizeSimTendencies(c.simTendencies);
      var presets = CD.data.rules.simTendencyPresets || [];
      html.push('<div class="card"><div class="card-title">📊 Tendencias de simulación (solo IA/Momentos clave)</div>' +
        '<div class="flex gap-8 flex-wrap mb-8">' +
        presets.map(function (pr) {
          return '<button class="btn btn-sm" data-tend-preset="' + pr.id + '" type="button">' + pr.name + '</button>';
        }).join("") + '</div>' +
        '<div class="grid grid-2">' +
        [["drive", "Penetración"], ["three", "Triple"], ["mid", "Media dist."], ["post", "Poste"], ["pass", "Pase"]].map(function (row) {
          return '<label class="tend-row"><span>' + row[1] + ': <strong id="tend-lbl-' + row[0] + '">' + curTend[row[0]] + '%</strong></span>' +
            '<input type="range" min="5" max="85" value="' + curTend[row[0]] + '" data-tend-key="' + row[0] + '"></label>';
        }).join("") +
        [["foul", "Riesgo falta"], ["gamble", "Arriesgar robo"]].map(function (row) {
          return '<label class="tend-row"><span>' + row[1] + ': <strong id="tend-lbl-' + row[0] + '">' + curTend[row[0]] + '</strong></span>' +
            '<input type="range" min="10" max="80" value="' + curTend[row[0]] + '" data-tend-key="' + row[0] + '"></label>';
        }).join("") +
        '</div><div class="muted mt-8" style="font-size:12px">Suma ofensiva normalizada: <strong id="tend-sum">' + (curTend.drive + curTend.three + curTend.mid + curTend.post + curTend.pass) + '%</strong></div></div>');
    }

    html.push('<div class="card"><div class="card-title">Última entrada del Diario</div>');
    if (lastJournalEntry) {
      var cat = lastJournalEntry.category;
      var title = CD.ui.escapeHtml(lastJournalEntry.title);
      var detail = CD.ui.escapeHtml(lastJournalEntry.detail);
      html.push('<div class="journal-entry">' +
        '<div class="journal-entry-header">' +
        '<span class="journal-entry-category">' + cat + '</span>' +
        '<span class="journal-entry-title">' + title + '</span>' +
        '</div>' +
        '<div class="journal-entry-detail">' + detail + '</div>' +
        '</div>');
    } else {
      html.push('<p class="muted">Sin entradas todavía. Tu primer hito aparecerá aquí.</p>');
    }
    html.push('</div>');

    html.push('<div class="grid grid-2">');
    html.push('<div class="card"><div class="card-title">Último partido</div>' +
      (CD.state.lastMatch
        ? '<p><strong>' + CD.state.lastMatch.home + ' ' + CD.state.lastMatch.homeScore + ' - ' + CD.state.lastMatch.awayScore + ' ' + CD.state.lastMatch.away + '</strong></p>' +
          '<p class="muted">Tu línea: ' + CD.state.lastMatch.myLine.pts + ' PTS · ' + CD.state.lastMatch.myLine.reb + ' REB · ' + CD.state.lastMatch.myLine.ast + ' AST</p>'
        : '<p class="muted">Aún no has jugado ningún partido manual.</p>') +
      (teamInjs.length ? '<div class="mt-8" style="font-size:12px"><strong>Bajas en ' + c.teamId + ':</strong> ' + teamInjs.map(function (x) { return x.name + ' (' + x.gamesOut + 'p)'; }).join(", ") + '</div>' : '') +
      '</div>');

    html.push('<div class="card"><div class="card-title">Noticias de la liga</div>');
    if (season && season.recentNews && season.recentNews.length) {
      html.push('<div style="max-height:130px;overflow-y:auto;font-size:12px">');
      for (var ni = 0; ni < Math.min(8, season.recentNews.length); ni++) {
        var nw = season.recentNews[ni];
        html.push('<div style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06)"><span class="muted">[' + nw.date + ']</span> ' + nw.text + '</div>');
      }
      html.push('</div>');
    } else {
      html.push('<p class="muted">Sin noticias todavía. Simula partidos para generar lesiones, hitos y resultados.</p>');
    }
    html.push('</div></div>');

    html.push('</div>');

    html.push('<div class="hub-panel" id="hub-panel-oficina" role="tabpanel" aria-labelledby="hub-tab-oficina">');
    html.push('<div id="office-panel-container">');
    renderOfficePanel(html);
    html.push('</div>');
    html.push('</div>');

    html.push('<div class="hub-panel" id="hub-panel-relaciones" role="tabpanel" aria-labelledby="hub-tab-relaciones">');
    html.push('<div id="relations-panel-container">');
    renderRelationsPanel(html);
    html.push('</div>');
    html.push('</div>');

    html.push('<div class="hub-panel" id="hub-panel-entrenamiento" role="tabpanel" aria-labelledby="hub-tab-entrenamiento">');
    html.push('<div id="training-panel-container">');
    renderTrainingPanel(html);
    html.push('</div>');
    html.push('</div>');

    html.push('<div class="hub-panel" id="hub-panel-negocios" role="tabpanel" aria-labelledby="hub-tab-negocios">');
    html.push('<div id="business-panel-container">');
    renderBusinessPanel(html);
    html.push('</div>');
    html.push('</div>');

    html.push('<div class="hub-panel" id="hub-panel-rumores" role="tabpanel" aria-labelledby="hub-tab-rumores">');
    html.push('<div id="rumors-panel-container">');
    renderRumorsPanel(html);
    html.push('</div>');
    html.push('</div>');

    html.push('<div class="hub-panel" id="hub-panel-diario" role="tabpanel" aria-labelledby="hub-tab-diario">');
    html.push('<div class="journal-counts">');
    html.push('<div class="journal-count-item"><span class="journal-count-label">Total:</span><span class="journal-count-value">' + journalCounts.total + ' / 200</span></div>');
    html.push('<div class="journal-count-item"><span class="journal-count-label">Fijadas:</span><span class="journal-count-value">' + journalCounts.pinned + ' / 100</span></div>');
    html.push('</div>');

    html.push('<div class="journal-filters" role="tablist" aria-label="Filtros del Diario">');
    var filterCats = (CD.career && CD.career.journal && CD.career.journal.FILTER_CATEGORIES) ? CD.career.journal.FILTER_CATEGORIES : ["Hitos", "Partidos", "Decisiones", "Relaciones", "Entrenamiento", "Patrocinios", "Agente", "Rumores"];
    var allCats = ["Todas"].concat(filterCats);
    for (var fi = 0; fi < allCats.length; fi++) {
      var fc = allCats[fi];
      html.push('<button class="journal-filter-btn' + (fi === 0 ? ' active' : '') + '" data-journal-filter="' + fc + '" role="tab" aria-selected="' + (fi === 0 ? 'true' : 'false') + '" type="button">' + fc + '</button>');
    }
    html.push('</div>');

    html.push('<div id="journal-entries-container">');
    renderJournalEntries(html, "Todas");
    html.push('</div>');
    html.push('</div>');
    html.push('</div>');

    root.innerHTML = html.join("");

    if (params && params.tab) {
      switchHubTab(root, params.tab);
    }

    var hubShell = root.querySelector("#hub-shell") || root;

    var tabBtns = hubShell.querySelectorAll("[data-hub-tab]");
    for (var tb = 0; tb < tabBtns.length; tb++) {
      tabBtns[tb].addEventListener("click", function (ev) {
        var tabId = ev.currentTarget.getAttribute("data-hub-tab");
        switchHubTab(root, tabId);
      });
    }

    var filterBtns = hubShell.querySelectorAll("[data-journal-filter]");
    for (var fb = 0; fb < filterBtns.length; fb++) {
      filterBtns[fb].addEventListener("click", function (ev) {
        var filter = ev.currentTarget.getAttribute("data-journal-filter");
        switchJournalFilter(root, filter);
      });
    }

    hubShell.addEventListener("click", function (ev) {
      var pinBtn = ev.target.closest(".journal-pin-btn");
      if (pinBtn) {
        var entryId = pinBtn.getAttribute("data-entry-id");
        if (entryId) handleJournalPin(entryId, pinBtn);
      }
      var noteSaveBtn = ev.target.closest(".journal-note-save");
      if (noteSaveBtn) {
        var entryId = noteSaveBtn.getAttribute("data-entry-id");
        var input = root.querySelector('.journal-note-input[data-entry-id="' + entryId + '"]');
        if (input) handleJournalNoteSave(entryId, input.value);
      }
      var trainBtn = ev.target.closest("[data-train-act]");
      if (trainBtn && !trainBtn.disabled && CD.career && CD.career.training) {
        var actId = trainBtn.getAttribute("data-train-act");
        var grpSel = root.querySelector("#camp-group-sel");
        var opts = actId === "privateCamp" && grpSel ? { group: grpSel.value } : {};
        var res = CD.career.training.runActivity(actId, opts);
        if (res.ok) {
          CD.ui.toast(res.entry.name + ": " + res.entry.summary);
          refreshHubPanels(root);
        } else {
          CD.ui.toast(res.error || "No se pudo realizar la actividad");
        }
      }
      var quickBtn = ev.target.closest("[data-quick-week]");
      if (quickBtn && !quickBtn.disabled && CD.career && CD.career.training) {
        var profId = quickBtn.getAttribute("data-quick-week");
        var qRes = CD.career.training.runQuickWeek(profId);
        if (qRes.ok) {
          CD.ui.toast("Semana rápida (" + qRes.profile + "): " + qRes.count + " acciones · Carga " + qRes.weeklyLoad + "/100");
          refreshHubPanels(root);
        } else {
          CD.ui.toast(qRes.error || "No quedan AP esta semana");
        }
      }
      var goOff = ev.target.closest("[data-go-office]");
      if (goOff) { switchHubTab(root, "oficina"); }
      var offTabBtn = ev.target.closest("[data-office-tab]");
      if (offTabBtn) {
        officeSubTab = offTabBtn.getAttribute("data-office-tab") || "dt";
        refreshHubPanels(root);
      }
      var dirBtn = ev.target.closest("[data-dir-act]");
      if (dirBtn && !dirBtn.disabled && CD.career && CD.career.coachOffice) {
        var dRes = CD.career.coachOffice.respondDirective(dirBtn.getAttribute("data-dir-id"), dirBtn.getAttribute("data-dir-act"));
        if (dRes.ok) {
          CD.ui.toast(dRes.directive && dRes.directive.outcome ? dRes.directive.outcome : "Respuesta registrada.");
          refreshHubPanels(root);
        } else { CD.ui.toast(dRes.error || "No se pudo responder."); }
      }
      var petBtn = ev.target.closest("[data-office-pet]");
      if (petBtn && !petBtn.disabled && CD.career && CD.career.coachOffice) {
        var pTarget = petBtn.getAttribute("data-pet-target") || "coach";
        var pType = petBtn.getAttribute("data-office-pet");
        var needEl = root.querySelector("#office-scout-need");
        var pPayload = (pType === "reinforcement" && needEl) ? { need: needEl.value } : {};
        var pRes = CD.career.coachOffice.sendPetition(pTarget, pType, pPayload);
        if (pRes.ok) {
          CD.ui.toast(pRes.message);
          refreshHubPanels(root);
        } else { CD.ui.toast(pRes.error || "No se pudo enviar petición."); }
      }
      var talkBtn = ev.target.closest("[data-office-talk-coach]");
      if (talkBtn && CD.career && CD.career.coachOffice) {
        var tk = CD.career.coachOffice.talkToCoach();
        if (tk.ok) { CD.ui.toast("Dialogaste con el DT. Causales listas para escalar: " + tk.unlockedCases); refreshHubPanels(root); }
      }
      var grvBtn = ev.target.closest("[data-grv-file]");
      if (grvBtn && !grvBtn.disabled && CD.career && CD.career.coachOffice) {
        var gRes = CD.career.coachOffice.fileGrievance(grvBtn.getAttribute("data-grv-file"));
        if (gRes.ok) { CD.ui.toast(gRes.message); refreshHubPanels(root); }
        else { CD.ui.toast(gRes.error || "No se pudo presentar el reclamo."); }
      }
      var suspBtn = ev.target.closest("[data-office-serve-susp]");
      if (suspBtn && CD.career && CD.career.coachOffice) {
        CD.career.coachOffice.consumeSuspensionGame();
        CD.ui.toast("Cumpliste el partido de suspensión interna.");
        refreshHubPanels(root);
      }
      var spAcceptBtn = ev.target.closest("[data-sp-accept]");
      if (spAcceptBtn && !spAcceptBtn.disabled && CD.career && CD.career.sponsors) {
        var accRes = CD.career.sponsors.acceptOffer(spAcceptBtn.getAttribute("data-sp-accept"));
        if (accRes.ok) {
          CD.ui.toast("Patrocinio firmado: " + accRes.sponsor.name + " (+$" + accRes.sponsor.signingBonus.toLocaleString("en-US") + ")");
          refreshHubPanels(root);
        } else {
          CD.ui.toast(accRes.error || "No se pudo aceptar la oferta");
        }
      }
      var spDeclineBtn = ev.target.closest("[data-sp-decline]");
      if (spDeclineBtn && !spDeclineBtn.disabled && CD.career && CD.career.sponsors) {
        var decRes = CD.career.sponsors.declineOffer(spDeclineBtn.getAttribute("data-sp-decline"));
        if (decRes.ok) {
          CD.ui.toast("Oferta rechazada");
          refreshHubPanels(root);
        }
      }
      var spCancelBtn = ev.target.closest("[data-sp-cancel]");
      if (spCancelBtn && !spCancelBtn.disabled && CD.career && CD.career.sponsors) {
        var canRes = CD.career.sponsors.cancelSponsor(spCancelBtn.getAttribute("data-sp-cancel"));
        if (canRes.ok) {
          CD.ui.toast("Contrato de patrocinio cancelado");
          refreshHubPanels(root);
        }
      }
      var agSwitchBtn = ev.target.closest("[data-agent-switch]");
      if (agSwitchBtn && !agSwitchBtn.disabled && CD.career && CD.career.sponsors) {
        var swRes = CD.career.sponsors.switchAgent(agSwitchBtn.getAttribute("data-agent-switch"));
        if (swRes.ok) {
          CD.ui.toast("Nuevo agente: " + swRes.agent.name);
          refreshHubPanels(root);
        } else {
          CD.ui.toast(swRes.error || "No se pudo cambiar de agente");
        }
      }
      var agActBtn = ev.target.closest("[data-agent-act]");
      if (agActBtn && !agActBtn.disabled && CD.career && CD.career.sponsors) {
        var agRes = CD.career.sponsors.runAgentAction(agActBtn.getAttribute("data-agent-act"));
        if (agRes.ok) {
          CD.ui.toast(agRes.message || "Acción completada");
          refreshHubPanels(root);
        } else {
          CD.ui.toast(agRes.error || "Acción no disponible");
        }
      }
      var vetBtn = ev.target.closest("[data-vet-inv]");
      if (vetBtn && !vetBtn.disabled && CD.engine && CD.engine.franchise) {
        var vRes = CD.engine.franchise.runVeteranInvestment(vetBtn.getAttribute("data-vet-inv"));
        if (vRes.ok) {
          if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
          CD.ui.toast("Inversión de veterano completada");
          refreshHubPanels(root);
        } else {
          CD.ui.toast(vRes.error || "Fondos insuficientes");
        }
      }
      var rmActBtn = ev.target.closest("[data-rumor-act]");
      if (rmActBtn && !rmActBtn.disabled && CD.career && CD.career.rumors) {
        var rmId = rmActBtn.getAttribute("data-rumor-id");
        var rmAction = rmActBtn.getAttribute("data-rumor-act");
        var rmRes = CD.career.rumors.respond(rmId, rmAction);
        if (rmRes.ok) {
          CD.ui.toast(rmRes.summary || "Respuesta enviada");
          refreshHubPanels(root);
        } else {
          CD.ui.toast(rmRes.error || "No se pudo responder al rumor");
        }
      }
      var evChoiceBtn = ev.target.closest("[data-ev-choice]");
      if (evChoiceBtn && !evChoiceBtn.disabled && CD.career && CD.career.events) {
        var chIdx = Number(evChoiceBtn.getAttribute("data-ev-choice"));
        var evRes = CD.career.events.choose(chIdx);
        if (evRes.ok) {
          CD.ui.toast(evRes.eventTitle + (evRes.summary ? ": " + evRes.summary : ""));
          CD.router.go("hub");
        } else {
          CD.ui.toast(evRes.error || "No se pudo elegir");
        }
      }
      var rollEvBtn = ev.target.closest("#hub-roll-event");
      if (rollEvBtn && CD.career && CD.career.events) {
        var rolled = CD.career.events.rollWeeklyEvent(true);
        if (rolled) CD.router.go("hub");
        else CD.ui.toast("No hay eventos disponibles ahora");
      }
    });

    document.getElementById("hub-save-btn").addEventListener("click", function () {
      var res = CD.save.write(CD.state.activeSlot || 1);
      CD.ui.toast(res.ok ? "Partida guardada" : res.error);
    });
    var hubTrBtn = document.getElementById("hub-open-trophies");
    if (hubTrBtn) hubTrBtn.addEventListener("click", function () { CD.router.go("stats", { tab: "trophies" }); });
    var hubLabBtn = document.getElementById("hub-open-lab");
    if (hubLabBtn) hubLabBtn.addEventListener("click", function () { CD.router.go("timingLab"); });
    var hubCardBtn = document.getElementById("hub-open-card");
    if (hubCardBtn && CD.ui.playerCard) hubCardBtn.addEventListener("click", function () {
      var tpl = (season && season.phase === "offseason") ? "champion" : "profile";
      CD.ui.playerCard.open(tpl, hubCardBtn);
    });
    var saBtns = root.querySelectorAll("[data-series-adj]");
    for (var sai = 0; sai < saBtns.length; sai++) {
      saBtns[sai].addEventListener("click", function (ev) {
        c.seriesAdjustment = { id: ev.currentTarget.getAttribute("data-series-adj") };
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        CD.ui.toast("Ajuste de serie aplicado para el próximo juego");
        CD.router.go("hub");
      });
    }
    var bindGp = function (id, key) {
      var el = document.getElementById(id);
      if (el) el.addEventListener("change", function () {
        c.gameplan = c.gameplan || { pace: "balanced", shotFocus: "balanced", reboundMode: "balanced", rotationMode: "balanced" };
        c.gameplan[key] = el.value;
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        CD.ui.toast("Plan de juego actualizado");
      });
    };
    bindGp("gp-pace", "pace");
    bindGp("gp-shot", "shotFocus");
    bindGp("gp-reb", "reboundMode");
    bindGp("gp-rot", "rotationMode");
    var hubAs3pt = document.getElementById("hub-as-3pt");
    if (hubAs3pt) hubAs3pt.addEventListener("click", function () { CD.router.go("threePoint", { mode: "career" }); });
    var hubAsGame = document.getElementById("hub-as-game");
    if (hubAsGame && CD.engine && CD.engine.allStar && season) {
      hubAsGame.addEventListener("click", function () {
        var sm = CD.engine.allStar.completeAllStarWeekend(season, c, {});
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        CD.ui.toast("All-Star: Este " + sm.eastScore + " - " + sm.westScore + " Oeste · MVP: " + sm.mvp.name + (sm.userSelected ? " (¡Convocado!)" : ""));
        CD.router.go("hub");
      });
    }
    var diffSel = document.getElementById("hub-diff");
    if (diffSel) {
      diffSel.addEventListener("change", function () {
        CD.state.settings.difficulty = diffSel.value;
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
      });
    }
    var playNextBtn = document.getElementById("hub-play-next");
    if (playNextBtn && nextG) {
      playNextBtn.addEventListener("click", function () {
        var ng = CD.engine.season.simToNextUserGame(c.teamId);
        if (!ng) { CD.router.go("hub"); return; }
        var oid = ng.homeId === c.teamId ? ng.awayId : ng.homeId;
        CD.match.core.createGame(c.teamId, oid, c.playerId, ng.id);
        CD.router.go("match");
      });
    }
    var playKmBtn = document.getElementById("hub-play-key-moments");
    if (playKmBtn && nextG) {
      playKmBtn.addEventListener("click", function () {
        var ng = CD.engine.season.simToNextUserGame(c.teamId);
        if (!ng) { CD.router.go("hub"); return; }
        var oid = ng.homeId === c.teamId ? ng.awayId : ng.homeId;
        CD.match.core.createGame(c.teamId, oid, c.playerId, ng.id);
        var kmRes = CD.match.core.startKeyMomentsMode();
        if (kmRes && kmRes.label) CD.ui.toast(kmRes.label);
        CD.router.go("match");
      });
    }
    var hubBtBtn = document.getElementById("hub-open-blacktop");
    if (hubBtBtn) hubBtBtn.addEventListener("click", function () { CD.router.go("blacktop"); });
    var lmBtn = document.getElementById("hub-load-mgmt");
    if (lmBtn && CD.engine && CD.engine.season && CD.engine.season.restNextUserGame) {
      lmBtn.addEventListener("click", function () {
        var r = CD.engine.season.restNextUserGame(c.teamId);
        if (r.ok) {
          CD.ui.toast("Descanso aplicado: carga " + r.loadMgmt.weeklyLoadBefore + " → " + r.loadMgmt.weeklyLoadAfter);
          CD.router.go("hub");
        } else {
          CD.ui.toast(r.error || "No disponible");
        }
      });
    }
    var archBtns = hubShell.querySelectorAll("[data-takeover-arch]");
    for (var ab = 0; ab < archBtns.length; ab++) {
      archBtns[ab].addEventListener("click", function (ev) {
        c.takeoverArchetype = ev.currentTarget.getAttribute("data-takeover-arch");
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        CD.ui.toast("Arquetipo Takeover guardado");
        CD.router.go("hub");
      });
    }
    var presBtns = hubShell.querySelectorAll("[data-tend-preset]");
    for (var prb = 0; prb < presBtns.length; prb++) {
      presBtns[prb].addEventListener("click", function (ev) {
        var pid = ev.currentTarget.getAttribute("data-tend-preset");
        var plist = CD.data.rules.simTendencyPresets || [];
        for (var pi = 0; pi < plist.length; pi++) {
          if (plist[pi].id === pid) {
            c.simTendencies = CD.data.rules.normalizeSimTendencies(plist[pi].values);
            if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
            CD.ui.toast("Perfil aplicado: " + plist[pi].name);
            CD.router.go("hub");
            break;
          }
        }
      });
    }
    var tendInputs = hubShell.querySelectorAll("[data-tend-key]");
    for (var tin = 0; tin < tendInputs.length; tin++) {
      tendInputs[tin].addEventListener("change", function (ev) {
        var key = ev.currentTarget.getAttribute("data-tend-key");
        var raw = Object.assign({}, c.simTendencies || { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 });
        raw[key] = Number(ev.currentTarget.value);
        c.simTendencies = CD.data.rules.normalizeSimTendencies(raw);
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        ["drive", "three", "mid", "post", "pass"].forEach(function (k) {
          var el = hubShell.querySelector("#tend-lbl-" + k);
          if (el) el.textContent = c.simTendencies[k] + "%";
        });
        ["foul", "gamble"].forEach(function (k) {
          var el = hubShell.querySelector("#tend-lbl-" + k);
          if (el) el.textContent = String(c.simTendencies[k]);
        });
        var sumEl = hubShell.querySelector("#tend-sum");
        if (sumEl) sumEl.textContent = (c.simTendencies.drive + c.simTendencies.three + c.simTendencies.mid + c.simTendencies.post + c.simTendencies.pass) + "%";
      });
    }
    var simNextBtn = document.getElementById("hub-sim-next");
    if (simNextBtn) {
      simNextBtn.addEventListener("click", function () {
        var r = CD.engine.season.simUserNextGame(c.teamId);
        if (r) CD.ui.toast(r.homeId + " " + r.homeScore + " - " + r.awayScore + " " + r.awayId);
        CD.router.go("hub");
      });
    }
    var simWeekBtn = document.getElementById("hub-sim-week");
    if (simWeekBtn) {
      simWeekBtn.addEventListener("click", function () {
        var n = CD.engine.season.simDays(7);
        CD.ui.toast("Simulados " + n + " partidos (7 días)");
        CD.router.go("hub");
      });
    }
    var simRegBtn = document.getElementById("hub-sim-reg");
    if (simRegBtn) {
      simRegBtn.addEventListener("click", function () {
        CD.engine.season.simRestOfSeason(false);
        CD.ui.toast("Temporada regular completada");
        CD.router.go("hub");
      });
    }
    var simFullBtn = document.getElementById("hub-sim-full");
    if (simFullBtn) {
      simFullBtn.addEventListener("click", function () {
        CD.engine.season.simRestOfSeason(true);
        CD.ui.toast("Temporada y Playoffs completados");
        CD.router.go("hub");
      });
    }
    var simPiBtn = document.getElementById("hub-sim-playin");
    if (simPiBtn) {
      simPiBtn.addEventListener("click", function () {
        CD.engine.season.simPlayIn();
        CD.ui.toast("Play-In completado");
        CD.router.go("standings");
      });
    }
    var advPoBtn = document.getElementById("hub-adv-po");
    if (advPoBtn) {
      advPoBtn.addEventListener("click", function () {
        CD.engine.season.advancePlayoffsRound();
        CD.ui.toast("Ronda de Playoffs completada");
        CD.router.go("standings");
      });
    }
    var simPoAllBtn = document.getElementById("hub-sim-po-all");
    if (simPoAllBtn) {
      simPoAllBtn.addEventListener("click", function () {
        CD.engine.season.simPlayoffsFull();
        CD.ui.toast("¡Playoffs finalizados!");
        CD.router.go("standings");
      });
    }
    var nextSeasonBtn = document.getElementById("hub-next-season");
    if (nextSeasonBtn) {
      nextSeasonBtn.addEventListener("click", function () {
        CD.engine.season.startNextSeason();
        CD.ui.toast("¡Nueva temporada iniciada!");
        CD.router.go("hub");
      });
    }
    var exp12Btn = document.getElementById("hub-expand-12");
    if (exp12Btn) {
      exp12Btn.addEventListener("click", function () {
        CD.engine.season.startNextSeason({ expandTo12: true });
        CD.ui.toast("¡Liga expandida a 12 equipos!");
        CD.router.go("hub");
      });
    }
    var stayBtn = document.getElementById("hub-ret-stay");
    if (stayBtn) stayBtn.addEventListener("click", function () { c.retirementPrompt = false; if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot); CD.ui.toast("¡1 temporada más!"); CD.router.go("hub"); });
    var doneRetBtn = document.getElementById("hub-ret-done");
    if (doneRetBtn) doneRetBtn.addEventListener("click", function () { CD.router.go("stats", { tab: "records" }); });
    var goStandBtn = document.getElementById("hub-go-standings");
    if (goStandBtn) goStandBtn.addEventListener("click", function () { CD.router.go("standings"); });
    var goAwBtn = document.getElementById("hub-go-awards");
    if (goAwBtn) goAwBtn.addEventListener("click", function () { CD.router.go("stats", { tab: "awards" }); });
    if (CD.state.settings && !CD.state.settings.tutorialSeen && CD.ui.showTutorialModal) {
      CD.ui.showTutorialModal();
    }
  });

  // --- CLASIFICACIÓN, PLAY-IN Y PLAYOFFS (Fase 4) ---
  CD.router.register("standings", function (root, params) {
    var season = CD.engine.season.ensureActiveSeason();
    var myTeamId = CD.state.career ? CD.state.career.teamId : null;
    var activeTab = (params && params.tab) || "east";

    function renderStandings() {
      var html = [];
      html.push('<div class="page-header"><div><h2 class="page-title">Clasificación ' + season.label + '</h2>' +
        '<p class="page-subtitle">Fase: ' + season.phase.toUpperCase() + ' · Fecha: ' + season.date + '</p></div></div>');
      html.push('<div class="flex gap-8 flex-wrap mb-8">' +
        ['<button class="btn btn-sm ' + (activeTab === "east" ? "btn-primary" : "") + '" data-st-tab="east" type="button">Este</button>',
         '<button class="btn btn-sm ' + (activeTab === "west" ? "btn-primary" : "") + '" data-st-tab="west" type="button">Oeste</button>',
         '<button class="btn btn-sm ' + (activeTab === "power" ? "btn-primary" : "") + '" data-st-tab="power" type="button">Power Rankings</button>',
         '<button class="btn btn-sm ' + (activeTab === "cup" ? "btn-primary" : "") + '" data-st-tab="cup" type="button">🏆 Copa</button>',
         '<button class="btn btn-sm ' + (activeTab === "post" ? "btn-primary" : "") + '" data-st-tab="post" type="button">Play-In / Playoffs</button>'].join("") +
        '</div>');

      if (activeTab === "cup") {
        var cup = season.midSeasonCup;
        if (!cup) {
          html.push('<div class="card"><p class="muted">La Copa de Mitad de Temporada no está inicializada en este guardado.</p></div>');
        } else {
          html.push('<div class="card"><div class="card-title">🏆 Copa de Mitad de Temporada (' + (cup.phase === "done" ? "Finalizada" : "En curso") + ')</div>');
          if (cup.mode === "groups12" && CD.engine.cup) {
            var gs = CD.engine.cup.getGroupStandings(cup, season.standings);
            html.push('<div class="grid grid-3 gap-8">');
            ["A", "B", "C"].forEach(function (gk) {
              html.push('<div class="manage-section"><strong>Grupo ' + gk + '</strong><table style="margin-top:6px"><thead><tr><th>Eq</th><th class="num">G-P</th><th class="num">Dif</th></tr></thead><tbody>' +
                (gs[gk] || []).map(function (r) {
                  return '<tr><td><strong>' + r.teamId + '</strong></td><td class="num">' + r.w + '-' + r.l + '</td><td class="num">' + (r.diff >= 0 ? "+" : "") + r.diff + '</td></tr>';
                }).join("") + '</tbody></table></div>');
            });
            html.push('</div>');
          }
          if (cup.phase === "done" && cup.final) {
            html.push('<div class="card mt-12 allstar-banner" style="padding:10px"><strong>Campeón: ' + cup.championId + '</strong> · Final: ' + cup.final.homeId + ' ' + cup.final.homeScore + '-' + cup.final.awayScore + ' ' + cup.final.awayId +
              ' · MVP: <strong>' + (cup.mvp ? CD.ui.escapeHtml(cup.mvp.name) : "-") + '</strong></div>');
          } else {
            html.push('<p class="muted mt-8" style="font-size:12px">Fase eliminatoria (Final Four en duela dorada) se juega alrededor del día ' + (cup.knockoutDay || 58) + '.</p>');
          }
          html.push('</div>');
        }
      } else if (activeTab === "power") {
        var prs = (CD.career && CD.career.tactics && CD.career.tactics.computePowerRankings)
          ? CD.career.tactics.computePowerRankings(season, (CD.state.career && CD.state.career.powerRankings) || [])
          : [];
        html.push('<div class="card table-wrap"><div class="card-title">Power Rankings</div>' +
          '<table><thead><tr><th>#</th><th>Tend.</th><th>Equipo</th><th class="num">Power</th></tr></thead><tbody>' +
          prs.map(function (pr) {
            var arrow = pr.delta > 0 ? ("↑ +" + pr.delta) : (pr.delta < 0 ? ("↓ " + pr.delta) : "=");
            var col = pr.delta > 0 ? "#2ec27e" : (pr.delta < 0 ? "#e5484d" : "#94a3b8");
            return '<tr><td><strong>' + pr.rank + '</strong></td><td style="color:' + col + ';font-weight:700">' + arrow + '</td><td><strong>' + pr.teamId + '</strong></td><td class="num">' + pr.score.toFixed(1) + '</td></tr>';
          }).join("") + '</tbody></table></div>');
      } else if (activeTab === "east" || activeTab === "west") {
        var conf = activeTab === "east" ? "East" : "West";
        var rows = CD.engine.season.getSortedConference(season, conf);
        html.push('<div class="card table-wrap"><table><thead><tr>' +
          '<th>#</th><th>Equipo</th><th class="num">G</th><th class="num">P</th><th class="num">%</th><th class="num">GB</th>' +
          '<th class="num">LOC</th><th class="num">VIS</th><th class="num">U10</th><th class="num">RACHA</th><th class="num">PF</th><th class="num">PC</th></tr></thead><tbody>');
        for (var i = 0; i < rows.length; i++) {
          var s = rows[i];
          var mark = s.seed <= 6 ? "PO" : (s.seed <= 10 ? "PI" : "");
          var stStr = s.streak > 0 ? "G" + s.streak : (s.streak < 0 ? "P" + Math.abs(s.streak) : "-");
          var hl = s.teamId === myTeamId ? ' style="background:rgba(249,160,27,0.14)"' : '';
          html.push('<tr' + hl + '><td>' + s.seed + (mark ? ' <span class="muted" style="font-size:10px">' + mark + '</span>' : '') + '</td>' +
            '<td><strong>' + s.city + ' ' + s.name + '</strong> <span class="muted" style="font-size:11px">' + s.teamId + '</span></td>' +
            '<td class="num">' + s.w + '</td><td class="num">' + s.l + '</td>' +
            '<td class="num">' + (s.winPct * 100).toFixed(1) + '%</td>' +
            '<td class="num">' + s.gb.toFixed(1) + '</td>' +
            '<td class="num">' + s.homeW + '-' + s.homeL + '</td>' +
            '<td class="num">' + s.awayW + '-' + s.awayL + '</td>' +
            '<td class="num">' + s.l10 + '</td><td class="num">' + stStr + '</td>' +
            '<td class="num">' + s.ppg.toFixed(1) + '</td><td class="num">' + s.oppg.toFixed(1) + '</td></tr>');
        }
        html.push('</tbody></table></div>');
      } else {
        // Postseason view
        if (!season.playIn && !season.playoffs) {
          html.push('<div class="card"><p class="muted mb-8">Completa la temporada regular para generar el Play-In (7-10) y los Playoffs.</p>' +
            '<button id="st-sim-reg" class="btn btn-primary" type="button">Simular resto de temporada regular</button></div>');
        } else {
          if (season.playIn) {
            html.push('<div class="card"><div class="card-title">Torneo Play-In (7.º a 10.º)</div><div class="grid grid-2">');
            ["East", "West"].forEach(function (cf) {
              var pi = season.playIn[cf];
              html.push('<div><strong>Conferencia ' + (cf === "East" ? "Este" : "Oeste") + '</strong>' +
                '<div class="muted" style="font-size:13px;margin-top:6px">' +
                '• 7v8: ' + pi.g78.homeId + ' ' + pi.g78.homeScore + ' - ' + pi.g78.awayScore + ' ' + pi.g78.awayId + (pi.seed7 ? ' → #7: <strong>' + pi.seed7 + '</strong>' : '') + '<br>' +
                '• 9v10: ' + pi.g910.homeId + ' ' + pi.g910.homeScore + ' - ' + pi.g910.awayScore + ' ' + pi.g910.awayId + '<br>' +
                '• Final #8: ' + (pi.decider.homeId ? pi.decider.homeId + ' ' + pi.decider.homeScore + ' - ' + pi.decider.awayScore + ' ' + pi.decider.awayId + (pi.seed8 ? ' → #8: <strong>' + pi.seed8 + '</strong>' : '') : 'Pendiente') +
                '</div></div>');
            });
            html.push('</div>');
            if (season.phase === "playin") {
              html.push('<button id="st-sim-pi" class="btn btn-primary mt-8" type="button">Simular Play-In</button>');
            }
            html.push('</div>');
          }
          if (season.playoffs) {
            var po = season.playoffs;
            var renderSer = function (s) {
              if (!s) return '<div class="muted">Pendiente</div>';
              return '<div style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px">' +
                '<strong>' + s.highId + '</strong> ' + s.highWins + ' - ' + s.lowWins + ' <strong>' + s.lowId + '</strong>' +
                (s.winnerId ? ' <span class="pill pill-accent">Avanza ' + s.winnerId + '</span>' : '') + '</div>';
            };
            html.push('<div class="card"><div class="card-title">Playoffs al mejor de 7</div>');
            html.push('<div class="grid grid-2">');
            ["East", "West"].forEach(function (cf) {
              html.push('<div><strong>' + (cf === "East" ? "Este" : "Oeste") + '</strong>' +
                '<div class="muted" style="font-size:11px;margin-top:6px">Primera Ronda</div>' + po[cf].r1.map(renderSer).join("") +
                (po[cf].r2.length ? '<div class="muted" style="font-size:11px;margin-top:6px">Semifinales</div>' + po[cf].r2.map(renderSer).join("") : '') +
                (po[cf].cf ? '<div class="muted" style="font-size:11px;margin-top:6px">Final de Conferencia</div>' + renderSer(po[cf].cf) : '') +
                '</div>');
            });
            html.push('</div>');
            if (po.finals) {
              html.push('<div class="mt-12" style="padding:10px;border:1px solid var(--accent);border-radius:10px;text-align:center">' +
                '<strong>🏆 FINALES NBA</strong>' + renderSer(po.finals) + '</div>');
            }
            if (season.phase === "playoffs") {
              html.push('<div class="flex gap-8 flex-wrap mt-12">' +
                '<button id="st-adv-po" class="btn btn-primary" type="button">Avanzar ronda</button>' +
                '<button id="st-sim-po" class="btn btn-success" type="button">Simular hasta el campeón</button></div>');
            }
            html.push('</div>');
          }
        }
      }

      root.innerHTML = html.join("");
      var tb = root.querySelectorAll("[data-st-tab]");
      for (var k = 0; k < tb.length; k++) {
        tb[k].addEventListener("click", function (ev) { activeTab = ev.currentTarget.getAttribute("data-st-tab"); renderStandings(); });
      }
      var bReg = document.getElementById("st-sim-reg");
      if (bReg) bReg.addEventListener("click", function () { CD.engine.season.simRestOfSeason(false); renderStandings(); });
      var bPi = document.getElementById("st-sim-pi");
      if (bPi) bPi.addEventListener("click", function () { CD.engine.season.simPlayIn(); renderStandings(); });
      var bAdv = document.getElementById("st-adv-po");
      if (bAdv) bAdv.addEventListener("click", function () { CD.engine.season.advancePlayoffsRound(); renderStandings(); });
      var bPo = document.getElementById("st-sim-po");
      if (bPo) bPo.addEventListener("click", function () { CD.engine.season.simPlayoffsFull(); renderStandings(); });
    }
    renderStandings();
  });

  // --- BLACKTOP 3v3 (Pack 2 - P2.4: Streetball aislado) ---
  CD.router.register("blacktop", function (root) {
    if (CD.match && CD.match.blacktop && typeof CD.match.blacktop.mount === "function") {
      CD.match.blacktop.mount(root);
    } else {
      root.innerHTML = '<div class="card"><p class="muted">Blacktop 3v3 no disponible.</p></div>';
    }
  });

  // --- TIMING LAB (Pack 5 - P5.3: Shootaround aislado) ---
  CD.router.register("timingLab", function (root) {
    if (CD.match && CD.match.timingLab && typeof CD.match.timingLab.mount === "function") {
      CD.match.timingLab.mount(root);
    } else {
      root.innerHTML = '<div class="card"><p class="muted">Laboratorio de Timing no disponible.</p></div>';
    }
  });

  // --- CONCURSO DE TRIPLES (Pack 4 - P4.1) ---
  CD.router.register("threePoint", function (root, params) {
    if (CD.match && CD.match.threePoint && typeof CD.match.threePoint.mount === "function") {
      CD.match.threePoint.mount(root, params || { mode: "quick" });
    } else {
      root.innerHTML = '<div class="card"><p class="muted">Concurso de Triples no disponible.</p></div>';
    }
  });

  // --- PARTIDO ---
  CD.router.register("match", function (root) {
    var g = CD.match.core.getGame();
    if (!g) { CD.router.go("hub"); return; }
    CD.match.tactical.mount(root, g);
  });

  // --- PLANTILLA ---
  CD.router.register("roster", function (root) {
    var c = CD.state.career;
    if (!c) { CD.router.go("home"); return; }
    var roster = CD.getTeamRoster(c.teamId);
    var html = ['<div class="page-header"><h2 class="page-title">Plantilla (' + c.teamId + ')</h2>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="roster-build-btn" class="btn btn-sm btn-primary" type="button">🛠 Editar Build (32 attr)</button>' +
      '<button id="roster-compare-btn" class="btn btn-sm" type="button">⚖️ Comparar</button></div></div>'];
    if (CD.career && CD.career.tactics && roster.length >= 5) {
      var st5 = roster.slice(0, 5);
      var lk = CD.career.tactics.lineupKey(st5);
      var pTog = (c.lineupChemistry && c.lineupChemistry[lk]) || 0;
      var syn = CD.career.tactics.evaluateLineupSynergy(st5, pTog);
      html.push('<div class="card" style="padding:10px 14px;font-size:12px"><strong>🤝 Química Quinteto Titular:</strong> ' + CD.ui.escapeHtml(syn.summary) + ' (' + pTog + ' pos.)</div>');
    }
    html.push('<div class="card table-wrap"><table><thead><tr><th>Jugador</th><th>Pos</th><th class="num">Edad</th><th class="num">OVR</th><th class="num">Altura</th><th class="num">Salario</th><th></th></tr></thead><tbody>');
    for (var i = 0; i < roster.length; i++) {
      var p = roster[i];
      var sal = p.contract && p.contract.salaries ? p.contract.salaries["2026-27"] : ((p.contract && p.contract.salaryAnnual) ? p.contract.salaryAnnual / 1e6 : 0);
      html.push('<tr><td><button class="btn btn-ghost btn-sm" style="padding:4px 6px;min-height:44px;text-align:left" data-pm-id="' + p.id + '" type="button"><strong>' + CD.ui.escapeHtml(p.name) + '</strong></button>' + (p.id === c.playerId ? ' <span class="pill pill-accent">Tú</span>' : '') + '</td>' +
        '<td>' + p.pos + '</td><td class="num">' + p.age + '</td><td class="num">' + p.ovr + '</td>' +
        '<td class="num">' + p.heightCm + ' cm</td><td class="num">$' + sal.toFixed(1) + 'M</td>' +
        '<td><button class="btn btn-sm" data-cmp-id="' + p.id + '" type="button">⚖️</button></td></tr>');
    }
    html.push('</tbody></table></div>');
    root.innerHTML = html.join("");
    var rcBtn = document.getElementById("roster-compare-btn");
    if (rcBtn && CD.ui.comparator) rcBtn.addEventListener("click", function () { CD.ui.comparator.open(c.playerId, null, rcBtn); });
    var rbBtn = document.getElementById("roster-build-btn");
    if (rbBtn && CD.ui.buildEditor) rbBtn.addEventListener("click", function () {
      CD.ui.buildEditor.mountEditorModal(c.playerId, { onSaved: function () { CD.router.go("roster"); } });
    });
    var cmpBtns = root.querySelectorAll("[data-cmp-id]");
    for (var ci = 0; ci < cmpBtns.length; ci++) {
      cmpBtns[ci].addEventListener("click", function (ev) {
        if (CD.ui.comparator) CD.ui.comparator.open(c.playerId, ev.currentTarget.getAttribute("data-cmp-id"), ev.currentTarget);
      });
    }
    var pmBtns = root.querySelectorAll("[data-pm-id]");
    for (var pmi = 0; pmi < pmBtns.length; pmi++) {
      pmBtns[pmi].addEventListener("click", function (ev) {
        if (CD.ui.playerModal) CD.ui.playerModal.open(ev.currentTarget.getAttribute("data-pm-id"), ev.currentTarget);
      });
    }
  });

  // --- EDITOR DE DATOS (Fase 3 + Fase 8: Jugadores y Rondas de Draft 2027-2029) ---
  CD.router.register("rosterEditor", function (root, params) {
    var teams = CD.data.teams || [];
    var edTab = (params && params.tab) || "players";
    var selectedTeam = (params && params.teamId) || (CD.state.career && CD.state.career.teamId) || (teams[0] && teams[0].id) || "MIA";
    var selectedPlayerId = (params && params.playerId) || null;
    var searchTerm = (params && params.search) || "";
    var pickYearFilter = 2027;

    function renderEditor() {
      var report = CD.validator ? CD.validator.run() : null;
      var html = [];
      html.push('<div class="page-header"><div><h2 class="page-title">Editor de datos</h2>' +
        '<p class="page-subtitle">Edita jugadores, contratos y rondas de Draft (2027–2029) e importa/exporta JSON unificado.</p></div>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<button id="ed-export" class="btn btn-sm" type="button">Exportar JSON</button>' +
        '<button id="ed-import" class="btn btn-sm" type="button">Importar JSON</button>' +
        (!CD.state.career ? '<button id="ed-back-home" class="btn btn-sm btn-ghost" type="button">Inicio</button>' : '') +
        '</div></div>');

      html.push('<div class="flex gap-8 flex-wrap mb-8">' +
        '<button class="btn btn-sm ' + (edTab === "players" ? "btn-primary" : "") + '" data-ed-tab="players" type="button">Jugadores (360+)</button>' +
        '<button class="btn btn-sm ' + (edTab === "picks" ? "btn-primary" : "") + '" data-ed-tab="picks" type="button">Rondas de Draft (180)</button>' +
        '</div>');

      if (CD.validator) html.push(CD.validator.renderSummaryHtml());

      if (edTab === "picks") {
        var mkt = (CD.market && CD.market.contracts) ? CD.market.contracts.ensureMarket() : { pickOwners: {}, pickMeta: {} };
        var picks = ((CD.data && CD.data.picks) || []).filter(function (pk) { return pk.year === pickYearFilter; });
        html.push('<div class="card"><div class="flex gap-8 flex-wrap items-center">' +
          '<strong>Año:</strong>' +
          [2027, 2028, 2029].map(function (yr) {
            return '<button class="btn btn-sm ' + (pickYearFilter === yr ? "btn-primary" : "") + '" data-ed-pyear="' + yr + '" type="button">' + yr + '</button>';
          }).join("") + '</div></div>');
        html.push('<div class="card table-wrap"><table><thead><tr><th>Pick</th><th>Ronda</th><th>Original</th><th>Dueño actual</th><th>Protección</th><th>Swap</th><th>Verif.</th><th></th></tr></thead><tbody>');
        for (var pi = 0; pi < picks.length; pi++) {
          var pk = picks[pi];
          var curOwner = (mkt.pickOwners && mkt.pickOwners[pk.id]) || pk.owner || pk.originalTeam;
          var meta = (mkt.pickMeta && mkt.pickMeta[pk.id]) || {};
          var prot = meta.protection !== undefined ? meta.protection : (pk.protection || "");
          var swap = meta.swapWith !== undefined ? meta.swapWith : (pk.swapWith || "");
          var ver = meta.verified !== undefined ? !!meta.verified : !!pk.verified;
          html.push('<tr><td><strong>' + pk.id + '</strong></td><td>R' + pk.round + '</td><td>' + pk.originalTeam + '</td>' +
            '<td><select class="select" style="min-width:80px;padding:4px" data-pk-owner="' + pk.id + '">' +
            teams.map(function (t) { return '<option value="' + t.id + '"' + (t.id === curOwner ? " selected" : "") + '>' + t.id + '</option>'; }).join("") +
            '</select></td>' +
            '<td><input class="input" style="min-width:90px;padding:4px" type="text" placeholder="Ej. Top 4" data-pk-prot="' + pk.id + '" value="' + CD.ui.escapeHtml(prot) + '"></td>' +
            '<td><input class="input" style="min-width:65px;padding:4px" type="text" placeholder="Ej. MIL" data-pk-swap="' + pk.id + '" value="' + CD.ui.escapeHtml(swap) + '"></td>' +
            '<td><input type="checkbox" aria-label="Verificada ' + pk.id + '" data-pk-ver="' + pk.id + '"' + (ver ? " checked" : "") + '></td>' +
            '<td><button class="btn btn-sm btn-primary" data-pk-save="' + pk.id + '" type="button">Guardar</button></td></tr>');
        }
        html.push('</tbody></table></div>');
        root.innerHTML = html.join("");
        bindEditorCommon();
        var yrBtns = root.querySelectorAll("[data-ed-pyear]");
        for (var yb = 0; yb < yrBtns.length; yb++) {
          yrBtns[yb].addEventListener("click", function (ev) { pickYearFilter = Number(ev.currentTarget.getAttribute("data-ed-pyear")) || 2027; renderEditor(); });
        }
        var svBtns = root.querySelectorAll("[data-pk-save]");
        for (var sb = 0; sb < svBtns.length; sb++) {
          svBtns[sb].addEventListener("click", function (ev) {
            var id = ev.currentTarget.getAttribute("data-pk-save");
            var ow = root.querySelector('[data-pk-owner="' + id + '"]');
            var pr = root.querySelector('[data-pk-prot="' + id + '"]');
            var sw = root.querySelector('[data-pk-swap="' + id + '"]');
            var vr = root.querySelector('[data-pk-ver="' + id + '"]');
            if (CD.market && CD.market.contracts) {
              var mk = CD.market.contracts.ensureMarket();
              if (ow) mk.pickOwners[id] = ow.value;
              mk.pickMeta[id] = {
                protection: pr ? pr.value.trim() : "",
                swapWith: sw ? sw.value.trim().toUpperCase() : "",
                verified: !!(vr && vr.checked)
              };
            }
            if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
            CD.ui.toast("Ronda " + id + " guardada");
          });
        }
        return;
      }

      var allPlayers = CD.getAllPlayers();
      var filtered = allPlayers.filter(function (p) {
        if (searchTerm) {
          return String(p.name || "").toLowerCase().indexOf(searchTerm.toLowerCase()) >= 0;
        }
        return p.teamId === selectedTeam;
      });
      filtered.sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); });

      var editPlayer = null;
      if (selectedPlayerId) {
        for (var i = 0; i < allPlayers.length; i++) {
          if (allPlayers[i].id === selectedPlayerId) { editPlayer = allPlayers[i]; break; }
        }
      }
      if (!editPlayer && filtered.length) editPlayer = filtered[0];

      html.push('<div class="card"><div class="grid grid-2">');
      html.push('<div class="field"><label for="ed-team-sel">Filtrar por franquicia (30 equipos)</label><select id="ed-team-sel" class="select">' +
        teams.map(function (t) {
          var cnt = report && report.rosterCounts ? (report.rosterCounts[t.id] || 0) : CD.getTeamRoster(t.id).length;
          return '<option value="' + t.id + '"' + (t.id === selectedTeam ? " selected" : "") + '>' +
            t.conference + ' · ' + t.division + ' — ' + t.city + ' ' + t.name + ' (' + t.id + ': ' + cnt + ')</option>';
        }).join("") + '</select></div>');
      html.push('<div class="field"><label for="ed-search">Buscar jugador por nombre</label>' +
        '<input id="ed-search" class="input" type="text" placeholder="Ej. Giannis, Dončić..." value="' + searchTerm.replace(/"/g, "&quot;") + '"></div>');
      html.push('</div></div>');

      html.push('<div class="grid grid-2">');
      // Lista de jugadores
      html.push('<div class="card table-wrap"><div class="card-title">Jugadores (' + filtered.length + ')</div>');
      if (!filtered.length) {
        html.push('<p class="muted">Sin jugadores cargados aún para este equipo (pendiente de cargar su división).</p>');
      } else {
        html.push('<table><thead><tr><th>Jugador</th><th>Pos</th><th class="num">OVR</th><th>Verif.</th><th></th></tr></thead><tbody>');
        for (var j = 0; j < filtered.length; j++) {
          var fp = filtered[j];
          html.push('<tr><td><strong>' + fp.name + '</strong> <span class="muted" style="font-size:11px">' + fp.teamId + '</span></td>' +
            '<td>' + fp.pos + '</td><td class="num">' + fp.ovr + '</td>' +
            '<td>' + (fp.verified ? '<span class="pill" style="color:#2ec27e">Sí</span>' : '<span class="pill">No</span>') + '</td>' +
            '<td><button class="btn btn-sm ' + (editPlayer && editPlayer.id === fp.id ? "btn-primary" : "") + '" data-ed-pick="' + fp.id + '" type="button">Editar</button></td></tr>');
        }
        html.push('</tbody></table>');
      }
      html.push('</div>');

      // Formulario de edición
      html.push('<div class="card"><div class="card-title">Editar jugador</div>');
      if (!editPlayer) {
        html.push('<p class="muted">Selecciona un jugador para editar sus datos.</p>');
      } else {
        var sal = (editPlayer.contract && editPlayer.contract.salaries && editPlayer.contract.salaries["2026-27"]) || 0;
        var editAttrs = [
          ["three", "Triple"], ["mid", "Media"], ["layup", "Bandeja"], ["dunk", "Volcada"],
          ["ft", "Tiros libres"], ["handle", "Manejo"], ["pass", "Pase"], ["perimeterD", "Def. perím."],
          ["interiorD", "Def. int."], ["defReb", "Rebote def."], ["steal", "Robo"], ["block", "Tapón"],
          ["speed", "Velocidad"], ["stamina", "Resistencia"]
        ];
        html.push('<div class="mb-8 flex justify-between items-center flex-wrap gap-8"><div><strong>' + CD.ui.escapeHtml(editPlayer.name) + '</strong> <span class="pill">' + editPlayer.id + '</span></div>' +
          '<button id="ed-open-advanced" class="btn btn-sm btn-primary" type="button">🛠 Editor Avanzado (32 attr / Híbrido / Firmas / 99 OVR)</button></div>');
        html.push('<div class="grid grid-2">');
        html.push('<div class="field"><label for="ed-p-team">Equipo</label><select id="ed-p-team" class="select">' +
          teams.map(function (t) { return '<option value="' + t.id + '"' + (t.id === editPlayer.teamId ? " selected" : "") + '>' + t.id + ' — ' + t.name + '</option>'; }).join("") +
          '<option value="FA"' + (editPlayer.teamId === "FA" ? " selected" : "") + '>FA — Agente Libre</option></select></div>');
        html.push('<div class="field"><label for="ed-p-ovr">OVR (25-99)</label><input id="ed-p-ovr" class="input" type="number" min="25" max="99" value="' + (editPlayer.ovr || 75) + '"></div>');
        html.push('</div>');
        html.push('<div class="grid grid-2">');
        html.push('<div class="field"><label for="ed-p-sal">Salario 2026-27 ($M)</label><input id="ed-p-sal" class="input" type="number" step="0.1" min="0" max="90" value="' + sal + '"></div>');
        html.push('<div class="field"><label class="flex items-center gap-8" style="margin-top:26px"><input id="ed-p-ver" type="checkbox"' + (editPlayer.verified ? " checked" : "") + '> Dato verificado</label></div>');
        html.push('</div>');
        html.push('<div class="grid grid-2">');
        for (var aIdx = 0; aIdx < editAttrs.length; aIdx++) {
          var ak = editAttrs[aIdx][0];
          var al = editAttrs[aIdx][1];
          var av = (editPlayer.attr && editPlayer.attr[ak]) || 65;
          html.push('<div class="field"><label for="ed-attr-' + ak + '">' + al + '</label>' +
            '<input id="ed-attr-' + ak + '" data-ed-attr="' + ak + '" class="input" type="number" min="25" max="99" value="' + av + '"></div>');
        }
        html.push('</div>');
        html.push('<div class="flex gap-8 flex-wrap mt-8">' +
          '<button id="ed-save-player" class="btn btn-primary" type="button">Guardar cambios</button>' +
          '<button id="ed-recalc-ovr" class="btn" type="button">Recalcular OVR</button>' +
          '</div>');
      }
      html.push('</div></div>');

      root.innerHTML = html.join("");

      var backHome = document.getElementById("ed-back-home");
      if (backHome) backHome.addEventListener("click", function () { CD.router.go("home"); });

      var teamSel = document.getElementById("ed-team-sel");
      if (teamSel) teamSel.addEventListener("change", function () { selectedTeam = teamSel.value; searchTerm = ""; selectedPlayerId = null; renderEditor(); });

      var searchEl = document.getElementById("ed-search");
      if (searchEl) searchEl.addEventListener("change", function () { searchTerm = searchEl.value.trim(); selectedPlayerId = null; renderEditor(); });

      var pickBtns = root.querySelectorAll("[data-ed-pick]");
      for (var k = 0; k < pickBtns.length; k++) {
        pickBtns[k].addEventListener("click", function (ev) {
          selectedPlayerId = ev.currentTarget.getAttribute("data-ed-pick");
          renderEditor();
        });
      }

      var savePBtn = document.getElementById("ed-save-player");
      var recalcBtn = document.getElementById("ed-recalc-ovr");
      function applyForm(recalc) {
        if (!editPlayer) return;
        var newTeam = document.getElementById("ed-p-team").value;
        var newOvr = CD.engine.ratings.clamp(Number(document.getElementById("ed-p-ovr").value) || 75, 25, 99);
        var newSal = Math.max(0, Number(document.getElementById("ed-p-sal").value) || 0);
        var newVer = !!document.getElementById("ed-p-ver").checked;
        var newAttr = Object.assign({}, editPlayer.attr || {});
        var inputs = root.querySelectorAll("[data-ed-attr]");
        for (var idx = 0; idx < inputs.length; idx++) {
          var key = inputs[idx].getAttribute("data-ed-attr");
          newAttr[key] = CD.engine.ratings.clamp(Number(inputs[idx].value) || 65, 25, 99);
        }
        var newContract = Object.assign({}, editPlayer.contract || {}, {
          salaries: Object.assign({}, (editPlayer.contract && editPlayer.contract.salaries) || {}, { "2026-27": newSal })
        });
        if (recalc) {
          newOvr = CD.engine.ratings.calcOvr({ pos: editPlayer.pos, attr: newAttr, badges: editPlayer.badges });
        }

        // Guardar en customPlayers si es jugador creado, o en overrides.players si es base
        var isCustom = false;
        var customs = CD.state.overrides.customPlayers || [];
        for (var cIdx = 0; cIdx < customs.length; cIdx++) {
          if (customs[cIdx].id === editPlayer.id) {
            customs[cIdx].teamId = newTeam;
            customs[cIdx].ovr = newOvr;
            customs[cIdx].attr = newAttr;
            customs[cIdx].contract = newContract;
            customs[cIdx].verified = newVer;
            isCustom = true;
            break;
          }
        }
        if (!isCustom) {
          CD.state.overrides.players[editPlayer.id] = {
            teamId: newTeam,
            ovr: newOvr,
            attr: newAttr,
            contract: newContract,
            verified: newVer
          };
        }
        if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
        CD.ui.toast(recalc ? "OVR recalculado y guardado (" + newOvr + ")" : "Cambios guardados para " + editPlayer.name);
        renderEditor();
      }
      if (savePBtn) savePBtn.addEventListener("click", function () { applyForm(false); });
      if (recalcBtn) recalcBtn.addEventListener("click", function () { applyForm(true); });
      var advEdBtn = document.getElementById("ed-open-advanced");
      if (advEdBtn && editPlayer && CD.ui.buildEditor) {
        advEdBtn.addEventListener("click", function () {
          CD.ui.buildEditor.mountEditorModal(editPlayer.id, { onSaved: function () { renderEditor(); } });
        });
      }

      function bindEditorCommon() {
        var backHomeBtn = document.getElementById("ed-back-home");
        if (backHomeBtn) backHomeBtn.addEventListener("click", function () { CD.router.go("home"); });
        var etBtns = root.querySelectorAll("[data-ed-tab]");
        for (var eti = 0; eti < etBtns.length; eti++) {
          etBtns[eti].addEventListener("click", function (ev) {
            edTab = ev.currentTarget.getAttribute("data-ed-tab");
            renderEditor();
          });
        }
        var expBtn = document.getElementById("ed-export");
        if (expBtn) {
          expBtn.addEventListener("click", function () {
            var mk = (CD.market && CD.market.contracts) ? CD.market.contracts.ensureMarket() : {};
            var payload = JSON.stringify({
              overrides: CD.state.overrides,
              pickOwners: mk.pickOwners || {},
              pickMeta: mk.pickMeta || {},
              exportedAt: new Date().toISOString()
            }, null, 2);
            var blob = new Blob([payload], { type: "application/json" });
            var a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = "court-destiny-data-overrides.json";
            a.click();
            URL.revokeObjectURL(a.href);
            CD.ui.toast("JSON de datos exportado");
          });
        }
        var impBtn = document.getElementById("ed-import");
        if (impBtn) {
          impBtn.addEventListener("click", function () {
            var input = document.createElement("input");
            input.type = "file";
            input.accept = "application/json";
            input.addEventListener("change", function () {
              var file = input.files && input.files[0];
              if (!file) return;
              var reader = new FileReader();
              reader.onload = function () {
                try {
                  var parsed = JSON.parse(String(reader.result || ""));
                  var ov = parsed && (parsed.overrides || parsed);
                  if (!ov || typeof ov !== "object") throw new Error("Estructura inválida");
                  if (ov.players && typeof ov.players === "object") {
                    CD.state.overrides.players = Object.assign({}, CD.state.overrides.players, ov.players);
                  }
                  if (Array.isArray(ov.customPlayers)) {
                    CD.state.overrides.customPlayers = ov.customPlayers;
                  }
                  if (CD.market && CD.market.contracts && (parsed.pickOwners || parsed.pickMeta)) {
                    var mk2 = CD.market.contracts.ensureMarket();
                    if (parsed.pickOwners && typeof parsed.pickOwners === "object") {
                      mk2.pickOwners = Object.assign({}, mk2.pickOwners, parsed.pickOwners);
                    }
                    if (parsed.pickMeta && typeof parsed.pickMeta === "object") {
                      mk2.pickMeta = Object.assign({}, mk2.pickMeta, parsed.pickMeta);
                    }
                  }
                  if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
                  CD.ui.toast("Datos importados correctamente");
                  renderEditor();
                } catch (e) {
                  CD.ui.toast("Error importando JSON: " + e.message);
                }
              };
              reader.readAsText(file);
            });
            input.click();
          });
        }
      }
      bindEditorCommon();
    }

    renderEditor();
  });

  // --- ESTADÍSTICAS, LÍDERES, PREMIOS, RÉCORDS Y TROFEOS (Fase 4 + Pack 4) ---
  CD.router.register("stats", function (root, params) {
    var activeTab = (params && params.tab) || "season";
    var recordScope = "league";
    var trophyCat = "Todas";
    var season = CD.engine.season ? CD.engine.season.ensureActiveSeason() : null;

    function renderStats() {
      var g = CD.match.core.getGame();
      var achProg = (CD.career && CD.career.achievements && CD.career.achievements.getProgress) ? CD.career.achievements.getProgress() : { unlocked: 0, total: 30 };
      var html = ['<div class="page-header"><h2 class="page-title">Estadísticas y Trofeos</h2></div>'];
      html.push('<div class="flex gap-8 flex-wrap mb-8">' +
        '<button class="btn btn-sm ' + (activeTab === "match" ? "btn-primary" : "") + '" data-stat-tab="match" type="button">Partido</button>' +
        '<button class="btn btn-sm ' + (activeTab === "season" ? "btn-primary" : "") + '" data-stat-tab="season" type="button">Temporada</button>' +
        '<button class="btn btn-sm ' + (activeTab === "awards" ? "btn-primary" : "") + '" data-stat-tab="awards" type="button">Premios</button>' +
        '<button class="btn btn-sm ' + (activeTab === "records" ? "btn-primary" : "") + '" data-stat-tab="records" type="button">Récords</button>' +
        '<button class="btn btn-sm ' + (activeTab === "trophies" ? "btn-primary" : "") + '" data-stat-tab="trophies" type="button">🏆 Trofeos (' + achProg.unlocked + '/' + achProg.total + ')</button>' +
        '</div>');

      if (activeTab === "match") {
        if (!g) {
          html.push('<div class="card"><p class="muted">Juega un partido manual para ver el box score completo.</p></div>');
        } else {
          var renderTeamBox = function (team, lineup) {
            var out = ['<div class="card table-wrap"><div class="card-title">' + team.city + ' ' + team.name + ' (' + g.score[team.id === g.homeTeam.id ? "home" : "away"] + ' PTS)</div>'];
            out.push('<table><thead><tr><th>Jugador</th><th class="num">PTS</th><th class="num">REB</th><th class="num">AST</th><th class="num">ROB</th><th class="num">PF</th><th class="num">TC</th><th class="num">3P</th><th class="num">eFG%</th><th class="num">TS%</th><th class="num">INS</th><th class="num">EFI</th></tr></thead><tbody>');
            for (var i = 0; i < lineup.length; i++) {
              var l = g.box[lineup[i].id];
              if (!l) continue;
              var bHitsObj = (g.badgeHits && g.badgeHits[lineup[i].id]) || {};
              var bTotal = 0;
              for (var bk in bHitsObj) if (Object.prototype.hasOwnProperty.call(bHitsObj, bk)) bTotal += bHitsObj[bk];
              out.push('<tr><td><strong>' + l.name + '</strong></td>' +
                '<td class="num">' + l.pts + '</td><td class="num">' + l.reb + '</td><td class="num">' + l.ast + '</td>' +
                '<td class="num">' + l.stl + '</td><td class="num">' + l.pf + '</td>' +
                '<td class="num">' + l.fgm + '/' + l.fga + '</td><td class="num">' + l.tpm + '/' + l.tpa + '</td>' +
                '<td class="num">' + CD.engine.stats.efgPct(l).toFixed(1) + '%</td>' +
                '<td class="num">' + CD.engine.stats.tsPct(l).toFixed(1) + '%</td>' +
                '<td class="num">' + bTotal + '</td>' +
                '<td class="num">' + CD.engine.stats.efficiency(l) + '</td></tr>');
            }
            out.push('</tbody></table></div>');
            return out.join("");
          };
          html.push(renderTeamBox(g.homeTeam, g.homeLineup));
          html.push(renderTeamBox(g.awayTeam, g.awayLineup));
        }
      } else if (activeTab === "season") {
        var list = [];
        if (season && season.playerStats) {
          for (var pid in season.playerStats) {
            if (Object.prototype.hasOwnProperty.call(season.playerStats, pid)) {
              var s = season.playerStats[pid];
              if (s.gp > 0) list.push({ raw: s, pg: CD.engine.stats.perGame(s) });
            }
          }
        }
        list.sort(function (a, b) { return b.pg.ppg - a.pg.ppg; });
        html.push('<div class="card table-wrap"><div class="card-title">Líderes de Temporada ' + (season ? season.label : "") + ' (Top 30 por PTS/p)</div>');
        if (!list.length) {
          html.push('<p class="muted">Simula o juega partidos de temporada para poblar los líderes.</p>');
        } else {
          html.push('<table><thead><tr><th>Jugador</th><th>Eq</th><th class="num">PJ</th><th class="num">MIN</th><th class="num">PTS</th><th class="num">REB</th><th class="num">AST</th><th class="num">ROB</th><th class="num">TAP</th><th class="num">TOV</th><th class="num">FG%</th><th class="num">3P%</th><th class="num">FT%</th><th class="num">eFG%</th><th class="num">TS%</th><th class="num">EFI</th></tr></thead><tbody>');
          for (var j = 0; j < Math.min(30, list.length); j++) {
            var it = list[j];
            html.push('<tr><td><strong>' + it.raw.name + '</strong></td><td>' + it.raw.teamId + '</td>' +
              '<td class="num">' + it.pg.gp + '</td><td class="num">' + it.pg.mpg.toFixed(1) + '</td>' +
              '<td class="num">' + it.pg.ppg.toFixed(1) + '</td><td class="num">' + it.pg.rpg.toFixed(1) + '</td>' +
              '<td class="num">' + it.pg.apg.toFixed(1) + '</td><td class="num">' + it.pg.spg.toFixed(1) + '</td>' +
              '<td class="num">' + it.pg.bpg.toFixed(1) + '</td><td class="num">' + it.pg.tpg.toFixed(1) + '</td>' +
              '<td class="num">' + it.pg.fgPct.toFixed(1) + '</td><td class="num">' + it.pg.tpPct.toFixed(1) + '</td>' +
              '<td class="num">' + it.pg.ftPct.toFixed(1) + '</td><td class="num">' + it.pg.efg.toFixed(1) + '</td>' +
              '<td class="num">' + it.pg.ts.toFixed(1) + '</td><td class="num">' + it.pg.effPg.toFixed(1) + '</td></tr>');
          }
          html.push('</tbody></table>');
        }
        html.push('</div>');
        if (CD.ui.playerModal && CD.state.career) {
          var evPts = [];
          var lhArr = (CD.state.career.leagueHistory || []).slice().reverse();
          for (var ei = 0; ei < lhArr.length; ei++) {
            var eRow = lhArr[ei];
            var uAvg = eRow.userStatsAvg || {};
            evPts.push({ label: eRow.season, ovr: eRow.userOvr || 75, ppg: uAvg.pts || 0, apg: uAvg.ast || 0, rpg: uAvg.reb || 0, ts: uAvg.fgPct || 0 });
          }
          var curLine = season && season.playerStats && season.playerStats[CD.state.career.playerId];
          if (curLine && curLine.gp > 0) {
            var advC = CD.engine.stats.calcAdvancedMetrics(curLine);
            evPts.push({ label: season.label, ovr: CD.state.career.ovr || 75, ppg: Number((curLine.pts / curLine.gp).toFixed(1)), apg: Number((curLine.ast / curLine.gp).toFixed(1)), rpg: Number((curLine.reb / curLine.gp).toFixed(1)), ts: advC.ts || 0 });
          }
          html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
            '<div class="card-title" style="margin:0">📈 Evolución de Carrera (SVG)</div>' +
            '<select id="evo-metric-sel" class="select" style="width:auto;min-height:44px">' +
            [["ovr", "OVR"], ["ppg", "PPG"], ["apg", "APG"], ["rpg", "RPG"], ["ts", "TS%"]].map(function (m) {
              return '<option value="' + m[0] + '">' + m[1] + '</option>';
            }).join("") + '</select></div>' +
            '<div id="evo-svg-wrap">' + CD.ui.playerModal.renderEvolutionSvg(evPts, "ovr") + '</div></div>');
        }
        var lHist = (CD.state.career && Array.isArray(CD.state.career.leagueHistory)) ? CD.state.career.leagueHistory : [];
        if (lHist.length) {
          html.push('<div class="card table-wrap"><div class="card-title">Historial compacto de Carrera (' + lHist.length + ' temp.)</div>' +
            '<table><thead><tr><th>Temp.</th><th>Camp.</th><th>Equipo</th><th>Récord</th><th class="num">OVR</th><th class="num">PTS</th><th class="num">REB</th><th class="num">AST</th></tr></thead><tbody>');
          for (var lh = 0; lh < lHist.length; lh++) {
            var lr = lHist[lh];
            var ua = lr.userStatsAvg;
            html.push('<tr><td>' + lr.season + '</td><td><strong>' + (lr.championTeamId || "-") + '</strong></td><td>' + lr.userTeamId + '</td><td>' + lr.userRecord + '</td><td class="num">' + lr.userOvr + '</td>' +
              '<td class="num">' + (ua ? ua.pts : "-") + '</td><td class="num">' + (ua ? ua.reb : "-") + '</td><td class="num">' + (ua ? ua.ast : "-") + '</td></tr>');
          }
          html.push('</tbody></table></div>');
        }
        var hof = (CD.state.career && Array.isArray(CD.state.career.hallOfFame)) ? CD.state.career.hallOfFame : [];
        html.push('<div class="card"><div class="card-title">🏆 Salón de la Fama (' + hof.length + ')</div>' +
          (hof.length ? hof.map(function (hf) { return '<div style="padding:4px 0;font-size:13px"><strong>' + CD.ui.escapeHtml(hf.name) + '</strong> (' + hf.teamId + ', ' + hf.year + ') — Puntuación: ' + hf.score + '</div>'; }).join("") : '<p class="muted">Sin inducidos todavía (umbral: 100 pts de legado).</p>') +
          '</div>');
      } else if (activeTab === "awards") {
        var aw = season && season.awards;
        html.push('<div class="card"><div class="card-title">Premios ' + (season ? season.label : "") + '</div>');
        if (!aw) {
          html.push('<p class="muted">Los premios se calculan al terminar los 82 partidos de la temporada regular.</p>');
        } else {
          var row = function (lbl, p) {
            return '<div style="padding:6px 0;border-bottom:1px solid rgba(255,255,255,0.06)"><strong>' + lbl + ':</strong> ' +
              (p ? p.name + ' (' + p.teamId + ') — ' + p.ppg + ' PTS / ' + p.rpg + ' REB / ' + p.apg + ' AST' : '-') + '</div>';
          };
          html.push(row("MVP", aw.mvp));
          html.push(row("Novato del Año", aw.roy));
          html.push(row("Defensor del Año", aw.dpoy));
          html.push(row("Sexto Hombre", aw.sixthMan));
          html.push(row("Más Mejorado", aw.mip));
          html.push(row("MVP de Finales", aw.finalsMvp));
          if (aw.allNba && aw.allNba.length) {
            html.push('<div class="grid grid-3 mt-12">');
            for (var t = 0; t < aw.allNba.length; t++) {
              html.push('<div class="manage-section"><strong>All-NBA ' + (t + 1) + '.º Quinteto</strong><div class="muted" style="font-size:12px;margin-top:4px">' +
                aw.allNba[t].map(function (pl) { return pl.pos + ' · ' + pl.name + ' (' + pl.teamId + ')'; }).join("<br>") + '</div></div>');
            }
            html.push('</div>');
          }
          if (aw.allDefensive && aw.allDefensive.length) {
            html.push('<div class="grid grid-2 mt-12">');
            html.push('<div class="manage-section"><strong>Quinteto Defensivo</strong><div class="muted" style="font-size:12px;margin-top:4px">' +
              aw.allDefensive.map(function (pl) { return pl.pos + ' · ' + pl.name + ' (' + pl.teamId + ')'; }).join("<br>") + '</div></div>');
            html.push('<div class="manage-section"><strong>Quinteto de Novatos (All-Rookie)</strong><div class="muted" style="font-size:12px;margin-top:4px">' +
              (aw.allRookie || []).map(function (pl) { return pl.pos + ' · ' + pl.name + ' (' + pl.teamId + ')'; }).join("<br>") + '</div></div>');
            html.push('</div>');
          }
          html.push('<div class="mt-12"><button id="aw-open-card" class="btn btn-primary btn-sm" type="button">🖼️ Tarjeta PNG de Temporada / Campeón</button></div>');
        }
        html.push('</div>');

        html.push('<div class="card"><div class="card-title">Criterios visibles de premios</div>');
        var crit = (CD.engine.awards && CD.engine.awards.CRITERIA) || [];
        for (var ci = 0; ci < crit.length; ci++) {
          html.push('<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06);font-size:13px"><strong>' + crit[ci].title + ':</strong> <span class="muted">' + crit[ci].desc + '</span></div>');
        }
        html.push('</div>');
        var lHist = (CD.state.career && Array.isArray(CD.state.career.leagueHistory)) ? CD.state.career.leagueHistory : [];
        if (lHist.length) {
          html.push('<div class="card table-wrap"><div class="card-title">Historial compacto de Carrera (' + lHist.length + ' temp.)</div>' +
            '<table><thead><tr><th>Temp.</th><th>Camp.</th><th>Equipo</th><th>Récord</th><th class="num">OVR</th><th class="num">PTS</th><th class="num">REB</th><th class="num">AST</th></tr></thead><tbody>');
          for (var lh = 0; lh < lHist.length; lh++) {
            var lr = lHist[lh];
            var ua = lr.userStatsAvg;
            html.push('<tr><td>' + lr.season + '</td><td><strong>' + (lr.championTeamId || "-") + '</strong></td><td>' + lr.userTeamId + '</td><td>' + lr.userRecord + '</td><td class="num">' + lr.userOvr + '</td>' +
              '<td class="num">' + (ua ? ua.pts : "-") + '</td><td class="num">' + (ua ? ua.reb : "-") + '</td><td class="num">' + (ua ? ua.ast : "-") + '</td></tr>');
          }
          html.push('</tbody></table></div>');
        }
        var hof = (CD.state.career && Array.isArray(CD.state.career.hallOfFame)) ? CD.state.career.hallOfFame : [];
        html.push('<div class="card"><div class="card-title">🏆 Salón de la Fama (' + hof.length + ')</div>' +
          (hof.length ? hof.map(function (hf) { return '<div style="padding:4px 0;font-size:13px"><strong>' + CD.ui.escapeHtml(hf.name) + '</strong> (' + hf.teamId + ', ' + hf.year + ') — Puntuación: ' + hf.score + '</div>'; }).join("") : '<p class="muted">Sin inducidos todavía (umbral: 100 pts de legado).</p>') +
          '</div>');
      } else if (activeTab === "trophies") {
        var A = CD.career && CD.career.achievements;
        var cats = ["Todas"].concat((A && A.CATEGORIES) || []);
        html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
          '<div class="card-title" style="margin:0">🏆 Sala de Trofeos (' + achProg.unlocked + ' / ' + achProg.total + ')</div></div>' +
          '<div class="flex gap-8 flex-wrap mb-8">' +
          cats.map(function (ct) {
            return '<button class="btn btn-sm ' + (trophyCat === ct ? "btn-primary" : "") + '" data-trophy-cat="' + CD.ui.escapeHtml(ct) + '" type="button">' + CD.ui.escapeHtml(ct) + '</button>';
          }).join("") + '</div><div class="achievements-grid">');
        var list = A ? A.listAll(trophyCat) : [];
        for (var ai = 0; ai < list.length; ai++) {
          var ac = list[ai];
          html.push('<div class="ach-card' + (ac.unlocked ? ' unlocked' : '') + '">' +
            '<div class="ach-icon">' + ac.icon + '</div>' +
            '<div><div style="font-weight:700;font-size:13px">' + CD.ui.escapeHtml(ac.title) + (ac.unlocked ? ' ✓' : '') + '</div>' +
            '<div class="muted" style="font-size:11px">' + CD.ui.escapeHtml(ac.desc) + '</div>' +
            (ac.unlocked && ac.record ? '<div style="font-size:10px;color:#2ec27e;margin-top:2px">' + CD.ui.escapeHtml(ac.record.season || "") + '</div>' : '') +
            '</div></div>');
        }
        html.push('</div></div>');
      } else {
        var rb = (CD.state.career && CD.state.career.recordBook) || (CD.career && CD.career.achievements ? CD.career.achievements.createDefaultRecordBook() : null);
        var myTid = (CD.state.career && CD.state.career.teamId) || "MIA";
        html.push('<div class="flex gap-8 flex-wrap mb-8">' +
          [["league", "Liga"], ["franchise", "Franquicia (" + myTid + ")"], ["personal", "Personales"]].map(function (sc) {
            return '<button class="btn btn-sm ' + (recordScope === sc[0] ? "btn-primary" : "") + '" data-rec-scope="' + sc[0] + '" type="button">' + sc[1] + '</button>';
          }).join("") + '</div>');

        if (rb && recordScope === "league") {
          var lg = rb.league;
          html.push('<div class="card"><div class="card-title">Libro de Récords — Liga</div>' +
            '<div style="font-size:13px">' +
            '<p><strong>Un partido:</strong> ' + lg.game.pts.val + ' PTS (' + lg.game.pts.holder + ') · ' + lg.game.reb.val + ' REB · ' + lg.game.ast.val + ' AST · ' + lg.game.tpm.val + ' 3PM · ' + lg.game.stl.val + ' STL · ' + lg.game.blk.val + ' BLK · ' + lg.game.tpContest.val + ' Triples</p>' +
            '<p><strong>Temporada (82j):</strong> ' + lg.season.pts.val + ' PTS · ' + lg.season.reb.val + ' REB · ' + lg.season.ast.val + ' AST · ' + lg.season.tpm.val + ' 3PM</p>' +
            '<p><strong>Carrera:</strong> ' + lg.career.pts.val + ' PTS · ' + lg.career.reb.val + ' REB · ' + lg.career.ast.val + ' AST · ' + lg.career.tpm.val + ' 3PM · ' + lg.career.rings.val + ' Anillos · ' + lg.career.mvps.val + ' MVPs</p>' +
            '</div></div>');
        } else if (rb && recordScope === "franchise") {
          var fr = rb.franchise[myTid];
          html.push('<div class="card"><div class="card-title">Libro de Récords — Franquicia ' + myTid + '</div>' +
            (fr ? '<div style="font-size:13px"><p><strong>Un partido:</strong> ' + fr.game.pts.val + ' PTS · ' + fr.game.reb.val + ' REB · ' + fr.game.ast.val + ' AST · ' + fr.game.tpm.val + ' 3PM · ' + fr.game.stl.val + ' STL · ' + fr.game.blk.val + ' BLK</p></div>'
              : '<p class="muted">Juega partidos oficiales con ' + myTid + ' para registrar topes de franquicia.</p>') + '</div>');
        } else if (rb) {
          var pr = rb.personal;
          html.push('<div class="card"><div class="card-title">Libro de Récords — Personales</div>' +
            '<div style="font-size:13px">' +
            '<p><strong>Un partido:</strong> ' + (pr.game.pts || 0) + ' PTS · ' + (pr.game.reb || 0) + ' REB · ' + (pr.game.ast || 0) + ' AST · ' + (pr.game.tpm || 0) + ' 3PM · ' + (pr.game.stl || 0) + ' STL · ' + (pr.game.blk || 0) + ' BLK</p>' +
            '<p><strong>Temporada:</strong> ' + (pr.season.pts || 0) + ' PTS · ' + (pr.season.reb || 0) + ' REB · ' + (pr.season.ast || 0) + ' AST · ' + (pr.season.tpm || 0) + ' 3PM</p>' +
            '<p><strong>Carrera:</strong> ' + (pr.career.pts || 0) + ' PTS · ' + (pr.career.rings || 0) + ' Anillos · ' + (pr.career.mvps || 0) + ' MVPs · Concurso Triples: ' + (pr.tpContest || 0) + ' PTS</p>' +
            '</div></div>');
        }
        var rec = (season && season.records) || CD.engine.stats.emptyRecords();
        html.push('<div class="card"><div class="card-title">Récords de la temporada actual</div>' +
          '<div style="font-size:13px">' +
          '<p>• Máx. PTS partido: <strong>' + rec.maxPtsGame.val + '</strong> — ' + rec.maxPtsGame.name + ' (' + rec.maxPtsGame.teamId + ', ' + rec.maxPtsGame.season + ')</p>' +
          '<p>• Máx. REB partido: <strong>' + rec.maxRebGame.val + '</strong> — ' + rec.maxRebGame.name + ' (' + rec.maxRebGame.teamId + ')</p>' +
          '<p>• Máx. AST partido: <strong>' + rec.maxAstGame.val + '</strong> — ' + rec.maxAstGame.name + ' (' + rec.maxAstGame.teamId + ')</p>' +
          '<p>• Máx. ROB / TAP: <strong>' + rec.maxStlGame.val + '</strong> (' + rec.maxStlGame.name + ') / <strong>' + rec.maxBlkGame.val + '</strong> (' + rec.maxBlkGame.name + ')</p>' +
          '<p>• Máx. 3P anotados: <strong>' + rec.max3pmGame.val + '</strong> — ' + rec.max3pmGame.name + ' (' + rec.max3pmGame.teamId + ')</p>' +
          '<p>• Máx. PTS equipo: <strong>' + rec.maxTeamPts.val + '</strong> — ' + rec.maxTeamPts.teamId + ' (' + rec.maxTeamPts.season + ')</p>' +
          '<p>• Mejor récord: <strong>' + rec.bestSeasonRecord.val + '-' + rec.bestSeasonRecord.losses + '</strong> — ' + rec.bestSeasonRecord.name + ' (' + rec.bestSeasonRecord.season + ')</p>' +
          '</div></div>');
        html.push('<div class="card table-wrap"><div class="card-title">Historial de campeones</div>');
        if (!season || !season.history.length) {
          html.push('<p class="muted">Aún no ha concluido ninguna temporada.</p>');
        } else {
          html.push('<table><thead><tr><th>Temp.</th><th>Campeón</th><th>Subcampeón</th><th>Final</th><th>MVP</th><th>MVP Finales</th></tr></thead><tbody>');
          for (var hi = 0; hi < season.history.length; hi++) {
            var h = season.history[hi];
            html.push('<tr><td>' + h.season + '</td><td><strong>' + h.champion + '</strong></td><td>' + h.runnerUp + '</td><td>' + h.finalsScore + '</td><td>' + h.mvp + '</td><td>' + h.finalsMvp + '</td></tr>');
          }
          html.push('</tbody></table>');
        }
        html.push('</div>');
        var lHist = (CD.state.career && Array.isArray(CD.state.career.leagueHistory)) ? CD.state.career.leagueHistory : [];
        if (lHist.length) {
          html.push('<div class="card table-wrap"><div class="card-title">Historial compacto de Carrera (' + lHist.length + ' temp.)</div>' +
            '<table><thead><tr><th>Temp.</th><th>Camp.</th><th>Equipo</th><th>Récord</th><th class="num">OVR</th><th class="num">PTS</th><th class="num">REB</th><th class="num">AST</th></tr></thead><tbody>');
          for (var lh = 0; lh < lHist.length; lh++) {
            var lr = lHist[lh];
            var ua = lr.userStatsAvg;
            html.push('<tr><td>' + lr.season + '</td><td><strong>' + (lr.championTeamId || "-") + '</strong></td><td>' + lr.userTeamId + '</td><td>' + lr.userRecord + '</td><td class="num">' + lr.userOvr + '</td>' +
              '<td class="num">' + (ua ? ua.pts : "-") + '</td><td class="num">' + (ua ? ua.reb : "-") + '</td><td class="num">' + (ua ? ua.ast : "-") + '</td></tr>');
          }
          html.push('</tbody></table></div>');
        }
        var hof = (CD.state.career && Array.isArray(CD.state.career.hallOfFame)) ? CD.state.career.hallOfFame : [];
        html.push('<div class="card"><div class="card-title">🏆 Salón de la Fama (' + hof.length + ')</div>' +
          (hof.length ? hof.map(function (hf) { return '<div style="padding:4px 0;font-size:13px"><strong>' + CD.ui.escapeHtml(hf.name) + '</strong> (' + hf.teamId + ', ' + hf.year + ') — Puntuación: ' + hf.score + '</div>'; }).join("") : '<p class="muted">Sin inducidos todavía (umbral: 100 pts de legado).</p>') +
          '</div>');
      }

      root.innerHTML = html.join("");
      var tbs = root.querySelectorAll("[data-stat-tab]");
      for (var tbIdx = 0; tbIdx < tbs.length; tbIdx++) {
        tbs[tbIdx].addEventListener("click", function (ev) { activeTab = ev.currentTarget.getAttribute("data-stat-tab"); renderStats(); });
      }
      var rbs = root.querySelectorAll("[data-rec-scope]");
      for (var rbIdx = 0; rbIdx < rbs.length; rbIdx++) {
        rbs[rbIdx].addEventListener("click", function (ev) { recordScope = ev.currentTarget.getAttribute("data-rec-scope"); renderStats(); });
      }
      var tcs = root.querySelectorAll("[data-trophy-cat]");
      for (var tcIdx = 0; tcIdx < tcs.length; tcIdx++) {
        tcs[tcIdx].addEventListener("click", function (ev) { trophyCat = ev.currentTarget.getAttribute("data-trophy-cat"); renderStats(); });
      }
      var awCardBtn = document.getElementById("aw-open-card");
      if (awCardBtn && CD.ui.playerCard) awCardBtn.addEventListener("click", function () { CD.ui.playerCard.open("champion", awCardBtn); });
      var evoSel = document.getElementById("evo-metric-sel");
      if (evoSel && CD.ui.playerModal && CD.state.career) {
        evoSel.addEventListener("change", function () {
          var pts = [];
          var arr = (CD.state.career.leagueHistory || []).slice().reverse();
          arr.forEach(function (er) {
            var ua = er.userStatsAvg || {};
            pts.push({ label: er.season, ovr: er.userOvr || 75, ppg: ua.pts || 0, apg: ua.ast || 0, rpg: ua.reb || 0, ts: ua.fgPct || 0 });
          });
          var cl = season && season.playerStats && season.playerStats[CD.state.career.playerId];
          if (cl && cl.gp > 0) {
            var ac = CD.engine.stats.calcAdvancedMetrics(cl);
            pts.push({ label: season.label, ovr: CD.state.career.ovr || 75, ppg: Number((cl.pts / cl.gp).toFixed(1)), apg: Number((cl.ast / cl.gp).toFixed(1)), rpg: Number((cl.reb / cl.gp).toFixed(1)), ts: ac.ts || 0 });
          }
          var wrap = document.getElementById("evo-svg-wrap");
          if (wrap) wrap.innerHTML = CD.ui.playerModal.renderEvolutionSvg(pts, evoSel.value);
        });
      }
    }
    renderStats();
  });

  // --- AJUSTES ---
  CD.router.register("settings", function (root) {
    var st = CD.state.settings;
    var diffLabels = (CD.data.rules && CD.data.rules.difficultyLabels) || {
      rookie: "Novato", pro: "Pro", star: "Estrella", hof: "Salón de la Fama"
    };
    var validDiffs = (CD.data.rules && CD.data.rules.validDifficulties) || ["rookie", "pro", "star", "hof"];
    var curDiff = st.difficulty === "normal" ? "pro" : (st.difficulty || "pro");
    var html = [];
    html.push('<div class="page-header"><h2 class="page-title">Ajustes</h2></div>');
    html.push('<div class="card">');
    html.push('<div class="field"><label for="set-diff">Dificultad (se aplica en Parte 2)</label><select id="set-diff" class="select">' +
      validDiffs.map(function (d) { return '<option value="' + d + '"' + (curDiff === d ? " selected" : "") + '>' + (diffLabels[d] || d) + '</option>'; }).join("") + '</select></div>');
    html.push('<div class="field"><label for="set-qmin">Duración de cuarto (minutos)</label><select id="set-qmin" class="select">' +
      [2, 3, 4, 5, 6, 12].map(function (m) { return '<option value="' + m + '"' + (st.quarterMinutes === m ? " selected" : "") + '>' + m + ' min</option>'; }).join("") + '</select></div>');
    html.push('<div class="field"><label for="set-spd">Velocidad de barra de timing</label><select id="set-spd" class="select">' +
      [{ v: 0.75, l: "Lenta (0.75x)" }, { v: 1.0, l: "Normal (1.0x)" }, { v: 1.25, l: "Rápida (1.25x)" }].map(function (o) {
        return '<option value="' + o.v + '"' + (Number(st.timingSpeed) === o.v ? " selected" : "") + '>' + o.l + '</option>';
      }).join("") + '</select></div>');
    html.push('<div class="field"><label for="set-anim">Velocidad de animación</label><select id="set-anim" class="select">' +
      [{ v: "normal", l: "Normal" }, { v: "fast", l: "Rápida" }, { v: "instant", l: "Instantánea" }].map(function (o) {
        return '<option value="' + o.v + '"' + ((st.animSpeed || "normal") === o.v ? " selected" : "") + '>' + o.l + '</option>';
      }).join("") + '</select></div>');
    html.push('<div class="field"><label for="set-view">Vista de partido por defecto</label><select id="set-view" class="select">' +
      [{ v: "tactical", l: "Modo Táctico 2D (offline)" }, { v: "3d", l: "Vista 3D (Three.js r128, con respaldo a 2D)" }].map(function (o) {
        return '<option value="' + o.v + '"' + ((st.matchView || "tactical") === o.v ? " selected" : "") + '>' + o.l + '</option>';
      }).join("") + '</select></div>');
    html.push('<div class="field"><label class="flex items-center gap-8"><input id="set-assist" type="checkbox"' + (st.timingAssist ? " checked" : "") + '> Asistencia de timing (ventana verde ampliada)</label></div>');
    html.push('<div class="field"><label class="flex items-center gap-8"><input id="set-autosub" type="checkbox"' + (st.autoSubUser ? " checked" : "") + '> Permitir que la auto-rotación siente a mi jugador</label></div>');
    html.push('<div class="field"><label class="flex items-center gap-8"><input id="set-sound" type="checkbox"' + (st.soundEnabled !== false ? " checked" : "") + '> Efectos de sonido (Web Audio API)</label></div>');
    html.push('<div class="field"><label class="flex items-center gap-8"><input id="set-coach" type="checkbox"' + (st.coachMode ? " checked" : "") + '> Modo Entrenador por defecto (IA resuelve el timing)</label></div>');
    html.push('<div class="field"><label for="set-court-theme">Tema de cancha 2D (5 duelas)</label><select id="set-court-theme" class="select">' +
      [["classic_wood", "Madera Clásica"], ["light_maple", "Arce Claro"], ["neon_night", "Noche Neón"], ["street_asphalt", "Asfalto Callejero"], ["cup_gold", "Copa Dorada"]].map(function (th) {
        return '<option value="' + th[0] + '"' + ((st.courtTheme || "classic_wood") === th[0] ? " selected" : "") + '>' + th[1] + '</option>';
      }).join("") + '</select></div>');
    if (CD.state.career) {
      var cSt = CD.state.career.style || { jerseyNumber: 23, headband: false, armSleeve: "none" };
      html.push('<div class="grid grid-3 gap-8 mb-8">' +
        '<div class="field"><label for="set-jersey">Dorsal (0–99)</label><input id="set-jersey" class="input" type="number" min="0" max="99" value="' + (cSt.jerseyNumber !== undefined ? cSt.jerseyNumber : 23) + '"></div>' +
        '<div class="field"><label for="set-sleeve">Manga</label><select id="set-sleeve" class="select">' +
        [["none", "Ninguna"], ["left", "Izquierda"], ["right", "Derecha"], ["both", "Ambas"]].map(function (sl) {
          return '<option value="' + sl[0] + '"' + (cSt.armSleeve === sl[0] ? " selected" : "") + '>' + sl[1] + '</option>';
        }).join("") + '</select></div>' +
        '<div class="field"><label class="flex items-center gap-8" style="margin-top:26px"><input id="set-headband" type="checkbox"' + (cSt.headband ? " checked" : "") + '> Cinta</label></div></div>');
    }
    html.push('<div class="flex gap-8 flex-wrap">' +
      '<button id="set-save" class="btn btn-primary" type="button">Guardar ajustes</button>' +
      '<button id="set-lab" class="btn" type="button">⏱️ Calibrar tiro</button>' +
      '<button id="set-tutorial" class="btn" type="button">Ver tutorial de nuevo</button>' +
      '</div>');
    html.push('</div>');
    var bkpInfo = (CD.save && CD.save.getBackupInfo) ? CD.save.getBackupInfo() : null;
    html.push('<div class="card mt-12"><div class="card-title">Herramientas de liga y respaldo</div>' +
      '<p class="muted mb-8">Edita equipos, atributos, contratos e importa/exporta plantillas JSON.</p>' +
      (CD.save && CD.save.getStorageSizeInfo ? (function () {
        var sz = CD.save.getStorageSizeInfo(CD.state.activeSlot || 1);
        var scol = sz.status === "danger" ? "#e5484d" : (sz.status === "warn" ? "#f5c518" : "#2ec27e");
        return '<div class="mb-8" style="font-size:12px">Tamaño del guardado: <strong style="color:' + scol + '">' + sz.kb + ' KB</strong> (meta &lt; 1,500 KB)</div>';
      })() : '') +
      '<div class="mb-8 muted" style="font-size:12px">' + (bkpInfo ? ('Último respaldo automático: ' + CD.ui.escapeHtml(bkpInfo.backedUpAt) + ' (' + CD.ui.escapeHtml(bkpInfo.reason) + ')') : 'Sin respaldo automático todavía.') + '</div>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="btn-open-editor" class="btn" type="button">Abrir Editor de plantillas</button>' +
      '<button id="btn-dl-backup" class="btn btn-primary" type="button">Descargar backup .json</button>' +
      '<button id="btn-restore-backup" class="btn btn-danger" type="button"' + (bkpInfo ? '' : ' disabled') + '>Restaurar último respaldo</button>' +
      '</div></div>');
    html.push('<div class="card mt-12"><div class="card-title">Packs y Personalización (Modding JSON)</div>' +
      '<p class="muted mb-8" style="font-size:12px">Exporta o importa Roster Packs y Clases de Draft (≤ 2 MB, validación estricta y respaldo automático previo).</p>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="btn-mod-exp-roster" class="btn btn-sm" type="button">Exportar Roster Pack</button>' +
      '<button id="btn-mod-imp-roster" class="btn btn-sm btn-primary" type="button">Importar Roster Pack</button>' +
      '<button id="btn-mod-exp-draft" class="btn btn-sm" type="button">Exportar Draft Class</button>' +
      '<button id="btn-mod-imp-draft" class="btn btn-sm btn-primary" type="button">Importar Draft Class</button>' +
      '</div></div>');
    html.push('<div class="card mt-12"><div class="card-title">Diagnóstico QA (Simulador aislado)</div>' +
      '<p class="muted mb-8">Ejecuta 100 partidos clonados, 10 temporadas seguidas (liga 12 equipos) o 100 temporadas (30 equipos) sin tocar tu partida guardada.</p>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button id="btn-qa-run" class="btn btn-success" type="button">Diagnóstico: Simular 100 partidos</button>' +
      '<button id="btn-qa-10s" class="btn btn-primary" type="button">Diagnóstico: Simular 10 temporadas</button>' +
      '<button id="btn-qa-100s" class="btn" type="button">Depuración: Simular 100 temporadas</button>' +
      '<button id="btn-qa-health" class="btn btn-primary" type="button">Chequeo integral v1.0</button>' +
      '<button id="btn-qa-export-txt" class="btn hidden" type="button">Exportar diagnóstico (.txt)</button>' +
      '<button id="btn-qa-cancel" class="btn btn-danger hidden" type="button">Cancelar</button>' +
      '<button id="btn-qa-copy" class="btn hidden" type="button">Copiar informe</button>' +
      '</div>' +
      '<div id="qa-progress" class="muted mt-8"></div>' +
      '<pre id="qa-report" class="hidden mt-8" style="background:#0b0f17;padding:10px;border-radius:8px;white-space:pre-wrap;font-size:12px;border:1px solid #2a3448"></pre>' +
      '</div>');
    root.innerHTML = html.join("");

    var lastReportText = "";
    var runBtn = document.getElementById("btn-qa-run");
    var run10sBtn = document.getElementById("btn-qa-10s");
    var run100sBtn = document.getElementById("btn-qa-100s");
    var cancelBtn = document.getElementById("btn-qa-cancel");
    var copyBtn = document.getElementById("btn-qa-copy");
    var progEl = document.getElementById("qa-progress");
    var repEl = document.getElementById("qa-report");

    if (run10sBtn && CD.qa && CD.qa.seasons) {
      run10sBtn.addEventListener("click", function () {
        run10sBtn.disabled = true;
        if (runBtn) runBtn.disabled = true;
        if (run100sBtn) run100sBtn.disabled = true;
        cancelBtn.classList.remove("hidden");
        copyBtn.classList.add("hidden");
        repEl.classList.add("hidden");
        progEl.textContent = "Temporada 0 / 10...";
        CD.qa.seasons.run10({
          onProgress: function (done, total) { progEl.textContent = "Temporada " + done + " / " + total + "..."; },
          onDone: function (report) {
            run10sBtn.disabled = false;
            if (runBtn) runBtn.disabled = false;
            if (run100sBtn) run100sBtn.disabled = false;
            cancelBtn.classList.add("hidden");
            lastReportText = CD.qa.seasons.formatReportText(report);
            progEl.textContent = "Completado: " + report.passed + "/" + report.years + " temporadas en " + report.elapsedMs + " ms.";
            repEl.textContent = lastReportText;
            repEl.classList.remove("hidden");
            copyBtn.classList.remove("hidden");
          }
        });
      });
    }

    if (run100sBtn && CD.engine && CD.engine.season) {
      run100sBtn.addEventListener("click", function () {
        run100sBtn.disabled = true;
        if (runBtn) runBtn.disabled = true;
        cancelBtn.classList.remove("hidden");
        copyBtn.classList.add("hidden");
        repEl.classList.add("hidden");
        progEl.textContent = "Temporadas: 0 / 100...";
        CD.engine.season.runDebug100Seasons({
          count: 100,
          onProgress: function (done, total) {
            progEl.textContent = "Temporadas: " + done + " / " + total + "...";
          },
          onDone: function (report) {
            run100sBtn.disabled = false;
            if (runBtn) runBtn.disabled = false;
            cancelBtn.classList.add("hidden");
            lastReportText = CD.engine.season.format100SeasonsReport(report);
            progEl.textContent = "Completado: " + report.passed + "/" + report.total + " temporadas en " + report.elapsedMs + " ms.";
            repEl.textContent = lastReportText;
            repEl.classList.remove("hidden");
            copyBtn.classList.remove("hidden");
          }
        });
      });
    }

    if (runBtn && CD.qa && CD.qa.simulator) {
      runBtn.addEventListener("click", function () {
        runBtn.disabled = true;
        if (run100sBtn) run100sBtn.disabled = true;
        cancelBtn.classList.remove("hidden");
        copyBtn.classList.add("hidden");
        repEl.classList.add("hidden");
        progEl.textContent = "Progreso: 0 / 100...";
        CD.qa.simulator.run100({
          quarterMinutes: 12,
          onProgress: function (done, total) {
            progEl.textContent = "Progreso: " + done + " / " + total + "...";
          },
          onDone: function (report) {
            runBtn.disabled = false;
            if (run100sBtn) run100sBtn.disabled = false;
            cancelBtn.classList.add("hidden");
            lastReportText = CD.qa.simulator.formatReportText(report);
            progEl.textContent = "Completado: " + report.passed + "/" + report.total + " aprobados en " + report.elapsedMs + " ms.";
            repEl.textContent = lastReportText;
            repEl.classList.remove("hidden");
            copyBtn.classList.remove("hidden");
          }
        });
      });
      cancelBtn.addEventListener("click", function () {
        CD.qa.simulator.cancel();
        if (CD.qa && CD.qa.seasons) CD.qa.seasons.cancel();
        if (CD.engine && CD.engine.season) CD.engine.season.cancelDebug100();
      });
      copyBtn.addEventListener("click", function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lastReportText).then(function () {
            CD.ui.toast("Informe copiado al portapapeles");
          }).catch(function () { CD.ui.toast("No se pudo copiar automáticamente"); });
        } else {
          CD.ui.toast("Selecciona y copia el texto del informe");
        }
      });
    }

    var tutBtn = document.getElementById("set-tutorial");
    if (tutBtn) tutBtn.addEventListener("click", function () { if (CD.ui.showTutorialModal) CD.ui.showTutorialModal(); });
    var setLabBtn = document.getElementById("set-lab");
    if (setLabBtn) setLabBtn.addEventListener("click", function () { CD.router.go("timingLab"); });
    var hcBtn = document.getElementById("btn-qa-health");
    var expTxtBtn = document.getElementById("btn-qa-export-txt");
    if (hcBtn && CD.qa && CD.qa.healthCheck) {
      hcBtn.addEventListener("click", function () {
        var res = CD.qa.healthCheck.run();
        lastReportText = CD.qa.healthCheck.formatReportText(res);
        progEl.textContent = "Chequeo integral v1.0: " + (res.ok ? "APROBADO" : "CON OBSERVACIONES") + " (" + res.sizeKb + " KB)";
        repEl.textContent = lastReportText;
        repEl.classList.remove("hidden");
        copyBtn.classList.remove("hidden");
        if (expTxtBtn) expTxtBtn.classList.remove("hidden");
      });
    }
    if (expTxtBtn) {
      expTxtBtn.addEventListener("click", function () {
        try {
          var blob = new Blob([lastReportText || "Sin informe"], { type: "text/plain" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(blob);
          a.download = "court-destiny-qa-report.txt";
          a.click();
          URL.revokeObjectURL(a.href);
          CD.ui.toast("Diagnóstico .txt descargado");
        } catch (e) {
          CD.ui.toast("No se pudo descargar el archivo .txt");
        }
      });
    }
    var openEdBtn = document.getElementById("btn-open-editor");
    if (openEdBtn) openEdBtn.addEventListener("click", function () { CD.router.go("rosterEditor"); });
    var dlBkpBtn = document.getElementById("btn-dl-backup");
    if (dlBkpBtn && CD.save) dlBkpBtn.addEventListener("click", function () {
      CD.ui.toast(CD.save.downloadBackupJson() ? "Backup descargado" : "No hay partida para descargar");
    });
    var rstBkpBtn = document.getElementById("btn-restore-backup");
    if (rstBkpBtn && CD.save && CD.ui.confirmModal) rstBkpBtn.addEventListener("click", function () {
      CD.ui.confirmModal({
        title: "Restaurar último respaldo",
        body: "Esto sobrescribirá la ranura activa con el respaldo automático guardado en localStorage. ¿Deseas continuar?",
        confirmLabel: "Restaurar",
        cancelLabel: "Cancelar",
        triggerEl: rstBkpBtn,
        onConfirm: function () {
          var rr = CD.save.restoreLastBackup(CD.state.activeSlot || 1);
          if (rr.ok) { CD.initCareerSystems(); CD.ui.toast("Respaldo restaurado en ranura " + rr.slot); CD.router.go("hub"); }
          else CD.ui.toast(rr.error || "No se pudo restaurar");
        }
      });
    });
    document.getElementById("set-save").addEventListener("click", function () {
      CD.state.settings.difficulty = document.getElementById("set-diff").value || "pro";
      CD.state.settings.quarterMinutes = Number(document.getElementById("set-qmin").value) || 3;
      CD.state.settings.timingSpeed = Number(document.getElementById("set-spd").value) || 1.0;
      CD.state.settings.animSpeed = document.getElementById("set-anim").value || "normal";
      var svEl = document.getElementById("set-view");
      if (svEl) CD.state.settings.matchView = svEl.value === "3d" ? "3d" : "tactical";
      CD.state.settings.timingAssist = !!document.getElementById("set-assist").checked;
      CD.state.settings.autoSubUser = !!document.getElementById("set-autosub").checked;
      var sndEl = document.getElementById("set-sound");
      if (sndEl) CD.state.settings.soundEnabled = !!sndEl.checked;
      var coachEl = document.getElementById("set-coach");
      if (coachEl) CD.state.settings.coachMode = !!coachEl.checked;
      var ctEl = document.getElementById("set-court-theme");
      if (ctEl) CD.state.settings.courtTheme = ctEl.value || "classic_wood";
      if (CD.state.career) {
        var jEl = document.getElementById("set-jersey");
        var slEl = document.getElementById("set-sleeve");
        var hbEl = document.getElementById("set-headband");
        CD.state.career.style = {
          jerseyNumber: jEl ? Math.max(0, Math.min(99, Math.floor(Number(jEl.value) || 0))) : 23,
          armSleeve: slEl ? slEl.value : "none",
          headband: !!(hbEl && hbEl.checked)
        };
      }
      if (CD.state.activeSlot) CD.save.write(CD.state.activeSlot);
      if (CD.audio && CD.audio.play) CD.audio.play("click");
      CD.ui.toast("Ajustes guardados");
    });

    if (CD.modding) {
      var dlText = function (txt, fname) {
        try {
          var b = new Blob([txt], { type: "application/json" });
          var a = document.createElement("a");
          a.href = URL.createObjectURL(b);
          a.download = fname;
          a.click();
          URL.revokeObjectURL(a.href);
        } catch (e) {}
      };
      var expR = document.getElementById("btn-mod-exp-roster");
      if (expR) expR.addEventListener("click", function () { dlText(CD.modding.exportRosterPack(), "court-destiny-roster-pack.json"); CD.ui.toast("Roster Pack exportado"); });
      var expD = document.getElementById("btn-mod-exp-draft");
      if (expD) expD.addEventListener("click", function () { dlText(CD.modding.exportDraftClass(), "court-destiny-draft-class.json"); CD.ui.toast("Draft Class exportada"); });
      var impR = document.getElementById("btn-mod-imp-roster");
      if (impR) impR.addEventListener("click", function () {
        var inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json";
        inp.addEventListener("change", function () {
          var f = inp.files && inp.files[0]; if (!f) return;
          var rd = new FileReader();
          rd.onload = function () {
            var res = CD.modding.applyRosterPack(String(rd.result || ""));
            CD.ui.toast(res.ok ? ("Pack aplicado: " + res.applied + " jugadores (" + res.teamCount + " eq.)") : res.error);
          };
          rd.readAsText(f);
        });
        inp.click();
      });
      var impD = document.getElementById("btn-mod-imp-draft");
      if (impD) impD.addEventListener("click", function () {
        var inp = document.createElement("input"); inp.type = "file"; inp.accept = "application/json";
        inp.addEventListener("change", function () {
          var f = inp.files && inp.files[0]; if (!f) return;
          var rd = new FileReader();
          rd.onload = function () {
            var res = CD.modding.applyDraftClass(String(rd.result || ""));
            CD.ui.toast(res.ok ? ("Clase de Draft importada: " + res.count + " prospectos") : res.error);
          };
          rd.readAsText(f);
        });
        inp.click();
      });
    }
  });

  // --- MERCADO (Fase 6: Contratos, Tope/Aprons, Traspasos, FA, Waivers/10d y Draft) ---
  CD.router.register("market", function (root, params) {
    var c = CD.state.career;
    if (!c) { CD.router.go("home"); return; }
    var C = CD.market.contracts;
    var T = CD.market.trades;
    var FA = CD.market.freeAgency;
    var D = CD.market.draft;
    C.ensureMarket();
    FA.ensurePool();

    var activeTab = (params && params.tab) || (c.teamId === "FA" ? "fa" : "cap");
    var allTeams = (CD.data && CD.data.teams) || [];
    var otherTeams = allTeams.filter(function (t) { return t.id !== c.teamId; });
    var partnerTeamId = (otherTeams[0] && otherTeams[0].id) || "BOS";
    var selOutPlayers = {};
    var selInPlayers = {};
    var selOutPicks = {};
    var selInPicks = {};
    var cashOut = 0;

    function keysOf(map) {
      var arr = [];
      for (var k in map) if (Object.prototype.hasOwnProperty.call(map, k) && map[k]) arr.push(k);
      return arr;
    }

    function capTierColor(tier) {
      if (tier === "second_apron") return "#e5484d";
      if (tier === "first_apron") return "#f97316";
      if (tier === "luxury_tax") return "#f5c518";
      if (tier === "over_cap") return "#38bdf8";
      return "#2ec27e";
    }

    function renderMarket() {
      var m = C.ensureMarket();
      var myTeamId = c.teamId;
      var isFA = myTeamId === "FA";
      var myTeam = !isFA ? CD.getTeamById(myTeamId) : null;
      var myP = CD.getMyPlayer();
      var curDate = C.getCurrentDate();
      var deadlinePassed = C.isTradeDeadlinePassed();
      var tenDayOk = C.canSignTenDay();
      var draftYear = 2027 + Math.max(0, (CD.state.season && CD.state.season.number ? CD.state.season.number - 1 : 0));

      var html = [];
      html.push('<div id="market-shell">');
      html.push('<div class="page-header"><div><h2 class="page-title">Mercado y Contratos</h2>' +
        '<p class="page-subtitle">' + (isFA ? "Agente Libre" : CD.ui.escapeHtml(myTeam.city + " " + myTeam.name + " (" + myTeamId + ")")) +
        ' · Fecha: ' + curDate + (deadlinePassed ? ' · <span style="color:#e5484d">Deadline cerrado</span>' : '') + '</p></div></div>');

      var mTabs = [
        { id: "cap", label: "Cap / Contrato" },
        { id: "trades", label: "Traspasos" },
        { id: "fa", label: "Agencia Libre" },
        { id: "waivers", label: "Waivers / 10d" },
        { id: "draft", label: "Draft" }
      ];
      html.push('<div class="hub-tabs" role="tablist" aria-label="Secciones de Mercado">');
      for (var ti = 0; ti < mTabs.length; ti++) {
        var mt = mTabs[ti];
        html.push('<button class="hub-tab' + (activeTab === mt.id ? ' active' : '') + '" data-mkt-tab="' + mt.id + '" type="button">' + mt.label + '</button>');
      }
      html.push('</div>');

      if (activeTab === "cap") {
        if (!isFA) {
          var cap = C.getTeamCapStatus(myTeamId);
          var tCol = capTierColor(cap.tier);
          var pctCap = Math.min(100, Math.round((cap.payroll / cap.secondApron) * 100));
          html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
            '<div class="card-title" style="margin:0">Situación salarial (' + myTeamId + ')</div>' +
            '<span class="pill" style="border-color:' + tCol + ';color:' + tCol + '">' + cap.tierLabel + '</span></div>' +
            '<div class="training-status-grid">' +
            '<div class="training-stat"><span class="muted">Nómina</span><strong>$' + cap.payroll.toFixed(1) + 'M</strong></div>' +
            '<div class="training-stat"><span class="muted">Espacio tope</span><strong>$' + cap.capSpace.toFixed(1) + 'M</strong></div>' +
            '<div class="training-stat"><span class="muted">Plantilla</span><strong>' + cap.rosterCount + ' / ' + C.MAX_ROSTER + '</strong></div>' +
            '<div class="training-stat"><span class="muted">2.º Apron</span><strong>$' + cap.secondApron.toFixed(1) + 'M</strong></div>' +
            '</div>' +
            '<div class="energy-bar mt-8" style="height:12px"><div class="energy-fill" style="width:' + pctCap + '%;background:' + tCol + '"></div></div>' +
            '<div class="muted mt-8" style="font-size:11px">Tope: $' + cap.salaryCap.toFixed(3) + 'M · Lujo: $' + cap.luxuryTax.toFixed(3) + 'M · 1.er Apron: $' + cap.firstApron.toFixed(3) + 'M · 2.º Apron: $' + cap.secondApron.toFixed(3) + 'M</div>' +
            '<div class="muted mt-8" style="font-size:11px">Fechas: 15 dic traspasables · 5 ene 10-day · 10 ene garantías · 11 feb Deadline · 1 mar Waivers PO.</div></div>');
        }

        if (m.userOptionPending) {
          var op = m.userOptionPending;
          html.push('<div class="card event-card"><div class="card-title">Decisión de opción de jugador</div>' +
            '<p class="mb-8">Tienes una opción de jugador por <strong>$' + op.salary.toFixed(2) + 'M</strong> con ' + CD.ui.escapeHtml(op.teamId) + '.</p>' +
            '<div class="flex gap-8 flex-wrap">' +
            '<button class="btn btn-primary" data-opt-act="opt_in" type="button">Ejecutar opción (quedarte)</button>' +
            '<button class="btn btn-danger" data-opt-act="opt_out" type="button">Declinar (Agencia Libre)</button>' +
            '</div></div>');
        }

        if (myP && !isFA) {
          var mySal = C.getPlayerSalary(myP);
          var mktSal = C.getMarketSalary(myP);
          var con = myP.contract || {};
          html.push('<div class="card"><div class="card-title">Tu contrato actual</div>' +
            '<p style="font-size:14px">Salario ' + C.getSeasonLabel() + ': <strong>$' + mySal.toFixed(2) + 'M</strong> (Valor mercado: ~$' + mktSal.toFixed(1) + 'M)</p>' +
            '<div class="muted mb-8" style="font-size:12px">Garantizado: ' + (con.guaranteed ? "Sí" : "No") +
            ' · Opción: ' + (con.option === "player" ? "Jugador" : (con.option === "team" ? "Equipo" : "Ninguna")) +
            ' · Anti-traspaso: ' + (con.noTrade ? "Sí" : "No") +
            ' · Traspasable desde: ' + (con.tradeEligibleFrom || "Ahora") + '</div>' +
            '<div class="muted mb-8" style="font-size:12px"><strong>Negociar extensión con ' + myTeamId + '</strong></div>' +
            '<div class="flex gap-8 flex-wrap">' +
            '<button class="btn btn-sm btn-primary" data-ext-type="standard" type="button">Estándar (3 años)</button>' +
            '<button class="btn btn-sm" data-ext-type="player_option" type="button">Con opción jugador</button>' +
            '<button class="btn btn-sm" data-ext-type="team_option" type="button">Con opción equipo</button>' +
            '<button class="btn btn-sm btn-success" data-ext-type="short_max" type="button">Corta (2 años +5%)</button>' +
            '</div></div>');

          html.push('<div class="card"><div class="card-title">Petición de traspaso (hasta 3 destinos)</div>' +
            (m.pendingUserRequest ? '<div class="pill pill-accent mb-8">Solicitud activa: ' + m.pendingUserRequest.preferredTeams.join(", ") + ' (Sem. ' + m.pendingUserRequest.week + ')</div>' : '') +
            '<p class="muted mb-8" style="font-size:12px">Sin garantía de cierre. Penaliza -10 GM y -4 Afición y genera rumor de traspaso.</p>' +
            '<div class="grid grid-3 mb-8">' +
            [1, 2, 3].map(function (n) {
              return '<select id="req-dest-' + n + '" class="select"><option value="">Destino #' + n + '</option>' +
                otherTeams.map(function (t) { return '<option value="' + t.id + '">' + t.id + ' — ' + t.name + '</option>'; }).join("") + '</select>';
            }).join("") +
            '</div><button id="btn-req-trade" class="btn btn-danger" type="button"' + (deadlinePassed ? ' disabled' : '') + '>Pedir traspaso</button></div>');

          // Plantilla con opción de cortar (Waivers)
          var myRoster = CD.getTeamRoster(myTeamId);
          var orgCtx = (CD.market && CD.market.organic) ? CD.market.organic.teamContext(myTeamId, CD.getAllPlayers(), (CD.state.season && CD.state.season.standings) || {}) : null;
          html.push('<div class="card table-wrap"><div class="card-title">Salarios de plantilla (' + myRoster.length + ')</div>' +
            '<table><thead><tr><th>Jugador</th><th>Pos</th><th class="num">OVR</th><th class="num">Salario</th><th class="num">Valor</th><th>Mercado</th><th></th></tr></thead><tbody>');
          for (var ri = 0; ri < myRoster.length; ri++) {
            var rp = myRoster[ri];
            var isMe = rp.id === c.playerId;
            var canWaive = !isMe && myRoster.length > C.MIN_ROSTER;
            var ml = (CD.market && CD.market.organic && orgCtx) ? CD.market.organic.marketLabel(rp, orgCtx) : null;
            html.push('<tr><td><strong>' + CD.ui.escapeHtml(rp.name) + '</strong>' + (rp.contract && rp.contract.tenDay ? ' <span class="pill">10d</span>' : '') + (ml && ml.noTrade ? ' <span class="pill">NTC</span>' : '') + '</td>' +
              '<td>' + rp.pos + '</td><td class="num">' + rp.ovr + '</td><td class="num">$' + C.getPlayerSalary(rp).toFixed(1) + 'M</td>' +
              '<td class="num">' + T.calcPlayerValue(rp).toFixed(1) + '</td>' +
              '<td>' + (ml ? '<span class="pill office-tag-' + ml.id + '">' + CD.ui.escapeHtml(ml.label) + '</span>' : '—') + '</td>' +
              '<td>' + (canWaive ? '<button class="btn btn-sm btn-danger" data-waive-id="' + CD.ui.escapeHtml(rp.id) + '" type="button">Cortar</button>' : (isMe ? '<span class="pill pill-accent">Tú</span>' : '')) + '</td></tr>');
          }
          html.push('</tbody></table></div>');
        }
      } else if (activeTab === "trades") {
        if (isFA) {
          html.push('<div class="card"><p class="muted">Primero firma con un equipo en Agencia Libre para negociar traspasos.</p></div>');
        } else {
          if (deadlinePassed) {
            html.push('<div class="card" style="border-color:#e5484d;background:#2b1114"><strong>Trade Deadline superado (11 feb 2027).</strong> Los traspasos están cerrados hasta la próxima temporada.</div>');
          }
          var myRosterT = CD.getTeamRoster(myTeamId);
          var oppRosterT = CD.getTeamRoster(partnerTeamId);
          var myPicksT = T.getTeamPicks(myTeamId);
          var oppPicksT = T.getTeamPicks(partnerTeamId);
          var proposal = {
            teamA: myTeamId, teamB: partnerTeamId,
            fromAPlayers: keysOf(selOutPlayers), fromBPlayers: keysOf(selInPlayers),
            fromAPicks: keysOf(selOutPicks), fromBPicks: keysOf(selInPicks),
            cashFromA: cashOut
          };
          var ev = T.evaluateTrade(proposal);

          html.push('<div class="card"><div class="card-title">Constructor de traspasos</div>' +
            '<div class="grid grid-2 mb-8">' +
            '<div class="field" style="margin:0"><label for="tr-partner">Equipo rival</label><select id="tr-partner" class="select">' +
            otherTeams.map(function (t) { return '<option value="' + t.id + '"' + (t.id === partnerTeamId ? ' selected' : '') + '>' + t.id + ' — ' + t.city + ' ' + t.name + '</option>'; }).join("") +
            '</select></div>' +
            '<div class="field" style="margin:0"><label for="tr-cash">Dinero enviado ($M, bloqueo 2.º Apron)</label><input id="tr-cash" class="input" type="number" min="0" max="7" step="0.5" value="' + cashOut + '"></div>' +
            '</div>');

          html.push('<div class="grid grid-2">');
          // Lado A (mi equipo)
          html.push('<div class="manage-section"><strong>' + myTeamId + ' envía ($' + ev.salA.toFixed(1) + 'M · Valor ' + ev.valOutA.toFixed(1) + ')</strong><div class="mkt-pick-list mt-8">');
          for (var ia = 0; ia < myRosterT.length; ia++) {
            var pa = myRosterT[ia];
            html.push('<label class="mkt-check-row"><input type="checkbox" data-tr-outp="' + pa.id + '"' + (selOutPlayers[pa.id] ? ' checked' : '') + '>' +
              '<span>' + CD.ui.escapeHtml(pa.name) + ' (' + pa.pos + ' · ' + pa.ovr + ' · $' + C.getPlayerSalary(pa).toFixed(1) + 'M · Val ' + T.calcPlayerValue(pa).toFixed(1) + ')</span></label>');
          }
          for (var paIdx = 0; paIdx < myPicksT.length; paIdx++) {
            var pka = myPicksT[paIdx];
            html.push('<label class="mkt-check-row"><input type="checkbox" data-tr-outk="' + pka.id + '"' + (selOutPicks[pka.id] ? ' checked' : '') + '>' +
              '<span>🎯 ' + pka.id + ' (R' + pka.round + ' · Val ' + T.calcPickValue(pka).toFixed(1) + ')</span></label>');
          }
          html.push('</div></div>');

          // Lado B (rival)
          html.push('<div class="manage-section"><strong>' + partnerTeamId + ' envía ($' + ev.salB.toFixed(1) + 'M · Valor ' + ev.valOutB.toFixed(1) + ')</strong><div class="mkt-pick-list mt-8">');
          for (var ib = 0; ib < oppRosterT.length; ib++) {
            var pb = oppRosterT[ib];
            html.push('<label class="mkt-check-row"><input type="checkbox" data-tr-inp="' + pb.id + '"' + (selInPlayers[pb.id] ? ' checked' : '') + '>' +
              '<span>' + CD.ui.escapeHtml(pb.name) + ' (' + pb.pos + ' · ' + pb.ovr + ' · $' + C.getPlayerSalary(pb).toFixed(1) + 'M · Val ' + T.calcPlayerValue(pb).toFixed(1) + ')</span></label>');
          }
          for (var pbIdx = 0; pbIdx < oppPicksT.length; pbIdx++) {
            var pkb = oppPicksT[pbIdx];
            html.push('<label class="mkt-check-row"><input type="checkbox" data-tr-ink="' + pkb.id + '"' + (selInPicks[pkb.id] ? ' checked' : '') + '>' +
              '<span>🎯 ' + pkb.id + ' (R' + pkb.round + ' · Val ' + T.calcPickValue(pkb).toFixed(1) + ')</span></label>');
          }
          html.push('</div></div></div>');

          html.push('<div class="mt-12 manage-section">' +
            '<div style="font-size:13px"><strong>Evaluación IA (' + partnerTeamId + '):</strong> Recibe ajustado <strong>' + ev.valInB.toFixed(1) + '</strong> vs mínimo <strong>' + ev.thresholdB.toFixed(1) + '</strong></div>' +
            (ev.ok ? '<div style="color:#2ec27e;font-weight:700;margin-top:6px">✔ Traspaso legal y aceptado por ' + partnerTeamId + '.</div>'
              : '<ul class="mt-8" style="padding-left:18px;font-size:12px;color:#f5a623">' + ev.reasons.map(function (r) { return '<li>' + CD.ui.escapeHtml(r) + '</li>'; }).join("") + '</ul>') +
            '<div class="flex gap-8 flex-wrap mt-8">' +
            '<button id="btn-exec-trade" class="btn btn-primary" type="button"' + (!ev.ok ? ' disabled' : '') + '>Ejecutar traspaso</button>' +
            '<button id="btn-clear-trade" class="btn" type="button">Limpiar</button>' +
            '</div></div></div>');

          html.push('<div class="card"><div class="card-title">Traspasos recientes de la liga</div>');
          if (!m.tradeLog.length) html.push('<p class="muted">Sin traspasos cerrados todavía.</p>');
          else {
            html.push('<div style="font-size:12px">');
            for (var tl = 0; tl < Math.min(12, m.tradeLog.length); tl++) {
              var tr = m.tradeLog[tl];
              html.push('<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06)">[' + tr.date + '] <strong>' + tr.teamA + '</strong> (' + CD.ui.escapeHtml(tr.fromA.join(", ")) + ') ↔ <strong>' + tr.teamB + '</strong> (' + CD.ui.escapeHtml(tr.fromB.join(", ")) + ')</div>');
            }
            html.push('</div>');
          }
          html.push('</div>');
        }
      } else if (activeTab === "fa") {
        if (isFA || m.freeAgencyOffers.length) {
          html.push('<div class="card event-card"><div class="card-title">Ofertas de Agencia Libre para ti</div>');
          if (!m.freeAgencyOffers.length) {
            html.push('<button id="btn-gen-fa" class="btn btn-primary" type="button">Escuchar ofertas</button>');
          } else {
            html.push('<div class="training-grid">');
            for (var fi = 0; fi < m.freeAgencyOffers.length; fi++) {
              var fo = m.freeAgencyOffers[fi];
              html.push('<div class="training-card"><strong>' + CD.ui.escapeHtml(fo.teamName) + ' (' + fo.teamId + ')</strong>' +
                '<div class="muted" style="font-size:12px">' + fo.years + ' años · $' + fo.annualSalary.toFixed(2) + 'M/año' + (fo.option ? ' · Opción ' + fo.option : '') + '</div>' +
                '<button class="btn btn-sm btn-primary" data-fa-accept="' + fo.id + '" type="button">Firmar contrato</button></div>');
            }
            html.push('</div>');
          }
          html.push('</div>');
        }
        var fas = FA.listFreeAgents().filter(function (pl) { return pl.id !== c.playerId; });
        html.push('<div class="card table-wrap"><div class="card-title">Agentes libres disponibles (' + fas.length + ')</div>' +
          '<p class="muted mb-8" style="font-size:12px">Contratos de 10 días habilitados desde el 5 ene 2027 (actual: ' + (tenDayOk ? 'habilitado' : 'bloqueado') + ').</p>' +
          '<table><thead><tr><th>Jugador</th><th>Pos</th><th class="num">Edad</th><th class="num">OVR</th><th class="num">Est. $M</th><th></th></tr></thead><tbody>');
        for (var j = 0; j < fas.length; j++) {
          var fap = fas[j];
          html.push('<tr><td><strong>' + CD.ui.escapeHtml(fap.name) + '</strong></td><td>' + fap.pos + '</td><td class="num">' + fap.age + '</td><td class="num">' + fap.ovr + '</td>' +
            '<td class="num">$' + C.getMarketSalary(fap).toFixed(1) + 'M</td>' +
            '<td class="flex gap-8"><button class="btn btn-sm btn-primary" data-fa-sign="' + fap.id + '" data-fa-type="standard" type="button"' + (isFA ? ' disabled' : '') + '>Firmar</button>' +
            '<button class="btn btn-sm" data-fa-sign="' + fap.id + '" data-fa-type="tenDay" type="button"' + (isFA || !tenDayOk ? ' disabled' : '') + '>10d</button>' +
            '<button class="btn btn-sm" data-mkt-cmp="' + fap.id + '" type="button">⚖️</button></td></tr>');
        }
        html.push('</tbody></table></div>');
      } else if (activeTab === "waivers") {
        html.push('<div class="card"><div class="card-title">Cola de Waivers (' + m.waivers.length + ')</div>' +
          '<p class="muted mb-8" style="font-size:12px">Límite para elegibilidad en Playoffs: 1 mar 2027.</p>');
        if (!m.waivers.length) {
          html.push('<p class="muted">No hay jugadores en waivers ahora. Puedes cortar compañeros desde Cap / Contrato.</p>');
        } else {
          html.push('<div class="training-grid">');
          for (var wi = 0; wi < m.waivers.length; wi++) {
            var w = m.waivers[wi];
            html.push('<div class="training-card"><div><strong>' + CD.ui.escapeHtml(w.name) + '</strong> <span class="pill">' + w.pos + ' · ' + w.ovr + '</span></div>' +
              '<div class="muted" style="font-size:12px">De ' + w.fromTeam + ' · $' + w.salary.toFixed(1) + 'M · Dead cap: $' + w.deadCap.toFixed(1) + 'M</div>' +
              '<div class="flex justify-between items-center gap-8 mt-8">' +
              '<span class="pill" style="color:' + (w.playoffEligible ? '#2ec27e' : '#e5484d') + '">' + (w.playoffEligible ? 'Elegible PO' : 'No elegible PO') + '</span>' +
              '<button class="btn btn-sm btn-success" data-waiver-claim="' + w.playerId + '" type="button"' + (isFA ? ' disabled' : '') + '>Reclamar</button></div></div>');
          }
          html.push('</div>');
        }
        html.push('</div>');
        var lHist = (CD.state.career && Array.isArray(CD.state.career.leagueHistory)) ? CD.state.career.leagueHistory : [];
        if (lHist.length) {
          html.push('<div class="card table-wrap"><div class="card-title">Historial compacto de Carrera (' + lHist.length + ' temp.)</div>' +
            '<table><thead><tr><th>Temp.</th><th>Camp.</th><th>Equipo</th><th>Récord</th><th class="num">OVR</th><th class="num">PTS</th><th class="num">REB</th><th class="num">AST</th></tr></thead><tbody>');
          for (var lh = 0; lh < lHist.length; lh++) {
            var lr = lHist[lh];
            var ua = lr.userStatsAvg;
            html.push('<tr><td>' + lr.season + '</td><td><strong>' + (lr.championTeamId || "-") + '</strong></td><td>' + lr.userTeamId + '</td><td>' + lr.userRecord + '</td><td class="num">' + lr.userOvr + '</td>' +
              '<td class="num">' + (ua ? ua.pts : "-") + '</td><td class="num">' + (ua ? ua.reb : "-") + '</td><td class="num">' + (ua ? ua.ast : "-") + '</td></tr>');
          }
          html.push('</tbody></table></div>');
        }
        var hof = (CD.state.career && Array.isArray(CD.state.career.hallOfFame)) ? CD.state.career.hallOfFame : [];
        html.push('<div class="card"><div class="card-title">🏆 Salón de la Fama (' + hof.length + ')</div>' +
          (hof.length ? hof.map(function (hf) { return '<div style="padding:4px 0;font-size:13px"><strong>' + CD.ui.escapeHtml(hf.name) + '</strong> (' + hf.teamId + ', ' + hf.year + ') — Puntuación: ' + hf.score + '</div>'; }).join("") : '<p class="muted">Sin inducidos todavía (umbral: 100 pts de legado).</p>') +
          '</div>');
      } else {
        // Draft
        var draftDone = m.draftDoneYears.indexOf(draftYear) >= 0;
        var dc = D.generateDraftClass(draftYear);
        var myPicksD = isFA ? [] : T.getTeamPicks(myTeamId);
        html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8">' +
          '<div class="card-title" style="margin:0">Draft ' + draftYear + ' (Clase ficticia)</div>' +
          '<div class="flex gap-8 flex-wrap"><button class="btn btn-sm" data-mkt-cmp="' + (dc.prospects[0] ? dc.prospects[0].id : '') + '" type="button">⚖️ Comparar</button>' +
          '<button id="btn-run-draft" class="btn btn-primary" type="button"' + (draftDone ? ' disabled' : '') + '>' +
          (draftDone ? 'Draft ' + draftYear + ' completado' : 'Celebrar Draft ' + draftYear + ' (60 picks)') + '</button></div></div>' +
          '<p class="muted mt-8" style="font-size:12px">Orden inverso con lotería ponderada Top 4 y respeto de propiedad de rondas (pickOwners).</p></div>');

        if (!isFA) {
          html.push('<div class="card"><div class="card-title">Tus rondas (' + myTeamId + ')</div><div class="flex gap-8 flex-wrap">');
          for (var mp = 0; mp < myPicksD.length; mp++) {
            var mpk = myPicksD[mp];
            html.push('<span class="pill">' + mpk.id + ' (Val ' + T.calcPickValue(mpk).toFixed(0) + ')</span>');
          }
          html.push('</div></div>');
        }

        if (draftDone && m.draftResults.length) {
          html.push('<div class="card table-wrap"><div class="card-title">Resultados del Draft ' + draftYear + ' (Top 30 / 1.ª ronda)</div>' +
            '<table><thead><tr><th>Pick</th><th>Equipo</th><th>Jugador</th><th>Pos</th><th class="num">OVR</th><th class="num">POT</th><th class="num">$M</th></tr></thead><tbody>');
          for (var dr = 0; dr < Math.min(60, m.draftResults.length); dr++) {
            var r = m.draftResults[dr];
            html.push('<tr><td>#' + r.pick + '</td><td><strong>' + r.teamId + '</strong></td><td>' + CD.ui.escapeHtml(r.name) + '</td>' +
              '<td>' + r.pos + '</td><td class="num">' + r.ovr + '</td><td class="num">' + r.potential + '</td><td class="num">$' + r.salary.toFixed(1) + 'M</td></tr>');
          }
          html.push('</tbody></table></div>');
        } else {
          html.push('<div class="card table-wrap"><div class="card-title">Top 20 prospectos (' + draftYear + ')</div>' +
            '<table><thead><tr><th>#</th><th>Nombre</th><th>Pos</th><th class="num">Edad</th><th class="num">OVR</th><th class="num">POT</th><th>Arquetipo</th></tr></thead><tbody>');
          for (var pr = 0; pr < Math.min(20, dc.prospects.length); pr++) {
            var pObj = dc.prospects[pr];
            html.push('<tr><td>' + pObj.rank + '</td><td><strong>' + CD.ui.escapeHtml(pObj.name) + '</strong></td><td>' + pObj.pos + '</td>' +
              '<td class="num">' + pObj.age + '</td><td class="num">' + pObj.ovr + '</td><td class="num">' + pObj.potential + '</td><td>' + CD.ui.escapeHtml(pObj.archetype) + '</td></tr>');
          }
          html.push('</tbody></table></div>');
        }
      }

      html.push('</div>');
      root.innerHTML = html.join("");

      var shell = root.querySelector("#market-shell");
      if (!shell) return;

      var tBtns = shell.querySelectorAll("[data-mkt-tab]");
      for (var tb = 0; tb < tBtns.length; tb++) {
        tBtns[tb].addEventListener("click", function (e2) {
          activeTab = e2.currentTarget.getAttribute("data-mkt-tab");
          renderMarket();
        });
      }
      var partSel = shell.querySelector("#tr-partner");
      if (partSel) partSel.addEventListener("change", function () { partnerTeamId = partSel.value; selInPlayers = {}; selInPicks = {}; renderMarket(); });
      var cashEl = shell.querySelector("#tr-cash");
      if (cashEl) cashEl.addEventListener("change", function () { cashOut = Math.max(0, Number(cashEl.value) || 0); renderMarket(); });

      shell.addEventListener("change", function (ev) {
        var el = ev.target;
        var v;
        if ((v = el.getAttribute("data-tr-outp"))) { selOutPlayers[v] = el.checked; renderMarket(); }
        else if ((v = el.getAttribute("data-tr-inp"))) { selInPlayers[v] = el.checked; renderMarket(); }
        else if ((v = el.getAttribute("data-tr-outk"))) { selOutPicks[v] = el.checked; renderMarket(); }
        else if ((v = el.getAttribute("data-tr-ink"))) { selInPicks[v] = el.checked; renderMarket(); }
      });

      shell.addEventListener("click", function (ev) {
        var b;
        if ((b = ev.target.closest("[data-ext-type]"))) {
          var er = C.negotiateUserExtension(b.getAttribute("data-ext-type"));
          CD.ui.toast(er.ok ? "Extensión firmada: " + er.years + "a / $" + er.total.toFixed(1) + "M" : er.error);
          renderMarket();
        } else if ((b = ev.target.closest("[data-opt-act]"))) {
          var or = C.resolveUserOption(b.getAttribute("data-opt-act"));
          CD.ui.toast(or.ok ? (or.action === "opt_in" ? "Opción activada" : "Entras en Agencia Libre") : or.error);
          if (or.ok && or.action === "opt_out") activeTab = "fa";
          renderMarket();
        } else if ((b = ev.target.closest("#btn-req-trade"))) {
          var dests = [];
          [1, 2, 3].forEach(function (n) {
            var sEl = shell.querySelector("#req-dest-" + n);
            if (sEl && sEl.value && dests.indexOf(sEl.value) < 0) dests.push(sEl.value);
          });
          var rr = T.requestUserTrade(dests);
          CD.ui.toast(rr.ok ? "Petición de traspaso enviada" : rr.error);
          renderMarket();
        } else if ((b = ev.target.closest("[data-waive-id]"))) {
          var wr = C.waivePlayer(b.getAttribute("data-waive-id"));
          CD.ui.toast(wr.ok ? "Jugador enviado a waivers" : wr.error);
          renderMarket();
        } else if ((b = ev.target.closest("[data-waiver-claim]"))) {
          var cr = C.claimWaiver(b.getAttribute("data-waiver-claim"), c.teamId);
          CD.ui.toast(cr.ok ? "Reclamado: " + cr.player.name : cr.error);
          renderMarket();
        } else if ((b = ev.target.closest("[data-fa-sign]"))) {
          var sr = FA.signPlayer(b.getAttribute("data-fa-sign"), c.teamId, b.getAttribute("data-fa-type"));
          CD.ui.toast(sr.ok ? "Fichado por $" + sr.salary.toFixed(2) + "M" : sr.error);
          renderMarket();
        } else if ((b = ev.target.closest("[data-fa-accept]"))) {
          var ar = FA.acceptUserFaOffer(b.getAttribute("data-fa-accept"));
          CD.ui.toast(ar.ok ? "¡Bienvenido a " + ar.offer.teamName + "!" : ar.error);
          activeTab = "cap";
          renderMarket();
        } else if ((b = ev.target.closest("#btn-gen-fa"))) {
          FA.generateUserFaOffers();
          renderMarket();
        } else if ((b = ev.target.closest("#btn-exec-trade"))) {
          var execR = T.executeTrade({
            teamA: c.teamId, teamB: partnerTeamId,
            fromAPlayers: keysOf(selOutPlayers), fromBPlayers: keysOf(selInPlayers),
            fromAPicks: keysOf(selOutPicks), fromBPicks: keysOf(selInPicks),
            cashFromA: cashOut
          });
          if (execR.ok) {
            CD.ui.toast("¡Traspaso cerrado!");
            selOutPlayers = {}; selInPlayers = {}; selOutPicks = {}; selInPicks = {}; cashOut = 0;
          } else {
            CD.ui.toast((execR.reasons && execR.reasons[0]) || "Traspaso rechazado");
          }
          renderMarket();
        } else if ((b = ev.target.closest("#btn-clear-trade"))) {
          selOutPlayers = {}; selInPlayers = {}; selOutPicks = {}; selInPicks = {}; cashOut = 0;
          renderMarket();
        } else if ((b = ev.target.closest("#btn-run-draft"))) {
          var drRes = D.runDraft(draftYear);
          CD.ui.toast(drRes.ok ? "Draft " + drRes.year + " completado (" + drRes.count + " picks)" : drRes.error);
          renderMarket();
        } else if ((b = ev.target.closest("[data-mkt-cmp]"))) {
          if (CD.ui && CD.ui.comparator) CD.ui.comparator.open(c.playerId, b.getAttribute("data-mkt-cmp") || null, b);
        }
      });
    }

    renderMarket();
  });

  // --- Helpers para Subfase 5.1: Hub sub-pestañas y Diario ---
  function switchHubTab(root, tabId) {
    var panels = root.querySelectorAll(".hub-panel");
    for (var i = 0; i < panels.length; i++) {
      panels[i].classList.remove("active");
    }
    var tabs = root.querySelectorAll(".hub-tab");
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].classList.remove("active");
      tabs[j].setAttribute("aria-selected", "false");
    }
    var activePanel = root.querySelector("#hub-panel-" + tabId);
    var activeTab = root.querySelector('.hub-tab[data-hub-tab="' + tabId + '"]');
    if (activePanel) activePanel.classList.add("active");
    if (activeTab) {
      activeTab.classList.add("active");
      activeTab.setAttribute("aria-selected", "true");
    }
  }

  function switchJournalFilter(root, filter) {
    var btns = root.querySelectorAll("[data-journal-filter]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.remove("active");
      btns[i].setAttribute("aria-selected", "false");
    }
    var activeBtn = root.querySelector('[data-journal-filter="' + filter + '"]');
    if (activeBtn) {
      activeBtn.classList.add("active");
      activeBtn.setAttribute("aria-selected", "true");
    }
    var container = root.querySelector("#journal-entries-container");
    if (container) {
      var html = [];
      renderJournalEntries(html, filter);
      container.innerHTML = html.join("");
    }
  }

  function renderJournalEntries(html, filter) {
    if (!CD.career || !CD.career.journal) {
      html.push('<div class="journal-empty">Diario no disponible.</div>');
      return;
    }
    var entries = CD.career.journal.list({ category: filter === "Todas" ? undefined : filter, limit: 200 });
    if (entries.length === 0) {
      html.push('<div class="journal-empty">Sin entradas para este filtro.</div>');
      return;
    }
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var cat = e.category;
      var title = CD.ui.escapeHtml(e.title);
      var detail = CD.ui.escapeHtml(e.detail);
      var impact = CD.ui.escapeHtml(e.impactSummary || "");
      var note = CD.ui.escapeHtml(e.note || "");
      var meta = "Temp. " + e.season + " · Sem. " + e.week + " · P" + e.gameNumber;
      var pinIcon = e.pinned ? "📌" : "📍";
      var pinTitle = e.pinned ? "Desfijar" : "Fijar";
      var pinnedClass = e.pinned ? "pinned" : "";
      html.push('<div class="journal-entry ' + pinnedClass + '" data-entry-id="' + e.id + '">');
      html.push('<div class="journal-entry-header">');
      html.push('<span class="journal-entry-category">' + cat + '</span>');
      html.push('<span class="journal-entry-title">' + title + '</span>');
      html.push('<button class="btn btn-sm journal-pin-btn" data-entry-id="' + e.id + '" type="button" aria-label="' + pinTitle + ' entrada" title="' + pinTitle + '">' + pinIcon + '</button>');
      html.push('</div>');
      html.push('<div class="journal-entry-meta">' + meta + '</div>');
      html.push('<div class="journal-entry-detail">' + detail + '</div>');
      if (impact) {
        html.push('<div class="journal-entry-impact"><strong>Impacto:</strong> ' + impact + '</div>');
      }
      html.push('<div class="journal-entry-actions">');
      html.push('<form class="journal-note-form" onsubmit="return false;">');
      html.push('<input class="journal-note-input" type="text" data-entry-id="' + e.id + '" value="' + note + '" placeholder="Nota personal (máx. 140 chars)" maxlength="140" />');
      html.push('<span class="journal-char-count" data-entry-id="' + e.id + '">' + String(e.note || "").length + '/140</span>');
      html.push('<button class="btn btn-sm journal-note-save" type="button" data-entry-id="' + e.id + '">Guardar</button>');
      html.push('</form>');
      html.push('</div>');
      html.push('</div>');
    }
  }

  function handleJournalPin(entryId, btn) {
    if (!CD.career || !CD.career.journal) return;
    var res = CD.career.journal.togglePin(entryId);
    if (res.ok) {
      var entryEl = btn.closest(".journal-entry");
      if (entryEl) {
        if (res.pinned) entryEl.classList.add("pinned");
        else entryEl.classList.remove("pinned");
      }
      btn.textContent = res.pinned ? "📌" : "📍";
      btn.title = res.pinned ? "Desfijar" : "Fijar";
      var counts = CD.career.journal.getCounts();
      var countsEl = document.querySelectorAll(".journal-count-value");
      if (countsEl.length >= 2) countsEl[1].textContent = counts.pinned + " / 100";
      CD.ui.toast(res.pinned ? "Entrada fijada (" + counts.pinned + "/100)" : "Entrada desfijada");
    } else {
      CD.ui.toast(res.error);
    }
  }

  function handleJournalNoteSave(entryId, text) {
    if (!CD.career || !CD.career.journal) return;
    var res = CD.career.journal.setNote(entryId, text);
    if (res.ok) {
      var countEl = document.querySelector('.journal-char-count[data-entry-id="' + entryId + '"]');
      if (countEl) countEl.textContent = res.note.length + "/140";
      CD.ui.toast("Nota guardada");
    } else {
      CD.ui.toast(res.error);
    }
  }

  function getLoadColor(wl) {
    if (wl >= 90) return "#e5484d";
    if (wl >= 75) return "#f97316";
    if (wl >= 51) return "#f5c518";
    return "#2ec27e";
  }

  function renderTrainingPanel(html) {
    var c = CD.state.career;
    if (!c || !CD.career || !CD.career.training) {
      html.push('<div class="card"><p class="muted">Sistema de entrenamiento no disponible.</p></div>');
      return;
    }
    var T = CD.career.training;
    var tr = T.ensureTraining();
    var mods = T.getNextGameModifiers();
    var wl = c.weeklyLoad || 0;
    var loadColor = getLoadColor(wl);
    var campCost = T.getActivityCost("privateCamp");
    var isBoutique = !!(c.agent && c.agent.archetypeId === "boutique");
    var restDelta = T.getRestRecovery();

    // Cabecera de estado semanal
    html.push('<div class="card">');
    html.push('<div class="training-status-grid">' +
      '<div class="training-stat"><span class="muted">Semana</span><strong>' + tr.weekNumber + '</strong></div>' +
      '<div class="training-stat"><span class="muted">AP</span><strong>' + tr.apLeft + ' / ' + tr.apMax + '</strong></div>' +
      '<div class="training-stat"><span class="muted">Fondos</span><strong>$' + (c.funds || 0).toLocaleString("en-US") + '</strong></div>' +
      '<div class="training-stat"><span class="muted">Energía próx. partido</span><strong style="color:' + (mods.startEnergy < 90 ? loadColor : "#2ec27e") + '">' + mods.startEnergy + '%</strong></div>' +
      '</div>');

    html.push('<div class="mt-8"><div class="flex justify-between items-center" style="font-size:13px">' +
      '<strong>Carga semanal: ' + wl + ' / 100</strong>' +
      (mods.overloaded ? '<span class="pill pill-bonus">⚠️ Sobrecarga física (-3% vel/timing)</span>' : (mods.penalty > 0 ? '<span class="pill pill-warn">-' + mods.penalty + ' energía inicial</span>' : '<span class="pill" style="color:#2ec27e">Óptima</span>')) +
      '</div>' +
      '<div class="energy-bar" style="height:12px"><div class="energy-fill" style="width:' + wl + '%;background:' + loadColor + '"></div></div>' +
      (mods.scoutingBonus > 0 ? '<div class="muted mt-8" style="font-size:12px">📹 Scouting activo: <strong>+' + Math.round(mods.scoutingBonus * 100) + '%</strong> lectura rival en el próximo partido.</div>' : '') +
      '</div>');

    // Semana rápida
    html.push('<div class="mt-12"><div class="muted mb-8" style="font-size:12px"><strong>Semana rápida</strong> (gasta AP restantes sin gastar $)</div>' +
      '<div class="flex gap-8 flex-wrap">' +
      '<button class="btn btn-sm" data-quick-week="balanced" type="button"' + (tr.apLeft <= 0 ? ' disabled' : '') + '>Equilibrada</button>' +
      '<button class="btn btn-sm btn-primary" data-quick-week="development" type="button"' + (tr.apLeft <= 0 ? ' disabled' : '') + '>Desarrollo</button>' +
      '<button class="btn btn-sm btn-success" data-quick-week="rest" type="button"' + (tr.apLeft <= 0 ? ' disabled' : '') + '>Descanso</button>' +
      '</div></div>');
    html.push('</div>');

    // 10 Actividades
    html.push('<div class="card"><div class="card-title">Actividades de la semana (10)</div>');
    html.push('<div class="field"><label for="camp-group-sel">Grupo para Campamento Privado ($' + campCost.toLocaleString("en-US") + (isBoutique ? ' · -15% Boutique' : '') + ')</label>' +
      '<select id="camp-group-sel" class="select">' +
      '<option value="shooting">Tiro / Mecánica (Triple, Media, Libres)</option>' +
      '<option value="finishing">Finalización y Físico (Bandeja, Volcada, Fuerza, Salto)</option>' +
      '<option value="defense">Defensa y Lectura (Def. perím., int., Robo, Tapón, IQ)</option>' +
      '<option value="playmaking">Manejo y Creación (Manejo, Pase, Sin balón)</option>' +
      '</select></div>');

    html.push('<div class="training-grid">');
    for (var i = 0; i < T.ACTIVITIES.length; i++) {
      var act = T.ACTIVITIES[i];
      var check = T.canRunActivity(act.id);
      var cost = T.getActivityCost(act.id);
      var loadShown = act.id === "rest" ? restDelta : act.load;
      var loadTxt = (loadShown > 0 ? "+" : "") + loadShown + " carga";
      html.push('<div class="training-card' + (!check.ok ? ' disabled' : '') + '">' +
        '<div class="flex justify-between items-center gap-8">' +
        '<strong>' + act.icon + ' ' + CD.ui.escapeHtml(act.name) + '</strong>' +
        '<span class="pill">' + act.ap + ' AP' + (cost > 0 ? ' · $' + cost.toLocaleString("en-US") : '') + '</span></div>' +
        '<div class="muted" style="font-size:12px">' + CD.ui.escapeHtml(act.desc) + '</div>' +
        '<div class="flex justify-between items-center gap-8 mt-8">' +
        '<span style="font-size:11px;font-weight:700;color:' + (loadShown < 0 ? '#2ec27e' : '#f5a623') + '">' + loadTxt + '</span>' +
        '<button class="btn btn-sm ' + (check.ok ? 'btn-primary' : '') + '" data-train-act="' + act.id + '" type="button"' + (!check.ok ? ' disabled' : '') + '>' +
        (check.ok ? 'Realizar' : CD.ui.escapeHtml(check.reason)) + '</button>' +
        '</div></div>');
    }
    html.push('</div></div>');

    // Progreso XP de atributos
    var prog = T.getAttrProgressList();
    html.push('<div class="card"><div class="card-title">Progreso XP de atributos (tope 99)</div><div class="training-xp-grid">');
    for (var pIdx = 0; pIdx < prog.length; pIdx++) {
      var item = prog[pIdx];
      var pct = item.maxed ? 100 : Math.min(100, Math.round((item.xp / Math.max(1, item.cost)) * 100));
      html.push('<div class="training-xp-item">' +
        '<div class="flex justify-between" style="font-size:12px"><span>' + item.label + ' <strong>' + item.value + '</strong></span>' +
        '<span class="muted">' + (item.maxed ? 'MAX' : item.xp + '/' + item.cost + ' XP') + '</span></div>' +
        '<div class="energy-bar"><div class="energy-fill" style="width:' + pct + '%;background:' + (item.maxed ? '#f9a01b' : '#38bdf8') + '"></div></div></div>');
    }
    html.push('</div></div>');

    // Registro corto de la semana
    html.push('<div class="card"><div class="card-title">Registro de entrenamiento</div>');
    if (!tr.log.length) {
      html.push('<p class="muted">Sin actividades registradas todavía.</p>');
    } else {
      html.push('<div style="max-height:160px;overflow-y:auto;font-size:12px">');
      for (var li = 0; li < Math.min(12, tr.log.length); li++) {
        var lg = tr.log[li];
        html.push('<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06)">' +
          '<strong>[Sem. ' + lg.week + '] ' + CD.ui.escapeHtml(lg.name) + ':</strong> ' + CD.ui.escapeHtml(lg.summary) + '</div>');
      }
      html.push('</div>');
    }
    html.push('</div>');
  }

  function renderRelationsPanel(html) {
    var relKeys = ["coach", "teammates", "gm", "fans", "media", "mentor", "agent"];
    var relLabels = { coach: "Entrenador", teammates: "Compañeros", gm: "GM", fans: "Afición", media: "Medios", mentor: "Mentor", agent: "Agente" };
    var relations = (CD.career && CD.career.relations) ? CD.career.relations.getAll() : {};
    html.push('<div class="card"><div class="card-title">Relaciones (0–100)</div>' +
      '<p class="muted mb-8">Cada relación afecta aspectos de tu carrera. Valores altos desbloquean ventajas; valores bajos conllevan riesgos.</p>');
    for (var ri2 = 0; ri2 < relKeys.length; ri2++) {
      var rk2 = relKeys[ri2];
      var rv2 = relations[rk2] || 50;
      var band2 = (CD.career && CD.career.relations) ? CD.career.relations.getBand(rv2) : { color: "#f5c518", short: "Neutral", label: "Neutral / Profesional" };
      var impact = (CD.career && CD.career.relations) ? CD.career.relations.getImpactSummaryForKey(rk2, rv2) : "Sin efecto";
      html.push('<div class="relation-row">' +
        '<span class="relation-label">' + relLabels[rk2] + '</span>' +
        '<div class="relation-bar-wrap">' +
        '<div class="relation-bar">' +
        '<div class="relation-fill" style="width:' + rv2 + '%;background:' + band2.color + '"></div>' +
        '</div>' +
        '<span class="relation-band" style="background:' + band2.color + ';color:' + (band2.color === "#f5c518" ? "#0b0f17" : "#fff") + '">' + band2.short + '</span>' +
        '</div>' +
        '<span class="relation-value" style="color:' + band2.color + '">' + rv2 + '</span>' +
        '</div>' +
        '<div class="relation-impact"><strong>Efecto actual:</strong> ' + impact + '</div>');
    }
    html.push('</div>');
  }

  function renderBusinessPanel(html) {
    var c = CD.state.career;
    if (!c || !CD.career || !CD.career.sponsors) {
      html.push('<div class="card"><p class="muted">Sistema de patrocinios y agente no disponible.</p></div>');
      return;
    }
    var S = CD.career.sponsors;
    S.ensureState();
    var sp = c.sponsors;
    var ag = c.agent;
    var activeMeta = S.getAgentMeta(ag.archetypeId);
    var agentRel = (CD.career.relations && CD.career.relations.get) ? CD.career.relations.get("agent") : 60;
    var swCd = S.getSwitchCooldownLeft();
    var weeklyTotal = 0;
    for (var wi = 0; wi < sp.active.length; wi++) weeklyTotal += sp.active[wi].weeklyPay || 0;

    // Resumen superior
    html.push('<div class="card"><div class="training-status-grid">' +
      '<div class="training-stat"><span class="muted">Saldo</span><strong>$' + (c.funds || 0).toLocaleString("en-US") + '</strong></div>' +
      '<div class="training-stat"><span class="muted">Seguidores</span><strong>' + (c.followers || 0).toLocaleString("en-US") + '</strong></div>' +
      '<div class="training-stat"><span class="muted">Patrocinios</span><strong>' + sp.active.length + ' / ' + S.MAX_ACTIVE + '</strong></div>' +
      '<div class="training-stat"><span class="muted">Ingreso semanal</span><strong style="color:#2ec27e">$' + weeklyTotal.toLocaleString("en-US") + '</strong></div>' +
      '</div></div>');

    // Agente actual, cambio de perfil y acciones
    html.push('<div class="card">' +
      '<div class="flex justify-between items-center flex-wrap gap-8 mb-8">' +
      '<div class="card-title" style="margin:0">Tu agente: ' + CD.ui.escapeHtml(activeMeta.name) + '</div>' +
      '<span class="pill pill-accent">Relación Agente: ' + agentRel + '/100' + (agentRel >= 75 ? ' (-1 sem CD)' : '') + '</span></div>' +
      '<p class="muted mb-8" style="font-size:13px">' + CD.ui.escapeHtml(activeMeta.desc) + '</p>');

    // Perfiles de agente
    html.push('<div class="muted mb-8" style="font-size:12px"><strong>Perfiles de agencia</strong> ' +
      (swCd > 0 ? '(cambio disponible en ' + swCd + ' sem.)' : '(cambio disponible ahora)') + '</div>');
    html.push('<div class="biz-agent-grid mb-8">');
    for (var ai = 0; ai < S.AGENT_ARCHETYPES.length; ai++) {
      var arch = S.AGENT_ARCHETYPES[ai];
      var isCurrent = arch.id === ag.archetypeId;
      var disabled = isCurrent || swCd > 0;
      html.push('<div class="training-card' + (isCurrent ? ' biz-card-active' : '') + '">' +
        '<div><strong>' + CD.ui.escapeHtml(arch.name) + '</strong>' +
        '<div class="muted" style="font-size:12px;margin-top:4px">' + CD.ui.escapeHtml(arch.desc) + '</div></div>' +
        '<button class="btn btn-sm ' + (isCurrent ? '' : 'btn-primary') + '" data-agent-switch="' + arch.id + '" type="button"' + (disabled ? ' disabled' : '') + '>' +
        (isCurrent ? 'Activo' : (swCd > 0 ? 'Espera ' + swCd + ' sem.' : 'Contratar')) + '</button></div>');
    }
    html.push('</div>');

    // Acciones del agente
    var agentActions = [
      { id: "negotiate_sponsor", name: "Negociar ofertas", desc: "Fuerza una nueva revisión de patrocinios según tu OVR y seguidores." },
      { id: "boost_pr", name: "Campaña PR", desc: "+200–400 seguidores, +4 Medios y +4 Afición." },
      { id: "check_gm", name: "Hablar con directiva", desc: "+5 GM y enfría rumores activos (-15 intensidad)." }
    ];
    html.push('<div class="muted mb-8" style="font-size:12px"><strong>Acciones de agente</strong></div>');
    html.push('<div class="training-grid">');
    for (var actIdx = 0; actIdx < agentActions.length; actIdx++) {
      var act = agentActions[actIdx];
      var cdLeft = S.getActionCooldownLeft(act.id);
      html.push('<div class="training-card' + (cdLeft > 0 ? ' disabled' : '') + '">' +
        '<div><strong>' + CD.ui.escapeHtml(act.name) + '</strong>' +
        '<div class="muted" style="font-size:12px;margin-top:4px">' + CD.ui.escapeHtml(act.desc) + '</div></div>' +
        '<button class="btn btn-sm ' + (cdLeft > 0 ? '' : 'btn-success') + '" data-agent-act="' + act.id + '" type="button"' + (cdLeft > 0 ? ' disabled' : '') + '>' +
        (cdLeft > 0 ? 'Enfriamiento (' + cdLeft + ' sem.)' : 'Ejecutar') + '</button></div>');
    }
    html.push('</div></div>');

    // Patrocinios activos
    html.push('<div class="card"><div class="card-title">Patrocinios activos (' + sp.active.length + ' / ' + S.MAX_ACTIVE + ')</div>');
    if (!sp.active.length) {
      html.push('<p class="muted">No tienes patrocinios activos todavía. Revisa las ofertas disponibles abajo.</p>');
    } else {
      html.push('<div class="training-grid">');
      for (var si = 0; si < sp.active.length; si++) {
        var deal = sp.active[si];
        html.push('<div class="training-card">' +
          '<div class="flex justify-between items-center gap-8"><strong>' + CD.ui.escapeHtml(deal.name) + '</strong>' +
          '<span class="pill pill-accent">' + CD.ui.escapeHtml(deal.tier) + '</span></div>' +
          '<div style="font-size:13px"><strong>$' + (deal.weeklyPay || 0).toLocaleString("en-US") + '/sem</strong> · ' +
          '<span class="muted">' + deal.weeksLeft + ' sem. restantes</span></div>' +
          '<div class="flex justify-between items-center gap-8 mt-8">' +
          '<span class="muted" style="font-size:11px">Cobrado: $' + (deal.totalEarned || 0).toLocaleString("en-US") + '</span>' +
          '<button class="btn btn-sm btn-danger" data-sp-cancel="' + CD.ui.escapeHtml(deal.id) + '" type="button">Cancelar</button>' +
          '</div></div>');
      }
      html.push('</div>');
    }
    html.push('</div>');

    // Ofertas disponibles
    html.push('<div class="card"><div class="card-title">Ofertas disponibles (' + sp.offers.length + ')</div>');
    if (!sp.offers.length) {
      html.push('<p class="muted">Sin ofertas ahora. Simula semanas o usa "Negociar ofertas" con tu agente.</p>');
    } else {
      var fullSlots = sp.active.length >= S.MAX_ACTIVE;
      html.push('<div class="training-grid">');
      for (var oi = 0; oi < sp.offers.length; oi++) {
        var off = sp.offers[oi];
        html.push('<div class="training-card">' +
          '<div class="flex justify-between items-center gap-8"><strong>' + CD.ui.escapeHtml(off.name) + '</strong>' +
          '<span class="pill">' + CD.ui.escapeHtml(off.tier) + '</span></div>' +
          '<div style="font-size:13px"><strong>$' + (off.weeklyPay || 0).toLocaleString("en-US") + '/sem</strong> · ' +
          off.durationWeeks + ' sem.<br><span class="muted">Bono al firmar: +$' + (off.signingBonus || 0).toLocaleString("en-US") + '</span></div>' +
          '<div class="flex gap-8 flex-wrap mt-8">' +
          '<button class="btn btn-sm btn-primary" data-sp-accept="' + CD.ui.escapeHtml(off.id) + '" type="button"' + (fullSlots ? ' disabled' : '') + '>' +
          (fullSlots ? 'Límite 3/3' : 'Aceptar') + '</button>' +
          '<button class="btn btn-sm" data-sp-decline="' + CD.ui.escapeHtml(off.id) + '" type="button">Rechazar</button>' +
          '</div></div>');
      }
      html.push('</div>');
    }
    html.push('</div>');

    // Historial
    if (sp.history.length) {
      html.push('<div class="card"><div class="card-title">Historial de contratos</div><div style="font-size:12px">');
      for (var hi = 0; hi < Math.min(8, sp.history.length); hi++) {
        var h = sp.history[hi];
        html.push('<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06)">' +
          '<strong>' + CD.ui.escapeHtml(h.name) + '</strong> (' + CD.ui.escapeHtml(h.tier) + ') — ' +
          CD.ui.escapeHtml(h.reason) + ' · Sem. ' + h.endedWeek + ' · Total: $' + (h.earned || 0).toLocaleString("en-US") + '</div>');
      }
      html.push('</div></div>');
    }
    // Pack 3: Inversiones de veterano (salidas para career.funds altos)
    var canCamp = (c.funds || 0) >= 12000;
    var canFound = (c.funds || 0) >= 18000;
    html.push('<div class="card"><div class="card-title">Inversiones de veterano</div><div class="training-grid">' +
      '<div class="training-card' + (!canCamp ? ' disabled' : '') + '"><div><strong>Campamento de Verano Élite ($12,000)</strong><div class="muted" style="font-size:12px">+1 en Triple e IQ (&lt;96) y +80 XP insignia.</div></div>' +
      '<button class="btn btn-sm ' + (canCamp ? 'btn-primary' : '') + '" data-vet-inv="summer_camp" type="button"' + (!canCamp ? ' disabled' : '') + '>' + (canCamp ? 'Invertir' : 'Requiere $12,000') + '</button></div>' +
      '<div class="training-card' + (!canFound ? ' disabled' : '') + '"><div><strong>Fundación Comunitaria ($18,000)</strong><div class="muted" style="font-size:12px">+10 Afición, +8 Medios y +15,000 seguidores.</div></div>' +
      '<button class="btn btn-sm ' + (canFound ? 'btn-success' : '') + '" data-vet-inv="foundation" type="button"' + (!canFound ? ' disabled' : '') + '>' + (canFound ? 'Invertir' : 'Requiere $18,000') + '</button></div>' +
      '</div></div>');
  }

  function getHeatColor(heat) {
    if (heat >= 80) return "#e5484d";
    if (heat >= 60) return "#f97316";
    if (heat >= 31) return "#f5c518";
    return "#2ec27e";
  }

  function renderRumorsPanel(html) {
    var c = CD.state.career;
    if (!c || !CD.career || !CD.career.rumors) {
      html.push('<div class="card"><p class="muted">Sistema de rumores no disponible.</p></div>');
      return;
    }
    CD.career.rumors.ensureState();
    var rmState = c.rumors;
    var mediaVal = (CD.career.relations && CD.career.relations.get) ? CD.career.relations.get("media") : 50;
    var heatModTxt = mediaVal >= 75 ? "×0.80 (prensa favorable)" : (mediaVal <= 24 ? "×1.25 (prensa hostil)" : "×1.00 (neutral)");
    var wk = c.week || 1;

    html.push('<div class="card"><div class="training-status-grid">' +
      '<div class="training-stat"><span class="muted">Rumores activos</span><strong>' + rmState.active.length + ' / 4</strong></div>' +
      '<div class="training-stat"><span class="muted">Resueltos</span><strong>' + rmState.resolved.length + '</strong></div>' +
      '<div class="training-stat"><span class="muted">Medios</span><strong>' + mediaVal + '/100</strong></div>' +
      '<div class="training-stat"><span class="muted">Factor calor</span><strong style="font-size:13px">' + heatModTxt + '</strong></div>' +
      '</div>' +
      (wk >= 14 ? '<div class="muted mt-8" style="font-size:12px">⚠️ Zona cercana al <strong>Trade Deadline</strong> (Sem. ' + wk + '): mayor presión de rumores de traspaso.</div>' : '<div class="muted mt-8" style="font-size:12px">Los rumores surgen según tus relaciones (Coach, GM, Compañeros, Medios) y la semana del calendario.</div>') +
      '</div>');

    html.push('<div class="card"><div class="card-title">Rumores en circulación</div>');
    if (!rmState.active.length) {
      html.push('<p class="muted">Todo tranquilo en el vestuario y la prensa esta semana.</p>');
    } else {
      html.push('<div class="rumors-list">');
      for (var i = 0; i < rmState.active.length; i++) {
        var r = rmState.active[i];
        var hCol = getHeatColor(r.heat);
        html.push('<div class="training-card">' +
          '<div class="flex justify-between items-center flex-wrap gap-8">' +
          '<strong>' + CD.ui.escapeHtml(r.title) + '</strong>' +
          '<div class="flex gap-8 items-center"><span class="pill">' + CD.ui.escapeHtml(r.type) + '</span>' +
          '<span class="muted" style="font-size:11px">Sem. ' + r.week + '</span></div></div>' +
          '<p style="font-size:13px;margin:4px 0">' + CD.ui.escapeHtml(r.text) + '</p>' +
          '<div><div class="flex justify-between" style="font-size:12px"><span>Intensidad</span><strong style="color:' + hCol + '">' + r.heat + ' / 100</strong></div>' +
          '<div class="energy-bar"><div class="energy-fill" style="width:' + r.heat + '%;background:' + hCol + '"></div></div></div>' +
          '<div class="flex gap-8 flex-wrap mt-8">' +
          '<button class="btn btn-sm btn-primary" data-rumor-id="' + CD.ui.escapeHtml(r.id) + '" data-rumor-act="deny" type="button">Desmentir (-30)</button>' +
          '<button class="btn btn-sm" data-rumor-id="' + CD.ui.escapeHtml(r.id) + '" data-rumor-act="silence" type="button">Silencio (-15)</button>' +
          '<button class="btn btn-sm btn-danger" data-rumor-id="' + CD.ui.escapeHtml(r.id) + '" data-rumor-act="fuel" type="button">Alimentar (+15 / seg.)</button>' +
          '</div></div>');
      }
      html.push('</div>');
    }
    html.push('</div>');

    if (rmState.resolved.length) {
      html.push('<div class="card"><div class="card-title">Rumores resueltos</div><div style="font-size:12px">');
      for (var ri = 0; ri < Math.min(10, rmState.resolved.length); ri++) {
        var rr = rmState.resolved[ri];
        html.push('<div style="padding:5px 0;border-bottom:1px solid rgba(255,255,255,0.06)">' +
          '<strong>' + CD.ui.escapeHtml(rr.title) + '</strong> (' + CD.ui.escapeHtml(rr.type) + ') — ' +
          CD.ui.escapeHtml(rr.result) + ' · Sem. ' + rr.week + '</div>');
      }
      html.push('</div></div>');
    }
  }

  function refreshHubPanels(root) {
    var c = CD.state.career;
    if (c) {
      var fEl = root.querySelector("#hub-res-funds");
      if (fEl) fEl.textContent = "$" + (typeof c.funds === "number" ? c.funds.toLocaleString("en-US") : "0");
      var folEl = root.querySelector("#hub-res-followers");
      if (folEl) folEl.textContent = (typeof c.followers === "number" ? c.followers.toLocaleString("en-US") : "0");
      var relPrev = root.querySelector("#hub-res-rel-preview");
      if (relPrev && CD.career && CD.career.relations) {
        var relations = CD.career.relations.getAll();
        var prevKeys = [["coach", "Entrenador"], ["teammates", "Compañeros"], ["gm", "GM"]];
        var ph = [];
        for (var i = 0; i < prevKeys.length; i++) {
          var rk = prevKeys[i][0];
          var rv = relations[rk] || 50;
          var band = CD.career.relations.getBand(rv);
          ph.push('<div class="relation-row" style="padding:6px 0;">' +
            '<span class="relation-label" style="font-size:13px">' + prevKeys[i][1] + '</span>' +
            '<div class="relation-bar-wrap"><div class="relation-bar"><div class="relation-fill" style="width:' + rv + '%;background:' + band.color + '"></div></div></div>' +
            '<span class="relation-value" style="color:' + band.color + '">' + rv + '</span>' +
            '</div>');
        }
        relPrev.innerHTML = ph.join("");
      }
    }
    var offBox = root.querySelector("#office-panel-container");
    if (offBox) {
      var oh = [];
      renderOfficePanel(oh);
      offBox.innerHTML = oh.join("");
    }
    var relBox = root.querySelector("#relations-panel-container");
    if (relBox) {
      var rh = [];
      renderRelationsPanel(rh);
      relBox.innerHTML = rh.join("");
    }
    var box = root.querySelector("#training-panel-container");
    if (box) {
      var th = [];
      renderTrainingPanel(th);
      box.innerHTML = th.join("");
    }
    var bizBox = root.querySelector("#business-panel-container");
    if (bizBox) {
      var bh = [];
      renderBusinessPanel(bh);
      bizBox.innerHTML = bh.join("");
    }
    var rmBox = root.querySelector("#rumors-panel-container");
    if (rmBox) {
      var mh = [];
      renderRumorsPanel(mh);
      rmBox.innerHTML = mh.join("");
    }
    var jc = root.querySelector("#journal-entries-container");
    if (jc) {
      var activeFilterBtn = root.querySelector("[data-journal-filter].active");
      var curFilter = activeFilterBtn ? activeFilterBtn.getAttribute("data-journal-filter") : "Todas";
      var jh = [];
      renderJournalEntries(jh, curFilter || "Todas");
      jc.innerHTML = jh.join("");
    }
    if (CD.career && CD.career.journal) {
      var counts = CD.career.journal.getCounts();
      var vals = root.querySelectorAll(".journal-count-value");
      if (vals.length >= 2) {
        vals[0].textContent = counts.total + " / 200";
        vals[1].textContent = counts.pinned + " / 100";
      }
    }
  }

  function showTutorialModal() {
    if (typeof document === "undefined" || !document.body) return;
    var old = document.getElementById("tutorial-overlay");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var returnEl = document.activeElement;
    var cards = [
      { title: "1. Bienvenido y controles", text: "En PC usa ratón y la tecla Espacio para soltar tiros; en móvil toca directamente los botones (≥44 px). Todo funciona sin conexión." },
      { title: "2. Barra de timing y tiros libres", text: "Detén el cursor dentro de la zona verde. Ajusta velocidad o asistencia (timingAssist) y calibra tu tiro en el Timing Lab." },
      { title: "3. Playbook, reloj y Teammate Grade", text: "Elige jugadas, vigila 24s/14s y fatiga. Tu Nota de Compañero (F → A+) multiplica tu XP y cambia las relaciones con coach y vestuario." },
      { title: "4. Carrera semanal (5 AP)", text: "Invierte AP en entrenamiento, descanso, video o prensa. Gestiona relaciones, patrocinios, agente, rumores, eventos y Diario." },
      { title: "5. Modos extra y respaldos", text: "Prueba Momentos clave, Blacktop 3v3, Concurso de Triples, Timing Lab, Sala de Trofeos (30 logros) y respaldos automáticos JSON." }
    ];
    var idx = 0;
    var ov = document.createElement("div");
    ov.id = "tutorial-overlay";
    ov.className = "tutorial-overlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Tutorial inicial");
    document.body.appendChild(ov);

    function finish() {
      window.removeEventListener("keydown", keyFn);
      if (CD.state.settings) {
        CD.state.settings.tutorialSeen = true;
        CD.state.settings.onboardingDone = true;
      }
      if (CD.state.activeSlot) { try { CD.save.write(CD.state.activeSlot); } catch (e) {} }
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      if (returnEl && typeof returnEl.focus === "function") { try { returnEl.focus(); } catch (e) {} }
      if (CD.audio && CD.audio.play) CD.audio.play("click");
    }

    function keyFn(ev) {
      if (ev.key === "Escape") { ev.preventDefault(); finish(); }
    }
    window.addEventListener("keydown", keyFn);

    function renderStep() {
      var cur = cards[idx];
      ov.innerHTML = '<div class="tutorial-card">' +
        '<div class="flex justify-between items-center gap-8 mb-8">' +
        '<h3 class="page-title" style="font-size:18px;margin:0">Guía rápida (' + (idx + 1) + '/' + cards.length + ')</h3>' +
        '<button id="tut-skip" class="btn btn-sm" type="button">Saltar tutorial</button></div>' +
        '<div class="onb-dots mb-8">' + cards.map(function (_, i) { return '<span class="onb-dot' + (i === idx ? ' active' : '') + '"></span>'; }).join("") + '</div>' +
        '<div class="tutorial-item" style="font-size:14px"><strong>' + cur.title + '</strong><p class="muted mt-8" style="margin-bottom:0">' + cur.text + '</p></div>' +
        '<div class="flex gap-8 justify-between mt-12">' +
        '<button id="tut-prev" class="btn" type="button"' + (idx === 0 ? ' disabled' : '') + '>Anterior</button>' +
        '<button id="tut-next" class="btn btn-primary" type="button">' + (idx === cards.length - 1 ? '¡A jugar!' : 'Siguiente') + '</button></div></div>';
      ov.querySelector("#tut-skip").addEventListener("click", finish);
      ov.querySelector("#tut-prev").addEventListener("click", function () { if (idx > 0) { idx--; renderStep(); } });
      ov.querySelector("#tut-next").addEventListener("click", function () { if (idx < cards.length - 1) { idx++; renderStep(); } else finish(); });
      ov.querySelector("#tut-next").focus();
    }
    renderStep();
  }

  var officeSubTab = "dt";

  function renderOfficePanel(html) {
    var c = CD.state.career;
    var O = CD.career && CD.career.coachOffice;
    var M = CD.market && CD.market.organic;
    if (!c || !O) {
      html.push('<div class="card"><p class="muted">Oficina (DT &amp; Directiva) no disponible.</p></div>');
      return;
    }
    O.ensureState();
    var prof = O.getCoachProfile(c.teamId);
    var pers = O.getPersonality(c.teamId);
    var dir = O.getClubDirection(c.teamId);
    var os = c.officeState;
    if (!c.coachDirectives.length) O.generateWeeklyDirectives(c.week || 1, CD.state.season, {});
    var openGrvs = O.getOpenGrievanceCases();
    var esc = CD.ui.escapeHtml;

    html.push('<div class="office-subtabs" role="tablist" aria-label="Oficina">');
    [["dt", "DT"], ["directiva", "Directiva" + (openGrvs.length ? " (!)" : "")], ["mercado", "Mercado"]].forEach(function (t) {
      html.push('<button class="hub-tab office-btn' + (officeSubTab === t[0] ? ' active' : '') + '" data-office-tab="' + t[0] + '" type="button">' + t[1] + '</button>');
    });
    html.push('</div>');

    if (officeSubTab === "dt") {
      html.push('<div class="card"><div class="flex justify-between items-center flex-wrap gap-8">' +
        '<div><div class="card-title" style="margin:0">' + esc(prof.name) + ' · ' + esc(pers.label) + '</div>' +
        '<div class="muted" style="font-size:12px">' + esc(pers.desc) + '</div></div>' +
        '<span class="pill">Strikes: ' + (c.disciplineStrikes || 0) + '</span></div>' +
        '<div class="training-status-grid mt-8">' +
        '<div class="training-stat"><span class="muted">Paciencia</span><strong>' + prof.patience + '/100</strong></div>' +
        '<div class="training-stat"><span class="muted">Estabilidad</span><strong>' + prof.jobSecurity + '/100</strong></div>' +
        '<div class="training-stat"><span class="muted">Confianza DT</span><strong>' + (CD.career.relations ? CD.career.relations.get("coach") : 50) + '/100</strong></div>' +
        '<div class="training-stat"><span class="muted">Min. ajuste</span><strong>' + ((O.getMatchModifiers().minDelta >= 0 ? "+" : "") + O.getMatchModifiers().minDelta) + '</strong></div>' +
        '</div>' +
        (os.suspendedGames > 0 ? '<div class="mt-8"><button class="btn btn-danger office-btn" data-office-serve-susp="1" type="button">Cumplir suspensión (' + os.suspendedGames + ')</button></div>' : '') +
        '</div>');

      var dirs = O.getActiveDirectives();
      html.push('<div class="card"><div class="card-title">Bandeja del DT (Directivas semanales)</div>');
      if (!dirs.length) {
        html.push('<p class="muted">Sin directivas activas esta semana.</p>');
      } else {
        for (var di = 0; di < dirs.length; di++) {
          var d = dirs[di];
          html.push('<div class="office-card">' +
            '<div class="flex justify-between items-center flex-wrap gap-8">' +
            '<strong>' + esc(d.title) + '</strong>' +
            '<span class="pill">' + (d.status === "pending" ? "Pendiente" : (d.status === "accepted" ? "Aceptada" : (d.status === "negotiated" ? "Negociada" : d.status))) + '</span></div>' +
            '<div class="muted" style="font-size:12px">' + esc(d.reason) + '</div>' +
            (d.outcome ? '<div style="font-size:12px;color:#fbbf24">' + esc(d.outcome) + '</div>' : '') +
            (d.status === "pending"
              ? '<div class="office-actions">' +
                '<button class="btn btn-primary office-btn" data-dir-id="' + esc(d.id) + '" data-dir-act="accept" type="button">Aceptar</button>' +
                '<button class="btn office-btn" data-dir-id="' + esc(d.id) + '" data-dir-act="negotiate" type="button"' + (d.negotiateTried ? ' disabled' : '') + '>Negociar</button>' +
                '<button class="btn btn-danger office-btn" data-dir-id="' + esc(d.id) + '" data-dir-act="reject" type="button">Rechazar</button>' +
                '</div>'
              : '') +
            '</div>');
        }
      }
      html.push('</div>');

      html.push('<div class="card"><div class="card-title">Peticiones al DT</div><div class="office-actions">' +
        '<button class="btn office-btn" data-pet-target="coach" data-office-pet="more_minutes" type="button">Más minutos</button>' +
        '<button class="btn office-btn" data-pet-target="coach" data-office-pet="role_bump" type="button">Subir rol</button>' +
        '<button class="btn office-btn" data-pet-target="coach" data-office-pet="rest" type="button">Pedir descanso</button>' +
        '<button class="btn office-btn" data-pet-target="coach" data-office-pet="gameplan_tweak" type="button">Ajustar táctica</button>' +
        '</div></div>');

      var activePr = (c.promises || []).filter(function (p) { return p.status === "active"; });
      if (activePr.length) {
        html.push('<div class="card"><div class="card-title">Promesas activas</div>');
        for (var pi = 0; pi < activePr.length; pi++) {
          var pr = activePr[pi];
          html.push('<div class="office-hist-row"><strong>' + esc(pr.title) + '</strong> · ' + pr.gamesPlayed + '/' + pr.gamesTotal + ' partidos (Meta ≥' + pr.targetVal + ')</div>');
        }
        html.push('</div>');
      }
    } else if (officeSubTab === "directiva") {
      html.push('<div class="card"><div class="card-title">Dirección del club (' + esc(c.teamId) + ')</div>' +
        '<div class="training-status-grid">' +
        '<div class="training-stat"><span class="muted">Rumbo</span><strong>' + esc(dir.mode) + '</strong></div>' +
        '<div class="training-stat"><span class="muted">Estado cap</span><strong style="font-size:13px">' + esc(dir.capTier) + '</strong></div>' +
        '<div class="training-stat"><span class="muted">Nómina</span><strong>$' + (dir.payroll !== undefined ? dir.payroll.toFixed(1) : "—") + 'M</strong></div>' +
        '<div class="training-stat"><span class="muted">Estrellas ≥88</span><strong>' + (dir.stars !== undefined ? dir.stars : 0) + '</strong></div>' +
        '</div></div>');

      html.push('<div class="card"><div class="card-title">Peticiones a la Directiva (GM)</div>' +
        '<div class="flex gap-8 items-center flex-wrap mb-8"><label for="office-scout-need" class="muted" style="font-size:12px">Posición refuerzo:</label>' +
        '<select id="office-scout-need" class="select" style="width:auto;min-height:44px"><option value="any">Cualquiera</option><option value="PG">PG</option><option value="SG">SG</option><option value="SF">SF</option><option value="PF">PF</option><option value="C">C</option></select></div>' +
        '<div class="office-actions">' +
        '<button class="btn office-btn" data-pet-target="gm" data-office-pet="club_direction" type="button">Rumbo del club</button>' +
        '<button class="btn office-btn" data-pet-target="gm" data-office-pet="reinforcement" type="button">Pedir refuerzo</button>' +
        '<button class="btn office-btn" data-pet-target="gm" data-office-pet="mediation" type="button">Mediación</button>' +
        '<button class="btn btn-danger office-btn" data-pet-target="gm" data-office-pet="trade_request" type="button">Pedir traspaso</button>' +
        '</div></div>');

      html.push('<div class="card"><div class="card-title">Reclamo Formal de Derechos (Grievance)</div>');
      if (!openGrvs.length) {
        html.push('<p class="muted" style="font-size:12px">Solo se habilita ante una causal verificable (promesa incumplida, sanción injusta, exposición médica o trato hostil) dentro de 30 días.</p>' +
          '<button class="btn office-btn" type="button" disabled>Reclamo Formal (sin causal activa)</button>');
      } else {
        var dayNow = (CD.state.season && CD.state.season.dayIndex) || 0;
        for (var gi = 0; gi < openGrvs.length; gi++) {
          var gc = openGrvs[gi];
          var daysLeft = Math.max(0, gc.expiresDay - dayNow);
          var needsTalk = !gc.talkedToCoach && gc.cause !== "medical_exposure";
          html.push('<div class="office-card">' +
            '<div class="flex justify-between items-center flex-wrap gap-8"><strong>' + esc(gc.title) + '</strong><span class="pill pill-accent">' + daysLeft + 'd restantes</span></div>' +
            '<div class="muted" style="font-size:12px">' + esc(gc.detail) + '</div>' +
            '<div class="office-actions">' +
            (needsTalk ? '<button class="btn office-btn" data-office-talk-coach="1" type="button">Hablar con el DT primero</button>' : '') +
            '<button class="btn btn-danger office-btn" data-grv-file="' + esc(gc.id) + '" type="button"' + (needsTalk ? ' disabled' : '') + '>Presentar Reclamo Formal</button>' +
            '</div></div>');
        }
      }
      html.push('</div>');
    } else {
      html.push('<div class="card"><div class="card-title">Mercado Orgánico (3 puertas · sin superequipos forzados)</div>' +
        '<p class="muted" style="font-size:12px">Un traspaso solo ocurre si coinciden: (1) encaje y espacio bajo 2.º apron del comprador, (2) disposición del club vendedor, y (3) disposición del jugador / cláusula no-trade.</p></div>');
      if (os.activeScouts && os.activeScouts.length) {
        html.push('<div class="card"><div class="card-title">Búsquedas reales de la Directiva</div>');
        for (var si = 0; si < os.activeScouts.length; si++) {
          var sc = os.activeScouts[si];
          html.push('<div class="office-hist-row"><strong>' + esc(sc.name) + '</strong> (' + esc(sc.teamId) + ' · ' + sc.pos + ' · OVR ' + sc.ovr + ')</div>');
        }
        html.push('</div>');
      }
      html.push('<div class="card"><div class="card-title">Registro de decisiones de mercado</div>');
      if (!os.marketLog.length) html.push('<p class="muted" style="font-size:12px">Aún no hay movimientos o bloqueos registrados esta temporada.</p>');
      else {
        for (var li = 0; li < os.marketLog.length; li++) {
          html.push('<div class="office-hist-row">' + esc(os.marketLog[li]) + '</div>');
        }
      }
      html.push('</div>');

      if (M) {
        var allP = CD.getAllPlayers();
        var stMap = (CD.state.season && CD.state.season.standings) || {};
        var tops = allP.filter(function (p) { return p.teamId && p.teamId !== "FA" && (p.ovr || 0) >= 84; })
          .sort(function (a, b) { return (b.ovr || 0) - (a.ovr || 0); }).slice(0, 8);
        html.push('<div class="card table-wrap"><div class="card-title">Estado de estrellas en el mercado</div>' +
          '<table><thead><tr><th>Jugador</th><th>Eq.</th><th class="num">OVR</th><th>Estado</th></tr></thead><tbody>');
        for (var ti = 0; ti < tops.length; ti++) {
          var tp = tops[ti];
          var tc = M.teamContext(tp.teamId, allP, stMap);
          var tml = M.marketLabel(tp, tc);
          html.push('<tr><td>' + esc(tp.name) + (tml.noTrade ? ' <span class="pill">NTC</span>' : '') + '</td>' +
            '<td>' + esc(tp.teamId) + '</td><td class="num">' + tp.ovr + '</td>' +
            '<td><span class="pill office-tag-' + tml.id + '">' + esc(tml.label) + '</span></td></tr>');
        }
        html.push('</tbody></table></div>');
      }
    }

    if (os.history.length) {
      html.push('<div class="card"><div class="card-title">Historial reciente de Oficina</div>');
      for (var hi = 0; hi < Math.min(6, os.history.length); hi++) {
        html.push('<div class="office-hist-row">S' + os.history[hi].week + ': ' + esc(os.history[hi].text) + '</div>');
      }
      html.push('</div>');
    }
  }

  window.CD.ui.showTutorialModal = showTutorialModal;
  window.CD.ui.renderOfficePanel = renderOfficePanel;
  window.CD.ui.switchHubTab = switchHubTab;
  window.CD.ui.renderRelationsPanel = renderRelationsPanel;
  window.CD.ui.renderTrainingPanel = renderTrainingPanel;
  window.CD.ui.renderBusinessPanel = renderBusinessPanel;
  window.CD.ui.renderRumorsPanel = renderRumorsPanel;
  window.CD.ui.refreshHubPanels = refreshHubPanels;
  window.CD.ui.switchJournalFilter = switchJournalFilter;
  window.CD.ui.renderJournalEntries = renderJournalEntries;
  window.CD.ui.handleJournalPin = handleJournalPin;
  window.CD.ui.handleJournalNoteSave = handleJournalNoteSave;
};
