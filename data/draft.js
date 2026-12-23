window.CD = window.CD || {};
CD.data = CD.data || {};

// Fase 6: Propiedad base de rondas 2027-2029 (30 franquicias).
// Nota: al no confirmar protecciones/swaps reales de diciembre 2026, todos los picks
// se marcan verified: false y pertenecen inicialmente a su franquicia original.
// El usuario o futuras actualizaciones pueden editar propietario, protección o swap.
(function () {
  var BASE_TEAMS = [
    "ATL", "BOS", "BKN", "CHA", "CHI", "CLE", "DAL", "DEN", "DET", "GSW",
    "HOU", "IND", "LAC", "LAL", "MEM", "MIA", "MIL", "MIN", "NOP", "NYK",
    "OKC", "ORL", "PHI", "PHX", "POR", "SAC", "SAS", "TOR", "UTA", "WAS"
  ];
  var YEARS = [2027, 2028, 2029];
  var picks = [];
  for (var y = 0; y < YEARS.length; y++) {
    var year = YEARS[y];
    for (var t = 0; t < BASE_TEAMS.length; t++) {
      var tid = BASE_TEAMS[t];
      picks.push({
        id: year + "-1-" + tid,
        year: year,
        round: 1,
        originalTeam: tid,
        owner: tid,
        protection: null,
        swapWith: null,
        verified: false
      });
      picks.push({
        id: year + "-2-" + tid,
        year: year,
        round: 2,
        originalTeam: tid,
        owner: tid,
        protection: null,
        swapWith: null,
        verified: false
      });
    }
  }
  CD.data.picks = picks;
  CD.data.draftYears = YEARS;
})();
