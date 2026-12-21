/* 팔레트 : PLAYGROUND — shared UI helpers */
(function () {
  "use strict";
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("mainNav");
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        nav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Reveal on scroll
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && els.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add("in"); });
  }

  // Toast
  var toastEl = document.querySelector(".copy-toast");
  if (!toastEl) {
    toastEl = document.createElement("div");
    toastEl.className = "copy-toast";
    toastEl.setAttribute("role", "status");
    toastEl.setAttribute("aria-live", "polite");
    document.body.appendChild(toastEl);
  }
  var tmr = null;
  window.QAToast = function (msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(tmr);
    tmr = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  };
  window.QACopy = function (text, okMsg) {
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.left = "-9999px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); window.QAToast(okMsg || "복사되었습니다"); }
      catch (e) { window.QAToast("복사에 실패했습니다"); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        window.QAToast(okMsg || "복사되었습니다");
      }).catch(fallback);
    } else fallback();
  };
  window.QAShare = function (title, text, url) {
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function () {});
    } else {
      window.QACopy(text + " " + url, "결과 링크가 복사되었습니다");
    }
  };

  // Hero stats — keep the landing counters in step with the registered tests.
  // Test count follows the TESTS registry (js/hot-games.js, window.PG_TESTS) and falls back to
  // the rendered test cards; the question total is the sum of each card's data-q (question-bank size).
  function syncHeroStats() {
    var cards = document.querySelectorAll("#tests .test-grid a.test-card");
    var testEl = document.getElementById("statTests");
    if (testEl) {
      var count = (window.PG_TESTS && window.PG_TESTS.length) || cards.length;
      if (count) testEl.textContent = String(count);
    }
    var qEl = document.getElementById("statQuestions");
    if (qEl) {
      var total = 0, hasQ = false;
      for (var i = 0; i < cards.length; i++) {
        var q = parseInt(cards[i].getAttribute("data-q"), 10);
        if (q > 0) { total += q; hasQ = true; }
      }
      if (hasQ) qEl.textContent = String(total);
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", syncHeroStats);
  else syncHeroStats();

  // Footer year
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());
})();
