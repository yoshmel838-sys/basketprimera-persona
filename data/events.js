window.CD = window.CD || {};
CD.data = CD.data || {};

// Subfase 5.3: 46 eventos principales + 12 eventos de seguimiento (58 en total).
// Categorías: locker, minutes, press, brands, agent, lifestyle, social, mentor.
CD.data.events = [
  // --- VESTUARIO (locker, 7) ---
  {
    id: "locker_music", category: "locker", title: "Música en el vestuario",
    trigger: { minGames: 1 }, cooldown: 8,
    text: "Un veterano te pide bajar el volumen antes del partido; los jóvenes te animan a mantener el ambiente.",
    choices: [
      { label: "Respetar al veterano y bajar volumen", riskHint: "Bajo · +Veteranos", effects: { teammates: 5, mentor: 6, coach: 2 } },
      { label: "Mantener el ritmo para animar", riskHint: "Medio · Tensión interna", effects: { teammates: 2, mentor: -6, fans: 2 }, delayed: [{ inWeeks: 2, title: "Charla pendiente", effects: { mentor: -4, coach: -2 }, note: "El veterano no olvidó el gesto." }] },
      { label: "Proponer una playlist compartida", riskHint: "Bajo · Equilibrado", effects: { teammates: 6, mentor: 3 } }
    ]
  },
  {
    id: "locker_blame", category: "locker", title: "Cruce tras derrota",
    trigger: { minGames: 3 }, cooldown: 10,
    text: "Tras perder un final cerrado, un compañero señala que faltó circulación de balón en la última jugada.",
    choices: [
      { label: "Asumir parte de la culpa", riskHint: "Bajo · +Respeto", effects: { teammates: 7, coach: 5, media: 2 } },
      { label: "Defender tu tiro con firmeza", riskHint: "Alto · Posible roce", effects: { teammates: -8, coach: -4, fans: 2 }, delayed: [{ inWeeks: 2, followUpId: "fu_locker_make_up", title: "Vestuario dividido", note: "Toca aclarar la química del equipo." }] },
      { label: "Proponer ver el video juntos", riskHint: "Bajo · Constructivo", effects: { teammates: 4, coach: 6, xp: 25, xpGroup: "playmaking" } }
    ]
  },
  {
    id: "locker_rookie_dinner", category: "locker", title: "Cena de equipo",
    trigger: { minGames: 2 }, cooldown: 12,
    text: "Los capitanes organizan una cena de química en la ciudad. Todos esperan tu asistencia.",
    choices: [
      { label: "Ir y participar toda la noche", riskHint: "Bajo · +Química / +Carga", effects: { teammates: 8, mentor: 4, weeklyLoad: 5 } },
      { label: "Ir una hora y descansar temprano", riskHint: "Bajo · Equilibrado", effects: { teammates: 4, weeklyLoad: -4, coach: 2 } },
      { label: "Quedarte en casa recuperando", riskHint: "Medio · Te aíslas", effects: { teammates: -5, weeklyLoad: -12 } }
    ]
  },
  {
    id: "locker_jersey_number", category: "locker", title: "Petición de dorsal",
    trigger: { minWeek: 3 }, cooldown: 16,
    text: "Un recién llegado pide usar tu número de camiseta porque lo llevaba desde la universidad.",
    choices: [
      { label: "Cederlo como gesto de unión", riskHint: "Bajo · +Compañeros", effects: { teammates: 9, mentor: 4, fans: -2 } },
      { label: "Conservarlo con respeto", riskHint: "Bajo · Identidad", effects: { fans: 4, teammates: -2 } },
      { label: "Pactar una cena de apuesta", riskHint: "Bajo · Divertido", effects: { teammates: 5, media: 3, followers: 180 } }
    ]
  },
  {
    id: "locker_star_ego", category: "locker", title: "Duelo de liderazgos",
    trigger: { minGames: 8, minOvr: 76 }, cooldown: 12,
    text: "La prensa insinúa que ya eres la verdadera referencia ofensiva por delante de la estrella del equipo.",
    choices: [
      { label: "Elogiar al líder actual", riskHint: "Bajo · Paz en vestuario", effects: { teammates: 8, coach: 5, gm: 3, fans: -1 } },
      { label: "Decir que la pista decide", riskHint: "Medio · Competitivo", effects: { fans: 6, media: 5, teammates: -4 }, delayed: [{ inWeeks: 3, followUpId: "fu_star_chemistry", title: "Tensión con la estrella", note: "Tu declaración genera eco." }] },
      { label: "Pedir calma y foco en Playoffs", riskHint: "Bajo · Profesional", effects: { coach: 6, gm: 4, media: 2 } }
    ]
  },
  {
    id: "locker_gift_watches", category: "locker", title: "Detalles al staff",
    trigger: { minWeek: 6, minFunds: 600 }, cooldown: 14,
    text: "Un compañero te anima a poner $400 para regalar equipamiento al personal de utillería y fisios.",
    choices: [
      { label: "Aportar los $400", riskHint: "Bajo · -$400 / +Respeto", effects: { funds: -400, teammates: 7, gm: 4, weeklyLoad: -6 } },
      { label: "Aportar tu tiempo ayudando", riskHint: "Bajo · Gratis", effects: { teammates: 4, mentor: 4 } },
      { label: "Declinar por ahora", riskHint: "Medio · Frialdad", effects: { teammates: -4, gm: -2 } }
    ]
  },
  {
    id: "locker_late_bus", category: "locker", title: "Retraso al autobús",
    trigger: { minGames: 5 }, cooldown: 10,
    text: "Un joven amigo del equipo se queda dormido y el autobús está por partir hacia el aeropuerto.",
    choices: [
      { label: "Llamarlo y avisar al entrenador", riskHint: "Bajo · Responsable", effects: { teammates: 5, coach: 4 } },
      { label: "Cubrirlo ante el cuerpo técnico", riskHint: "Alto · Riesgo sanción", effects: { teammates: 8, coach: -7 }, delayed: [{ inWeeks: 2, title: "Llamada de atención", effects: { coach: -4, gm: -2 }, note: "El coach se enteró del retraso." }] },
      { label: "No intervenir", riskHint: "Bajo · Neutro", effects: { mentor: 2, teammates: -2 } }
    ]
  },

  // --- MINUTOS Y ROL TÁCTICO (minutes, 6) ---
  {
    id: "min_bench_finish", category: "minutes", title: "Banquillo en el cierre",
    trigger: { minGames: 4 }, cooldown: 8,
    text: "El entrenador opta por dejarte en el banquillo en los últimos 3 minutos de un partido ajustado.",
    choices: [
      { label: "Hablar en privado tras el partido", riskHint: "Bajo · +Entrenador", effects: { coach: 6, mentor: 3 } },
      { label: "Quejarte ante los micrófonos", riskHint: "Alto · -Directiva / +Rumor", effects: { coach: -10, gm: -6, fans: 3, media: 4 }, delayed: [{ inWeeks: 2, followUpId: "fu_coach_trust", title: "Prueba de confianza", note: "El coach evalúa tu compromiso." }] },
      { label: "Responder en el siguiente entrenamiento", riskHint: "Bajo · +XP / +Carga", effects: { coach: 5, xp: 40, xpGroup: "defense", weeklyLoad: 8 } }
    ]
  },
  {
    id: "min_def_assignment", category: "minutes", title: "Emparejamiento exigente",
    trigger: { minGames: 6 }, cooldown: 9,
    text: "El cuerpo técnico te ofrece marcar a la estrella rival durante todo el próximo encuentro.",
    choices: [
      { label: "Aceptar el reto", riskHint: "Medio · +XP Def / +Carga", effects: { coach: 8, teammates: 4, xp: 40, xpGroup: "defense", weeklyLoad: 10 }, delayed: [{ inWeeks: 1, followUpId: "fu_lockdown_test", title: "Evaluación defensiva", note: "Analizan tu rendimiento frente a la estrella." }] },
      { label: "Priorizar frescura en ataque", riskHint: "Bajo · Menor carga", effects: { coach: -2, weeklyLoad: -5, xp: 20, xpGroup: "shooting" } }
    ]
  },
  {
    id: "min_second_unit", category: "minutes", title: "Liderar la segunda unidad",
    trigger: { minGames: 5 }, cooldown: 10,
    text: "El entrenador quiere que dirijas el ataque con los suplentes durante 8 minutos por partido.",
    choices: [
      { label: "Aceptar con entusiasmo", riskHint: "Bajo · +Creación", effects: { coach: 7, teammates: 6, xp: 35, xpGroup: "playmaking" } },
      { label: "Pedir minutos junto a titulares", riskHint: "Medio · Ambicioso", effects: { coach: -4, gm: 2, fans: 3 } }
    ]
  },
  {
    id: "min_load_manage", category: "minutes", title: "Propuesta de descanso",
    trigger: { minGames: 7, minLoad: 55 }, cooldown: 8,
    text: "El cuerpo médico sugiere limitar tus esfuerzos esta semana para prevenir sobrecargas.",
    choices: [
      { label: "Seguir el plan médico", riskHint: "Bajo · -Carga / +Durabilidad", effects: { weeklyLoad: -25, coach: 3, gm: 3, fans: -2 } },
      { label: "Insistir en jugar a tope", riskHint: "Alto · +Fans / +Carga", effects: { fans: 6, coach: 2, weeklyLoad: 12 }, delayed: [{ inWeeks: 1, followUpId: "fu_fatigue_check", title: "Fatiga acumulada", note: "El cuerpo médico revisa tus niveles." }] }
    ]
  },
  {
    id: "min_green_light", category: "minutes", title: "Luz verde exterior",
    trigger: { minGames: 6 }, cooldown: 10,
    text: "El asistente de ataque te anima a lanzar más triples sin dudar cuando estés abierto.",
    choices: [
      { label: "Aumentar volumen exterior", riskHint: "Bajo · +XP Tiro", effects: { xp: 40, xpGroup: "shooting", fans: 3, coach: 2 } },
      { label: "Mantener equilibrio en el pase", riskHint: "Bajo · +Química", effects: { teammates: 5, coach: 4, xp: 25, xpGroup: "playmaking" } }
    ]
  },
  {
    id: "min_playbook_input", category: "minutes", title: "Sugerencia táctica",
    trigger: { minWeek: 4 }, cooldown: 12,
    text: "Ves una jugada de bloqueo indirecto que podría funcionar mejor en los cierres. ¿La propones?",
    choices: [
      { label: "Presentarla en la sesión de video", riskHint: "Bajo · +Coach / +IQ", effects: { coach: 6, xp: 30, xpGroup: "defense" } },
      { label: "Guardarla para ti", riskHint: "Bajo · Sin riesgo", effects: { mentor: 1 } }
    ]
  },

  // --- PRENSA (press, 6) ---
  {
    id: "press_postgame_ref", category: "press", title: "Pregunta sobre el arbitraje",
    trigger: { minGames: 3 }, cooldown: 8,
    text: "Un periodista te pregunta si los árbitros fueron demasiado permisivos con los contactos.",
    choices: [
      { label: "Respuesta diplomática", riskHint: "Bajo · Sin multa", effects: { media: 4, gm: 4, coach: 3 } },
      { label: "Criticar abiertamente", riskHint: "Alto · Multa diferida", effects: { fans: 7, media: 6, gm: -6 }, delayed: [{ inWeeks: 1, followUpId: "fu_league_fine", title: "Posible multa de la liga", note: "La oficina central revisa tus declaraciones." }] },
      { label: "Desviar hacia el esfuerzo rival", riskHint: "Bajo · +Respeto", effects: { media: 5, mentor: 3 } }
    ]
  },
  {
    id: "press_hometown_story", category: "press", title: "Reportaje sobre tus raíces",
    trigger: { minWeek: 2 }, cooldown: 12,
    text: "Un diario local quiere publicar un perfil sobre tu infancia y tus primeros entrenadores.",
    choices: [
      { label: "Aceptar y dedicar tiempo", riskHint: "Bajo · +Fans / +Medios", effects: { fans: 7, media: 7, followers: 320, weeklyLoad: 3 } },
      { label: "Entrevista breve telefónica", riskHint: "Bajo · Rápido", effects: { media: 3, fans: 3, followers: 120 } }
    ]
  },
  {
    id: "press_playoff_guarantee", category: "press", title: "¿Promesa de Playoffs?",
    trigger: { minGames: 10 }, cooldown: 14,
    text: "En vivo, el reportero te pregunta si garantizas que el equipo jugará Playoffs esta temporada.",
    choices: [
      { label: "Garantizarlo con seguridad", riskHint: "Alto · Presión mediática", effects: { fans: 9, media: 7, coach: -2, followers: 400 }, delayed: [{ inWeeks: 4, followUpId: "fu_media_pressure", title: "Revisan tu promesa", note: "La prensa recuerda tu garantía." }] },
      { label: "Partido a partido", riskHint: "Bajo · Prudente", effects: { coach: 5, gm: 4, media: 1 } }
    ]
  },
  {
    id: "press_rival_praise", category: "press", title: "Palabra sobre una estrella rival",
    trigger: { minGames: 4 }, cooldown: 9,
    text: "Te piden comparar tu juego con la figura del próximo rival.",
    choices: [
      { label: "Mostrar respeto deportivo", riskHint: "Bajo · Buena imagen", effects: { media: 5, mentor: 4, fans: 2 } },
      { label: "Encender la rivalidad", riskHint: "Medio · +Seguidores / +Presión", effects: { fans: 6, media: 6, followers: 350, coach: -3 } }
    ]
  },
  {
    id: "press_radio_morning", category: "press", title: "Invitación a radio matutina",
    trigger: { minWeek: 3 }, cooldown: 10,
    text: "El programa deportivo más escuchado de la ciudad quiere entrevistarte mañana a las 7:30 a. m.",
    choices: [
      { label: "Participar en directo", riskHint: "Bajo · +Medios / +Carga leve", effects: { media: 6, fans: 4, followers: 220, weeklyLoad: 4 } },
      { label: "Declinar para dormir bien", riskHint: "Bajo · Descanso", effects: { weeklyLoad: -8, media: -2 } }
    ]
  },
  {
    id: "press_rumor_question", category: "press", title: "Pregunta sobre rumores",
    trigger: { minGames: 12 }, cooldown: 12,
    text: "Un columnista pregunta si te sientes valorado por la directiva en tu contrato actual.",
    choices: [
      { label: "Reafirmar compromiso con la franquicia", riskHint: "Bajo · +GM / +Fans", effects: { gm: 7, fans: 5, coach: 3 } },
      { label: "Dejar la puerta abierta", riskHint: "Alto · -GM / +Rumores", effects: { gm: -8, agent: 5, media: 5 }, delayed: [{ inWeeks: 3, followUpId: "fu_gm_meeting", title: "Reunión con la directiva", note: "El GM quiere hablar de tu futuro." }] }
    ]
  },

  // --- ZAPATILLAS Y MARCAS (brands, 6) ---
  {
    id: "brand_local_shop", category: "brands", title: "Tienda deportiva local",
    trigger: { minWeek: 1 }, cooldown: 12,
    text: "Una tienda histórica de baloncesto te ofrece $600 por firmar autógrafos una tarde.",
    choices: [
      { label: "Aceptar el evento", riskHint: "Bajo · +$600 / +Fans", effects: { funds: 600, fans: 5, followers: 180, weeklyLoad: 4 } },
      { label: "Negociar bonus de $800", riskHint: "Medio · Si sale bien +$", effects: { funds: 800, fans: 3, media: 2, weeklyLoad: 5 } },
      { label: "Agradecer y descansar", riskHint: "Bajo · Recuperas carga", effects: { weeklyLoad: -6 } }
    ]
  },
  {
    id: "brand_sneaker_proto", category: "brands", title: "Prototipo de zapatillas",
    trigger: { minWeek: 4 }, cooldown: 14,
    text: "Una marca emergente te envía un prototipo ultraligero para probarlo durante un partido.",
    choices: [
      { label: "Usarlas en partido oficial (+$900)", riskHint: "Medio · Riesgo leve comodidad", effects: { funds: 900, followers: 260, media: 3, weeklyLoad: 5 }, delayed: [{ inWeeks: 2, followUpId: "fu_sneaker_feedback", title: "Éxito con el prototipo", note: "La marca evalúa una oferta mayor." }] },
      { label: "Probarlas solo en entrenamiento", riskHint: "Bajo · Seguro (+$400)", effects: { funds: 400, mentor: 2 } }
    ]
  },
  {
    id: "brand_hydration_ad", category: "brands", title: "Anuncio de hidratación",
    trigger: { minWeek: 5 }, cooldown: 14,
    text: "Te proponen grabar un comercial rápido de bebida isotónica tras la sesión de tiro.",
    choices: [
      { label: "Grabar el spot (+$1,200)", riskHint: "Bajo · +Fondos / +Seguidores", effects: { funds: 1200, followers: 350, fans: 4, weeklyLoad: 5 } },
      { label: "Posponer para estudiar video", riskHint: "Bajo · +IQ", effects: { xp: 30, xpGroup: "defense", coach: 3 } }
    ]
  },
  {
    id: "brand_youth_clinic", category: "brands", title: "Clínic solidario infantil",
    trigger: { minWeek: 3 }, cooldown: 12,
    text: "Una marca local financia un campus de un día para niños si apareces como imagen.",
    choices: [
      { label: "Liderar el campus (+$500)", riskHint: "Bajo · Gran imagen pública", effects: { funds: 500, fans: 9, media: 6, teammates: 3, followers: 300, weeklyLoad: 4 } },
      { label: "Enviar un saludo en video", riskHint: "Bajo · Sin fatiga", effects: { fans: 3, followers: 90 } }
    ]
  },
  {
    id: "brand_clothing_drop", category: "brands", title: "Colección cápsula urbana",
    trigger: { minWeek: 8 }, cooldown: 16,
    text: "Un diseñador independiente te propone lanzar una línea de sudaderas con tu firma.",
    choices: [
      { label: "Aceptar colaboración (+$1,500)", riskHint: "Bajo · +Fondos / +Fans", effects: { funds: 1500, fans: 6, followers: 520, media: 4 }, delayed: [{ inWeeks: 3, followUpId: "fu_brand_bonus", title: "Regalías de la colección", note: "Se liquidan las ventas del lanzamiento." }] },
      { label: "Esperar una oferta más grande", riskHint: "Bajo · +Agente", effects: { agent: 4 } }
    ]
  },
  {
    id: "brand_conflict", category: "brands", title: "Evento de marca vs. entrenamiento",
    trigger: { minWeek: 6 }, cooldown: 12,
    text: "Una sesión fotográfica de $1,100 coincide con una práctica opcional del entrenador.",
    choices: [
      { label: "Ir a la sesión (+$1,100)", riskHint: "Medio · -Coach", effects: { funds: 1100, coach: -6, followers: 260 } },
      { label: "Ir a la práctica opcional", riskHint: "Bajo · +Coach / +XP", effects: { coach: 7, xp: 35, xpGroup: "shooting", weeklyLoad: 6 } }
    ]
  },

  // --- AGENTE (agent, 5) ---
  {
    id: "agent_dinner_strategy", category: "agent", title: "Cena estratégica con tu agente",
    trigger: { minWeek: 2 }, cooldown: 12,
    text: "Tu representante te invita a revisar tu plan de carrera y visibilidad para este semestre.",
    choices: [
      { label: "Priorizar crecimiento deportivo", riskHint: "Bajo · +Coach / +Agente", effects: { agent: 6, coach: 4, xp: 25, xpGroup: "playmaking" } },
      { label: "Priorizar ingresos y marcas", riskHint: "Bajo · +$450 / +Agente", effects: { agent: 7, funds: 450, followers: 180 } }
    ]
  },
  {
    id: "agent_rival_call", category: "agent", title: "Llamada de mega-agencia",
    trigger: { minWeek: 7 }, cooldown: 16,
    text: "Una agencia poderosa te tienta con contactos nacionales si dejas a tu representante actual.",
    choices: [
      { label: "Mantener lealtad a tu agente", riskHint: "Bajo · +Agente / +Mentor", effects: { agent: 10, mentor: 4 } },
      { label: "Escuchar propuesta (sin firmar)", riskHint: "Medio · Tensión agente", effects: { agent: -6, media: 4, funds: 300 }, delayed: [{ inWeeks: 2, followUpId: "fu_agent_loyalty", title: "Conversación seria con agente", note: "Tu agente pide claridad." }] }
    ]
  },
  {
    id: "agent_tax_advisor", category: "agent", title: "Asesor financiero",
    trigger: { minWeek: 5 }, cooldown: 14,
    text: "Tu agente te recomienda un plan conservador para optimizar tus ganancias de marca.",
    choices: [
      { label: "Contratar asesoría (+$700 bonus)", riskHint: "Bajo · Ahorro seguro", effects: { funds: 700, agent: 5, gm: 2 } },
      { label: "Gestionarlo tú mismo", riskHint: "Bajo · Neutro", effects: { mentor: 1 } }
    ]
  },
  {
    id: "agent_media_training", category: "agent", title: "Taller de comunicación",
    trigger: { minWeek: 4 }, cooldown: 14,
    text: "Tu agente ofrece un coach de medios para mejorar tus respuestas en conferencias.",
    choices: [
      { label: "Hacer el taller", riskHint: "Bajo · +Medios / +Fans", effects: { media: 8, fans: 4, agent: 4 } },
      { label: "Preferir cancha y tiro", riskHint: "Bajo · +XP", effects: { xp: 30, xpGroup: "shooting" } }
    ]
  },
  {
    id: "agent_charity_gala", category: "agent", title: "Gala anual de la agencia",
    trigger: { minWeek: 9 }, cooldown: 16,
    text: "Asistir a la gala te pone en la misma sala que patrocinadores y ejecutivos.",
    choices: [
      { label: "Asistir y hacer contactos", riskHint: "Bajo · +$850 / +Red", effects: { funds: 850, agent: 6, gm: 4, media: 4, weeklyLoad: 4 } },
      { label: "Quedarte recuperando", riskHint: "Bajo · -Carga", effects: { weeklyLoad: -12, agent: -3 } }
    ]
  },

  // --- VIDA FUERA DE LA CANCHA (lifestyle, 6) ---
  {
    id: "life_sleep_habit", category: "lifestyle", title: "Rutina de descanso",
    trigger: { minGames: 4 }, cooldown: 10,
    text: "El calendario se aprieta con viajes seguidos y un compañero te sugiere probar una rutina de sueño.",
    choices: [
      { label: "Adoptar la rutina estricta", riskHint: "Bajo · -Carga / +Mentor", effects: { weeklyLoad: -16, mentor: 4, coach: 2 } },
      { label: "Salir con amigos tras el partido", riskHint: "Alto · +Seguidores / +Carga", effects: { followers: 220, weeklyLoad: 12, coach: -4 }, delayed: [{ inWeeks: 1, followUpId: "fu_late_night", title: "Fotos en la ciudad", note: "Circula una foto de tu salida nocturna." }] }
    ]
  },
  {
    id: "life_family_visit", category: "lifestyle", title: "Visita de tu familia",
    trigger: { minWeek: 3 }, cooldown: 12,
    text: "Tu familia llega a la ciudad para ver tu partido de esta semana.",
    choices: [
      { label: "Pasar el día libre con ellos", riskHint: "Bajo · +Ánimo / -Carga", effects: { weeklyLoad: -14, mentor: 5, fans: 4 } },
      { label: "Invitarlos a la sesión de tiro", riskHint: "Bajo · +Química", effects: { teammates: 4, coach: 3, fans: 5, followers: 180 } }
    ]
  },
  {
    id: "life_nutrition", category: "lifestyle", title: "Chef privado de nutrición",
    trigger: { minWeek: 6, minFunds: 500 }, cooldown: 14,
    text: "Un nutricionista deportivo ofrece preparar tus comidas semanales por $450.",
    choices: [
      { label: "Invertir $450", riskHint: "Bajo · -Carga / +Físico", effects: { funds: -450, weeklyLoad: -20, xp: 25, xpGroup: "finishing" } },
      { label: "Seguir con el plan del equipo", riskHint: "Bajo · Gratis", effects: { weeklyLoad: -4 } }
    ]
  },
  {
    id: "life_concert_vip", category: "lifestyle", title: "Invitación a concierto VIP",
    trigger: { minWeek: 5 }, cooldown: 12,
    text: "Un artista famoso te ofrece entradas de primera fila la noche previa a un entrenamiento.",
    choices: [
      { label: "Ir y subir fotos", riskHint: "Medio · +Seguidores / +Carga", effects: { followers: 480, fans: 5, weeklyLoad: 10, coach: -3 } },
      { label: "Ir solo al primer set", riskHint: "Bajo · Equilibrado", effects: { followers: 180, weeklyLoad: 3 } },
      { label: "Declinar y descansar", riskHint: "Bajo · +Coach", effects: { weeklyLoad: -10, coach: 3 } }
    ]
  },
  {
    id: "life_community_court", category: "lifestyle", title: "Partido en cancha del barrio",
    trigger: { minWeek: 4 }, cooldown: 14,
    text: "Jóvenes del barrio organizan un torneo 3x3 y te invitan a lanzar el salto inicial.",
    choices: [
      { label: "Ir y firmar balones", riskHint: "Bajo · +Afición", effects: { fans: 8, media: 4, followers: 280, weeklyLoad: 3 } },
      { label: "Donar $300 en redes y balones", riskHint: "Bajo · -$300 / Gran impacto", effects: { funds: -300, fans: 12, media: 7, followers: 400 }, requiresFunds: 300 }
    ]
  },
  {
    id: "life_chess_club", category: "lifestyle", title: "Tarde tranquila de ajedrez",
    trigger: { minGames: 5 }, cooldown: 12,
    text: "Tu mentor te desafía a varias partidas de ajedrez para entrenar calma y lectura táctica.",
    choices: [
      { label: "Aceptar el reto", riskHint: "Bajo · +IQ / +Mentor", effects: { mentor: 7, xp: 30, xpGroup: "defense", weeklyLoad: -8 } },
      { label: "Preferir videojuegos con compañeros", riskHint: "Bajo · +Química", effects: { teammates: 6, weeklyLoad: -6 } }
    ]
  },

  // --- REDES SOCIALES (social, 6) ---
  {
    id: "social_viral_dunk", category: "social", title: "Jugada viral en redes",
    trigger: { minGames: 2 }, cooldown: 10,
    text: "Un video de tus mejores jugadas ya supera el millón de vistas en plataformas cortas.",
    choices: [
      { label: "Publicar reto con los fans", riskHint: "Bajo · +Seguidores", effects: { followers: 520, fans: 6, media: 3 } },
      { label: "Agradecer al equipo y asistencias", riskHint: "Bajo · +Química", effects: { teammates: 6, fans: 4, followers: 260 } }
    ]
  },
  {
    id: "social_troll_comment", category: "social", title: "Crítica viral tras mal tiro",
    trigger: { minGames: 4 }, cooldown: 9,
    text: "Una cuenta popular se burla de un lanzamiento fallado en el último partido.",
    choices: [
      { label: "Ignorar y entrenar", riskHint: "Bajo · Profesional", effects: { mentor: 5, coach: 3, xp: 25, xpGroup: "shooting" } },
      { label: "Responder con humor", riskHint: "Medio · Viral", effects: { followers: 420, fans: 5, media: 3 } },
      { label: "Discutir en comentarios", riskHint: "Alto · Polémica", effects: { media: -7, coach: -4, gm: -3, followers: 250 }, delayed: [{ inWeeks: 2, followUpId: "fu_social_backlash", title: "Eco de la polémica", note: "La prensa pregunta por tus respuestas." }] }
    ]
  },
  {
    id: "social_live_qa", category: "social", title: "Directo de preguntas y respuestas",
    trigger: { minWeek: 2 }, cooldown: 10,
    text: "Tus seguidores piden un directo de 20 minutos después del entrenamiento.",
    choices: [
      { label: "Hacer el directo", riskHint: "Bajo · +Fans / +Seguidores", effects: { followers: 460, fans: 6, media: 2, weeklyLoad: 2 } },
      { label: "Grabar clip corto y descansar", riskHint: "Bajo · Rápido", effects: { followers: 180, weeklyLoad: -4 } }
    ]
  },
  {
    id: "social_workout_reel", category: "social", title: "Video de entrenamiento",
    trigger: { minWeek: 3 }, cooldown: 10,
    text: "Un fotógrafo del equipo quiere grabar tu rutina de tiro y físico para redes oficiales.",
    choices: [
      { label: "Dar el 100% para las cámaras", riskHint: "Bajo · +XP / +Seguidores / +Carga", effects: { xp: 35, xpGroup: "finishing", followers: 320, fans: 4, weeklyLoad: 7 } },
      { label: "Rutina ligera de técnica", riskHint: "Bajo · Equilibrado", effects: { xp: 20, xpGroup: "shooting", followers: 140, weeklyLoad: 2 } }
    ]
  },
  {
    id: "social_like_trade", category: "social", title: "Like accidental en redes",
    trigger: { minGames: 9 }, cooldown: 14,
    text: "Sin querer das 'Me gusta' a un tuit que te sugiere fichar por otro equipo y se vuelve tendencia.",
    choices: [
      { label: "Aclararlo enseguida con humor", riskHint: "Bajo · Desactiva rumor", effects: { gm: 4, fans: 3, media: 2 } },
      { label: "Dejar que la gente especule", riskHint: "Alto · -GM / +Seguidores", effects: { gm: -8, fans: -4, followers: 550, media: 5 }, delayed: [{ inWeeks: 2, followUpId: "fu_gm_meeting", title: "El GM pide explicaciones", note: "Tu actividad en redes llegó a la oficina." }] }
    ]
  },
  {
    id: "social_podcast", category: "social", title: "Podcast de exjugadores",
    trigger: { minWeek: 6 }, cooldown: 14,
    text: "Un exitoso podcast de exestrellas te invita a charlar sobre los secretos del vestuario.",
    choices: [
      { label: "Hablar de cultura y trabajo", riskHint: "Bajo · +Respeto / +$500", effects: { funds: 500, mentor: 5, media: 6, followers: 400 } },
      { label: "Contar anécdotas graciosas", riskHint: "Medio · +Fans / Riesgo leve", effects: { followers: 620, fans: 6, teammates: -2 } }
    ]
  },

  // --- MENTORÍA (mentor, 4) ---
  {
    id: "mentor_footwork", category: "mentor", title: "Clínica privada de pies",
    trigger: { minGames: 3 }, cooldown: 10,
    text: "Un veterano se ofrece a quedarse 40 minutos tras el entreno enseñándote juego de pies.",
    choices: [
      { label: "Aceptar y trabajar duro", riskHint: "Bajo · +Mentor / +XP", effects: { mentor: 8, xp: 45, xpGroup: "finishing", weeklyLoad: 7 } },
      { label: "Agradecer y priorizar descanso", riskHint: "Bajo · -Carga", effects: { weeklyLoad: -12, mentor: -1 } }
    ]
  },
  {
    id: "mentor_film_late", category: "mentor", title: "Análisis de leyendas",
    trigger: { minWeek: 4 }, cooldown: 12,
    text: "Tu mentor comparte videos antiguos sobre cómo leer ayudas defensivas en el clutch.",
    choices: [
      { label: "Estudiar los clips juntos", riskHint: "Bajo · +IQ / +Mentor", effects: { mentor: 7, xp: 35, xpGroup: "defense", coach: 3 } },
      { label: "Practicarlo directamente en pista", riskHint: "Bajo · +Creación", effects: { mentor: 4, xp: 35, xpGroup: "playmaking", weeklyLoad: 5 } }
    ]
  },
  {
    id: "mentor_slump_talk", category: "mentor", title: "Consejo ante mala racha",
    trigger: { minGames: 6 }, cooldown: 10,
    text: "Tu mentor nota algo de ansiedad por las estadísticas y te invita a un café tranquilo.",
    choices: [
      { label: "Escuchar con humildad", riskHint: "Bajo · +Mentor / -Carga", effects: { mentor: 9, weeklyLoad: -10, coach: 3 } },
      { label: "Decir que ya lo tienes controlado", riskHint: "Medio · Orgullo", effects: { mentor: -4, fans: 1 } }
    ]
  },
  {
    id: "mentor_retirement_gift", category: "mentor", title: "Homenaje a un veterano",
    trigger: { minWeek: 10 }, cooldown: 16,
    text: "El vestuario prepara un pequeño video homenaje para una leyenda del equipo.",
    choices: [
      { label: "Grabar un mensaje sincero", riskHint: "Bajo · Gran química", effects: { mentor: 9, teammates: 6, fans: 5, media: 4 } },
      { label: "Unirte a la foto grupal", riskHint: "Bajo · Correcto", effects: { teammates: 3, mentor: 3 } }
    ]
  },

  // --- 12 EVENTOS DE SEGUIMIENTO (followUp: true) ---
  {
    id: "fu_locker_make_up", category: "locker", followUp: true, title: "Seguimiento: Reunión de vestuario",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "El capitán pide aclarar definitivamente el cruce de hace unas semanas antes del tramo clave.",
    choices: [
      { label: "Limar asperezas y cerrar filas", riskHint: "Bajo · Recuperas química", effects: { teammates: 10, coach: 5, mentor: 4 } },
      { label: "Mantener tu postura", riskHint: "Alto · Rompe armonía", effects: { teammates: -8, gm: -4 } }
    ]
  },
  {
    id: "fu_star_chemistry", category: "locker", followUp: true, title: "Seguimiento: Química con la estrella",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "Tras los titulares sobre liderazgos, la estrella te pide entrenar juntos el pick & roll.",
    choices: [
      { label: "Entrenar juntos y compenetrarse", riskHint: "Bajo · +Química / +Creación", effects: { teammates: 9, coach: 5, xp: 40, xpGroup: "playmaking" } },
      { label: "Seguir tu plan individual", riskHint: "Medio · Distante", effects: { teammates: -5, xp: 30, xpGroup: "shooting" } }
    ]
  },
  {
    id: "fu_coach_trust", category: "minutes", followUp: true, title: "Seguimiento: Prueba de confianza",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "El entrenador te recuerda tu queja ante la prensa y quiere ver tu actitud defensiva esta semana.",
    choices: [
      { label: "Pedir disculpas y comprometerte", riskHint: "Bajo · Recuperas confianza", effects: { coach: 10, gm: 4, xp: 30, xpGroup: "defense" } },
      { label: "Insistir en que mereces más", riskHint: "Alto · Más fricción", effects: { coach: -8, gm: -5, fans: 2 } }
    ]
  },
  {
    id: "fu_lockdown_test", category: "minutes", followUp: true, title: "Seguimiento: Balance defensivo",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "El cuerpo técnico valora tu entrega frente a la estrella rival en la semana anterior.",
    choices: [
      { label: "Seguir estudiando defensas", riskHint: "Bajo · +Defensa / +Coach", effects: { coach: 6, xp: 35, xpGroup: "defense", teammates: 4 } },
      { label: "Celebrar el reconocimiento", riskHint: "Bajo · +Seguidores", effects: { fans: 4, followers: 220 } }
    ]
  },
  {
    id: "fu_fatigue_check", category: "minutes", followUp: true, title: "Seguimiento: Revisión médica",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "El fisioterapeuta detecta piernas cargadas tras ignorar la recomendación de descanso.",
    choices: [
      { label: "Hacer descarga ahora", riskHint: "Bajo · -Carga", effects: { weeklyLoad: -28, coach: 3 } },
      { label: "Aguantar el ritmo", riskHint: "Alto · Más desgaste", effects: { weeklyLoad: 8, fans: 4 } }
    ]
  },
  {
    id: "fu_league_fine", category: "press", followUp: true, title: "Seguimiento: Resolución de la liga",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "La liga emite una advertencia oficial por tus críticas al arbitraje.",
    choices: [
      { label: "Aceptar y pedir disculpas", riskHint: "Bajo · Cierra el caso", effects: { gm: 5, media: 3, coach: 2 } },
      { label: "Bromeas en redes al respecto", riskHint: "Alto · -GM / +Seguidores", effects: { gm: -6, followers: 400, fans: 4 } }
    ]
  },
  {
    id: "fu_media_pressure", category: "press", followUp: true, title: "Seguimiento: Presión por tu promesa",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "Los analistas recuperan el clip en el que garantizaste Playoffs y te piden una actualización.",
    choices: [
      { label: "Reforzar confianza en el grupo", riskHint: "Bajo · +Vestuario", effects: { teammates: 6, fans: 4, media: 3 } },
      { label: "Matizar el objetivo", riskHint: "Medio · Baja el hype", effects: { fans: -4, gm: 3, media: -2 } }
    ]
  },
  {
    id: "fu_gm_meeting", category: "press", followUp: true, title: "Seguimiento: Despacho del GM",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "La directiva te cita para aclarar tus intenciones a largo plazo tras los últimos titulares.",
    choices: [
      { label: "Comprometerte al 100% aquí", riskHint: "Bajo · Estabilidad", effects: { gm: 10, coach: 5, fans: 4 } },
      { label: "Exigir más protagonismo", riskHint: "Alto · Riesgo de rumor", effects: { gm: -6, agent: 5, fans: -2 } }
    ]
  },
  {
    id: "fu_sneaker_feedback", category: "brands", followUp: true, title: "Seguimiento: Contrato de zapatillas",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "El prototipo que probaste tuvo excelente recepción en tiendas. La marca ofrece un bonus.",
    choices: [
      { label: "Cobrar bonus de $1,200", riskHint: "Bajo · +Fondos", effects: { funds: 1200, followers: 320, media: 3 } },
      { label: "Pedir lote para compañeros", riskHint: "Bajo · +$600 / +Química", effects: { funds: 600, teammates: 8, fans: 4 } }
    ]
  },
  {
    id: "fu_brand_bonus", category: "brands", followUp: true, title: "Seguimiento: Regalías de colección",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "Las sudaderas de tu línea cápsula se agotaron en 48 horas. Llegan las ganancias.",
    choices: [
      { label: "Recibir $1,400 netos", riskHint: "Bajo · +Fondos", effects: { funds: 1400, followers: 350 } },
      { label: "Reinvertir $400 en promo ($1,000 + fans)", riskHint: "Bajo · +Afición", effects: { funds: 1000, fans: 8, followers: 680 } }
    ]
  },
  {
    id: "fu_agent_loyalty", category: "agent", followUp: true, title: "Seguimiento: Compromiso de agencia",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "Tu representante te pregunta directamente si confías en su gestión para este año.",
    choices: [
      { label: "Renovar tu confianza", riskHint: "Bajo · +Agente", effects: { agent: 12, mentor: 3 } },
      { label: "Pedir resultados inmediatos", riskHint: "Medio · Exigente", effects: { agent: -4, funds: 400 } }
    ]
  },
  {
    id: "fu_late_night", category: "lifestyle", followUp: true, title: "Seguimiento: Fotos nocturnas",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "Las fotos de tu salida tardía antes del entrenamiento llegan al cuerpo técnico.",
    choices: [
      { label: "Disculparte y doblar esfuerzo", riskHint: "Bajo · +Coach / +Carga", effects: { coach: 6, weeklyLoad: 6, media: 2 } },
      { label: "Decir que fue tu tiempo libre", riskHint: "Alto · -Coach / -Mentor", effects: { coach: -6, mentor: -5, followers: 180 } }
    ]
  },
  {
    id: "fu_social_backlash", category: "social", followUp: true, title: "Seguimiento: Eco en redes",
    trigger: { minGames: 999 }, cooldown: 99,
    text: "Tras tu discusión en comentarios, la rueda de prensa se centra en tu manejo de redes.",
    choices: [
      { label: "Cerrar el tema con madurez", riskHint: "Bajo · +Medios / +GM", effects: { media: 6, gm: 4, fans: 3 } },
      { label: "Doblar la apuesta", riskHint: "Alto · Polémica continua", effects: { media: -8, gm: -4, followers: 480 } }
    ]
  }
];
