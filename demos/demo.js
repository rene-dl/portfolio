/* Utilidades compartidas por las demos: idioma, datos simulados, gráficas y tooltips.
   Todos los datos se generan aquí mismo con una semilla fija: no provienen de ninguna empresa. */
var Demo = (function () {
  "use strict";

  var KEY = "rd-portfolio-lang"; // recuerda el idioma entre demos
  var lang = "es";
  var renderPage = function () {};

  try {
    var forced = new URLSearchParams(location.search).get("lang");
    var saved = forced || localStorage.getItem(KEY) || navigator.language || "es";
    lang = saved.toLowerCase().indexOf("es") === 0 ? "es" : "en";
  } catch (e) { /* sin localStorage: se queda en español */ }

  function t(es, en) { return lang === "es" ? es : en; }
  function home() { return lang === "es" ? "../#projects" : "../en/#projects"; }
  function locale() { return lang === "es" ? "es-MX" : "en-US"; }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function num(n, digits) {
    return n.toLocaleString(locale(), { minimumFractionDigits: digits || 0, maximumFractionDigits: digits || 0 });
  }
  function pct(part, total, digits) {
    return total ? num((part / total) * 100, digits || 0) + "%" : "—";
  }
  function money(n) { return "$" + num(Math.round(n)); }
  function short(n) { return n >= 1e6 ? "$" + num(n / 1e6, 2) + "M" : n >= 1000 ? "$" + num(n / 1000) + "K" : money(n); }

  /* Generador pseudoaleatorio con semilla: siempre produce los mismos datos */
  function random(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  /* Elige un índice según sus pesos */
  function weighted(rnd, weights) {
    var total = weights.reduce(function (a, b) { return a + b; }, 0);
    var r = rnd() * total;
    for (var i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
    return weights.length - 1;
  }

  function months() {
    return lang === "es"
      ? ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"]
      : ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  }

  /* ---------- Componentes ---------- */
  function kpi(label, value, detail, cls) {
    return '<div class="card kpi"><div class="l">' + esc(label) + '</div><div class="v">' + esc(value) +
      '</div><div class="d ' + (cls || "") + '">' + esc(detail) + "</div></div>";
  }
  function legend(series) {
    return series.length < 2 ? "" : '<div class="legend">' + series.map(function (s) {
      return '<span><i style="background:' + s.color + '"></i>' + esc(s.name) + "</span>";
    }).join("") + "</div>";
  }
  function tipAttr(title, series, values, fmt) {
    var lines = series.map(function (s, i) { return fmt(values[i]) + "  " + s.name; });
    var text = esc(title + "\n" + lines.join("\n"));
    return ' tabindex="0" role="img" data-tip="' + text + '" aria-label="' + text.replace(/\n/g, ", ") + '"';
  }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  /* rows: [{label, v: [..]}] — barras horizontales, apiladas si hay varias series */
  function bars(rows, series, fmt) {
    fmt = fmt || num;
    var max = Math.max.apply(null, rows.map(function (r) { return sum(r.v); }).concat(1e-9));
    return legend(series) + rows.map(function (r) {
      return '<div class="hb"' + tipAttr(r.label, series, r.v, fmt) + "><span>" + esc(r.label) + '</span><div class="track">' +
        r.v.map(function (v, i) {
          return v ? '<span style="width:' + (v / max) * 100 + "%;background:" + series[i].color + '"></span>' : "";
        }).join("") + "</div><b>" + fmt(sum(r.v)) + "</b></div>";
    }).join("");
  }

  /* data: [serie][mes] — columnas apiladas o agrupadas */
  function columns(labels, series, data, opts) {
    opts = opts || {};
    var fmt = opts.fmt || num;
    var tops = labels.map(function (_, m) {
      var vals = data.map(function (d) { return d[m]; });
      return opts.grouped ? Math.max.apply(null, vals) : sum(vals);
    });
    var max = Math.max.apply(null, tops.concat(1e-9)) * 1.12;
    function bar(parts) {
      var total = sum(parts.map(function (p) { return p.v; }));
      return '<div class="bar1" style="height:' + (total / max) * 100 + '%">' + parts.map(function (p) {
        return p.v ? '<span style="flex:' + p.v + " 0 0;background:" + p.color + '"></span>' : "";
      }).join("") + "<em>" + fmt(total) + "</em></div>";
    }
    var body = labels.map(function (l, m) {
      var parts = series.map(function (s, i) { return { v: data[i][m], color: s.color }; });
      var dim = opts.active != null && opts.active >= 0 && opts.active !== m;
      return '<div class="col' + (dim ? " dim" : "") + '"' + tipAttr(l, series, data.map(function (d) { return d[m]; }), opts.tipFmt || fmt) +
        '><div class="plot">' + (opts.grouped ? parts.map(function (p) { return bar([p]); }).join("") : bar(parts)) + "</div>" + esc(l) + "</div>";
    }).join("");
    return legend(series) + '<div class="cols' + (opts.grouped || opts.tight ? " tight" : "") + '">' + body + "</div>" +
      "<details><summary>" + t("Ver como tabla", "View as table") + "</summary>" +
      table([t("Mes", "Month")].concat(series.map(function (s) { return s.name; })), labels.map(function (l, m) {
        return [l].concat(data.map(function (d) { return (opts.tipFmt || fmt)(d[m]); }));
      })) + "</details>";
  }

  function table(head, rows) {
    return '<div class="scroll"><table><thead><tr>' + head.map(function (h) { return '<th scope="col">' + esc(h) + "</th>"; }).join("") +
      "</tr></thead><tbody>" + rows.map(function (r) {
        return "<tr>" + r.map(function (c) { return "<td>" + esc(c) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody></table></div>";
  }
  function card(title, sub, body) {
    return '<section class="card"><h2>' + esc(title) + '</h2><p class="sub">' + esc(sub) + "</p>" + body + "</section>";
  }
  function select(id, label, options, value) {
    return "<label>" + esc(label) + '<select data-filter="' + id + '">' + options.map(function (o, i) {
      return '<option value="' + (i - 1) + '"' + (i - 1 === value ? " selected" : "") + ">" + esc(o) + "</option>";
    }).join("") + "</select></label>";
  }

  /* ---------- Ventana emergente ---------- */
  var modal = null;
  function dialog(title, body) {
    if (!modal) {
      modal = document.createElement("dialog");
      modal.setAttribute("aria-labelledby", "dlg-title");
      modal.addEventListener("click", function (e) { if (e.target === modal || e.target.closest("[data-close]")) modal.close(); });
      document.body.append(modal);
    }
    modal.innerHTML = '<h2 id="dlg-title">' + esc(title) + "</h2>" + body;
    modal.showModal();
  }

  /* ---------- Siguiente proyecto ---------- */
  var DEMOS = [
    ["capital-humano", "Tablero de Capital Humano", "Human Capital Dashboard"],
    ["incidencias", "Gestión de incidencias", "Incident Management"],
    ["ofertas", "Ofertas comerciales", "Commercial Offers"],
    ["farmacia", "Ventas de farmacia", "Pharmacy Sales"]
  ];
  function next() {
    var i = DEMOS.findIndex(function (d) { return location.pathname.indexOf("/" + d[0]) >= 0; });
    var d = DEMOS[(i + 1) % DEMOS.length];
    return '<a class="next" href="' + d[0] + ".html?lang=" + lang + '"><span>' + t("Siguiente proyecto", "Next project") + "</span><b>" + t(d[1], d[2]) + " →</b></a>";
  }

  /* ---------- Página ---------- */
  function start(cfg) {
    var top = document.createElement("header");
    top.className = "bar";
    var main = document.createElement("main");
    main.className = "page intro";
    main.innerHTML = '<div id="head"></div><div id="app"></div><p class="foot" id="foot"></p><nav id="next"></nav>';
    document.body.append(top, main);

    renderPage = function () {
      document.documentElement.lang = lang;
      document.title = cfg.title() + " — René Dávila";
      top.innerHTML = '<div class="bar-in"><a class="back" href="' + home() + '">← ' + t("Volver al portafolio", "Back to portfolio") +
        '</a><div class="lang" role="group" aria-label="Idioma / Language"><button data-lang="es" aria-pressed="' + (lang === "es") +
        '">ES</button><button data-lang="en" aria-pressed="' + (lang === "en") + '">EN</button></div></div>';
      document.getElementById("head").innerHTML = '<div class="head"><div><h1>' + esc(cfg.title()) + "</h1><p>" + esc(cfg.subtitle()) +
        '</p></div><span class="fict">' + t("Demo con datos ficticios", "Demo with fictional data") + "</span></div>";
      document.getElementById("foot").textContent = cfg.foot();
      document.getElementById("next").innerHTML = next();
      document.getElementById("next").setAttribute("aria-label", t("Siguiente proyecto", "Next project"));
      cfg.render(document.getElementById("app"));
    };
    top.addEventListener("click", function (e) {
      var b = e.target.closest("[data-lang]");
      if (!b) return;
      lang = b.dataset.lang;
      try { localStorage.setItem(KEY, lang); } catch (err) { /* no se guarda */ }
      history.replaceState(null, "", "?lang=" + lang + location.hash);
      renderPage();
      top.querySelector('[data-lang="' + lang + '"]').focus();
    });

    var tip = document.createElement("div");
    tip.className = "tip";
    tip.hidden = true;
    document.body.append(tip);
    function place(x, y) {
      tip.style.left = Math.max(8, Math.min(x + 14, innerWidth - tip.offsetWidth - 8)) + "px";
      tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + "px";
    }
    document.addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest("[data-tip]");
      tip.hidden = !el;
      if (el) { tip.textContent = el.dataset.tip; place(e.clientX, e.clientY); }
    });
    document.addEventListener("focusin", function (e) {
      var el = e.target.closest("[data-tip]");
      tip.hidden = !el;
      if (el) { var r = el.getBoundingClientRect(); tip.textContent = el.dataset.tip; place(r.left + r.width / 2, r.top); }
    });
    document.addEventListener("focusout", function () { tip.hidden = true; });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") tip.hidden = true; });
    window.addEventListener("scroll", function () { tip.hidden = true; }, { passive: true });

    renderPage();

    /* La animación de entrada no se repite al filtrar o cambiar de pestaña */
    function endIntro() { main.classList.remove("intro"); }
    setTimeout(endIntro, 1000);
    ["click", "change"].forEach(function (type) { document.addEventListener(type, endIntro, { capture: true, once: true }); });
  }

  return {
    t: t, home: home, locale: locale, esc: esc, num: num, pct: pct, money: money, short: short, random: random, weighted: weighted,
    months: months, kpi: kpi, bars: bars, columns: columns, table: table, card: card, select: select, sum: sum,
    start: start, dialog: dialog, close: function () { modal.close(); }
  };
})();
