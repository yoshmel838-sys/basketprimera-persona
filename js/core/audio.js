window.CD = window.CD || {};

// Fase 8: Efectos de sonido generados con Web Audio API (sin archivos externos ni CDNs).
// Nota: no modifica el archivo heredado js/audio.js.
CD.audio = (function () {
  var ctx = null;

  function isEnabled() {
    return !(CD.state && CD.state.settings && CD.state.settings.soundEnabled === false);
  }

  function getContext() {
    if (!isEnabled()) return null;
    if (ctx) {
      if (ctx.state === "suspended" && typeof ctx.resume === "function") {
        try { ctx.resume(); } catch (e) {}
      }
      return ctx;
    }
    var AudioCtx = (typeof window !== "undefined") && (window.AudioContext || window.webkitAudioContext);
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(freq, endFreq, dur, type, vol, delay) {
    var c = getContext();
    if (!c) return false;
    try {
      var now = (c.currentTime || 0) + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq && osc.frequency.exponentialRampToValueAtTime) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
      }
      gain.gain.setValueAtTime(Math.max(0.001, vol || 0.08), now);
      if (gain.gain.exponentialRampToValueAtTime) {
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      }
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
      return true;
    } catch (e) {
      return false;
    }
  }

  function play(name) {
    if (!isEnabled()) return false;
    if (name === "click") return tone(520, 420, 0.045, "triangle", 0.04);
    if (name === "green") {
      tone(660, 880, 0.09, "triangle", 0.08, 0);
      return tone(990, 1320, 0.14, "sine", 0.09, 0.06);
    }
    if (name === "swish") {
      tone(440, 620, 0.10, "sine", 0.06, 0);
      return tone(880, 560, 0.12, "triangle", 0.05, 0.05);
    }
    if (name === "miss") return tone(150, 75, 0.14, "sawtooth", 0.06);
    if (name === "whistle") {
      tone(2400, 2250, 0.12, "sine", 0.05, 0);
      return tone(2350, 2500, 0.14, "sine", 0.05, 0.13);
    }
    if (name === "buzzer") return tone(140, 118, 0.45, "sawtooth", 0.08);
    if (name === "takeover") {
      tone(330, 440, 0.12, "triangle", 0.07, 0);
      tone(440, 660, 0.14, "triangle", 0.08, 0.08);
      return tone(660, 880, 0.22, "sine", 0.09, 0.16);
    }
    return false;
  }

  return {
    isEnabled: isEnabled,
    unlock: function () { return !!getContext(); },
    play: play
  };
})();
