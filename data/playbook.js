window.CD = window.CD || {};
CD.data = CD.data || {};

// Fase 2A: Libro de jugadas completo. Los pesos de `attrs` suman 1.0 en cada jugada.
CD.data.plays = [
  // --- ATAQUE CON BALÓN ---
  {
    id: "iso", name: "Aislamiento", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "mid", timing: "shot", attrs: { handle: 0.4, mid: 0.4, iq: 0.2 },
    energyCost: 3.5, baseTurnover: 0.08, baseFoul: 0.09,
    advantage: "Duelo 1v1 contra defensor", risk: "Baja creación si hay ayuda",
    strongVs: ["man", "switch"], weakVs: ["double", "zone"],
    next: ["finish_shot", "drive_rim", "kick_out", "reset"]
  },
  {
    id: "pnr_attack", name: "Pick & Roll: atacar", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { handle: 0.4, layup: 0.4, iq: 0.2 },
    energyCost: 3.2, baseTurnover: 0.09, baseFoul: 0.10,
    advantage: "Genera ventaja hacia el aro", risk: "Robo si hay trampa",
    strongVs: ["drop", "man"], weakVs: ["switch", "double"],
    next: ["finish_layup", "pass_roll", "kick_out", "reset"]
  },
  {
    id: "pick_pop", name: "Pick & Pop", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "three", timing: "shot", attrs: { pass: 0.4, three: 0.4, iq: 0.2 },
    energyCost: 2.6, baseTurnover: 0.06, baseFoul: 0.05,
    advantage: "Abre la pintura y tira libre", risk: "Cambio defensivo anula ventaja",
    strongVs: ["drop", "zone"], weakVs: ["switch", "press"],
    next: ["finish_shot", "pass_pop", "kick_out", "reset"]
  },
  {
    id: "catch_shoot", name: "Catch & Shoot tras bloqueo", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "three", timing: "shot", attrs: { three: 0.6, offBall: 0.25, iq: 0.15 },
    energyCost: 2.2, baseTurnover: 0.04, baseFoul: 0.03,
    advantage: "Tiro rápido y eficiente", risk: "Closeout contestado",
    strongVs: ["drop", "man"], weakVs: ["switch", "press"],
    next: ["finish_shot", "extra_pass", "reset"]
  },
  {
    id: "step_back", name: "Step-back triple", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "three", timing: "shot", attrs: { three: 0.45, handle: 0.35, iq: 0.2 },
    energyCost: 3.4, baseTurnover: 0.07, baseFoul: 0.04,
    advantage: "Crea espacio propio", risk: "Difícil de embocar bajo fatiga",
    strongVs: ["drop"], weakVs: ["double", "press"],
    next: ["finish_shot", "kick_out", "reset"]
  },
  {
    id: "fadeaway", name: "Fadeaway en media", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "mid", timing: "shot", attrs: { mid: 0.5, post: 0.3, iq: 0.2 },
    energyCost: 3.0, baseTurnover: 0.05, baseFoul: 0.05,
    advantage: "Difícil de taponar", risk: "Porcentaje medio más bajo",
    strongVs: ["man", "switch"], weakVs: ["double"],
    next: ["finish_shot", "kick_out", "reset"]
  },
  {
    id: "hook_shot", name: "Gancho en el poste", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { post: 0.5, closeShot: 0.35, strength: 0.15 },
    energyCost: 3.0, baseTurnover: 0.06, baseFoul: 0.10,
    advantage: "Castiga emparejamiento pequeño", risk: "Ayuda interior rápida",
    strongVs: ["switch", "man"], weakVs: ["double", "zone"],
    next: ["finish_layup", "kick_out", "reset"]
  },
  {
    id: "spin_paint", name: "Giro a la pintura", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { handle: 0.35, layup: 0.4, speed: 0.25 },
    energyCost: 3.6, baseTurnover: 0.11, baseFoul: 0.11,
    advantage: "Supera al defensor en el aro", risk: "Alto riesgo de pérdida",
    strongVs: ["man", "drop"], weakVs: ["double", "zone"],
    next: ["finish_layup", "kick_out", "reset"]
  },
  {
    id: "layup", name: "Bandeja", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { layup: 0.55, speed: 0.25, handle: 0.2 },
    energyCost: 2.8, baseTurnover: 0.06, baseFoul: 0.12,
    advantage: "Alta eficiencia cerca del aro", risk: "Expuesto a tapón interior",
    strongVs: ["press", "man"], weakVs: ["drop", "zone"],
    next: ["finish_layup", "kick_out"]
  },
  {
    id: "floater", name: "Floater", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "mid", timing: "layup", attrs: { closeShot: 0.5, handle: 0.25, iq: 0.25 },
    energyCost: 2.6, baseTurnover: 0.05, baseFoul: 0.06,
    advantage: "Evita al protector del aro", risk: "Menor acierto que bandeja",
    strongVs: ["drop", "zone"], weakVs: ["switch"],
    next: ["finish_shot", "kick_out"]
  },
  {
    id: "dunk", name: "Volcada", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { dunk: 0.5, vertical: 0.3, speed: 0.2 },
    energyCost: 4.5, baseTurnover: 0.07, baseFoul: 0.16,
    minDunk: 70,
    advantage: "Máxima eficiencia + Takeover", risk: "Alto gasto de energía",
    strongVs: ["press", "switch"], weakVs: ["zone"],
    next: ["finish_layup", "kick_out"]
  },
  {
    id: "alley_oop", name: "Alley-oop", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { dunk: 0.45, pass: 0.35, vertical: 0.2 },
    energyCost: 4.2, baseTurnover: 0.14, baseFoul: 0.14,
    minDunk: 70,
    advantage: "Finalización imparable", risk: "Riesgo alto de pérdida",
    strongVs: ["drop", "double"], weakVs: ["zone", "man"],
    next: ["finish_layup", "reset"]
  },
  {
    id: "drive_kick", name: "Drive & Kick a la esquina", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "three", timing: "shot", attrs: { handle: 0.35, pass: 0.45, iq: 0.2 },
    energyCost: 3.0, baseTurnover: 0.08, baseFoul: 0.06,
    advantage: "Genera triple abierto", risk: "Interceptación en la línea",
    strongVs: ["double", "drop"], weakVs: ["switch", "press"],
    next: ["kick_out", "finish_layup", "reset"]
  },
  {
    id: "extra_pass", name: "Pase extra", side: "offense", category: "on_ball", needsBall: true,
    shotZone: null, timing: null, attrs: { pass: 0.6, iq: 0.4 },
    energyCost: 1.5, baseTurnover: 0.05, baseFoul: 0.02,
    advantage: "Mejora la calidad del tiro", risk: "Consume reloj de posesión",
    strongVs: ["double", "zone"], weakVs: ["press"],
    next: ["kick_out", "pass_roll", "reset"]
  },
  {
    id: "draw_foul", name: "Provocar falta", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "rim", timing: "layup", attrs: { layup: 0.4, strength: 0.35, iq: 0.25 },
    energyCost: 3.4, baseTurnover: 0.07, baseFoul: 0.28,
    advantage: "Tiros libres y bonus rival", risk: "Si no pitan, tiro forzado",
    strongVs: ["man", "press"], weakVs: ["zone"],
    next: ["finish_layup", "kick_out"]
  },
  {
    id: "buzzer_beater", name: "Tiro sobre la bocina", side: "offense", category: "on_ball", needsBall: true,
    shotZone: "three", timing: "shot", attrs: { clutch: 0.45, three: 0.35, iq: 0.2 },
    energyCost: 2.5, baseTurnover: 0.04, baseFoul: 0.04,
    advantage: "Agota el reloj de cuarto", risk: "Alta contestación defensiva",
    strongVs: ["drop"], weakVs: ["double", "press"],
    next: ["finish_shot"]
  },

  // --- ATAQUE SIN BALÓN ---
  {
    id: "backdoor_cut", name: "Backdoor cut", side: "offense", category: "off_ball", needsBall: false,
    shotZone: "rim", timing: "layup", attrs: { offBall: 0.45, speed: 0.35, iq: 0.2 },
    energyCost: 3.0, baseTurnover: 0.08, baseFoul: 0.08,
    advantage: "Bandeja libre tras corte", risk: "Pérdida si anticipan pase",
    strongVs: ["press", "man"], weakVs: ["zone", "drop"],
    next: ["finish_layup", "kick_out", "reset"]
  },
  {
    id: "off_screen", name: "Salir de bloqueo indirecto", side: "offense", category: "off_ball", needsBall: false,
    shotZone: "three", timing: "shot", attrs: { offBall: 0.45, three: 0.35, speed: 0.2 },
    energyCost: 2.8, baseTurnover: 0.05, baseFoul: 0.04,
    advantage: "Triple cómodo al recibir", risk: "Persecución física",
    strongVs: ["drop", "zone"], weakVs: ["switch"],
    next: ["finish_shot", "extra_pass", "reset"]
  },
  {
    id: "call_post", name: "Pedir balón en poste", side: "offense", category: "off_ball", needsBall: false,
    shotZone: "rim", timing: "layup", attrs: { post: 0.5, strength: 0.35, offBall: 0.15 },
    energyCost: 2.5, baseTurnover: 0.06, baseFoul: 0.09,
    advantage: "Ventaja física interior", risk: "Doble marca inmediata",
    strongVs: ["switch", "man"], weakVs: ["double"],
    next: ["finish_layup", "kick_out", "reset"]
  },
  {
    id: "call_perimeter", name: "Pedir balón en perímetro", side: "offense", category: "off_ball", needsBall: false,
    shotZone: "three", timing: "shot", attrs: { offBall: 0.4, handle: 0.3, iq: 0.3 },
    energyCost: 1.8, baseTurnover: 0.04, baseFoul: 0.03,
    advantage: "Retomas el control del ataque", risk: "Consume 2-3 s de reloj",
    strongVs: ["zone", "drop"], weakVs: ["press"],
    next: ["finish_shot", "drive_rim", "reset"]
  },
  {
    id: "set_screen", name: "Poner bloqueo", side: "offense", category: "off_ball", needsBall: false,
    shotZone: "rim", timing: "layup", attrs: { strength: 0.45, iq: 0.35, offBall: 0.2 },
    energyCost: 2.6, baseTurnover: 0.05, baseFoul: 0.07,
    advantage: "Libera al manejador", risk: "Posible falta en ataque",
    strongVs: ["man", "drop"], weakVs: ["switch"],
    next: ["pass_roll", "kick_out", "reset"]
  },
  {
    id: "off_rebound_crash", name: "Ir al rebote ofensivo", side: "offense", category: "off_ball", needsBall: false,
    shotZone: null, timing: "rebound", attrs: { offReb: 0.5, vertical: 0.3, strength: 0.2 },
    energyCost: 3.2, baseTurnover: 0.03, baseFoul: 0.08,
    advantage: "Segunda oportunidad (14s)", risk: "Contraataque rival si fallas",
    strongVs: ["zone", "drop"], weakVs: ["press"],
    next: ["finish_layup", "reset"]
  },

  // --- DEFENSA ---
  {
    id: "def_man", name: "1 contra 1 intenso", side: "defense", category: "defense", needsBall: false,
    timing: "defense", attrs: { perimeterD: 0.55, speed: 0.25, iq: 0.2 },
    energyCost: 3.2,
    advantage: "Reduce acierto del atacante", risk: "Más fatiga y falta personal"
  },
  {
    id: "def_closeout", name: "Closeout", side: "defense", category: "defense", needsBall: false,
    timing: "defense", attrs: { perimeterD: 0.5, speed: 0.35, iq: 0.15 },
    energyCost: 2.8,
    advantage: "Contesta triples abiertos", risk: "Expuesto a penetración"
  },
  {
    id: "def_steal", name: "Robo al bote", side: "defense", category: "defense", needsBall: false,
    timing: "steal", attrs: { steal: 0.6, speed: 0.2, iq: 0.2 },
    energyCost: 3.6,
    advantage: "Recuperación rápida", risk: "Alto riesgo de falta"
  },
  {
    id: "def_deny", name: "Cortar línea de pase", side: "defense", category: "defense", needsBall: false,
    timing: "steal", attrs: { steal: 0.5, iq: 0.3, speed: 0.2 },
    energyCost: 3.0,
    advantage: "Bloquea pases a la esquina", risk: "Corte backdoor a la espalda"
  },
  {
    id: "def_block", name: "Buscar tapón", side: "defense", category: "defense", needsBall: false,
    timing: "defense", attrs: { block: 0.55, vertical: 0.3, interiorD: 0.15 },
    energyCost: 3.5,
    advantage: "Anula bandejas y volcadas", risk: "Falta de tiro si llegas tarde"
  },
  {
    id: "def_boxout", name: "Box out", side: "defense", category: "defense", needsBall: false,
    timing: "rebound", attrs: { defReb: 0.5, strength: 0.35, iq: 0.15 },
    energyCost: 2.4,
    advantage: "Asegura rebote defensivo", risk: "Menor contestación al tiro"
  },
  {
    id: "def_help", name: "Ayuda y rotación", side: "defense", category: "defense", needsBall: false,
    timing: "defense", attrs: { interiorD: 0.4, iq: 0.4, speed: 0.2 },
    energyCost: 2.9,
    advantage: "Cierra penetraciones", risk: "Deja tirador en esquina"
  },
  {
    id: "def_switch", name: "Switch (cambio)", side: "defense", category: "defense", needsBall: false,
    timing: "defense", attrs: { perimeterD: 0.4, interiorD: 0.35, iq: 0.25 },
    energyCost: 2.6,
    advantage: "Neutraliza pick & roll", risk: "Desventaja de altura"
  },
  {
    id: "def_double", name: "Doble marca", side: "defense", category: "defense", needsBall: false,
    timing: "defense", attrs: { steal: 0.35, perimeterD: 0.35, iq: 0.3 },
    energyCost: 4.0,
    advantage: "Frena a la estrella rival", risk: "Deja un compañero libre"
  },
  {
    id: "def_press", name: "Presión a toda cancha", side: "defense", category: "defense", needsBall: false,
    timing: "steal", attrs: { stamina: 0.35, steal: 0.35, speed: 0.3 },
    energyCost: 4.5,
    advantage: "Fuerza pérdidas rápidas", risk: "Fatiga alta y contraataque"
  },
  {
    id: "def_foul", name: "Falta táctica", side: "defense", category: "defense", needsBall: false,
    timing: null, attrs: { strength: 0.5, iq: 0.5 },
    energyCost: 1.5,
    advantage: "Detiene el reloj", risk: "Regala tiros libres en bonus"
  }
];

CD.data.getPlayById = function (id) {
  var list = CD.data.plays || [];
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) return list[i];
  }
  return list[0] || null;
};

CD.data.defensiveSchemes = {
  man: { id: "man", label: "Individual (Man-to-Man)", desc: "Marca personal estándar." },
  drop: { id: "drop", label: "Drop Coverage", desc: "El pívot protege la pintura y concede media/triple." },
  switch: { id: "switch", label: "Switch (Cambios)", desc: "Cambian en cada bloqueo." },
  double: { id: "double", label: "Doble marca", desc: "Trampa al balón, deja un compañero abierto." },
  zone: { id: "zone", label: "Zona 2-3", desc: "Cierra el aro pero deja huecos en el perímetro." },
  press: { id: "press", label: "Presión a toda cancha", desc: "Agresiva en el bote, vulnerable a cortes." }
};

CD.data.readLabels = {
  finish_shot: { label: "Lanzar ahora", desc: "Finaliza con tu tiro exterior/media." },
  finish_layup: { label: "Finalizar al aro", desc: "Termina la jugada atacando el aro." },
  drive_rim: { label: "Penetrar al aro", desc: "Ataca el espacio y busca bandeja." },
  pass_roll: { label: "Pasar al roll", desc: "Asiste al bloqueador hacia el aro." },
  pass_pop: { label: "Pasar al pop", desc: "Encuentra al pívot abierto en triple." },
  kick_out: { label: "Doblar a la esquina", desc: "Busca al tirador libre en el perímetro." },
  extra_pass: { label: "Pase extra", desc: "Mueve el balón para un tiro aún mejor." },
  reset: { label: "Reiniciar jugada", desc: "Vuelve a llamar jugada (-4 s)." }
};
