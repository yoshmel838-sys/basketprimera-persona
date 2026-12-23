let context = null;

export function setMuted(muted) {
  if (context && muted) context.suspend();
  if (context && !muted) context.resume();
  localStorage.setItem("courtDestinyMuted", String(muted));
}

export function isMuted() {
  return localStorage.getItem("courtDestinyMuted") === "true";
}

function ensureContext() {
  if (isMuted()) return null;
  if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
  if (context.state === "suspended") context.resume();
  return context;
}

function oscillator(freq, duration, type="sine", gain=.05, endFreq=null) {
  const ctx=ensureContext(); if(!ctx) return;
  const osc=ctx.createOscillator(), volume=ctx.createGain();
  osc.type=type; osc.frequency.setValueAtTime(freq,ctx.currentTime);
  if(endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq,ctx.currentTime+duration);
  volume.gain.setValueAtTime(gain,ctx.currentTime);
  volume.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);
  osc.connect(volume).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime+duration);
}

export function sound(name) {
  if(name==="dribble"){ oscillator(150,.07,"sine",.035,90); oscillator(110,.05,"triangle",.018,70); }
  if(name==="swish"){ oscillator(900,.22,"triangle",.045,1400); oscillator(1200,.16,"sine",.025,700); }
  if(name==="rim"){ oscillator(780,.32,"square",.025,420); oscillator(520,.25,"triangle",.02,260); }
  if(name==="whistle"){ oscillator(2100,.18,"square",.025,1800); setTimeout(()=>oscillator(2200,.16,"square",.02,1900),180); }
  if(name==="crowd"){
    const ctx=ensureContext(); if(!ctx)return;
    [0,70,140,210].forEach((delay,i)=>setTimeout(()=>oscillator(120+i*35,.35,"sawtooth",.018,90+i*20),delay));
  }
  if(name==="clutch"){ oscillator(440,.3,"triangle",.04,880); setTimeout(()=>sound("crowd"),120); }
}
