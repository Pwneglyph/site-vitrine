/* ============================================================
 * Pwneglyph — vitrine. JS minimal, défensif, zéro dépendance.
 * Règles : pas d'inline, pas d'innerHTML, textContent uniquement,
 * tout est gardé (guard clauses) pour ne jamais throw.
 * ============================================================ */
"use strict";

(function () {
  /* ---- Année du footer (évite une date en dur qui périme) ---- */
  var year = String(new Date().getFullYear());
  var slots = document.querySelectorAll("[data-year]");
  for (var i = 0; i < slots.length; i++) {
    slots[i].textContent = year; // textContent => aucune injection possible
  }

  /* ---- Menu mobile ---- */
  var toggle = document.querySelector(".nav__toggle");
  var links = document.getElementById("nav-links");
  if (!toggle || !links) return;

  function setOpen(open) {
    links.setAttribute("data-open", open ? "true" : "false");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  }

  function isOpen() {
    return links.getAttribute("data-open") === "true";
  }

  toggle.addEventListener("click", function () {
    setOpen(!isOpen());
  });

  /* Fermer : clic sur un lien, Échap, clic en dehors */
  links.addEventListener("click", function (e) {
    var t = e.target;
    if (t && t.closest && t.closest("a")) setOpen(false);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) {
      setOpen(false);
      toggle.focus();
    }
  });

  document.addEventListener("click", function (e) {
    if (!isOpen()) return;
    var t = e.target;
    if (t === toggle || (t && t.closest && (t.closest(".nav__toggle") || t.closest("#nav-links")))) return;
    setOpen(false);
  });

  /* Réinitialiser l'état si on repasse en desktop */
  var mq = window.matchMedia("(min-width: 820px)");
  var onChange = function () { if (mq.matches) setOpen(false); };
  if (mq.addEventListener) mq.addEventListener("change", onChange);
  else if (mq.addListener) mq.addListener(onChange); // vieux navigateurs
})();
