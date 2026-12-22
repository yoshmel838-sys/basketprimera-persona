window.CD = window.CD || {};

CD.sfx = (function () {
  var ctx = null;
  var master = null;
  var compressor = null;
  var unlocked = false;
  var silent = false;
  var activeVoices = 0;
  var lastT = {};

  function settings() {
    return (CD.state && CD.state.settings) ? CD.state.settings : {};
  }

  function enabled() {
    var s = settings();
    return !silent && s.sfxEnabled !== false && s.soundEnabled !== false;
  }

  function createContext() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      compressor = ctx.createDynamicsCompressor();
      master.gain.value = 0.6;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      return ctx;
    } catch (e) {
      ctx = null;
      return null;
    }
  }

  function unlock() {
    createContext();
    if (!ctx) return false;
    if (ctx.state === "suspended" && typeof ctx.resume === "function") {
      try { ctx.resume(); } catch (e) {}
    }
    unlocked = true;
    return true;
  }

  function updateVolume() {
    if (!ctx || !master) return;
    var s = settings();
    var volume = Number(s.sfxVolume);
    if (!Number.isFinite(volume)) volume = 0.6;
    volume = Math.max(0, Math.min(1, volume));
    try { master.gain.setTargetAtTime(volume, ctx.currentTime, 0.01); } catch (e) {}
  }

  function canPlay(id) {
    if (!enabled() || activeVoices >= 8) return false;
    var now = Date.now();
    if ((id === "bounce" || id === "uiClick") && lastT[id] && now - lastT[id] < (id === "bounce" ? 65 : 50)) return false;
    lastT[id] = now;
    return true;
  }

  function voice(start, duration) {
    activeVoices++;
    setTimeout(function () {
      activeVoices = Math.max(0, activeVoices - 1);
    }, Math.max(20, (duration || 0.2) * 1000 + 20));
  }

  function osc(type, freq, duration, gainValue, startOffset) {
    var c = ctx;
    if (!c || !master) return;
    var now = c.currentTime + (startOffset || 0);
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainValue || 0.08, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    o.connect(g);
    g.connect(master);
    o.start(now);
    o.stop(now + duration + 0.02);
    voice(now, duration);
  }

  function noise(duration, gainValue, filterType, freq, endFreq) {
    if (!ctx || !master) return;
    var c = ctx;
    var length = Math.max(1, Math.floor(c.sampleRate * duration));
    var buffer = c.createBuffer(1, length, c.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    var source = c.createBufferSource();
    var filter = c.createBiquadFilter();
    var gain = c.createGain();
    var now = c.currentTime;
    source.buffer = buffer;
    filter.type = filterType || "bandpass";
    filter.frequency.setValueAtTime(freq || 500, now);
    if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    gain.gain.setValueAtTime(gainValue || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
    voice(now, duration);
  }

  function vibrate(id) {
    var s = settings();
    if (s.hapticsEnabled === false || silent || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
    var pattern = null;
    if (id === "green") pattern = [25];
    else if (id === "block" || id === "dunk") pattern = [40, 20, 30];
    else if (id === "foul") pattern = [35];
    else if (id === "buzzer" || id === "buzzerBeater") pattern = [60, 30, 80];
    if (pattern) {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  }

  function play(id) {
    if (!canPlay(id)) return false;
    if (!createContext()) return false;
    unlock();
    updateVolume();
    if (!ctx || ctx.state === "closed") return false;

    if (id === "bounce") {
      var o = ctx.createOscillator();
      var g = ctx.createGain();
      var now = ctx.currentTime;
      o.type = "triangle";
      o.frequency.setValueAtTime(145, now);
      o.frequency.exponentialRampToValueAtTime(58, now + 0.09);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.09, now + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
      o.connect(g); g.connect(master);
      o.start(now); o.stop(now + 0.11);
      noise(0.025, 0.04, "bandpass", 350);
      voice(now, 0.11);
    } else if (id === "swish" || id === "crowd") {
      noise(id === "swish" ? 0.22 : 1.2, id === "swish" ? 0.09 : 0.055, "lowpass", id === "swish" ? 2400 : 900, id === "swish" ? 900 : 700);
    } else if (id === "rim") {
      osc("sine", 410, 0.14, 0.07); osc("sine", 685, 0.14, 0.045, 0.004); noise(0.025, 0.025, "bandpass", 1800);
    } else if (id === "green") {
      osc("sine", 523, 0.26, 0.07); osc("sine", 659, 0.21, 0.045, 0.08); osc("sine", 784, 0.16, 0.04, 0.16);
    } else if (id === "whistle") {
      osc("sine", 2850, 0.32, 0.05); noise(0.32, 0.012, "bandpass", 1800);
    } else if (id === "buzzer") {
      osc("sawtooth", 148, 0.38, 0.055); osc("sawtooth", 152, 0.38, 0.055);
    } else if (id === "block") {
      var c = ctx, t = c.currentTime, bo = c.createOscillator(), bg = c.createGain();
      bo.type = "triangle"; bo.frequency.setValueAtTime(180, t); bo.frequency.exponentialRampToValueAtTime(50, t + 0.12);
      bg.gain.setValueAtTime(0.09, t); bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      bo.connect(bg); bg.connect(master); bo.start(t); bo.stop(t + 0.14); noise(0.03, 0.03, "highpass", 1800);
      voice(t, 0.14);
    } else if (id === "steal") {
      noise(0.11, 0.06, "bandpass", 1200, 400);
    } else if (id === "uiClick") {
      osc("sine", 520, 0.035, 0.012);
    }
    vibrate(id);
    return true;
  }

  function setSilent(value) {
    silent = !!value;
  }

  if (typeof document !== "undefined") {
    var unlockGesture = function () { unlock(); };
    document.addEventListener("pointerdown", unlockGesture, { passive: true });
    document.addEventListener("keydown", unlockGesture);
  }

  return {
    play: play,
    unlock: unlock,
    updateVolume: updateVolume,
    setSilent: setSilent
  };
})();
