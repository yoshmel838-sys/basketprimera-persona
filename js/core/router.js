window.CD = window.CD || {};

CD.router = (function () {
  var routes = {};

  function register(name, renderFn) {
    routes[name] = renderFn;
  }

  function go(name, params) {
    var root = document.getElementById("screen-root");
    if (!root) return;
    if (!routes[name]) {
      CD.showError("Ruta no registrada: " + name, "router.js", 0, 0);
      return;
    }
    CD.state.currentScreen = name;
    if (CD.match && CD.match.timing && CD.match.timing.isRunning && name !== "match" && name !== "threePoint" && name !== "blacktop" && name !== "timingLab") {
      CD.match.timing.stop();
    }
    if (CD.match && CD.match.court3d && CD.match.court3d.dispose && name !== "match") {
      CD.match.court3d.dispose();
    }
    if (CD.match && CD.match.tactical && CD.match.tactical.stop && name !== "match") {
      CD.match.tactical.stop();
    }
    if (CD.match && CD.match.threePoint && CD.match.threePoint.cleanup && name !== "threePoint") {
      CD.match.threePoint.cleanup();
    }
    if (CD.match && CD.match.timingLab && CD.match.timingLab.cleanup && name !== "timingLab") {
      CD.match.timingLab.cleanup();
    }
    if (CD.ui && CD.ui.replay && CD.ui.replay.cleanup && name !== "match" && name !== "blacktop") {
      CD.ui.replay.cleanup();
    }
    if (CD.ui && CD.ui.comparator && CD.ui.comparator.close) {
      CD.ui.comparator.close();
    }
    if (CD.ui && CD.ui.playerCard && CD.ui.playerCard.close) {
      CD.ui.playerCard.close();
    }
    if (CD.ui && CD.ui.playerModal && CD.ui.playerModal.close) {
      CD.ui.playerModal.close();
    }
    CD.ui.renderNav(name);
    root.innerHTML = "";
    routes[name](root, params || {});
    window.scrollTo(0, 0);
  }

  return {
    register: register,
    go: go
  };
})();
