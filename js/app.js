import { ARCHETYPES, DEFAULT_ATTRIBUTES, ATTRIBUTE_UPGRADES, BADGES, narrativeEvents, decisionCard } from "./data.js";
import { loadState, saveState, resetState } from "./state.js";
import { TimingMeter } from "./timing.js";
import { sound, isMuted, setMuted } from "./audio.js";

const screen = document.querySelector("#screen");
const hud = document.querySelector("#careerHud");
let state = loadState();
let courtScene = null;
let activeTimingStop=null;

const TEAMS = ["Riverside RIV", "Wolves WLV", "Metro MET", "Coast CST", "Kings KNG", "Bulls BLL", "Stars STR", "Nights NT"];

const toast = message => {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 2200);
};

document.querySelector("#audioToggle")?.addEventListener("click", () => {
  setMuted(!isMuted());
  updateHud();
});

function ovr(player) {
  if (!player) return "--";
  const values = Object.values(player.attributes);
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
}

function updateHud() {
  if (!state.player) return;
  hud.classList.remove("hidden");
  document.querySelector("#hudOvr").textContent = ovr(state.player);
  document.querySelector("#hudVc").textContent = state.vc;
  document.querySelector("#hudXp").textContent = state.xp;
  document.querySelector("#hudEnergy").textContent = `${state.energy}%`;
  document.querySelector("#hudRecord").textContent = `${state.record.w}-${state.record.l}`;
  const audioButton=document.querySelector("#audioToggle");
  if(audioButton){ audioButton.textContent=isMuted?"Audio: OFF":"Audio: ON"; audioButton.setAttribute("aria-pressed",String(!isMuted())); }
}

function startScreen() {
  hud.classList.add("hidden");
  screen.innerHTML = `
    <section class="hero">
      <h1>COURT <span>DESTINY</span></h1>
      <p>Career Mode</p>
      <button class="primary" id="begin">Crear jugador</button>
    </section>`;
  document.querySelector("#begin").addEventListener("click", createScreen);
}

function createScreen() {
  screen.innerHTML = `
    <section class="panel">
      <h1>Crear jugador</h1>
      <div class="grid create">
        <label>Nombre<input id="name" value="Alex Rivers" maxlength="24"></label>
        <label>Posición<select id="position"><option>Base</option><option>Escolta</option><option>Alero</option><option>Ala-Pívot</option><option>Pívot</option></select></label>
        <label>Altura (cm)<input id="height" type="number" value="193" min="170" max="225"></label>
        <label>Peso (kg)<input id="weight" type="number" value="88" min="65" max="150"></label>
        <label>Envergadura (cm)<input id="wingspan" type="number" value="201" min="170" max="235"></label>
        <label>Arquetipo<select id="archetype">${Object.keys(ARCHETYPES).map(a => `<option>${a}</option>`).join("")}</select></label>
      </div>
      <div class="actions"><button class="primary" id="create">Iniciar carrera</button></div>
    </section>`;
  document.querySelector("#create").addEventListener("click", () => {
    const name = document.querySelector("#name").value.trim();
    if (!name) return toast("Escribe un nombre");
    state.player = {
      name,
      position: document.querySelector("#position").value,
      height: Number(document.querySelector("#height").value),
      weight: Number(document.querySelector("#weight").value),
      wingspan: Number(document.querySelector("#wingspan").value),
      archetype: document.querySelector("#archetype").value,
      attributes: { ...DEFAULT_ATTRIBUTES }
    };
    const archetype = state.player.archetype;
    if (archetype.includes("Shooter")) state.player.attributes.three = 81;
    if (archetype === "Playmaker") { state.player.attributes.passing = 84; state.player.attributes.ballHandling = 82; }
    if (archetype === "Lockdown Defender") state.player.attributes.perimeterDefense = 84;
    saveState(state);
    initializeSeason();
    careerScreen();
  });
}

function initializeSeason() {
  if (state.schedule.length) return;
  state.standings = TEAMS.map((name, i) => ({ name, w:0, l:0, pf:0, pa:0, i }));
  state.schedule = Array.from({length:20}, (_, i) => {
    const opponentIndex = (i * 3 + 2) % (TEAMS.length - 1);
    const opponent = TEAMS[opponentIndex + (opponentIndex >= 0 ? 1 : 0)];
    return { game:i + 1, opponent, location:i % 2 ? "Local" : "Visitante", played:false, result:null };
  });
  state.seasonGame = 0;
  saveState(state);
}

function careerScreen() {
  initializeSeason();
  updateHud();
  const p = state.player;
  screen.innerHTML = `
    <nav class="career-nav">
      <button class="secondary active" data-nav="career">Carrera</button>
      <button class="secondary" data-nav="progress">Progresión</button>
      <button class="secondary" data-nav="events">Eventos</button>
      <button class="secondary" data-nav="schedule">Temporada</button>
    </nav>
    <section class="career-grid">
      <aside class="panel player-card">
        <div class="avatar">🏀</div>
        <h2>${p.name}</h2>
        <div>${p.position} · ${p.archetype}</div>
        <div class="metric-row">
          <div class="metric"><small>OVR</small><strong>${ovr(p)}</strong></div>
          <div class="metric"><small>PTS</small><strong>${(state.seasonStats.pts / Math.max(1,state.seasonStats.gp)).toFixed(1)}</strong></div>
          <div class="metric"><small>GP</small><strong>${state.seasonStats.gp}</strong></div>
        </div>
        <div class="relations"><small>Entrenador ${state.relations.coach} · Química ${state.relations.chemistry} · Fans ${state.relations.fans}</small></div>
        <div class="relations"><small>Career: ${(state.careerTotals.pts/Math.max(1,state.careerTotals.gp)).toFixed(1)} PPG · ${state.careerTotals.gp} GP</small></div>
        <button class="secondary" id="reset" style="margin-top:14px;width:100%">Nueva carrera</button>
      </aside>
      <section class="panel event-card">
        <h2>Resumen de carrera</h2>
        <p>XP disponible: <strong>${state.xp}</strong> · Próximo partido: <strong>${state.schedule[state.seasonGame]?.opponent || "Temporada finalizada"}</strong></p>
        ${state.decisionDone ? `<p>Tu última decisión ya fue registrada.</p>` : `
          <h3>${decisionCard.title}</h3>
          <div class="event-options">
            ${decisionCard.options.map(o => `<button class="option" data-option="${o.id}">${o.label}</button>`).join("")}
          </div>
        `}
        <div class="actions"><button class="primary" data-nav="schedule">Ir a temporada</button></div>
      </section>
    </section>`;
  document.querySelector("#reset")?.addEventListener("click", () => {
    state = resetState();
    startScreen();
  });
  document.querySelectorAll("[data-option]").forEach(button => button.addEventListener("click", () => {
    const option = decisionCard.options.find(o => o.id === button.dataset.option);
    const effect = option.effect;
    state.vc += effect.vc || 0;
    state.energy = Math.max(0, Math.min(100, state.energy + (effect.energy || 0)));
    state.relations.coach += effect.coach || 0;
    state.relations.fans += effect.fans || 0;
    state.player.attributes.freeThrows = (state.player.attributes.freeThrows || 70) + (effect.ft || 0);
    state.decisionDone = true;
    saveState(state);
    toast("Decisión registrada");
    careerScreen();
  }));
  document.querySelectorAll("[data-nav]").forEach(button => button.addEventListener("click", () => {
    const nav = button.dataset.nav;
    if (nav === "career") careerScreen();
    if (nav === "progress") progressionScreen();
    if (nav === "events") eventsScreen();
    if (nav === "schedule") scheduleScreen();
  }));
}

function progressionScreen() {
  updateHud();
  const attributeRows = ATTRIBUTE_UPGRADES.map(([key,label]) => `
    <div class="upgrade-row">
      <div><strong>${label}</strong><small>${state.player.attributes[key] ?? 70}</small></div>
      <button class="secondary" data-upgrade="${key}" ${ (state.player.attributes[key] ?? 70) >= 99 ? "disabled" : "" }>Subir · 100 VC / 20 XP</button>
    </div>`).join("");
  const badgeRows = BADGES.map(b => {
    const owned = state.badges.includes(b.id);
    return `<article class="badge-card ${owned ? "owned" : ""}">
      <h3>${b.name}</h3><p>${b.text}</p>
      <small>${b.effect}</small>
      <button class="${owned ? "secondary" : "primary"}" data-badge="${b.id}" ${owned ? "disabled" : ""}>${owned ? "Desbloqueada" : `Desbloquear · ${b.costVc} VC / ${b.costXp} XP`}</button>
    </article>`;
  }).join("");
  screen.innerHTML = `
    <nav class="career-nav">
      <button class="secondary" data-nav="career">Carrera</button><button class="secondary active" data-nav="progress">Progresión</button>
      <button class="secondary" data-nav="events">Eventos</button><button class="secondary" data-nav="schedule">Temporada</button>
    </nav>
    <section class="panel">
      <h1>Árbol de atributos</h1><p class="subtitle">VC: ${state.vc} · XP: ${state.xp}</p>
      <div class="upgrade-list">${attributeRows}</div>
    </section>
    <section class="panel badges-section"><h1>Insignias</h1><div class="badge-grid">${badgeRows}</div></section>`;
  wireNav();
  document.querySelectorAll("[data-upgrade]").forEach(button => button.addEventListener("click", () => {
    const key = button.dataset.upgrade;
    const value = state.player.attributes[key] ?? 70;
    if (value >= 99 || state.vc < 100 || state.xp < 20) return toast("Necesitas 100 VC y 20 XP");
    state.vc -= 100; state.xp -= 20; state.player.attributes[key] = Math.min(99, value + 1);
    saveState(state); toast("Atributo mejorado"); progressionScreen();
  }));
  document.querySelectorAll("[data-badge]").forEach(button => button.addEventListener("click", () => {
    const badge = BADGES.find(b => b.id === button.dataset.badge);
    if (state.badges.includes(badge.id)) return;
    if (state.vc < badge.costVc || state.xp < badge.costXp) return toast(`Necesitas ${badge.costVc} VC y ${badge.costXp} XP`);
    state.vc -= badge.costVc; state.xp -= badge.costXp; state.badges.push(badge.id);
    saveState(state); toast(`${badge.name} desbloqueada`); progressionScreen();
  }));
}

function wireNav() {
  document.querySelectorAll("[data-nav]").forEach(button => button.addEventListener("click", () => {
    const nav = button.dataset.nav;
    if (nav === "career") careerScreen();
    if (nav === "progress") progressionScreen();
    if (nav === "events") eventsScreen();
    if (nav === "schedule") scheduleScreen();
  }));
}

function applyEventEffect(effect) {
  if (effect.vc !== undefined) state.vc = Math.max(0, state.vc + effect.vc);
  if (effect.xp !== undefined) state.xp = Math.max(0, state.xp + effect.xp);
  if (effect.energy !== undefined) state.energy = Math.max(0, Math.min(100, state.energy + effect.energy));
  if (effect.coach !== undefined) state.relations.coach = Math.max(0, Math.min(100, state.relations.coach + effect.coach));
  if (effect.fans !== undefined) state.relations.fans = Math.max(0, Math.min(100, state.relations.fans + effect.fans));
  if (effect.chemistry !== undefined) state.relations.chemistry = Math.max(0, Math.min(100, state.relations.chemistry + effect.chemistry));
  if (effect.attributes) Object.entries(effect.attributes).forEach(([key,value]) => state.player.attributes[key] = Math.max(0, Math.min(99, (state.player.attributes[key] ?? 70) + value)));
}

function eventsScreen() {
  const seen = state.eventIndex || 0;
  const event = narrativeEvents[seen % narrativeEvents.length];
  screen.innerHTML = `
    <nav class="career-nav"><button class="secondary" data-nav="career">Carrera</button><button class="secondary" data-nav="progress">Progresión</button><button class="secondary active" data-nav="events">Eventos</button><button class="secondary" data-nav="schedule">Temporada</button></nav>
    <section class="panel event-card">
      <h1>${event.title}</h1><p>${event.text}</p>
      <div class="event-options">${event.options.map(([label,effect],i) => `<button class="option" data-event-option="${i}">${label}</button>`).join("")}</div>
    </section>
    <section class="panel"><h3>Efectos actuales</h3><p>Entrenador ${state.relations.coach} · Fans ${state.relations.fans} · Química ${state.relations.chemistry} · Energía ${state.energy}%</p></section>`;
  wireNav();
  document.querySelectorAll("[data-event-option]").forEach(button => button.addEventListener("click", () => {
    applyEventEffect(event.options[Number(button.dataset.eventOption)][1]);
    state.eventIndex = seen + 1;
    saveState(state); toast("Consecuencia registrada"); eventsScreen();
  }));
}

function scheduleScreen() {
  initializeSeason();
  simulateOtherGames();
  if (state.seasonGame >= state.schedule.length && !state.seasonComplete) {
    state.seasonComplete=true; saveState(state); seasonAwardsScreen(); return;
  }
  if (state.seasonComplete && !state.playoffPhase) {
    renderPostseason("semifinal");
    return;
  }
  if (state.seasonComplete && ["semifinal","final","champion","semifinal-eliminated","final-eliminated"].includes(state.playoffPhase)) {
    renderPostseason(state.playoffPhase);
    return;
  }
  const scheduleRows = state.schedule.map((game,i) => `
    <tr class="${i === state.seasonGame ? "next-game" : ""}"><td>${game.game}</td><td>${game.opponent}</td><td>${game.location}</td><td>${game.played ? game.result : (i === state.seasonGame ? "PRÓXIMO" : "—")}</td></tr>`).join("");
  const standings = [...state.standings].sort((a,b) => (b.w-b.l)-(a.w-a.l)).map((team,i) => `<tr><td>${i+1}</td><td>${team.name}</td><td>${team.w}</td><td>${team.l}</td></tr>`).join("");
  const next = state.schedule[state.seasonGame];
  screen.innerHTML = `
    <nav class="career-nav"><button class="secondary" data-nav="career">Carrera</button><button class="secondary" data-nav="progress">Progresión</button><button class="secondary" data-nav="events">Eventos</button><button class="secondary active" data-nav="schedule">Temporada</button></nav>
    <section class="schedule-grid">
      <section class="panel"><h1>Calendario</h1>${next ? `<div class="next-match"><strong>${next.opponent}</strong><small>${next.location}</small><div class="actions"><button class="primary" id="playNext">Jugar interactivo</button><button class="secondary" id="keyMoment">Simular hasta momento clave</button></div></div>` : "<h2>Temporada finalizada</h2>"}
      <div class="table-wrap"><table><thead><tr><th>#</th><th>Rival</th><th>Condición</th><th>Resultado</th></tr></thead><tbody>${scheduleRows}</tbody></table></div></section>
      <section class="panel"><h1>Tabla de posiciones</h1><table><thead><tr><th>#</th><th>Equipo</th><th>G</th><th>P</th></tr></thead><tbody>${standings}</tbody></table></section>
    </section>`;
  wireNav();
  document.querySelector("#playNext")?.addEventListener("click", () => gameScreen(false));
  document.querySelector("#keyMoment")?.addEventListener("click", () => gameScreen(true));
}

function renderPostseason(phase) {
  const title=phase==="semifinal"?"Semifinal":phase==="final"?"Final":phase==="champion"?"Campeón":phase.includes("eliminated")?"Eliminado":"Playoffs";
  const finished=["champion","semifinal-eliminated","final-eliminated"].includes(phase);
  screen.innerHTML=`
    <nav class="career-nav"><button class="secondary" data-nav="career">Carrera</button><button class="secondary" data-nav="schedule">Temporada</button></nav>
    <section class="panel postseason"><h1>Playoffs · ${title}</h1>
      ${finished?`<p>${phase==="champion"?"Campeonato conseguido.":"Tu carrera terminó esta ronda."}</p><button class="primary" id="seasonTwo">Iniciar Temporada 2</button>`:`<p>Mayor dificultad de timing. La victoria otorga bonificación adicional de VC/XP.</p><button class="primary" id="playoffGame">Jugar ${title}</button>`}
    </section>`;
  wireNav();
  document.querySelector("#playoffGame")?.addEventListener("click",()=>gameScreen(false,phase));
  document.querySelector("#seasonTwo")?.addEventListener("click",startSeasonTwo);
}

function startSeasonTwo(){
  state.season++;
  state.seasonStats={gp:0,pts:0,reb:0,ast:0,stl:0,blk:0,fga:0,fgm:0,tpa:0,tpm:0,fta:0,ftm:0};
  state.schedule=[];
  state.standings=[];
  state.seasonGame=0;
  state.playoffPhase=null;
  state.seasonComplete=false;
  initializeSeason();
  saveState(state);
  careerScreen();
}

function seasonAwardsScreen() {
  const gp=Math.max(1,state.seasonStats.gp);
  const ppg=state.seasonStats.pts/gp;
  const rpg=state.seasonStats.reb/gp;
  const apg=state.seasonStats.ast/gp;
  const defensive=state.seasonStats.stl+state.seasonStats.blk;
  const mvp=ppg>=18?"Tu jugador":state.standings[0]?.name||"Estrella rival";
  const rookie=state.season===1?"Tu jugador":"Candidato rival";
  const dpoy=defensive>=gp*.8?"Tu jugador":"Defensor rival";
  screen.innerHTML=`
    <nav class="career-nav"><button class="secondary active" data-nav="career">Carrera</button><button class="secondary" data-nav="schedule">Temporada</button></nav>
    <section class="panel awards"><h1>Premios de la Temporada ${state.season}</h1>
      <div class="award-grid">
        <article><small>MVP</small><strong>${mvp}</strong></article>
        <article><small>Novato del Año</small><strong>${rookie}</strong></article>
        <article><small>Defensor del Año</small><strong>${dpoy}</strong></article>
        <article><small>All-NBA</small><strong>${ppg>=14?"Tu jugador":"Mención honorable"}</strong></article>
      </div>
      <p>${ppg.toFixed(1)} PTS · ${rpg.toFixed(1)} REB · ${apg.toFixed(1)} AST</p>
      <button class="primary" id="startPlayoffs">Ir a Playoffs</button>
    </section>`;
  wireNav();
  document.querySelector("#startPlayoffs").addEventListener("click",()=>{ state.playoffPhase="semifinal"; saveState(state); renderPostseason("semifinal"); });
}

function simulateOtherGames() {
  // Avance ligero de rivales; se ejecuta una vez por llamada a la pantalla.
  if (state.schedule.some(g => g.simulated)) return;
  state.standings.forEach(team => {
    if (team.name !== "Riverside RIV") {
      const w = 5 + Math.floor(Math.random()*8);
      team.w = w; team.l = 20-w;
    }
  });
  saveState(state);
}

async function mountCourt(container) {
  courtScene?.dispose?.();
  courtScene = null;
  container.innerHTML = '<div class="court-fallback"><span>TACTICAL VIEW</span></div>';
  try {
    const module = await import("./court3d.js");
    const scene = await module.initCourt3D(container);
    courtScene = scene;
  } catch {
    container.innerHTML = '<div class="court-fallback"><span>TACTICAL VIEW</span></div>';
    courtScene = null;
  }
}

function gameScreen(simToKey = false, playoffPhase=null) {
  updateHud();
  screen.innerHTML = `
    <section class="scoreboard"><span>RIV</span><strong id="score">0 - 0</strong><span>WLV</span></section>
    <section class="court-stage" id="courtStage">
      <div id="courtCanvas" class="court-canvas"></div>
      <div class="court-fallback tactical-fallback"><span>TACTICAL VIEW</span></div>
      <section class="panel live-panel game-overlay" id="live"></section>
      <button class="view-toggle" id="viewToggle">Vista 3D / Vista Táctica</button>
    </section>
    <section class="boxscore panel" id="boxscore"></section>`;
  mountCourt(document.querySelector("#courtCanvas")).then(() => {
    if (!courtScene) document.querySelector("#courtStage").classList.add("tactical");
  });
  document.querySelector("#viewToggle").addEventListener("click", () => {
    const stage = document.querySelector("#courtStage");
    stage.classList.toggle("tactical");
  });
  const game = {
    moments: simToKey ? 1 : 5,
    current: 0,
    home: simToKey ? 48 + Math.floor(Math.random()*25) : 0,
    away: simToKey ? 48 + Math.floor(Math.random()*25) : 0,
    stats: { pts: 0, reb: 0, ast: 0, stl: 0, blk: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0 },
    finished: false,
    simToKey,
    playoffPhase
  };
  if (simToKey) document.querySelector("#score").textContent = `${game.home} - ${game.away}`;
  nextMoment(game);
}

const actions = [
  { id:"three", label:"Pedir bloqueo y tirar", detail:"Tiro de 3 · timing" },
  { id:"drive", label:"Atacar el aro", detail:"Tiro al aro · timing" },
  { id:"steal", label:"Forzar robo en línea", detail:"Defensa · timing" },
  { id:"pass", label:"Doblar al tirador", detail:"Pasar · acción táctica" }
];

function nextMoment(game) {
  if (game.current >= game.moments) return finishGame(game);
  const live = document.querySelector("#live");
  live.innerHTML = `
    <h2>Momento clave ${game.current + 1}/${game.moments}</h2>
    <div class="subtitle">${game.current % 2 ? "Defensa en el último cuarto" : "Transición después de rebote"}</div>
    <div class="tactical-options">${actions.map(a => `<button class="option" data-action="${a.id}"><strong>${a.label}</strong><br><small>${a.detail}</small></button>`).join("")}</div>
    <div id="timingArea"></div>`;
  document.querySelectorAll("[data-action]").forEach(button => button.addEventListener("click", () => chooseAction(game, button.dataset.action)));
}

function chooseAction(game, actionId) {
  sound("dribble");
  if (actionId === "pass") {
    game.stats.ast++;
    game.away += Math.random() > .55 ? 2 : 0;
    toast("Pase realizado · +1 asistencia");
    game.current++;
    updateScore(game);
    setTimeout(() => nextMoment(game), 500);
    return;
  }
  const area = document.querySelector("#timingArea");
  const greenBonus = badgeGreenBonus();
  area.innerHTML = `
    <div class="timing">
      <div class="subtitle" id="grade">Frena en la zona verde</div>
      <div class="timing-track" id="track"><div class="green"></div><div class="timing-marker" id="marker"></div></div>
    </div>
    <button class="primary stop-button" id="stop">DETENER</button>`;
  const duration=game.playoffPhase==="final"?1350:game.playoffPhase==="semifinal"?1500:1700;
  const meter = new TimingMeter(document.querySelector("#track"), document.querySelector("#marker"), duration);
  const green = area.querySelector(".green");
  green.style.width = `${12 + greenBonus * 100}%`;
  green.style.left = `${70 - (12 + greenBonus * 100) / 2}%`;
  meter.start();
  let stopped=false;
  const stopTiming=()=>{
    if(stopped)return;
    stopped=true;
    window.removeEventListener("keydown",keyStop);
    stage.removeEventListener("pointerdown",stageStop);
    activeTimingStop=null;
    const timing = meter.stop(greenBonus);
    document.querySelector("#grade").textContent = timing.grade;
    resolveAction(game, actionId, timing);
  };
  const stopButton=document.querySelector("#stop");
  const stage=document.querySelector("#courtStage");
  const keyStop=e=>{ if(e.code==="Space"){ e.preventDefault(); stopTiming(); } };
  const stageStop=e=>{ if(e.target.closest("#viewToggle"))return; stopTiming(); };
  stopButton.onclick=stopTiming;
  window.addEventListener("keydown",keyStop);
  stage.addEventListener("pointerdown",stageStop);
  activeTimingStop=stopTiming;
}

function badgeGreenBonus() {
  let bonus = 0;
  if (state.badges.includes("limitless")) bonus += .03;
  if (state.badges.includes("glove")) bonus += .04;
  if (state.badges.includes("ankle")) bonus += .025;
  return bonus;
}

function resolveAction(game, actionId, timing) {
  const p = state.player.attributes;
  if (actionId === "steal") {
    const glove = state.badges.includes("glove") ? .08 : 0;
    const clamp = state.badges.includes("clamp") ? .025 : 0;
    const stealSuccess = Math.random() < Math.min(.82, ((p.steal + p.perimeterDefense) / 200) * timing.quality + glove + clamp);
    game.stats.stl += stealSuccess ? 1 : 0;
    courtScene?.animateSteal(stealSuccess && timing.grade === "GREEN");
    if(timing.grade==="Mal timing") sound("whistle");
  } else {
    const isThree = actionId === "three";
    const rating = isThree ? p.three : p.close;
    let badgeBonus = 0;
    if (isThree && state.badges.includes("deadeye")) badgeBonus += .025;
    if (isThree && state.badges.includes("limitless")) badgeBonus += .03;
    if (!isThree && state.badges.includes("posterizer")) badgeBonus += .025;
    const ankle = !isThree && state.badges.includes("ankle") ? .025 : 0;
    const chance = Math.max(.08, Math.min(.82, (rating / 100) * timing.quality + badgeBonus + ankle + (Math.random() - .5) * .18));
    const made = Math.random() < chance;
    courtScene?.animateShot(made, timing.grade === "GREEN", isThree);
    if(made){
      if(timing.grade==="GREEN") sound("swish");
      if(game.current>=game.moments-1 || game.playoffPhase) sound("clutch");
    }else sound("rim");
    if (isThree) { game.stats.tpa++; if (made) { game.stats.tpm++; game.stats.fgm++; game.stats.pts += 3; game.home += 3; } }
    else { game.stats.fga++; if (made) { game.stats.fgm++; game.stats.pts += 2; game.home += 2; } }
  }
  if (actionId === "steal") toast(timing.grade === "GREEN" ? "Robo limpio" : "Intento de robo resuelto");
  else toast(timing.grade === "GREEN" ? "Green release" : timing.grade);
  updateScore(game);
  game.current++;
  setTimeout(() => nextMoment(game), 650);
}

function updateScore(game) {
  document.querySelector("#score").textContent = `${game.home} - ${game.away}`;
}

function finishGame(game) {
  const won = game.home >= game.away;
  state.record[won ? "w" : "l"]++;
  state.energy = Math.max(0, state.energy - 10);
  state.seasonStats.gp++;
  ["pts","reb","ast","stl","blk"].forEach(k => state.seasonStats[k] += game.stats[k] || 0);
  state.seasonStats.fga += game.stats.fga + game.stats.tpa;
  state.seasonStats.fgm += game.stats.fgm;
  state.seasonStats.tpa += game.stats.tpa;
  state.seasonStats.tpm += game.stats.tpm;
  state.vc += 100 + game.stats.pts * 2;
  state.xp += 40 + game.stats.pts;
  ["pts","reb","ast","stl","blk"].forEach(k => state.careerTotals[k]=(state.careerTotals[k]||0)+(game.stats[k]||0));
  state.careerTotals.gp=(state.careerTotals.gp||0)+1;
  state.careerTotals.fga=(state.careerTotals.fga||0)+game.stats.fga+game.stats.tpa;
  state.careerTotals.fgm=(state.careerTotals.fgm||0)+game.stats.fgm;
  state.careerTotals.tpa=(state.careerTotals.tpa||0)+game.stats.tpa;
  state.careerTotals.tpm=(state.careerTotals.tpm||0)+game.stats.tpm;
  if(game.playoffPhase){
    if(won){
      state.vc+=game.playoffPhase==="final"?1000:500;
      state.xp+=game.playoffPhase==="final"?150:100;
      state.playoffPhase=game.playoffPhase==="semifinal"?"final":"champion";
    }else{
      state.playoffPhase=game.playoffPhase==="semifinal"?"semifinal-eliminated":"final-eliminated";
    }
  }else{
    const next = state.schedule[state.seasonGame];
    if (next) {
      next.played = true;
      next.result = `${game.home}-${game.away} ${won ? "V" : "D"}`;
      const own = state.standings.find(t => t.name === "Riverside RIV");
      if (own) { own.w += won ? 1 : 0; own.l += won ? 0 : 1; }
      state.seasonGame++;
    }
  }
  saveState(state);
  updateHud();
  document.querySelector("#live").innerHTML = `
    <h2>${won ? "Victoria" : "Derrota"} ${game.home}-${game.away}</h2>
    <p class="subtitle">${game.stats.pts} PTS · ${game.stats.ast} AST · ${game.stats.stl} STL</p>
    <button class="primary" id="career">Volver a carrera</button>`;
  document.querySelector("#career").onclick = game.playoffPhase?scheduleScreen:careerScreen;
  document.querySelector("#boxscore").innerHTML = `
    <h2>Box Score</h2>
    <table>
      <thead><tr><th>Jugador</th><th>PTS</th><th>REB</th><th>AST</th><th>STL</th><th>FG</th><th>3P</th></tr></thead>
      <tbody><tr><td>${state.player.name}</td><td>${game.stats.pts}</td><td>${game.stats.reb}</td><td>${game.stats.ast}</td><td>${game.stats.stl}</td><td>${game.stats.fgm}-${game.stats.fga + game.stats.tpa}</td><td>${game.stats.tpm}-${game.stats.tpa}</td></tr></tbody>
    </table>`;
}

if (state.player) careerScreen();
else startScreen();
