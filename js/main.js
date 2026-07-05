/* Arbitra — landing page interactions */
(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sticky nav shadow ---------- */
  var nav = document.querySelector(".nav");
  function onScroll() {
    nav.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");
  if (toggle && links) {
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    links.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Scroll reveals ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Count-up stats ---------- */
  var counters = document.querySelectorAll("[data-countup]");
  function animateCount(el) {
    var end = parseFloat(el.getAttribute("data-countup"));
    var decimals = parseInt(el.getAttribute("data-decimals") || "0", 10);
    if (prefersReducedMotion) {
      el.textContent = end.toFixed(decimals);
      return;
    }
    var duration = 1600;
    var start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (end * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var countIo = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          countIo.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { countIo.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* ---------- Simulated price ticker ---------- */
  var track = document.getElementById("tickerTrack");
  if (track) {
    var quotes = [
      { pair: "BTC/USDT", venue: "Binance",  price: 67412.5, delta: 0.42 },
      { pair: "BTC/USDT", venue: "Coinbase", price: 67438.1, delta: 0.46 },
      { pair: "ETH/USDT", venue: "Kraken",   price: 3521.8,  delta: -0.18 },
      { pair: "ETH/USDT", venue: "OKX",      price: 3524.6,  delta: -0.12 },
      { pair: "SOL/USDT", venue: "Binance",  price: 148.32,  delta: 1.24 },
      { pair: "SOL/USDT", venue: "Uniswap",  price: 148.91,  delta: 1.31 },
      { pair: "BNB/USDT", venue: "OKX",      price: 584.7,   delta: 0.08 },
      { pair: "XRP/USDT", venue: "Kraken",   price: 0.5231,  delta: -0.35 },
      { pair: "XRP/USDT", venue: "Binance",  price: 0.5228,  delta: -0.31 },
      { pair: "BNB/USDT", venue: "Coinbase", price: 585.2,   delta: 0.11 }
    ];
    function fmtPrice(p) {
      return p >= 1000
        ? p.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
        : p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
    }
    function itemHTML(q) {
      var dir = q.delta >= 0 ? "up" : "down";
      var arrow = q.delta >= 0 ? "▲" : "▼";
      return (
        '<span class="ticker__item">' +
          '<span class="ticker__pair">' + q.pair + "</span>" +
          '<span class="ticker__venue">' + q.venue + "</span>" +
          '<span class="ticker__price">$' + fmtPrice(q.price) + "</span>" +
          '<span class="ticker__delta ' + dir + '">' + arrow + " " + Math.abs(q.delta).toFixed(2) + "%</span>" +
        "</span>"
      );
    }
    // Duplicate the list so the -50% translate loops seamlessly.
    var html = quotes.map(itemHTML).join("");
    track.innerHTML = html + html;
  }
})();
