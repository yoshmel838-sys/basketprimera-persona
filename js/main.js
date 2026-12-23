window.CD = window.CD || {};

(function () {
  function init() {
    var closeBtn = document.getElementById("error-close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        var panel = document.getElementById("error-panel");
        if (panel) panel.classList.add("hidden");
      });
    }

    // Desbloqueo perezoso de Web Audio tras el primer gesto del usuario
    var unlockAudio = function () {
      if (CD.audio && CD.audio.unlock) CD.audio.unlock();
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
    };
    window.addEventListener("pointerdown", unlockAudio);
    window.addEventListener("keydown", unlockAudio);

    // Control por Espacio en la barra de timing
    window.addEventListener("keydown", function (ev) {
      if (ev.code === "Space" && CD.state.currentScreen === "match" && CD.match.timing.isRunning()) {
        ev.preventDefault();
        CD.match.timing.release();
      }
    });

    CD.rng.setSeed(Date.now() & 0xffffffff);
    if (CD.validator && typeof CD.validator.run === "function") {
      CD.validator.run();
    }
    CD.ui.registerScreens();
    CD.router.go("home");
  }

  // Hook para inicializar Relaciones y Diario tras cargar/migrar estado
  CD.initCareerSystems = function () {
    if (CD.career && CD.career.relations && typeof CD.career.relations.init === "function") {
      CD.career.relations.init();
    }
    if (CD.career && CD.career.journal && typeof CD.career.journal.init === "function") {
      CD.career.journal.init();
    }
    if (CD.career && CD.career.training && typeof CD.career.training.init === "function") {
      CD.career.training.init();
    }
    if (CD.career && CD.career.events && typeof CD.career.events.init === "function") {
      CD.career.events.init();
    }
    if (CD.career && CD.career.sponsors && typeof CD.career.sponsors.init === "function") {
      CD.career.sponsors.init();
    }
    if (CD.career && CD.career.rumors && typeof CD.career.rumors.init === "function") {
      CD.career.rumors.init();
    }
    if (CD.market && CD.market.contracts && typeof CD.market.contracts.ensureMarket === "function") {
      CD.market.contracts.ensureMarket();
    }
    if (CD.market && CD.market.freeAgency && typeof CD.market.freeAgency.ensurePool === "function") {
      CD.market.freeAgency.ensurePool();
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
