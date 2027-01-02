/* ============================================================
 * Pwneglyph — remplit les stats et les writeups depuis les JSON
 * locaux générés au build (scripts/fetch-data.mjs).
 * JSON absent, vide ou invalide : le HTML de repli reste affiché.
 * textContent uniquement, aucune requête tierce.
 * ============================================================ */
"use strict";

(function () {
  function load(file, render) {
    fetch("/assets/data/" + file)
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(render)
      .catch(function (err) {
        console.warn("[data] " + file + " : repli HTML conservé (" + err.message + ")");
      });
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  /* ---- Accueil : classement CTFtime ---- */
  var ranking = document.getElementById("ctftime-ranking");
  var unranked = document.getElementById("ctftime-unranked");
  if (ranking && unranked) {
    load("stats.json", function (s) {
      if (!s || s.ranked !== true) return;
      var values = {
        rating_place: s.rating_place,
        country_place: s.country_place,
        rating_points: s.rating_points
      };
      var keys = Object.keys(values);
      if (!keys.every(function (k) { return Number.isFinite(values[k]); })) return;
      keys.forEach(function (k) {
        var prefix = k === "rating_points" ? "" : "#";
        ranking.querySelector('[data-stat="' + k + '"]').textContent =
          prefix + values[k].toLocaleString("fr-FR");
      });
      ranking.querySelectorAll("[data-stat-year]").forEach(function (n) {
        n.textContent = String(s.year);
      });
      ranking.hidden = false;
      unranked.hidden = true;
    });
  }

  /* ---- Writeups : compteur (accueil) et cartes (page writeups) ---- */
  var count = document.getElementById("writeups-count");
  var list = document.getElementById("writeups-list");
  if (count || list) {
    load("writeups.json", function (data) {
      if (!Array.isArray(data)) return;
      var items = data.filter(function (w) {
        return w && typeof w.title === "string" && typeof w.url === "string" &&
          w.url.indexOf("https://github.com/") === 0;
      });
      if (!items.length) return;
      if (count) count.textContent = String(items.length);
      if (list) list.replaceChildren.apply(list, items.map(card));
    });
  }

  function card(w) {
    var article = el("article", "card writeup card--link");
    if (w.category) {
      var top = el("div", "writeup__top");
      top.append(el("span", "writeup__cat", w.category));
      article.append(top);
    }
    var title = el("h2", "writeup__title");
    var link = el("a", "", w.title);
    link.href = w.url;
    link.rel = "noopener";
    link.target = "_blank";
    title.append(link);
    article.append(title);
    if (w.ctf) {
      var foot = el("div", "writeup__foot");
      foot.append(el("span", "", w.ctf));
      article.append(foot);
    }
    return article;
  }
})();
