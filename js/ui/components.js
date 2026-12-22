window.CD = window.CD || {};
CD.ui = CD.ui || {};

CD.ui.toast = function (msg) {
  var root = document.getElementById("toast-root");
  if (!root) return;
  var el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(function () {
    if (el.parentNode) el.parentNode.removeChild(el);
  }, 2800);
};

CD.ui.escapeHtml = function (text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

CD.ui.truncate = function (text, maxLen) {
  var s = String(text || "");
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen);
};

CD.ui.navItems = [
  { id: "hub", label: "Carrera" },
  { id: "market", label: "Mercado" },
  { id: "standings", label: "Clasif." },
  { id: "roster", label: "Plantilla" },
  { id: "stats", label: "Stats" },
  { id: "settings", label: "Ajustes" }
];

CD.ui.renderNav = function (activeScreen) {
  var sidebar = document.getElementById("sidebar");
  var bottom = document.getElementById("bottom-nav");
  var showNav = !!CD.state.career && activeScreen !== "home" && activeScreen !== "creator" && activeScreen !== "match";
  if (!sidebar || !bottom) return;
  if (!showNav) {
    sidebar.classList.add("hidden");
    bottom.classList.add("hidden");
    return;
  }
  sidebar.classList.remove("hidden");
  bottom.classList.remove("hidden");

  var sideHtml = ['<div class="brand">Court <span>Destiny</span></div>'];
  var botHtml = [];
  for (var i = 0; i < CD.ui.navItems.length; i++) {
    var it = CD.ui.navItems[i];
    var cls = "nav-btn" + (activeScreen === it.id ? " active" : "");
    var ariaCur = activeScreen === it.id ? ' aria-current="page"' : '';
    sideHtml.push('<button class="' + cls + '" data-nav="' + it.id + '"' + ariaCur + ' type="button">' + it.label + '</button>');
    botHtml.push('<button class="' + cls + '" data-nav="' + it.id + '"' + ariaCur + ' type="button">' + it.label + '</button>');
  }
  sideHtml.push('<button class="nav-btn' + (activeScreen === "rosterEditor" ? " active" : "") + '" data-nav="rosterEditor" type="button">Editor</button>');
  sideHtml.push('<button class="nav-btn" data-nav="home" type="button" style="margin-top:auto">Ranuras / Inicio</button>');

  sidebar.innerHTML = sideHtml.join("");
  bottom.innerHTML = botHtml.join("");

  var all = sidebar.querySelectorAll("[data-nav]").concat ? [] : [];
  var bind = function (parent) {
    var btns = parent.querySelectorAll("[data-nav]");
    for (var b = 0; b < btns.length; b++) {
      btns[b].addEventListener("click", function (ev) {
        CD.router.go(ev.currentTarget.getAttribute("data-nav"));
      });
    }
  };
  bind(sidebar);
  bind(bottom);
  return all;
};

// Pack 4 (P4.4): Modal accesible reutilizable (Escape + retorno de foco, nunca window.confirm())
CD.ui.confirmModal = function (opts) {
  if (typeof document === "undefined" || !document.createElement) return false;
  var o = opts || {};
  var esc = CD.ui.escapeHtml;
  var returnEl = o.triggerEl || document.activeElement;
  var overlay = document.createElement("div");
  overlay.className = "tutorial-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", o.title || "Confirmación");
  overlay.innerHTML = '<div class="tutorial-card" style="max-width:420px">' +
    '<h3 style="margin:0 0 8px">' + esc(o.title || "Confirmar acción") + '</h3>' +
    '<p class="muted mb-8" style="font-size:13px">' + esc(o.body || "¿Deseas continuar?") + '</p>' +
    '<div class="flex gap-8 justify-between flex-wrap mt-12">' +
    '<button id="cfm-cancel" class="btn" type="button">' + esc(o.cancelLabel || "Cancelar") + '</button>' +
    '<button id="cfm-ok" class="btn btn-primary" type="button">' + esc(o.confirmLabel || "Confirmar") + '</button>' +
    '</div></div>';
  document.body.appendChild(overlay);

  var keyFn = function (ev) {
    if (ev.key === "Escape") { ev.preventDefault(); close(); }
  };
  function close() {
    window.removeEventListener("keydown", keyFn);
    if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    if (returnEl && typeof returnEl.focus === "function") {
      try { returnEl.focus(); } catch (e) {}
    }
  }
  overlay.querySelector("#cfm-cancel").addEventListener("click", close);
  overlay.querySelector("#cfm-ok").addEventListener("click", function () {
    close();
    if (typeof o.onConfirm === "function") o.onConfirm();
  });
  overlay.addEventListener("click", function (ev) { if (ev.target === overlay) close(); });
  window.addEventListener("keydown", keyFn);
  overlay.querySelector("#cfm-cancel").focus();
  return true;
};
