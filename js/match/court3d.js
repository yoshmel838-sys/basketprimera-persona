window.CD = window.CD || {};
CD.match = CD.match || {};

// Fase 7: Vista 3D ligera sobre matchCore.js (sin duplicar lógica de posesión).
// Restricciones estrictas:
// - Three.js r128 global (carga perezosa opcional; nunca bloquea file:// offline)
// - Sin OrbitControls, sin CapsuleGeometry, sin sombras dinámicas, sin texturas externas
// - Geometrías y materiales compartidos, máx. 10 jugadores + 1 balón (< 100 draw calls)
// - pixelRatio <= 1.5, reducción automática si FPS < 28 durante 3 s
// - Pausa requestAnimationFrame cuando la pestaña está oculta o en Modo Táctico
// - Respaldo automático al Modo Táctico si Three.js o WebGL fallan
CD.match.court3d = (function () {
  var THREE_CDN = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
  var loadingThree = false;
  var threeCallbacks = [];

  var active = false;
  var wrapEl = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var rafId = null;
  var lastTs = 0;
  var visHandler = null;
  var lowFpsMs = 0;
  var qualityReduced = false;

  // Pool compartido (< 100 draw calls)
  var sharedGeos = [];
  var sharedMats = [];
  var playerSlots = []; // 10 figuras reutilizables (5 local + 5 visitante)
  var ballMesh = null;
  var ballHalo = null;
  var playerMats = { home: null, homeUser: null, away: null, skin: null };
  var currentGameRef = null;
  var onFallbackCb = null;
  var statsInfo = { meshCount: 0, maxPlayers: 10, pixelRatio: 1, qualityReduced: false };

  function isWebGLAvailable() {
    try {
      var canvas = document.createElement("canvas");
      if (!canvas || !canvas.getContext) return false;
      var ctx = canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
      return !!ctx;
    } catch (e) {
      return false;
    }
  }

  function flushThreeCallbacks(ok, reason) {
    loadingThree = false;
    var list = threeCallbacks.slice();
    threeCallbacks = [];
    for (var i = 0; i < list.length; i++) {
      try { list[i](ok, reason); } catch (e) {}
    }
  }

  // Carga perezosa de Three.js r128 solo cuando el usuario elige Modo 3D
  function ensureThreeLoaded(cb) {
    if (window.THREE && window.THREE.WebGLRenderer) {
      cb(true, null);
      return;
    }
    threeCallbacks.push(cb);
    if (loadingThree) return;
    loadingThree = true;

    if (typeof document === "undefined" || !document.createElement || !document.head) {
      flushThreeCallbacks(false, "Entorno sin DOM para cargar Three.js r128.");
      return;
    }
    var done = false;
    var timer = setTimeout(function () {
      if (done) return;
      done = true;
      flushThreeCallbacks(false, "Sin conexión o tiempo agotado al cargar Three.js r128.");
    }, 4500);

    var s = document.createElement("script");
    s.src = THREE_CDN;
    s.async = true;
    s.onload = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (window.THREE && window.THREE.WebGLRenderer) {
        flushThreeCallbacks(true, null);
      } else {
        flushThreeCallbacks(false, "Three.js r128 no quedó disponible.");
      }
    };
    s.onerror = function () {
      if (done) return;
      done = true;
      clearTimeout(timer);
      flushThreeCallbacks(false, "No se pudo cargar Three.js r128 (modo offline o CDN bloqueado).");
    };
    document.head.appendChild(s);
  }

  function map2dTo3d(x2d, y2d) {
    // Coordenadas tácticas 400x220 -> cancha 3D 28m x 15m centrada en (0, 0)
    return {
      x: ((x2d - 200) / 200) * 14,
      z: ((y2d - 110) / 110) * 7.5
    };
  }

  function getTargets3d(g) {
    var userOff = g.possession === "home";
    var offSlots = userOff
      ? [{ x: 255, y: 110 }, { x: 295, y: 42 }, { x: 295, y: 178 }, { x: 332, y: 78 }, { x: 338, y: 142 }]
      : [{ x: 145, y: 110 }, { x: 105, y: 42 }, { x: 105, y: 178 }, { x: 68, y: 78 }, { x: 62, y: 142 }];
    var defSlots = userOff
      ? [{ x: 282, y: 110 }, { x: 312, y: 52 }, { x: 312, y: 168 }, { x: 350, y: 84 }, { x: 352, y: 136 }]
      : [{ x: 118, y: 110 }, { x: 88, y: 52 }, { x: 88, y: 168 }, { x: 50, y: 84 }, { x: 48, y: 136 }];
    if (g.phase === "free_throw") {
      offSlots = [{ x: 318, y: 110 }, { x: 336, y: 70 }, { x: 336, y: 150 }, { x: 260, y: 80 }, { x: 260, y: 140 }];
      defSlots = [{ x: 352, y: 74 }, { x: 352, y: 146 }, { x: 344, y: 92 }, { x: 344, y: 128 }, { x: 270, y: 110 }];
    }
    var list = [];
    var i, p;
    for (i = 0; i < Math.min(5, g.homeLineup.length); i++) {
      p = g.homeLineup[i];
      list.push({ p: p, isHome: true, isUser: p.id === g.userPlayerId, pos: map2dTo3d((userOff ? offSlots[i] : defSlots[i]).x, (userOff ? offSlots[i] : defSlots[i]).y) });
    }
    for (i = 0; i < Math.min(5, g.awayLineup.length); i++) {
      p = g.awayLineup[i];
      list.push({ p: p, isHome: false, isUser: false, pos: map2dTo3d((userOff ? defSlots[i] : offSlots[i]).x, (userOff ? defSlots[i] : offSlots[i]).y) });
    }
    return list;
  }

  function trackGeo(geo) { sharedGeos.push(geo); return geo; }
  function trackMat(mat) { sharedMats.push(mat); return mat; }

  function addStrip(w, h, d, x, y, z, mat) {
    var T = window.THREE;
    var mesh = new T.Mesh(trackGeo(new T.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    scene.add(mesh);
    statsInfo.meshCount++;
    return mesh;
  }

  function buildScene(g, width, height) {
    var T = window.THREE;
    sharedGeos = [];
    sharedMats = [];
    playerSlots = [];
    statsInfo.meshCount = 0;
    qualityReduced = false;
    lowFpsMs = 0;

    scene = new T.Scene();
    scene.background = new T.Color("#0b0f17");

    camera = new T.PerspectiveCamera(44, Math.max(1, width) / Math.max(1, height), 0.5, 120);
    camera.position.set(0, 14.5, 19.5);
    camera.lookAt(0, 0.8, 0);

    var pr = Math.min(window.devicePixelRatio || 1, 1.5);
    statsInfo.pixelRatio = pr;
    renderer = new T.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(pr);
    renderer.setSize(width, height, false);
    if (renderer.shadowMap) renderer.shadowMap.enabled = false;
    if (renderer.domElement) {
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "auto";
      renderer.domElement.style.display = "block";
      renderer.domElement.style.borderRadius = "8px";
    }

    // Luces simples (sin sombras dinámicas)
    var hemi = new T.HemisphereLight("#dbeafe", "#1e293b", 1.0);
    scene.add(hemi);
    var dir = new T.DirectionalLight("#ffffff", 0.65);
    dir.position.set(6, 20, 12);
    scene.add(dir);

    // Duela
    var floorGeo = trackGeo(new T.PlaneGeometry(28.4, 15.4));
    var floorMat = trackMat(new T.MeshLambertMaterial({ color: "#1d293c" }));
    var floor = new T.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    statsInfo.meshCount++;

    // Pinturas y líneas (material compartido)
    var lineMat = trackMat(new T.MeshBasicMaterial({ color: "#64748b" }));
    var paintMat = trackMat(new T.MeshLambertMaterial({ color: "#131c2b" }));
    var paintGeo = trackGeo(new T.PlaneGeometry(5.6, 4.9));
    [-11.2, 11.2].forEach(function (px) {
      var pt = new T.Mesh(paintGeo, paintMat);
      pt.rotation.x = -Math.PI / 2;
      pt.position.set(px, 0.01, 0);
      scene.add(pt);
      statsInfo.meshCount++;
    });

    addStrip(28, 0.03, 0.14, 0, 0.02, -7.5, lineMat);
    addStrip(28, 0.03, 0.14, 0, 0.02, 7.5, lineMat);
    addStrip(0.14, 0.03, 15, -14, 0.02, 0, lineMat);
    addStrip(0.14, 0.03, 15, 14, 0.02, 0, lineMat);
    addStrip(0.14, 0.03, 15, 0, 0.02, 0, lineMat);

    // Aros y tableros (compartidos)
    var poleGeo = trackGeo(new T.CylinderGeometry(0.1, 0.12, 3.1, 8));
    var poleMat = trackMat(new T.MeshLambertMaterial({ color: "#334155" }));
    var boardGeo = trackGeo(new T.BoxGeometry(0.14, 1.1, 1.8));
    var boardMat = trackMat(new T.MeshLambertMaterial({ color: "#cbd5e1" }));
    var rimGeo = trackGeo(new T.TorusGeometry(0.28, 0.05, 6, 12));
    var rimMat = trackMat(new T.MeshBasicMaterial({ color: "#f97316" }));

    [-1, 1].forEach(function (side) {
      var pole = new T.Mesh(poleGeo, poleMat);
      pole.position.set(side * 14.3, 1.55, 0);
      scene.add(pole);
      var board = new T.Mesh(boardGeo, boardMat);
      board.position.set(side * 13.4, 3.0, 0);
      scene.add(board);
      var rim = new T.Mesh(rimGeo, rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(side * 12.95, 2.7, 0);
      scene.add(rim);
      statsInfo.meshCount += 3;
    });

    // 10 figuras primitivas compartidas (sin CapsuleGeometry)
    var bodyGeo = trackGeo(new T.CylinderGeometry(0.32, 0.36, 1.35, 10));
    var headGeo = trackGeo(new T.SphereGeometry(0.24, 10, 8));
    playerMats.home = trackMat(new T.MeshLambertMaterial({ color: (g.homeTeam && g.homeTeam.colors && g.homeTeam.colors.primary) || "#98002E" }));
    playerMats.homeUser = trackMat(new T.MeshLambertMaterial({ color: (g.homeTeam && g.homeTeam.colors && g.homeTeam.colors.secondary) || "#f9a01b" }));
    playerMats.away = trackMat(new T.MeshLambertMaterial({ color: (g.awayTeam && g.awayTeam.colors && g.awayTeam.colors.primary) || "#3b82f6" }));
    playerMats.skin = trackMat(new T.MeshLambertMaterial({ color: "#c68642" }));

    for (var i = 0; i < 10; i++) {
      var grp = new T.Group();
      var body = new T.Mesh(bodyGeo, i < 5 ? playerMats.home : playerMats.away);
      body.position.y = 0.72;
      var head = new T.Mesh(headGeo, playerMats.skin);
      head.position.y = 1.62;
      grp.add(body);
      grp.add(head);
      scene.add(grp);
      statsInfo.meshCount += 2;
      playerSlots.push({ group: grp, body: body, curX: 0, curZ: 0, playerId: null });
    }

    // Halo indicador para portador / Takeover
    var haloGeo = trackGeo(new T.RingGeometry(0.55, 0.72, 16));
    var haloMat = trackMat(new T.MeshBasicMaterial({ color: "#f9a01b", side: T.DoubleSide }));
    ballHalo = new T.Mesh(haloGeo, haloMat);
    ballHalo.rotation.x = -Math.PI / 2;
    ballHalo.position.y = 0.04;
    scene.add(ballHalo);
    statsInfo.meshCount++;

    // 1 Balón compartido
    var ballGeo = trackGeo(new T.SphereGeometry(0.22, 10, 8));
    var ballMat = trackMat(new T.MeshLambertMaterial({ color: "#f97316" }));
    ballMesh = new T.Mesh(ballGeo, ballMat);
    ballMesh.position.set(0, 1.15, 0);
    scene.add(ballMesh);
    statsInfo.meshCount++;

    return statsInfo;
  }

  function reduceQuality() {
    if (qualityReduced || !renderer) return;
    qualityReduced = true;
    statsInfo.qualityReduced = true;
    statsInfo.pixelRatio = 1.0;
    renderer.setPixelRatio(1.0);
    if (ballHalo) ballHalo.visible = false;
    if (CD.ui && typeof CD.ui.toast === "function") {
      CD.ui.toast("Calidad 3D reducida automáticamente para mantener fluidez.");
    }
  }

  function stepFrame(ts) {
    if (!active) { rafId = null; return; }
    if (typeof document !== "undefined" && document.hidden) { rafId = null; return; }
    if (CD.state.currentScreen !== "match") { stop(); return; }

    var dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    var fps = 1 / dt;
    if (fps < 28) {
      lowFpsMs += dt * 1000;
      if (lowFpsMs >= 3000) reduceQuality();
    } else {
      lowFpsMs = Math.max(0, lowFpsMs - dt * 500);
    }

    var g = (CD.match.core && CD.match.core.getGame()) || currentGameRef;
    if (g && scene && camera && renderer) {
      var targets = getTargets3d(g);
      var instant = CD.state.settings && CD.state.settings.animSpeed === "instant";
      var mult = (CD.state.settings && CD.state.settings.animSpeed === "fast") ? 10 : 5.5;
      var lerp = instant ? 1 : Math.min(1, dt * mult);
      var holderPos = null;

      for (var i = 0; i < playerSlots.length; i++) {
        var slot = playerSlots[i];
        var item = targets[i];
        if (!item) { slot.group.visible = false; continue; }
        slot.group.visible = true;
        slot.playerId = item.p.id;
        slot.body.material = item.isHome ? (item.isUser ? playerMats.homeUser : playerMats.home) : playerMats.away;
        if (slot.curX === 0 && slot.curZ === 0) { slot.curX = item.pos.x; slot.curZ = item.pos.z; }
        slot.curX += (item.pos.x - slot.curX) * lerp;
        slot.curZ += (item.pos.z - slot.curZ) * lerp;
        slot.group.position.set(slot.curX, 0, slot.curZ);
        if (item.p.id === g.ballHolderId) holderPos = { x: slot.curX, z: slot.curZ };
      }

      if (holderPos && ballMesh) {
        var bounce = Math.abs(Math.sin(ts * 0.008)) * 0.45;
        ballMesh.position.x += ((holderPos.x + 0.45) - ballMesh.position.x) * lerp;
        ballMesh.position.z += ((holderPos.z + 0.15) - ballMesh.position.z) * lerp;
        ballMesh.position.y = 0.65 + bounce;
        if (ballHalo && !qualityReduced) {
          ballHalo.visible = true;
          ballHalo.position.x = holderPos.x;
          ballHalo.position.z = holderPos.z;
        }
      }

      // Cámara broadcast suave siguiendo la acción
      var lookX = holderPos ? holderPos.x * 0.45 : (g.possession === "home" ? 4.5 : -4.5);
      camera.position.x += (lookX * 0.65 - camera.position.x) * (lerp * 0.5);
      camera.lookAt(lookX, 0.9, 0);

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(stepFrame);
  }

  function startLoop() {
    if (rafId) return;
    lastTs = (typeof performance !== "undefined" && performance.now) ? performance.now() : Date.now();
    rafId = requestAnimationFrame(stepFrame);
  }

  function onVisibilityChange() {
    if (!active) return;
    if (document.hidden) {
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    } else {
      startLoop();
    }
  }

  function stop() {
    active = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (visHandler && typeof document !== "undefined" && document.removeEventListener) {
      document.removeEventListener("visibilitychange", visHandler);
      visHandler = null;
    }
  }

  function dispose() {
    stop();
    var i;
    for (i = 0; i < sharedGeos.length; i++) {
      if (sharedGeos[i] && sharedGeos[i].dispose) sharedGeos[i].dispose();
    }
    for (i = 0; i < sharedMats.length; i++) {
      if (sharedMats[i] && sharedMats[i].dispose) sharedMats[i].dispose();
    }
    sharedGeos = [];
    sharedMats = [];
    playerSlots = [];
    if (renderer && renderer.dispose) {
      try { renderer.dispose(); } catch (e) {}
    }
    renderer = null;
    scene = null;
    camera = null;
    ballMesh = null;
    ballHalo = null;
    wrapEl = null;
    currentGameRef = null;
  }

  function mount(containerEl, g, onFallback) {
    dispose();
    wrapEl = containerEl;
    currentGameRef = g;
    onFallbackCb = onFallback || function () {};

    if (!isWebGLAvailable()) {
      onFallbackCb("WebGL no está disponible en este navegador/dispositivo.");
      return { ok: false, fallback: true, reason: "WebGL no disponible." };
    }

    ensureThreeLoaded(function (ok, reason) {
      if (!ok) {
        onFallbackCb(reason || "Three.js r128 no disponible.");
        return;
      }
      if (!wrapEl || CD.state.currentScreen !== "match") return;
      try {
        var rectW = Math.max(300, Math.min(900, (wrapEl.clientWidth || 400) - 16));
        var rectH = Math.round(rectW * 0.54);
        buildScene(g, rectW, rectH);
        wrapEl.innerHTML = "";
        wrapEl.appendChild(renderer.domElement);
        active = true;
        visHandler = onVisibilityChange;
        if (typeof document !== "undefined" && document.addEventListener) {
          document.addEventListener("visibilitychange", visHandler);
        }
        startLoop();
      } catch (e) {
        dispose();
        onFallbackCb("Error iniciando WebGL 3D: " + (e && e.message ? e.message : e));
      }
    });
    return { ok: true, pending: !(window.THREE && window.THREE.WebGLRenderer) };
  }

  function reattach(containerEl, g) {
    if (!active || !renderer || !renderer.domElement || !containerEl) return false;
    wrapEl = containerEl;
    currentGameRef = g || currentGameRef;
    containerEl.innerHTML = "";
    containerEl.appendChild(renderer.domElement);
    return true;
  }

  return {
    THREE_CDN: THREE_CDN,
    isWebGLAvailable: isWebGLAvailable,
    mount: mount,
    reattach: reattach,
    stop: stop,
    dispose: dispose,
    isActive: function () { return active; },
    getStats: function () { return Object.assign({}, statsInfo); },
    _testBuildScene: buildScene,
    _testReduceQuality: reduceQuality
  };
})();
