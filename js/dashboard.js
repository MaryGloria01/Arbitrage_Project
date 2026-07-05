/* Arbitra — simulated dashboard engine.
   Everything on this page is randomly generated in the browser;
   no real market data, exchanges or funds are involved. */
(function () {
  "use strict";

  /* ================= Market model ================= */

  var ASSETS = [
    { sym: "BTC", base: 67400, decimals: 1 },
    { sym: "ETH", base: 3521, decimals: 2 },
    { sym: "SOL", base: 148.5, decimals: 2 },
    { sym: "BNB", base: 585, decimals: 2 },
    { sym: "XRP", base: 0.523, decimals: 4 }
  ];
  var VENUES = ["Binance", "Coinbase", "Kraken", "OKX", "Uniswap"];
  var MODELS = ["CEX–CEX", "CEX–DEX", "Triangular", "DEX–DEX"];

  // venue price offsets per asset, random-walked each tick
  var offsets = ASSETS.map(function () {
    return VENUES.map(function () { return (Math.random() - 0.5) * 0.003; });
  });

  var state = {
    startTime: Date.now(),
    profit: 0,
    opps: 0,
    trades: 0,
    wins: 0,
    spreadSum: 0,
    spreadCount: 0,
    points: [], // { t: seconds elapsed, v: cumulative profit }
    capital: 250000 // notional simulated capital for the delta %
  };

  function rand(min, max) { return min + Math.random() * (max - min); }

  function tickMarket() {
    ASSETS.forEach(function (a, i) {
      a.base *= 1 + (Math.random() - 0.5) * 0.0011; // gentle drift
      offsets[i] = offsets[i].map(function (o) {
        var next = o + (Math.random() - 0.5) * 0.0007;
        return Math.max(-0.0028, Math.min(0.0028, next)); // clamp ±0.28%
      });
    });
  }

  function priceOf(ai, vi) {
    return ASSETS[ai].base * (1 + offsets[ai][vi]);
  }

  /* ================= Formatting ================= */

  function fmtUSD(v, decimals) {
    if (decimals === undefined) decimals = 2;
    return "$" + v.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }
  function fmtSigned(v) {
    return (v >= 0 ? "+" : "−") + fmtUSD(Math.abs(v));
  }
  function fmtTime(date) {
    return date.toTimeString().slice(0, 8);
  }
  function fmtElapsed(sec) {
    var m = Math.floor(sec / 60);
    var s = Math.floor(sec % 60);
    return m + ":" + String(s).padStart(2, "0");
  }

  /* ================= Stat tiles ================= */

  var el = function (id) { return document.getElementById(id); };

  function renderTiles() {
    el("tileProfit").textContent = fmtUSD(state.profit);
    var pct = (state.profit / state.capital) * 100;
    var deltaEl = el("tileProfitDelta");
    deltaEl.className = "tile__delta " + (state.profit >= 0 ? "up" : "down");
    deltaEl.innerHTML =
      (state.profit >= 0 ? "▲ +" : "▼ −") + Math.abs(pct).toFixed(3) +
      '% <span class="vs">of simulated capital</span>';
    el("tileOpps").textContent = state.opps.toLocaleString("en-US");
    el("tileTrades").textContent = state.trades.toLocaleString("en-US");
    el("tileWinRate").textContent =
      state.trades ? ((state.wins / state.trades) * 100).toFixed(1) + "%" : "—";
    el("tileSpread").textContent =
      state.spreadCount ? (state.spreadSum / state.spreadCount).toFixed(3) + "%" : "—";
  }

  /* ================= Price matrix ================= */

  function renderMatrix() {
    var head = "<thead><tr><th>Pair</th>" + VENUES.map(function (v) {
      return '<th class="num">' + v + "</th>";
    }).join("") + "</tr></thead>";

    var rows = ASSETS.map(function (a, ai) {
      var prices = VENUES.map(function (_, vi) { return priceOf(ai, vi); });
      var min = Math.min.apply(null, prices);
      var max = Math.max.apply(null, prices);
      var cells = prices.map(function (p) {
        var cls = "num";
        if (p === min) cls += " best-buy";
        else if (p === max) cls += " best-sell";
        return '<td class="' + cls + '">' + p.toLocaleString("en-US", {
          minimumFractionDigits: a.decimals, maximumFractionDigits: a.decimals
        }) + "</td>";
      }).join("");
      return '<tr><td class="pair">' + a.sym + "/USDT</td>" + cells + "</tr>";
    }).join("");

    el("priceMatrix").innerHTML = head + "<tbody>" + rows + "</tbody>";
  }

  /* ================= Opportunities & trades ================= */

  var CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 12 10 18 20 6"/></svg>';
  var DOT_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="12" r="6"/></svg>';
  var X_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>';

  function maybeOpportunity(when) {
    when = when || new Date();
    // Scan the simulated market for the widest spread this tick.
    var best = null;
    ASSETS.forEach(function (a, ai) {
      var prices = VENUES.map(function (_, vi) { return priceOf(ai, vi); });
      var minI = 0, maxI = 0;
      prices.forEach(function (p, i) {
        if (p < prices[minI]) minI = i;
        if (p > prices[maxI]) maxI = i;
      });
      var gross = ((prices[maxI] - prices[minI]) / prices[minI]) * 100;
      if (!best || gross > best.gross) {
        best = { asset: a, buyVenue: VENUES[minI], sellVenue: VENUES[maxI], gross: gross };
      }
    });
    if (!best) return;

    var fees = rand(0.1, 0.28); // trading + withdrawal + gas + slippage, %
    var net = best.gross - fees;
    if (net <= 0.04 || Math.random() < 0.35) return; // not every tick yields one

    state.opps++;
    state.spreadSum += net;
    state.spreadCount++;

    var executed = net > 0.09 && Math.random() < 0.72;
    var failed = executed && Math.random() < 0.06;
    var size = rand(2000, 15000);
    var pnl = 0;

    if (executed) {
      state.trades++;
      if (failed) {
        pnl = -size * rand(0.0003, 0.001); // partial fill / adverse move
      } else {
        pnl = size * (net / 100) * rand(0.85, 1.0); // realized slightly under detected
        state.wins++;
      }
      state.profit += pnl;
      addTradeRow(best, size, fees, net, pnl, failed, when);
    }

    addOppItem(best, net, executed ? (failed ? "failed" : "executed") : "skipped", when);
  }

  function addOppItem(opp, net, status, when) {
    var list = el("oppsList");
    var badge =
      status === "executed" ? '<span class="badge badge--executed">' + CHECK_ICON + "Executed</span>" :
      status === "failed" ? '<span class="badge badge--failed">' + X_ICON + "Failed</span>" :
      '<span class="badge badge--skipped">' + DOT_ICON + "Skipped · risk rules</span>";

    var li = document.createElement("li");
    li.className = "opp";
    li.innerHTML =
      '<div class="opp__top">' +
        '<span class="opp__route">' + opp.asset.sym + "/USDT · " + opp.buyVenue + " → " + opp.sellVenue + "</span>" +
        badge +
      "</div>" +
      '<div class="opp__meta">' +
        "<span>Gross " + opp.gross.toFixed(3) + "%</span>" +
        '<span class="opp__profit pos">Net +' + net.toFixed(3) + "%</span>" +
        "<span>" + fmtTime(when) + "</span>" +
      "</div>";
    list.prepend(li);
    while (list.children.length > 14) list.removeChild(list.lastChild);
  }

  function addTradeRow(opp, size, fees, net, pnl, failed, when) {
    var body = el("tradesBody");
    var tr = document.createElement("tr");
    var badge = failed
      ? '<span class="badge badge--failed">' + X_ICON + "Failed</span>"
      : '<span class="badge badge--executed">' + CHECK_ICON + "Filled</span>";
    var pnlColor = pnl >= 0 ? "color: var(--delta-good); font-weight: 600" : "color: var(--status-critical); font-weight: 600";
    tr.innerHTML =
      "<td>" + fmtTime(when || new Date()) + "</td>" +
      '<td class="pair">' + opp.asset.sym + "/USDT</td>" +
      "<td>" + opp.buyVenue + " → " + opp.sellVenue + "</td>" +
      "<td>" + MODELS[Math.floor(Math.random() * MODELS.length)] + "</td>" +
      '<td class="num">' + fmtUSD(size, 0) + "</td>" +
      '<td class="num">' + opp.gross.toFixed(3) + "%</td>" +
      '<td class="num">' + fees.toFixed(3) + "%</td>" +
      '<td class="num" style="' + pnlColor + '">' + fmtSigned(pnl) + "</td>" +
      "<td>" + badge + "</td>";
    body.prepend(tr);
    while (body.children.length > 10) body.removeChild(body.lastChild);
  }

  /* ================= System health ================= */

  var health = VENUES.map(function (v) {
    return { venue: v, latency: rand(18, 120), state: "good" };
  });

  function tickHealth() {
    health.forEach(function (h) {
      h.latency = Math.max(9, h.latency + rand(-14, 14));
      if (h.state === "good" && Math.random() < 0.02) h.state = "degraded";
      else if (h.state === "degraded" && Math.random() < 0.3) h.state = "good";
    });
  }

  function renderHealth() {
    el("healthList").innerHTML = health.map(function (h) {
      var status = h.state === "good"
        ? '<span class="status status--good">' + CHECK_ICON + "Operational</span>"
        : '<span class="status status--degraded"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>Degraded</span>';
      return (
        '<li class="health-item">' +
          '<span class="venue">' + h.venue + "</span>" +
          '<span class="latency">' + Math.round(h.latency) + " ms</span>" +
          status +
        "</li>"
      );
    }).join("");
  }

  /* ================= Profit chart (SVG) ================= */

  var VB_W = 720, VB_H = 300;
  var M = { top: 16, right: 22, bottom: 32, left: 62 };
  var PW = VB_W - M.left - M.right;
  var PH = VB_H - M.top - M.bottom;
  var svg = el("profitChart");
  var tooltip = el("chartTooltip");
  var chartWrap = el("chartWrap");
  var chartGeom = null; // scales cached for hover

  function niceStep(rough) {
    var pow = Math.pow(10, Math.floor(Math.log10(rough)));
    var n = rough / pow;
    var f = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
    return f * pow;
  }

  function renderChart() {
    var pts = state.points;
    if (pts.length < 2) return;

    var tMin = pts[0].t, tMax = pts[pts.length - 1].t;
    var vMax = Math.max.apply(null, pts.map(function (p) { return p.v; }));
    var vMin = Math.min(0, Math.min.apply(null, pts.map(function (p) { return p.v; })));
    if (vMax - vMin < 1) vMax = vMin + 1;
    vMax *= 1.12;

    var step = niceStep((vMax - vMin) / 4);
    var yTicks = [];
    for (var v = Math.ceil(vMin / step) * step; v <= vMax + 1e-9; v += step) yTicks.push(v);

    function x(t) { return M.left + ((t - tMin) / (tMax - tMin)) * PW; }
    function y(val) { return M.top + PH - ((val - vMin) / (vMax - vMin)) * PH; }
    chartGeom = { x: x, y: y, tMin: tMin, tMax: tMax };

    // theme colors (match css/dashboard.css roles)
    var C = {
      series: "#10614a",   // emerald line
      surface: "#ffffff",  // card surface (marker rings)
      grid: "#eae6dd",     // hairline gridlines
      axis: "#cfc9bc",     // baseline + crosshair
      label: "#8b918d"     // muted tick labels
    };

    var s = "";

    // hairline gridlines + y labels (clean numbers)
    yTicks.forEach(function (tv) {
      var yy = y(tv);
      s += '<line x1="' + M.left + '" y1="' + yy + '" x2="' + (VB_W - M.right) + '" y2="' + yy +
           '" stroke="' + C.grid + '" stroke-width="1"/>';
      s += '<text x="' + (M.left - 10) + '" y="' + (yy + 4) + '" text-anchor="end" font-size="11" fill="' + C.label + '" ' +
           'style="font-variant-numeric: tabular-nums">$' + Math.round(tv).toLocaleString("en-US") + "</text>";
    });

    // x labels: elapsed session time, 4 ticks
    for (var i = 0; i <= 3; i++) {
      var tt = tMin + ((tMax - tMin) * i) / 3;
      s += '<text x="' + x(tt) + '" y="' + (VB_H - 10) + '" text-anchor="middle" font-size="11" fill="' + C.label + '" ' +
           'style="font-variant-numeric: tabular-nums">' + fmtElapsed(tt) + "</text>";
    }

    // baseline axis
    s += '<line x1="' + M.left + '" y1="' + (M.top + PH) + '" x2="' + (VB_W - M.right) + '" y2="' + (M.top + PH) +
         '" stroke="' + C.axis + '" stroke-width="1"/>';

    // area wash (~10% opacity) + 2px line, round joins
    var line = pts.map(function (p, idx) {
      return (idx === 0 ? "M" : "L") + x(p.t).toFixed(2) + " " + y(p.v).toFixed(2);
    }).join(" ");
    var area = line + " L" + x(tMax).toFixed(2) + " " + (M.top + PH) + " L" + x(tMin).toFixed(2) + " " + (M.top + PH) + " Z";
    s += '<path d="' + area + '" fill="' + C.series + '" opacity="0.09"/>';
    s += '<path d="' + line + '" fill="none" stroke="' + C.series + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>';

    // end marker: ≥8px dot with a 2px surface ring
    var last = pts[pts.length - 1];
    s += '<circle cx="' + x(last.t) + '" cy="' + y(last.v) + '" r="4.5" fill="' + C.series + '" stroke="' + C.surface + '" stroke-width="2"/>';

    // hover layer (crosshair + point highlight), toggled on mousemove
    s += '<g id="hoverLayer" style="display:none">' +
           '<line id="hoverLine" x1="0" y1="' + M.top + '" x2="0" y2="' + (M.top + PH) + '" stroke="' + C.axis + '" stroke-width="1"/>' +
           '<circle id="hoverDot" r="4.5" fill="' + C.series + '" stroke="' + C.surface + '" stroke-width="2"/>' +
         "</g>";

    svg.innerHTML = s;
  }

  /* ---- crosshair + tooltip ---- */
  function onChartMove(evt) {
    if (!chartGeom || state.points.length < 2) return;
    var rect = svg.getBoundingClientRect();
    var clientX = (evt.touches ? evt.touches[0].clientX : evt.clientX);
    var vx = ((clientX - rect.left) / rect.width) * VB_W;

    // nearest point by x
    var pts = state.points;
    var nearest = pts[0], dBest = Infinity;
    pts.forEach(function (p) {
      var d = Math.abs(chartGeom.x(p.t) - vx);
      if (d < dBest) { dBest = d; nearest = p; }
    });

    var hx = chartGeom.x(nearest.t);
    var hy = chartGeom.y(nearest.v);
    var layer = svg.querySelector("#hoverLayer");
    if (!layer) return;
    layer.style.display = "";
    var lineEl = layer.querySelector("#hoverLine");
    lineEl.setAttribute("x1", hx); lineEl.setAttribute("x2", hx);
    var dot = layer.querySelector("#hoverDot");
    dot.setAttribute("cx", hx); dot.setAttribute("cy", hy);

    // svg coords → css px inside wrapper
    var wrapRect = chartWrap.getBoundingClientRect();
    var cssX = rect.left - wrapRect.left + (hx / VB_W) * rect.width;
    var cssY = rect.top - wrapRect.top + (hy / VB_H) * rect.height;
    tooltip.innerHTML = "<strong>" + fmtUSD(nearest.v) + "</strong>elapsed " + fmtElapsed(nearest.t);
    tooltip.style.left = cssX + "px";
    tooltip.style.top = cssY + "px";
    tooltip.classList.add("is-visible");
  }
  function onChartLeave() {
    var layer = svg.querySelector("#hoverLayer");
    if (layer) layer.style.display = "none";
    tooltip.classList.remove("is-visible");
  }
  svg.addEventListener("mousemove", onChartMove);
  svg.addEventListener("touchmove", onChartMove, { passive: true });
  svg.addEventListener("mouseleave", onChartLeave);
  svg.addEventListener("touchend", onChartLeave);

  /* ================= Clock ================= */

  function renderClock() {
    el("clock").textContent = fmtTime(new Date());
  }

  /* ================= Main loop ================= */

  function elapsedSec() { return (Date.now() - state.startTime) / 1000; }

  function recordPoint() {
    state.points.push({ t: elapsedSec(), v: state.profit });
    if (state.points.length > 120) state.points.shift();
  }

  function tick() {
    tickMarket();
    maybeOpportunity();
    tickHealth();
    recordPoint();
    renderTiles();
    renderMatrix();
    renderHealth();
    renderChart();
  }

  // Seed ~90 seconds of history so the page opens with life in it.
  (function seed() {
    var SEED_TICKS = 60;
    state.startTime = Date.now() - SEED_TICKS * 1500;
    for (var i = 0; i < SEED_TICKS; i++) {
      tickMarket();
      maybeOpportunity(new Date(state.startTime + i * 1500));
      tickHealth();
      state.points.push({ t: (i * 1.5), v: state.profit });
    }
  })();

  tick();
  renderClock();
  setInterval(tick, 1500);
  setInterval(renderClock, 1000);
})();
