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

  // One-click share dock on every result screen: result line + URL copy / X intent / native share.
  function shareDockFor(card) {
    if (!card || card.getAttribute("data-share-dock") === "1") return;
    var actions = card.querySelector(".result-actions");
    if (!actions) return;
    card.setAttribute("data-share-dock", "1");
    function pick(sel) {
      var el = card.querySelector(sel);
      return el ? String(el.textContent || "").replace(/\s+/g, " ").trim() : "";
    }
    var parts = [pick(".result-kicker"), pick(".result-type"), pick(".result-tagline")].filter(function (s) { return !!s; });
    var url = location.origin + location.pathname;
    var text = (parts.length ? "✦ PLAYGROUND · " + parts.join(" · ") : document.title) + "\n" + url;
    var dock = document.createElement("div");
    dock.className = "share-dock";
    dock.innerHTML = '<span class="sd-title">🔗 공유 카드</span>' +
      '<div class="sd-btns">' +
      '<button type="button" class="btn btn-primary btn-sm sd-copy">결과+링크 복사</button>' +
      '<a class="btn btn-ghost btn-sm sd-x" href="https://x.com/intent/post?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener noreferrer">𝕏 공유</a>' +
      '</div>' +
      '<p class="sd-hint">결과 문구와 링크가 한 번에 복사됩니다</p>';
    dock.querySelector(".sd-copy").addEventListener("click", function () {
      window.QACopy(text, "결과 문구와 링크가 복사되었습니다");
    });
    actions.parentNode.insertBefore(dock, actions);
  }
  function scanResultCards(node) {
    if (!node) return;
    if (node.nodeType === 1 && node.classList && node.classList.contains("result-card")) shareDockFor(node);
    if (node.querySelectorAll) {
      var cards = node.querySelectorAll(".result-card");
      for (var i = 0; i < cards.length; i++) shareDockFor(cards[i]);
    }
  }
  if (document.body) {
    scanResultCards(document.body);
    if ("MutationObserver" in window) {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          if (!m.addedNodes) return;
          for (var i = 0; i < m.addedNodes.length; i++) {
            if (m.addedNodes[i].nodeType === 1) scanResultCards(m.addedNodes[i]);
          }
        });
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
})();
