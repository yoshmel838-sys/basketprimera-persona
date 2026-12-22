window.CD = window.CD || {};
CD.ui = CD.ui || {};

// Pack 4 (P4.2): Repetición Instantánea 2D — Búfer circular 100% en RAM (NUNCA en localStorage)
CD.ui.replay = (function () {
  var MAX_FRAMES = 120; // 30 fps x 4.0 s
  var MAX_CLIPS = 3;
  var MIN_FRAME_MS = 33;
  var PRIORITY = {
    buzzer_beater: 6,
    dunk: 5,
    block: 4,
    and_one: 3,
    green_three: 2,
    steal: 1
  };

  var enabled = true;
  var liveFrames = [];
  var clips = [];
  var lastRecordTs = 0;

  // Estado del reproductor modal
  var playRaf = null;
  var playModal = null;
  var playKeyHandler = null;
  var playReturnFocus = null;
  var playing = false;
  var playbackSpeed = 0.5;
  var playCursor = 0;
  var playLastTs = 0;
  var activeClip = null;

  function prefersReducedMotion() {
    if (CD.state && CD.state.settings && CD.state.settings.animSpeed === "instant") return true;
    return !!(typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  function setEnabled(flag) {
    enabled = !!flag;
  }

  function recordFrame(frame) {
    if (!enabled || !frame) return;
    var now = Number.isFinite(frame.t) ? frame.t : (typeof performance !== "undefined" ? performance.now() : Date.now());
    if (lastRecordTs && (now - lastRecordTs) < MIN_FRAME_MS) return;
    lastRecordTs = now;

    var compactTokens = [];
    if (Array.isArray(frame.tokens)) {
      for (var i = 0; i < frame.tokens.length; i++) {
        var tk = frame.tokens[i];
        compactTokens.push({
          x: Math.round(Number(tk.x) || 0),
          y: Math.round(Number(tk.y) || 0),
          pos: String(tk.pos || "").slice(0, 3),
          side: tk.side === "away" || tk.side === "B" ? "B" : "A",
          isUser: !!tk.isUser,
          hasBall: !!tk.hasBall
        });
      }
    }
    var compact = {
      t: now,
      mode: frame.mode === "3v3" ? "3v3" : "5v5",
      ball: {
        x: Math.round((frame.ball && Number(frame.ball.x)) || 0),
        y: Math.round((frame.ball && Number(frame.ball.y)) || 0),
        z: Math.round((frame.ball && Number(frame.ball.z)) || 0)
      },
      tokens: compactTokens,
      holderId: frame.holderId || null,
      label: frame.label ? String(frame.label).slice(0, 48) : ""
    };

    liveFrames.push(compact);
    if (liveFrames.length > MAX_FRAMES) {
      liveFrames.splice(0, liveFrames.length - MAX_FRAMES);
    }
  }

  function classifyBannerKind(text) {
    var s = String(text || "").toUpperCase();
    if (s.indexOf("BUZZER") >= 0 || s.indexOf("BOCINA") >= 0) return "buzzer_beater";
    if (s.indexOf("MATE") >= 0 || s.indexOf("ALLEY") >= 0 || s.indexOf("DUNK") >= 0) return "dunk";
    if (s.indexOf("TAPÓN") >= 0 || s.indexOf("TAPON") >= 0 || s.indexOf("BLOCK") >= 0) return "block";
    if (s.indexOf("AND-ONE") >= 0 || s.indexOf("2+1") >= 0 || s.indexOf("3+1") >= 0) return "and_one";
    if (s.indexOf("TRIPLE") >= 0 && (s.indexOf("VERDE") >= 0 || s.indexOf("GREEN") >= 0)) return "green_three";
    if (s.indexOf("ROBO") >= 0 || s.indexOf("STEAL") >= 0) return "steal";
    return null;
  }

  function captureHighlight(kind, label) {
    if (!enabled) return false;
    var prio = PRIORITY[kind] || 1;
    var snapshot = liveFrames.slice(-MAX_FRAMES);
    if (!snapshot.length) return false;

    var clip = {
      id: Date.now() + "_" + clips.length,
      kind: kind || "steal",
      priority: prio,
      label: String(label || kind || "Jugada destacada").slice(0, 60),
      mode: snapshot[snapshot.length - 1].mode || "5v5",
      frames: snapshot
    };

    if (clips.length < MAX_CLIPS) {
      clips.push(clip);
    } else {
      var minIdx = 0;
      for (var i = 1; i < clips.length; i++) {
        if (clips[i].priority < clips[minIdx].priority) minIdx = i;
      }
      if (clip.priority >= clips[minIdx].priority) {
        clips[minIdx] = clip;
      } else {
        return false;
      }
    }
    clips.sort(function (a, b) { return b.priority - a.priority; });
    return true;
  }

  function drawFrame(canvas, frame) {
    if (!canvas || !frame) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var W = 400, H = 220;
    ctx.clearRect(0, 0, W, H);
    if (frame.mode === "3v3") {
      ctx.fillStyle = "#1a2232";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 2;
      ctx.strokeRect(12, 10, 376, 200);
      ctx.fillStyle = "#263148";
      ctx.fillRect(145, 10, 110, 92);
      ctx.strokeRect(145, 10, 110, 92);
      ctx.beginPath();
      ctx.arc(200, 32, 138, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
      ctx.strokeStyle = "#f97316";
      ctx.beginPath(); ctx.arc(200, 26, 9, 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.fillStyle = "#1b2638";
      ctx.fillRect(6, 6, 388, 208);
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, 388, 208);
      ctx.beginPath(); ctx.moveTo(200, 6); ctx.lineTo(200, 214); ctx.stroke();
      ctx.beginPath(); ctx.arc(200, 110, 32, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#131c2b";
      ctx.fillRect(6, 66, 66, 88); ctx.strokeRect(6, 66, 66, 88);
      ctx.fillRect(328, 66, 66, 88); ctx.strokeRect(328, 66, 66, 88);
      ctx.beginPath(); ctx.arc(6, 110, 88, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(394, 110, 88, Math.PI / 2, -Math.PI / 2); ctx.stroke();
      ctx.strokeStyle = "#f97316";
      ctx.beginPath(); ctx.arc(24, 110, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(376, 110, 6, 0, Math.PI * 2); ctx.stroke();
    }

    for (var i = 0; i < frame.tokens.length; i++) {
      var t = frame.tokens[i];
      if (t.hasBall) {
        ctx.beginPath();
        ctx.arc(t.x, t.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = "#f9a01b";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.isUser ? 10 : 8.5, 0, Math.PI * 2);
      ctx.fillStyle = t.side === "A" ? (t.isUser ? "#f9a01b" : "#1e40af") : "#3b82f6";
      ctx.fill();
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = t.isUser ? 2 : 1.2;
      ctx.stroke();
      ctx.fillStyle = t.side === "A" && t.isUser ? "#0b0f17" : "#fff";
      ctx.font = "bold 7px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(t.pos, t.x, t.y);
    }

    var zLift = (frame.ball && frame.ball.z) || 0;
    ctx.beginPath();
    ctx.arc(frame.ball.x, frame.ball.y - zLift * 0.4, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = "#f97316";
    ctx.fill();
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function stopPlayback() {
    playing = false;
    if (playRaf !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(playRaf);
      playRaf = null;
    }
  }

  function closePlayer() {
    stopPlayback();
    if (playKeyHandler && typeof window !== "undefined" && window.removeEventListener) {
      window.removeEventListener("keydown", playKeyHandler);
      playKeyHandler = null;
    }
    if (playModal && playModal.parentNode) {
      playModal.parentNode.removeChild(playModal);
    }
    playModal = null;
    activeClip = null;
    if (playReturnFocus && typeof playReturnFocus.focus === "function") {
      try { playReturnFocus.focus(); } catch (e) {}
    }
    playReturnFocus = null;
  }

  function openPlayer(clipIndex, returnFocusEl) {
    if (!clips.length) return false;
    closePlayer();
    var idx = Math.max(0, Math.min(clips.length - 1, Number(clipIndex) || 0));
    activeClip = clips[idx];
    playReturnFocus = returnFocusEl || (typeof document !== "undefined" ? document.activeElement : null);
    playbackSpeed = 0.5;
    playCursor = 0;
    playing = !prefersReducedMotion();

    if (typeof document === "undefined" || !document.createElement) return false;
    var esc = (CD.ui && CD.ui.escapeHtml) ? CD.ui.escapeHtml : String;
    var overlay = document.createElement("div");
    overlay.className = "tutorial-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Repetición instantánea 2D");
    overlay.innerHTML = '<div class="tutorial-card" style="max-width:460px">' +
      '<div class="flex justify-between items-center gap-8 mb-8">' +
      '<strong>🎥 Repetición Instantánea 2D</strong>' +
      '<button id="rep-close" class="btn btn-sm" type="button" aria-label="Cerrar repetición">Cerrar</button></div>' +
      '<div class="muted mb-8" style="font-size:12px">' + esc(activeClip.label) + ' · ' + activeClip.frames.length + ' cuadros</div>' +
      '<div class="court-wrap"><canvas id="rep-canvas" class="court-canvas" width="400" height="220"></canvas></div>' +
      '<div class="flex justify-between items-center gap-8 flex-wrap mt-8">' +
      '<div class="flex gap-8">' +
      '<button id="rep-toggle" class="btn btn-sm btn-primary" type="button">' + (playing ? "Pausar" : "Reproducir") + '</button>' +
      '<button id="rep-speed" class="btn btn-sm" type="button">Velocidad: 0.5×</button>' +
      '</div>' +
      '<span id="rep-pos" class="muted" style="font-size:12px">1 / ' + activeClip.frames.length + '</span></div></div>';
    document.body.appendChild(overlay);
    playModal = overlay;

    var canvas = overlay.querySelector("#rep-canvas");
    var toggleBtn = overlay.querySelector("#rep-toggle");
    var speedBtn = overlay.querySelector("#rep-speed");
    var closeBtn = overlay.querySelector("#rep-close");
    var posEl = overlay.querySelector("#rep-pos");

    function renderStep(ts) {
      if (!playModal || !activeClip) { stopPlayback(); return; }
      if (playing) {
        var dt = Math.min(0.06, Math.max(0.001, (ts - playLastTs) / 1000));
        playLastTs = ts;
        playCursor += dt * 30 * playbackSpeed;
        if (playCursor >= activeClip.frames.length) playCursor = 0;
      }
      var fIdx = Math.min(activeClip.frames.length - 1, Math.floor(playCursor));
      drawFrame(canvas, activeClip.frames[fIdx]);
      if (posEl) posEl.textContent = (fIdx + 1) + " / " + activeClip.frames.length;
      if (playing) playRaf = requestAnimationFrame(renderStep);
    }

    drawFrame(canvas, activeClip.frames[0]);
    if (playing) {
      playLastTs = performance.now();
      playRaf = requestAnimationFrame(renderStep);
    }

    toggleBtn.addEventListener("click", function () {
      playing = !playing;
      toggleBtn.textContent = playing ? "Pausar" : "Reproducir";
      if (playing) {
        playLastTs = performance.now();
        playRaf = requestAnimationFrame(renderStep);
      } else {
        stopPlayback();
      }
    });
    speedBtn.addEventListener("click", function () {
      playbackSpeed = playbackSpeed === 0.5 ? 1 : 0.5;
      speedBtn.textContent = "Velocidad: " + playbackSpeed + "×";
    });
    closeBtn.addEventListener("click", closePlayer);
    overlay.addEventListener("click", function (ev) { if (ev.target === overlay) closePlayer(); });
    playKeyHandler = function (ev) {
      if (ev.key === "Escape") { ev.preventDefault(); closePlayer(); }
    };
    window.addEventListener("keydown", playKeyHandler);
    closeBtn.focus();
    return true;
  }

  function cleanup() {
    closePlayer();
    liveFrames = [];
    clips = [];
    lastRecordTs = 0;
  }

  return {
    MAX_FRAMES: MAX_FRAMES,
    MAX_CLIPS: MAX_CLIPS,
    PRIORITY: PRIORITY,
    setEnabled: setEnabled,
    isEnabled: function () { return enabled; },
    prefersReducedMotion: prefersReducedMotion,
    recordFrame: recordFrame,
    classifyBannerKind: classifyBannerKind,
    captureHighlight: captureHighlight,
    getLiveFrameCount: function () { return liveFrames.length; },
    getClips: function () { return clips.slice(); },
    openPlayer: openPlayer,
    closePlayer: closePlayer,
    cleanup: cleanup
  };
})();
