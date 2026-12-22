window.CD = window.CD || {};
CD.ui = CD.ui || {};

// Pack Editor Ampliado (PE.3):
// - Editor de 6 sub-pestañas (Perfil & Físico, Arquetipo, Atributos, Insignias, Tendencias & Firmas, Takeover & Presets)
// - Conmutador Básico (23) / Avanzado (32), buscador, botones -5/-1/+1/+5 >= 44x44 px
// - Cabecera fija Antes vs Después, Deshacer, Modo Sandbox / Comisionado
// - Hasta 10 builds guardadas en court_destiny_profile_meta + Copiar/Pegar código de build (JSON <= 16 KB)
CD.ui.buildEditor = (function () {
  var PROFILE_META_KEY = "court_destiny_profile_meta";
  var MAX_SAVED_BUILDS = 10;
  var MAX_BUILD_CODE_BYTES = 16 * 1024;

  function esc(s) {
    return (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml(s) : String(s || "");
  }

  function sanitizeLabel(s, maxLen) {
    return String(s || "").replace(/\s+/g, " ").trim().slice(0, maxLen || 28);
  }

  function readProfileMeta() {
    try {
      var raw = localStorage.getItem(PROFILE_META_KEY);
      if (!raw) return { savedBuilds: [] };
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return { savedBuilds: [] };
      return { savedBuilds: Array.isArray(parsed.savedBuilds) ? parsed.savedBuilds.slice(0, MAX_SAVED_BUILDS) : [] };
    } catch (e) {
      return { savedBuilds: [] };
    }
  }

  function writeProfileMeta(meta) {
    try {
      localStorage.setItem(PROFILE_META_KEY, JSON.stringify({
        savedBuilds: Array.isArray(meta.savedBuilds) ? meta.savedBuilds.slice(0, MAX_SAVED_BUILDS) : []
      }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function saveBuildPreset(name, buildObj) {
    var meta = readProfileMeta();
    var cleanName = sanitizeLabel(name || "Mi Build", 24);
    var entry = {
      id: "b_" + Date.now() + "_" + Math.floor(Math.random() * 999),
      name: cleanName,
      savedAt: new Date().toISOString(),
      build: JSON.parse(JSON.stringify(buildObj))
    };
    meta.savedBuilds.unshift(entry);
    if (meta.savedBuilds.length > MAX_SAVED_BUILDS) {
      meta.savedBuilds = meta.savedBuilds.slice(0, MAX_SAVED_BUILDS);
    }
    writeProfileMeta(meta);
    return { ok: true, count: meta.savedBuilds.length, entry: entry };
  }

  function deleteBuildPreset(id) {
    var meta = readProfileMeta();
    meta.savedBuilds = meta.savedBuilds.filter(function (b) { return b.id !== id; });
    writeProfileMeta(meta);
    return meta.savedBuilds;
  }

  function listBuildPresets() {
    return readProfileMeta().savedBuilds;
  }

  function exportBuildCode(draft) {
    var payload = {
      type: "court_destiny_build",
      version: 1,
      name: sanitizeLabel(draft.name || "Build", 28),
      pos: draft.pos || "SG",
      bio: draft.bio || {},
      archetype: draft.archetype || {},
      attr: draft.attr || {},
      badges: Array.isArray(draft.badges) ? draft.badges : [],
      tendencies: draft.tendencies || {},
      signatures: draft.signatures || {},
      takeoverArchetype: draft.takeoverArchetype || "sharpshooter"
    };
    return JSON.stringify(payload);
  }

  function validateBuildCode(jsonText) {
    if (typeof jsonText !== "string" || !jsonText.trim()) return { ok: false, error: "Código de build vacío." };
    if (jsonText.length * 2 > MAX_BUILD_CODE_BYTES) return { ok: false, error: "El código supera el límite de 16 KB." };
    var parsed;
    try { parsed = JSON.parse(jsonText); }
    catch (e) { return { ok: false, error: "JSON de build inválido: " + e.message }; }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || parsed.type !== "court_destiny_build") {
      return { ok: false, error: "Tipo de código de build inválido." };
    }
    var validAttr = {};
    if (!parsed.attr || typeof parsed.attr !== "object") return { ok: false, error: "Falta objeto attr en el build." };
    for (var k in parsed.attr) {
      if (!Object.prototype.hasOwnProperty.call(parsed.attr, k)) continue;
      var v = Number(parsed.attr[k]);
      if (!Number.isInteger(v) || v < 25 || v > 99) {
        return { ok: false, error: "Atributo '" + k + "' fuera de rango [25, 99]." };
      }
      validAttr[k] = v;
    }
    var cleanBadges = [];
    var seenB = {};
    if (Array.isArray(parsed.badges)) {
      var catalogIds = (CD.data && CD.data.rules && Array.isArray(CD.data.rules.badges))
        ? CD.data.rules.badges.map(function (b) { return b.id; }) : null;
      for (var i = 0; i < parsed.badges.length; i++) {
        var b = parsed.badges[i];
        if (!b || !b.id || seenB[b.id]) continue;
        if (catalogIds && catalogIds.indexOf(b.id) < 0) continue;
        var tier = Math.max(1, Math.min(4, Math.floor(Number(b.tier) || 1)));
        seenB[b.id] = true;
        cleanBadges.push({ id: b.id, tier: tier });
      }
    }
    return {
      ok: true,
      build: {
        name: sanitizeLabel(parsed.name || "Build Importado", 28),
        pos: ["PG", "SG", "SF", "PF", "C"].indexOf(parsed.pos) >= 0 ? parsed.pos : "SG",
        bio: (parsed.bio && typeof parsed.bio === "object") ? parsed.bio : {},
        archetype: (parsed.archetype && typeof parsed.archetype === "object") ? parsed.archetype : {},
        attr: validAttr,
        badges: cleanBadges,
        tendencies: (CD.data.rules && CD.data.rules.normalizeSimTendencies) ? CD.data.rules.normalizeSimTendencies(parsed.tendencies) : {},
        signatures: (parsed.signatures && typeof parsed.signatures === "object") ? parsed.signatures : {},
        takeoverArchetype: parsed.takeoverArchetype || "sharpshooter"
      }
    };
  }

  function mountEditorModal(playerId, opts) {
    if (typeof document === "undefined" || !document.createElement) return false;
    var EC = CD.data && CD.data.editorCatalog;
    var SIG = CD.data && CD.data.signatures;
    var ARCHES = (CD.data && CD.data.archetypes) || [];
    var BADGES = (CD.data && CD.data.rules && CD.data.rules.badges) || [];
    var TAKEOVERS = (CD.data && CD.data.rules && CD.data.rules.takeoverArchetypes) || [];
    if (!EC) return false;

    var all = (CD.getAllPlayers && CD.getAllPlayers()) || [];
    var orig = null;
    for (var i = 0; i < all.length; i++) if (all[i].id === playerId) { orig = all[i]; break; }
    if (!orig) return false;

    var isMyPlayer = !!(CD.state.career && CD.state.career.playerId === orig.id);
    var sandboxEnabled = !isMyPlayer;
    var onSaved = (opts && opts.onSaved) || function () {};
    var origOvr = CD.engine.ratings.calcOvr(orig);
    var origSnap = JSON.parse(JSON.stringify(orig));

    var draft = {
      id: orig.id,
      name: orig.name,
      pos: orig.pos || "SG",
      bio: Object.assign({
        secondaryPosition: "none",
        heightCm: orig.heightCm || 198,
        wingspanCm: (orig.heightCm || 198) + 5,
        weightKg: orig.weightKg || EC.neutralWeightForHeight(orig.heightCm || 198),
        bodyType: "Atlético",
        hand: "Diestro",
        playStyleLabel: ""
      }, orig.bio || {}),
      archetype: Object.assign({
        primaryId: "all_around_pg",
        secondaryId: "",
        name: orig.archetype || "Base Híbrido / Estrella Total"
      }, (orig.archetype && typeof orig.archetype === "object") ? orig.archetype : {}),
      attr: EC.ensureAll32Attrs(orig.attr, true),
      badges: Array.isArray(orig.badges) ? JSON.parse(JSON.stringify(orig.badges)) : [],
      tendencies: (CD.data.rules && CD.data.rules.normalizeSimTendencies) ? CD.data.rules.normalizeSimTendencies(orig.tendencies) : { drive: 25, three: 25, mid: 20, post: 10, pass: 20, foul: 30, gamble: 30 },
      signatures: Object.assign({ shotBase: 1, dunkPackage: 1, dribbleStyle: "fundamental", celebration: "ice" }, orig.signatures || {}),
      takeoverArchetype: orig.takeoverArchetype || (CD.state.career && CD.state.career.takeoverArchetype) || "sharpshooter"
    };

    var undoStack = [];
    var tab = "bio"; // bio | arch | attrs | badges | style | presets
    var attrMode = "basic"; // basic | adv
    var attrSearch = "";
    var badgeFilter = "all";

    function pushUndo() {
      undoStack.push(JSON.stringify(draft));
      if (undoStack.length > 20) undoStack.shift();
    }

    function getDraftOvr() {
      return CD.engine.ratings.calcOvr({ pos: draft.pos, attr: draft.attr, badges: draft.badges });
    }

    function getBadgeTier(id) {
      for (var bi = 0; bi < draft.badges.length; bi++) if (draft.badges[bi].id === id) return draft.badges[bi].tier || 0;
      return 0;
    }

    function setBadgeTier(id, tier) {
      pushUndo();
      draft.badges = draft.badges.filter(function (b) { return b.id !== id; });
      if (tier >= 1 && tier <= 4) draft.badges.push({ id: id, tier: tier });
    }

    var oldOv = document.getElementById("build-editor-overlay");
    if (oldOv && oldOv.parentNode) oldOv.parentNode.removeChild(oldOv);
    var ov = document.createElement("div");
    ov.id = "build-editor-overlay";
    ov.className = "tutorial-overlay";
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Editor avanzado de jugador");
    document.body.appendChild(ov);

    var keyFn = function (ev) { if (ev.key === "Escape") { ev.preventDefault(); close(); } };
    function close() {
      window.removeEventListener("keydown", keyFn);
      if (ov.parentNode) ov.parentNode.removeChild(ov);
    }
    window.addEventListener("keydown", keyFn);

    function render() {
      var newOvr = getDraftOvr();
      var delta = newOvr - origOvr;
      var deltaTxt = delta > 0 ? ("+" + delta) : (delta < 0 ? String(delta) : "0");
      var hyb = EC.computeHybridArchetype(draft.archetype.primaryId, draft.archetype.secondaryId || null, draft.bio);
      var archLabel = draft.bio.playStyleLabel ? sanitizeLabel(draft.bio.playStyleLabel, 28) : hyb.name;

      var h = [];
      h.push('<div class="tutorial-card be-modal">');
      // Cabecera fija Antes vs Después
      h.push('<div class="be-header">' +
        '<div><strong>' + esc(draft.name) + '</strong> · <span class="muted" style="font-size:12px">' + esc(archLabel) + '</span>' +
        '<div style="font-size:13px">OVR: <strong>' + origOvr + '</strong> → <strong>' + newOvr + '</strong> ' +
        '<span class="pill" style="color:' + (delta > 0 ? "#2ec27e" : (delta < 0 ? "#e5484d" : "#cbd5e1")) + '">(' + deltaTxt + ')</span></div></div>' +
        '<div class="flex gap-8 flex-wrap">' +
        '<button id="be-undo" class="btn btn-sm" type="button"' + (!undoStack.length ? " disabled" : "") + '>Deshacer</button>' +
        '<button id="be-save" class="btn btn-sm btn-primary" type="button"' + (!sandboxEnabled ? " disabled" : "") + '>Guardar cambios</button>' +
        '<button id="be-cancel" class="btn btn-sm" type="button">Cancelar</button></div></div>');

      if (isMyPlayer && !sandboxEnabled) {
        h.push('<div class="card km-banner" style="padding:8px 10px;margin-bottom:8px;font-size:12px">' +
          '<label class="flex items-center gap-8"><input id="be-sandbox-chk" type="checkbox"> Activar <strong>Modo Sandbox / Comisionado</strong> para editar a tu MyPlayer en carrera (marca informativa <code>editedInSandbox</code>).</label></div>');
      }

      // 6 sub-pestañas
      h.push('<div class="hub-tabs">' + [
        ["bio", "Perfil & Físico"], ["arch", "Arquetipo"], ["attrs", "Atributos"],
        ["badges", "Insignias"], ["style", "Tend. & Firmas"], ["presets", "Takeover & Presets"]
      ].map(function (t) {
        return '<button class="hub-tab' + (tab === t[0] ? " active" : "") + '" data-be-tab="' + t[0] + '" type="button">' + t[1] + '</button>';
      }).join("") + '</div>');

      h.push('<div class="be-body">');
      if (tab === "bio") {
        var pm = hyb.physicalMods;
        h.push('<div class="grid grid-2 gap-8">' +
          '<div class="field"><label for="be-name">Nombre</label><input id="be-name" class="input" maxlength="32" value="' + esc(draft.name) + '"></div>' +
          '<div class="field"><label for="be-nick">Apodo / Estilo (≤28)</label><input id="be-nick" class="input" maxlength="28" value="' + esc(draft.bio.playStyleLabel || "") + '"></div>' +
          '<div class="field"><label for="be-pos">Posición</label><select id="be-pos" class="select">' + ["PG", "SG", "SF", "PF", "C"].map(function (p) { return '<option value="' + p + '"' + (draft.pos === p ? " selected" : "") + '>' + p + '</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-pos2">Posición secundaria</label><select id="be-pos2" class="select">' + ["none", "PG", "SG", "SF", "PF", "C"].map(function (p) { return '<option value="' + p + '"' + (draft.bio.secondaryPosition === p ? " selected" : "") + '>' + (p === "none" ? "Ninguna" : p) + '</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-height">Altura: ' + draft.bio.heightCm + ' cm (' + EC.cmToFeetInches(draft.bio.heightCm) + ')</label><input id="be-height" class="input" type="number" min="175" max="224" value="' + draft.bio.heightCm + '"></div>' +
          '<div class="field"><label for="be-wing">Envergadura: ' + draft.bio.wingspanCm + ' cm (neutro ' + pm.neutralWingspan + ')</label><input id="be-wing" class="input" type="number" min="' + (draft.bio.heightCm - 8) + '" max="' + (draft.bio.heightCm + 20) + '" value="' + draft.bio.wingspanCm + '"></div>' +
          '<div class="field"><label for="be-weight">Peso: ' + draft.bio.weightKg + ' kg (neutro ' + pm.neutralWeight + ')</label><input id="be-weight" class="input" type="number" min="74" max="138" value="' + draft.bio.weightKg + '"></div>' +
          '<div class="field"><label for="be-body">Complexión</label><select id="be-body" class="select">' + ["Delgado", "Atlético", "Sólido", "Corpulento"].map(function (bt) { return '<option value="' + bt + '"' + (draft.bio.bodyType === bt ? " selected" : "") + '>' + bt + '</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-hand">Mano dominante</label><select id="be-hand" class="select"><option value="Diestro"' + (draft.bio.hand === "Diestro" ? " selected" : "") + '>Diestro</option><option value="Zurdo"' + (draft.bio.hand === "Zurdo" ? " selected" : "") + '>Zurdo</option></select></div>' +
          '</div>' +
          '<div class="manage-section mt-8" style="font-size:12px">Impacto físico en topes: tramos envergadura <strong>' + (pm.wingSteps >= 0 ? "+" : "") + pm.wingSteps + '</strong> · delta peso <strong>' + (pm.weightDelta >= 0 ? "+" : "") + pm.weightDelta + ' kg</strong></div>');
      } else if (tab === "arch") {
        h.push('<div class="grid grid-2 gap-8">' +
          '<div><div class="field"><label for="be-arch-p">Arquetipo Primario (60%)</label><select id="be-arch-p" class="select">' +
          ARCHES.map(function (a) { return '<option value="' + a.id + '"' + (draft.archetype.primaryId === a.id ? " selected" : "") + '>[' + a.category + '] ' + esc(a.name) + '</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-arch-s">Secundario Híbrido (40%, opcional)</label><select id="be-arch-s" class="select"><option value="">Ninguno (puro)</option>' +
          ARCHES.map(function (a) { return '<option value="' + a.id + '"' + (draft.archetype.secondaryId === a.id ? " selected" : "") + '>[' + a.category + '] ' + esc(a.name) + '</option>'; }).join("") + '</select></div>' +
          '<div class="manage-section" style="font-size:12px"><strong>Compuesto:</strong> ' + esc(hyb.name) + '<br><strong>Insignias afines:</strong> ' + esc(hyb.badgeAffinity.join(", ")) + '</div>' +
          '<button id="be-apply-arch" class="btn btn-sm btn-primary mt-8" type="button">Aplicar base del arquetipo</button></div>' +
          '<div>' + EC.renderRadarSvg(draft.attr) + '</div></div>');
      } else if (tab === "attrs") {
        h.push('<div class="flex gap-8 flex-wrap items-center mb-8">' +
          '<button class="btn btn-sm ' + (attrMode === "basic" ? "btn-primary" : "") + '" data-be-amode="basic" type="button">Básico (23)</button>' +
          '<button class="btn btn-sm ' + (attrMode === "adv" ? "btn-primary" : "") + '" data-be-amode="adv" type="button">Avanzado (32)</button>' +
          '<input id="be-asearch" class="input" style="flex:1;min-width:140px" placeholder="Buscar atributo..." value="' + esc(attrSearch) + '">' +
          '</div>');
        var q = attrSearch.toLowerCase();
        var filtered = EC.ALL_ATTR_META.filter(function (m) {
          if (attrMode === "basic" && m.sub) return false;
          if (q && m.label.toLowerCase().indexOf(q) < 0 && m.key.toLowerCase().indexOf(q) < 0) return false;
          return true;
        });
        h.push('<div class="be-attr-list">' + filtered.map(function (m) {
          var val = Number(draft.attr[m.key]) || 60;
          var cap = hyb.capAttr[m.key] || 99;
          return '<div class="be-attr-row">' +
            '<div style="min-width:0"><strong>' + esc(m.label) + '</strong>' + (m.sub ? ' <span class="pill" style="font-size:10px">Sub</span>' : '') +
            '<div class="muted" style="font-size:11px">' + val + ' / tope ' + cap + '</div></div>' +
            '<div class="flex gap-4 flex-wrap">' +
            '<button class="btn btn-sm be-step" data-ak="' + m.key + '" data-d="-5" type="button">-5</button>' +
            '<button class="btn btn-sm be-step" data-ak="' + m.key + '" data-d="-1" type="button">-1</button>' +
            '<button class="btn btn-sm be-step btn-primary" data-ak="' + m.key + '" data-d="1" type="button">+1</button>' +
            '<button class="btn btn-sm be-step btn-primary" data-ak="' + m.key + '" data-d="5" type="button">+5</button>' +
            '</div></div>';
        }).join("") + '</div>');
      } else if (tab === "badges") {
        var bCats = ["all", "dunk", "rim", "three", "mid", "pass", "perim_d", "steal", "block", "rebound", "clutch"];
        h.push('<div class="flex gap-4 flex-wrap mb-8">' + bCats.map(function (bc) {
          return '<button class="btn btn-sm ' + (badgeFilter === bc ? "btn-primary" : "") + '" data-bf="' + bc + '" type="button">' + (bc === "all" ? "Todas" : bc) + '</button>';
        }).join("") + '</div>');
        h.push('<div class="achievements-grid">' + BADGES.filter(function (b) { return badgeFilter === "all" || b.trigger === badgeFilter; }).map(function (b) {
          var curT = getBadgeTier(b.id);
          return '<div class="manage-section" style="font-size:12px"><strong>' + esc(b.name) + '</strong>' +
            '<div class="muted" style="font-size:11px;margin-bottom:4px">' + esc(b.desc) + '</div>' +
            '<div class="flex gap-4 flex-wrap">' + [0, 1, 2, 3, 4].map(function (t) {
              return '<button class="btn btn-sm ' + (curT === t ? "btn-primary" : "") + '" data-bid="' + b.id + '" data-bt="' + t + '" type="button">' + (t === 0 ? "Off" : t) + '</button>';
            }).join("") + '</div></div>';
        }).join("") + '</div>');
      } else if (tab === "style") {
        var td = draft.tendencies;
        h.push('<div class="grid grid-2 gap-8">' +
          '<div class="field"><label for="be-sb">Base de tiro (1–20)</label><select id="be-sb" class="select">' +
          SIG.shotBases.map(function (s) { return '<option value="' + s.id + '"' + (Number(draft.signatures.shotBase) === s.id ? " selected" : "") + '>#' + s.id + ' ' + esc(s.label) + ' (' + s.feel + ')</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-dk">Paquete de mates (1–15)</label><select id="be-dk" class="select">' +
          SIG.dunkPackages.map(function (s) { return '<option value="' + s.id + '"' + (Number(draft.signatures.dunkPackage) === s.id ? " selected" : "") + '>#' + s.id + ' ' + esc(s.label) + '</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-dr">Estilo de bote</label><select id="be-dr" class="select">' +
          SIG.dribbleStyles.map(function (s) { return '<option value="' + s.id + '"' + (draft.signatures.dribbleStyle === s.id ? " selected" : "") + '>' + esc(s.label) + '</option>'; }).join("") + '</select></div>' +
          '<div class="field"><label for="be-ce">Celebración</label><select id="be-ce" class="select">' +
          SIG.celebrations.map(function (s) { return '<option value="' + s.id + '"' + (draft.signatures.celebration === s.id ? " selected" : "") + '>' + esc(s.label) + '</option>'; }).join("") + '</select></div></div>');
        h.push('<div class="manage-section mt-8"><strong style="font-size:12px">Tendencias (ofensivas suman exactamente 100%: ' + (td.drive + td.three + td.mid + td.post + td.pass) + '%)</strong>' +
          '<div class="grid grid-2 gap-8 mt-8">' +
          [["drive", "Penetración"], ["three", "Triple"], ["mid", "Media"], ["post", "Poste"], ["pass", "Pase"], ["foul", "Falta"], ["gamble", "Robo"]].map(function (rw) {
            return '<label class="tend-row"><span>' + rw[1] + ': ' + td[rw[0]] + '</span><input type="range" min="' + (rw[0] === "foul" || rw[0] === "gamble" ? 10 : 5) + '" max="' + (rw[0] === "foul" || rw[0] === "gamble" ? 80 : 85) + '" value="' + td[rw[0]] + '" data-btend="' + rw[0] + '"></label>';
          }).join("") + '</div></div>');
      } else {
        // Takeover (8) + Presets rápidos (incluye 99 OVR) + Builds guardadas (<=10) + Código de build
        h.push('<div class="card-title" style="margin-bottom:6px">Takeover (8 arquetipos)</div>' +
          '<div class="takeover-arch-grid mb-8">' + TAKEOVERS.map(function (tk) {
            return '<button class="btn takeover-arch-btn ' + (draft.takeoverArchetype === tk.id ? "btn-primary" : "") + '" data-btk="' + tk.id + '" type="button"><strong>' + tk.icon + ' ' + esc(tk.name) + '</strong></button>';
          }).join("") + '</div>');
        h.push('<div class="card-title" style="margin-bottom:6px">Presets rápidos (Editor Libre)</div>' +
          '<div class="flex gap-8 flex-wrap mb-8">' + EC.QUICK_PRESETS.map(function (pr) {
            return '<button class="btn btn-sm" data-bpreset="' + pr.id + '" type="button">' + esc(pr.label) + '</button>';
          }).join("") + '<button class="btn btn-sm btn-danger" id="be-reset-orig" type="button">Restablecer original</button></div>');
        var saved = listBuildPresets();
        h.push('<div class="manage-section"><div class="flex gap-8 flex-wrap mb-8">' +
          '<input id="be-build-name" class="input" style="flex:1;min-width:140px" maxlength="24" placeholder="Nombre de preset...">' +
          '<button id="be-save-preset" class="btn btn-sm btn-success" type="button">Guardar build (' + saved.length + '/10)</button></div>' +
          (saved.length ? saved.map(function (sb) {
            return '<div class="flex justify-between items-center gap-8" style="padding:4px 0;font-size:12px"><strong>' + esc(sb.name) + '</strong>' +
              '<div class="flex gap-4"><button class="btn btn-sm" data-bload="' + sb.id + '" type="button">Cargar</button>' +
              '<button class="btn btn-sm btn-danger" data-bdel="' + sb.id + '" type="button">Borrar</button></div></div>';
          }).join("") : '<div class="muted" style="font-size:12px">Sin presets guardados aún.</div>') + '</div>');
        h.push('<div class="manage-section mt-8"><div class="flex gap-8 flex-wrap">' +
          '<button id="be-copy-code" class="btn btn-sm" type="button">Copiar código de build</button>' +
          '<button id="be-paste-code" class="btn btn-sm btn-primary" type="button">Importar código JSON</button></div>' +
          '<textarea id="be-code-box" class="input mt-8" rows="2" placeholder="Pega aquí un código de build JSON (≤16 KB)..."></textarea></div>');
      }
      h.push('</div></div>');
      ov.innerHTML = h.join("");

      var bind = function (sel, evName, fn) {
        var nodes = ov.querySelectorAll(sel);
        for (var ni = 0; ni < nodes.length; ni++) nodes[ni].addEventListener(evName, fn);
      };
      var sbChk = ov.querySelector("#be-sandbox-chk");
      if (sbChk) sbChk.addEventListener("change", function () { sandboxEnabled = !!sbChk.checked; render(); });
      ov.querySelector("#be-cancel").addEventListener("click", close);
      ov.querySelector("#be-undo").addEventListener("click", function () {
        if (undoStack.length) { draft = JSON.parse(undoStack.pop()); render(); }
      });
      ov.querySelector("#be-save").addEventListener("click", function () {
        var ovRec = {
          name: sanitizeLabel(draft.name, 32) || orig.name,
          pos: draft.pos,
          heightCm: draft.bio.heightCm,
          weightKg: draft.bio.weightKg,
          bio: draft.bio,
          archetype: archLabel,
          attr: EC.ensureAll32Attrs(draft.attr, true),
          badges: draft.badges,
          tendencies: draft.tendencies,
          signatures: draft.signatures,
          takeoverArchetype: draft.takeoverArchetype,
          ovr: getDraftOvr()
        };
        if (CD.market && CD.market.contracts && CD.market.contracts.updatePlayerRecord) {
          CD.market.contracts.updatePlayerRecord(orig.id, ovRec);
        } else {
          CD.state.overrides = CD.state.overrides || { players: {}, customPlayers: [] };
          CD.state.overrides.players[orig.id] = Object.assign({}, CD.state.overrides.players[orig.id] || {}, ovRec);
        }
        if (isMyPlayer && CD.state.career) {
          CD.state.career.editedInSandbox = true;
          CD.state.career.ovr = ovRec.ovr;
          CD.state.career.takeoverArchetype = draft.takeoverArchetype;
          CD.state.career.simTendencies = draft.tendencies;
        }
        if (CD.state.activeSlot && CD.save) CD.save.write(CD.state.activeSlot);
        if (CD.ui && CD.ui.toast) CD.ui.toast("Jugador guardado (" + ovRec.ovr + " OVR)");
        close();
        onSaved(ovRec);
      });

      bind("[data-be-tab]", "click", function (e) { tab = e.currentTarget.getAttribute("data-be-tab"); render(); });
      bind("[data-be-amode]", "click", function (e) { attrMode = e.currentTarget.getAttribute("data-be-amode"); render(); });
      var asEl = ov.querySelector("#be-asearch");
      if (asEl) asEl.addEventListener("input", function () { attrSearch = asEl.value; render(); });
      bind(".be-step", "click", function (e) {
        var k = e.currentTarget.getAttribute("data-ak");
        var d = Number(e.currentTarget.getAttribute("data-d")) || 0;
        pushUndo();
        draft.attr[k] = Math.max(25, Math.min(99, (Number(draft.attr[k]) || 60) + d));
        render();
      });
      bind("[data-bf]", "click", function (e) { badgeFilter = e.currentTarget.getAttribute("data-bf"); render(); });
      bind("[data-bid]", "click", function (e) {
        setBadgeTier(e.currentTarget.getAttribute("data-bid"), Number(e.currentTarget.getAttribute("data-bt")) || 0);
        render();
      });
      bind("[data-btk]", "click", function (e) { pushUndo(); draft.takeoverArchetype = e.currentTarget.getAttribute("data-btk"); render(); });
      bind("[data-btend]", "change", function (e) {
        var k = e.currentTarget.getAttribute("data-btend");
        var raw = Object.assign({}, draft.tendencies);
        raw[k] = Number(e.currentTarget.value);
        draft.tendencies = CD.data.rules.normalizeSimTendencies(raw);
        render();
      });
      bind("[data-bpreset]", "click", function (e) {
        var pid = e.currentTarget.getAttribute("data-bpreset");
        var pr = EC.QUICK_PRESETS.find(function (x) { return x.id === pid; });
        if (pr) { pushUndo(); draft.attr = EC.ensureAll32Attrs(pr.apply(), true); render(); }
      });
      var roEl = ov.querySelector("#be-reset-orig");
      if (roEl) roEl.addEventListener("click", function () { pushUndo(); draft.attr = EC.ensureAll32Attrs(origSnap.attr, true); draft.badges = JSON.parse(JSON.stringify(origSnap.badges || [])); render(); });
      var spEl = ov.querySelector("#be-save-preset");
      if (spEl) spEl.addEventListener("click", function () {
        var nm = (ov.querySelector("#be-build-name").value || draft.name).trim();
        saveBuildPreset(nm, draft);
        if (CD.ui && CD.ui.toast) CD.ui.toast("Build guardado: " + sanitizeLabel(nm, 24));
        render();
      });
      bind("[data-bload]", "click", function (e) {
        var id = e.currentTarget.getAttribute("data-bload");
        var found = listBuildPresets().find(function (x) { return x.id === id; });
        if (found && found.build) { pushUndo(); draft = Object.assign(draft, JSON.parse(JSON.stringify(found.build))); render(); }
      });
      bind("[data-bdel]", "click", function (e) { deleteBuildPreset(e.currentTarget.getAttribute("data-bdel")); render(); });
      var ccEl = ov.querySelector("#be-copy-code");
      if (ccEl) ccEl.addEventListener("click", function () {
        var code = exportBuildCode(draft);
        var box = ov.querySelector("#be-code-box");
        if (box) box.value = code;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).catch(function () {});
        if (CD.ui && CD.ui.toast) CD.ui.toast("Código de build generado");
      });
      var pcEl = ov.querySelector("#be-paste-code");
      if (pcEl) pcEl.addEventListener("click", function () {
        var box = ov.querySelector("#be-code-box");
        var res = validateBuildCode(box ? box.value : "");
        if (!res.ok) { if (CD.ui && CD.ui.toast) CD.ui.toast(res.error); return; }
        pushUndo();
        draft.attr = EC.ensureAll32Attrs(res.build.attr, true);
        draft.badges = res.build.badges;
        draft.tendencies = res.build.tendencies;
        draft.signatures = Object.assign(draft.signatures, res.build.signatures);
        draft.takeoverArchetype = res.build.takeoverArchetype;
        if (CD.ui && CD.ui.toast) CD.ui.toast("Build importado: " + res.build.name);
        render();
      });
      var nEl = ov.querySelector("#be-name"); if (nEl) nEl.addEventListener("change", function () { draft.name = nEl.value; });
      var nkEl = ov.querySelector("#be-nick"); if (nkEl) nkEl.addEventListener("change", function () { draft.bio.playStyleLabel = nkEl.value; });
      var pEl = ov.querySelector("#be-pos"); if (pEl) pEl.addEventListener("change", function () { draft.pos = pEl.value; render(); });
      var p2El = ov.querySelector("#be-pos2"); if (p2El) p2El.addEventListener("change", function () { draft.bio.secondaryPosition = p2El.value; });
      var hEl = ov.querySelector("#be-height"); if (hEl) hEl.addEventListener("change", function () { draft.bio.heightCm = Math.max(175, Math.min(224, Number(hEl.value) || 198)); render(); });
      var wEl = ov.querySelector("#be-wing"); if (wEl) wEl.addEventListener("change", function () { draft.bio.wingspanCm = Number(wEl.value) || (draft.bio.heightCm + 5); render(); });
      var kgEl = ov.querySelector("#be-weight"); if (kgEl) kgEl.addEventListener("change", function () { draft.bio.weightKg = Number(kgEl.value) || 90; render(); });
      var bEl = ov.querySelector("#be-body"); if (bEl) bEl.addEventListener("change", function () { draft.bio.bodyType = bEl.value; });
      var hdEl = ov.querySelector("#be-hand"); if (hdEl) hdEl.addEventListener("change", function () { draft.bio.hand = hdEl.value; });
      var apEl = ov.querySelector("#be-arch-p"); if (apEl) apEl.addEventListener("change", function () { draft.archetype.primaryId = apEl.value; render(); });
      var as2El = ov.querySelector("#be-arch-s"); if (as2El) as2El.addEventListener("change", function () { draft.archetype.secondaryId = as2El.value; render(); });
      var aaEl = ov.querySelector("#be-apply-arch");
      if (aaEl) aaEl.addEventListener("click", function () {
        pushUndo();
        draft.attr = EC.ensureAll32Attrs(hyb.baseAttr, false);
        draft.takeoverArchetype = hyb.defaultTakeover;
        draft.tendencies = CD.data.rules.normalizeSimTendencies(hyb.defaultTendencies);
        render();
      });
      var sbEl = ov.querySelector("#be-sb"); if (sbEl) sbEl.addEventListener("change", function () { draft.signatures.shotBase = Number(sbEl.value) || 1; });
      var dkEl = ov.querySelector("#be-dk"); if (dkEl) dkEl.addEventListener("change", function () { draft.signatures.dunkPackage = Number(dkEl.value) || 1; });
      var drEl = ov.querySelector("#be-dr"); if (drEl) drEl.addEventListener("change", function () { draft.signatures.dribbleStyle = drEl.value; });
      var ceEl = ov.querySelector("#be-ce"); if (ceEl) ceEl.addEventListener("change", function () { draft.signatures.celebration = ceEl.value; });
    }
    render();
    return true;
  }

  return {
    PROFILE_META_KEY: PROFILE_META_KEY,
    MAX_SAVED_BUILDS: MAX_SAVED_BUILDS,
    MAX_BUILD_CODE_BYTES: MAX_BUILD_CODE_BYTES,
    readProfileMeta: readProfileMeta,
    saveBuildPreset: saveBuildPreset,
    deleteBuildPreset: deleteBuildPreset,
    listBuildPresets: listBuildPresets,
    exportBuildCode: exportBuildCode,
    validateBuildCode: validateBuildCode,
    mountEditorModal: mountEditorModal
  };
})();
