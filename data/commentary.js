window.CD = window.CD || {};
CD.data = CD.data || {};

// Parte 5: Banco de 92 plantillas en español con cola anti-repetición de 10 frases.
CD.data.commentary = (function () {
  var TEMPLATES = {
    make2: [
      "¡{player} encuentra el hueco y suma 2 puntos!",
      "Canasta limpia de {player} para {team}.",
      "{player} no perdona desde media distancia.",
      "¡Dos puntos más en la cuenta de {player}!",
      "Ejecución perfecta de {player}: balón dentro."
    ],
    make3: [
      "¡¡TRIPLE!! {player} la clava desde el perímetro.",
      "¡Bomba de {player}! Tres puntos para {team}.",
      "{player} levanta la mirada y encesta de tres.",
      "¡Lluvia desde la línea de tres cortesía de {player}!",
      "¡Qué muñeca de {player}! Triple limpio."
    ],
    green: [
      "¡LIBERACIÓN VERDE! {player} ni toca el aro.",
      "¡Seda pura! Timing perfecto de {player}.",
      "¡Verde impecable de {player}! El pabellón estalla.",
      "¡Mecánica de libro! {player} clava el verde."
    ],
    dunk: [
      "¡¡MATE ESPECTACULAR de {player}!!",
      "{player} vuela hacia el aro y revienta el tablero.",
      "¡Volcada brutal de {player}! Energía al máximo.",
      "¡Imparable en el aire! {player} la hunde con fuerza."
    ],
    and_one: [
      "¡¡AND-ONE!! {player} anota pese al contacto y va a la línea.",
      "¡Canasta y falta! {player} saca el 2+1.",
      "{player} resiste el golpe, convierte y suma un libre extra.",
      "¡Jugada de tres puntos a la vista para {player}!"
    ],
    miss: [
      "{player} lanza pero el balón escupe el aro.",
      "Buena contestación: {player} falla el intento.",
      "El tiro de {player} se queda corto.",
      "Aro y fuera para {player}.",
      "No entra el lanzamiento de {player}."
    ],
    steal: [
      "¡¡ROBO!! {player} lee el pase y se queda con el balón.",
      "Manos rápidas de {player} para recuperar la posesión.",
      "{player} anticipa la línea y fuerza la recuperación.",
      "¡Carterista! {player} se la arrebata al rival."
    ],
    block: [
      "¡¡TAPÓN!! {player} cierra el paso en las alturas.",
      "¡NO EN MI CASA! Gorro monumental de {player}.",
      "{player} rechaza el tiro con autoridad.",
      "¡Muro total de {player}! Balón fuera."
    ],
    assist: [
      "Visión de lujo de {player} para asistir.",
      "¡Qué pase de {player}! Deja solo al compañero.",
      "Circulación brillante iniciada por {player}.",
      "{player} atrae marcas y suelta el pase ganador."
    ],
    off_reb: [
      "¡Rebote ofensivo de {player}! Nueva oportunidad (14s).",
      "{player} pelea en la pintura y captura el rebote en ataque.",
      "Segunda vida para {team} gracias a {player}.",
      "{player} domina el cristal ofensivo."
    ],
    def_reb: [
      "{player} asegura el rebote defensivo.",
      "Buen box out de {player} para cerrar la posesión.",
      "El rebote es de {player}; {team} sale al ataque.",
      "{player} limpia el tablero atrás."
    ],
    turnover: [
      "Pérdida de balón de {player}.",
      "{player} se precipita y regala la posesión.",
      "Mal pase de {player}, intercepción rival.",
      "El balón se le escapa a {player} bajo presión."
    ],
    foul_floor: [
      "Falta en el suelo de {player}.",
      "{player} corta el avance con falta sin tiro.",
      "Silbato del árbitro: personal de {player} en perímetro.",
      "{player} se pasa de agresivo y comete falta."
    ],
    foul_shot: [
      "Falta de tiro de {player}. Visita a la línea.",
      "{player} llega tarde al salto y regala tiros libres.",
      "Contacto en el aire: falta de {player}.",
      "El árbitro señala falta en la acción de tiro."
    ],
    foul_off: [
      "¡Falta en ataque de {player}! Balón para el rival.",
      "Carga ofensiva pitada a {player}.",
      "Pantalla ilegal de {player}: pérdida de posesión.",
      "El defensor aguanta firme y le saca la falta a {player}."
    ],
    bonus: [
      "¡BONUS! Cada falta ahora son dos tiros libres.",
      "Equipo en penalización: el rival entra en bonus.",
      "Límite de faltas alcanzado en el cuarto: bonus activo.",
      "¡Cuidado con las faltas! Bonus encendido."
    ],
    foul_trouble: [
      "Problemas de faltas para {player}.",
      "{player} debe cuidarse para no salir expulsado.",
      "Alerta en el banquillo por las faltas de {player}.",
      "La defensa puede buscar a {player} por su cuenta de faltas."
    ],
    ejected: [
      "¡¡EXPULSADO!! {player} acumula su 6.ª falta.",
      "Partido terminado para {player} por límite de faltas.",
      "{player} se marcha al banquillo definitivamente.",
      "Sexta personal de {player}: cambio obligatorio."
    ],
    timeout: [
      "Tiempo muerto pedido por {team} para ajustar.",
      "Pausa táctica: {team} detiene el reloj.",
      "El entrenador de {team} reúne al quinteto.",
      "{team} corta la racha rival con un tiempo muerto."
    ],
    sub: [
      "Cambio en {team}: entra {player} desde el banquillo.",
      "Rotación de {team}: piernas frescas con {player}.",
      "{player} ingresa a la pista para {team}.",
      "El técnico mueve piezas y mete a {player}."
    ],
    takeover: [
      "¡¡TAKEOVER ACTIVADO!! {player} está imparable.",
      "¡En llamas! {player} enciende el modo dominio.",
      "El pabellón ruge: {player} entra en zona.",
      "¡Máxima confianza! {player} asume el control total."
    ],
    read_spam: [
      "La defensa rival ya lee ese sistema.",
      "¡Ojo! El rival anticipa la jugada repetida.",
      "El banquillo rival grita la jugada antes de tiempo.",
      "Demasiadas repeticiones: la defensa cierra esa opción."
    ],
    buzzer: [
      "¡¡SOBRE LA BOCINA!! {player} congela el tiempo.",
      "¡En el último segundo! Lanzamiento épico de {player}.",
      "¡Corazón de acero! {player} dispara con el reloj a cero.",
      "¡Milagro al límite de tiempo por {player}!"
    ]
  };

  var recent = [];
  var MAX_RECENT = 10;

  function pick(eventType, vars) {
    var pool = TEMPLATES[eventType] || TEMPLATES.make2;
    var candidates = [];
    for (var i = 0; i < pool.length; i++) {
      if (recent.indexOf(pool[i]) < 0) candidates.push(pool[i]);
    }
    if (!candidates.length) candidates = pool;
    var chosen = candidates[Math.floor(CD.rng.next() * candidates.length)] || pool[0];
    recent.push(chosen);
    if (recent.length > MAX_RECENT) recent.shift();
    var text = chosen;
    var v = vars || {};
    text = text.replace(/\{player\}/g, v.player || "El jugador");
    text = text.replace(/\{team\}/g, v.team || "el equipo");
    text = text.replace(/\{opp\}/g, v.opp || "el rival");
    text = text.replace(/\{score\}/g, v.score || "");
    text = text.replace(/\{q\}/g, v.q || "");
    text = text.replace(/\{play\}/g, v.play || "");
    return text;
  }

  function countTemplates() {
    var total = 0;
    for (var k in TEMPLATES) {
      if (Object.prototype.hasOwnProperty.call(TEMPLATES, k)) total += TEMPLATES[k].length;
    }
    return total;
  }

  function resetHistory() { recent = []; }

  return {
    pick: pick,
    countTemplates: countTemplates,
    resetHistory: resetHistory,
    getRecentCount: function () { return recent.length; }
  };
})();
