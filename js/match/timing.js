window.CD = window.CD || {};
CD.match = CD.match || {};

CD.match.timing = (function () {
  var rafId = null;
  var running = false;
  var cursor = 0;
  var dir = 1;
  var speed = 1.05;
  var lastTs = 0;
  var center = 0.5;
  var greenWidth = 0.10;
  var goodWidth = 0.21;
  var onStopCb = null;
  var cursorEl = null;

  function start(opts) {
    stop();
    center = 0.5;
    greenWidth = opts.greenWidth || 0.10;
    goodWidth = opts.goodWidth || greenWidth + 0.14;
    var userSpeed = (CD.state.settings && CD.state.settings.timingSpeed) || 1.0;
    speed = (opts.baseSpeed || 1.15) * userSpeed;
    cursor = 0.04;
    dir = 1;
    running = true;
    lastTs = performance.now();
    onStopCb = opts.onComplete || null;
    cursorEl = opts.cursorEl || null;

    if (opts.greenEl) {
      opts.greenEl.style.left = ((center - greenWidth / 2) * 100) + "%";
      opts.greenEl.style.width = (greenWidth * 100) + "%";
    }
    if (opts.goodEl) {
      opts.goodEl.style.left = ((center - goodWidth / 2) * 100) + "%";
      opts.goodEl.style.width = (goodWidth * 100) + "%";
    }
    if (cursorEl) cursorEl.style.left = (cursor * 100) + "%";

    rafId = requestAnimationFrame(tick);
  }

  function tick(ts) {
    if (!running) return;
    if (document.hidden) {
      lastTs = ts;
      rafId = requestAnimationFrame(tick);
      return;
    }
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    cursor += dir * speed * dt;
    if (cursor >= 0.98) {
      cursor = 0.98;
      dir = -1;
    } else if (cursor <= 0.02) {
      cursor = 0.02;
      dir = 1;
    }
    if (cursorEl) cursorEl.style.left = (cursor * 100) + "%";
    rafId = requestAnimationFrame(tick);
  }

  function release() {
    if (!running) return null;
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    var res = CD.engine.ratings.timingQuality(cursor, center, greenWidth);
    res.cursor = cursor;
    res.good = !res.green && Math.abs(cursor - center) <= goodWidth / 2;
    res.quality = res.green ? "green" : (res.good ? "good" : (Math.abs(cursor - center) <= goodWidth ? "regular" : "bad"));
    if (CD.state.settings && CD.state.settings.timingAssist && res.error <= greenWidth * 0.85) {
      res.green = true;
      res.t = 1;
    }
    var cb = onStopCb;
    onStopCb = null;
    if (cb) cb(res);
    return res;
  }

  function stop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    onStopCb = null;
  }

  return {
    start: start,
    release: release,
    stop: stop,
    isRunning: function () { return running; }
  };
})();
