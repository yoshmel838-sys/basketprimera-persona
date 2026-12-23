export const ARCHETYPES = {
  "Shot Creator": ["Controlling", "Scoring"],
  "Spot Up Shooter": ["Shooting"],
  "Slasher": ["Finishing", "Athleticism"],
  "Playmaker": ["Organization"],
  "Glass Cleaner": ["Rebounding", "Finishing"],
  "Lockdown Defender": ["Defense"]
};

export const DEFAULT_ATTRIBUTES = {
  close: 72, mid: 70, three: 68, layup: 74,
  passing: 70, ballHandling: 72, speed: 74,
  perimeterDefense: 68, interiorDefense: 66, steal: 67,
  rebounding: 64, block: 60, freeThrows: 70
};

export const ATTRIBUTE_UPGRADES = [
  ["close", "Finalización cerca"], ["mid", "Tiro medio"], ["three", "Triple"],
  ["layup", "Entrada"], ["ballHandling", "Manejo"], ["passing", "Pase"],
  ["perimeterDefense", "Defensa exterior"], ["interiorDefense", "Defensa interior"],
  ["steal", "Robo"], ["block", "Tapón"], ["rebounding", "Rebote"]
];

export const BADGES = [
  { id:"deadeye", name:"Deadeye", costVc:300, costXp:50, effect:"Tiro", bonus:.025, text:"+2.5 puntos porcentuales al éxito de tiro" },
  { id:"limitless", name:"Limitless Range", costVc:350, costXp:60, effect:"Tiro", bonus:.03, text:"+0.03 zona verde y éxito de triple" },
  { id:"clamp", name:"Clamp", costVc:300, costXp:50, effect:"Defensa", bonus:.025, text:"+2.5 puntos porcentuales al defensa exterior" },
  { id:"glove", name:"Glove", costVc:300, costXp:50, effect:"Robo", bonus:.04, text:"+0.04 zona verde y probabilidad de robo" },
  { id:"ankle", name:"Ankle Breaker", costVc:350, costXp:60, effect:"Manejo", bonus:.025, text:"Mejora manejo y éxito tras timing verde" },
  { id:"posterizer", name:"Posterizer", costVc:350, costXp:60, effect:"Finalización", bonus:.025, text:"Mejora finalizaciones al aro" }
];

export const narrativeEvents = [
  { title:"Conflicto por minutos", text:"El entrenador te pide paciencia; tú crees que debes salir desde el inicio.", options:[["Exigir más minutos",{coach:-8,fans:3,chemistry:-2}],["Respaldar al entrenador",{coach:7,fans:-1,chemistry:3}]] },
  { title:"Oferta de zapatillas", text:"Una marca emergente quiere ser tu patrocinador principal.", options:[["Firmar contrato",{vc:650,fans:4,coach:-1}],["Esperar una oferta mayor",{vc:0,fans:-2,chemistry:1}]] },
  { title:"Campaña de bebidas", text:"La campaña incluye rodaje nocturno.", options:[["Aceptar",{vc:350,fans:5,energy:-12}],["Rechazar y dormir",{vc:0,energy:8,coach:2}]] },
  { title:"Sesión extra o descanso", text:"Hay un hueco para mejorar tiro libre.", options:[["Entrenar",{attributes:{freeThrows:2},energy:-10,coach:4}],["Descansar",{energy:15,coach:-2}]] },
  { title:"Declaraciones a la prensa", text:"Un reportero pregunta por el rol de la estrella.", options:[["Hablar con respeto",{fans:2,chemistry:4,coach:2}],["Ser provocador",{fans:5,coach:-4,chemistry:-5}]] },
  { title:"Cena con la estrella", text:"Tu compañero de equipo invita al resto del roster.", options:[["Ir y conectar",{chemistry:6,energy:-3,fans:1}],["Salir temprano para descansar",{chemistry:-2,energy:8}]] },
  { title:"Clínica comunitaria", text:"El equipo organiza una actividad con jóvenes.", options:[["Participar",{fans:6,energy:-5,vc:100}],["Saltar la clínica",{fans:-4,coach:-3}]] },
  { title:"Cambio de posición", text:"El asistente propone probarte como escolta.", options:[["Aceptar el experimento",{coach:4,chemistry:-1,attributes:{ballHandling:1}}],["Defender tu posición",{coach:-3,chemistry:2}]] },
  { title:"Disciplina nocturna", text:"Llegaste tarde a una reunión tras una aparición pública.", options:[["Asumir la sanción",{coach:5,fans:-1,vc:-100}],["Poner excusas",{coach:-7,fans:2}]] },
  { title:"Familia en el estadio", text:"Tu familia viajará a un partido importante.", options:[["Pedir boletos al equipo",{fans:2,vc:-150,chemistry:1}],["Gestionarlo por tu cuenta",{vc:-50,fans:1}]] },
  { title:"Video de prensa", text:"Te ofrecen editar tu postura sobre lesiones.", options:[["Ser transparente",{fans:4,coach:2}],["Evitar el tema",{fans:-2,coach:-1}]] },
  { title:"Rivalidad intensa", text:"El rival te provoca en redes sociales.", options:[["Responder con competitividad",{fans:5,chemistry:-1}],["Ignorar y elevar tu juego",{coach:3,chemistry:2}]] },
  { title:"Agente pide traspaso", text:"Tu agente considera que necesitas un nuevo equipo.", options:[["Escuchar al agente",{coach:-5,fans:-2,vc:100}],["Cerrar la conversación",{coach:5,chemistry:3}]] },
  { title:"Estudio de rivales", text:"Puedes ver film o ir a un evento privado.", options:[["Ver film con el staff",{coach:6,attributes:{perimeterDefense:1},energy:-5}],["Asistir al evento",{fans:5,vc:200,coach:-2}]] },
  { title:"Voluntariado escolar", text:"Te invitan a dar una charla antes del partido.", options:[["Dar la charla",{fans:7,energy:-6,coach:2}],["Concentrarte solo en el partido",{coach:1,fans:-2,energy:4}]] },
  { title:"Lesión menor", text:"Tu tobillo está sensible pero el médico dice que puedes jugar.", options:[["Descansar",{energy:12,coach:-2,gameReady:false}],["Jugar con protección",{energy:-12,coach:4,attributes:{speed:-1}}]] }
];

export const decisionCard = {
  title: "Primer día de media: trabajo o marca",
  text: "Tu agente consiguió una entrevista de marca esta tarde. El entrenador quiere verte 45 minutos extra en tiros libres.",
  options: [
    { id: "training", label: "Ir al gimnasio (FT +2, Energía -8)", effect: { ft: 2, energy: -8, coach: 3, fans: -1 } },
    { id: "brand", label: "Entrevista de patrocinio (VC +250, Fans +3)", effect: { vc: 250, fans: 3, coach: -2, energy: 2 } }
  ]
};
