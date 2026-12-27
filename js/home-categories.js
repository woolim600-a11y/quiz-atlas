/* 팔레트 : PLAYGROUND — 홈 카테고리 선택 + 테스트 목록 펼침 (50종 달성 홈 개편)
 * 첫 화면에는 카테고리 카드 6종만 보이고, 카테고리를 고르면 그 카테고리 테스트만 펼친다.
 * '전체 50종 보기' 토글은 50종 카드를 모두 펼치고/접는다.
 * 50개 게임 링크(<a>)와 설명은 DOM에 그대로 두고 hidden 속성으로만 보이기를 바꾼다(SEO·크롤링 보존). */
(function () {
  "use strict";
  var root = document.getElementById("tests");
  var panel = document.getElementById("testPanel");
  if (!root || !panel) return;
  var pick = document.getElementById("catPick");
  var cards = Array.prototype.slice.call(panel.querySelectorAll(".test-grid > .test-card"));
  var cats = Array.prototype.slice.call(root.querySelectorAll(".cat-card[data-cat]"));
  var allBtn = document.getElementById("catAll");
  var allLabel = allBtn ? allBtn.querySelector(".cat-all-label") : null;
  var closeBtn = document.getElementById("tpClose");
  var tpLabel = document.getElementById("tpLabel");
  var tpCount = document.getElementById("tpCount");

  var LABEL_ALL_BTN = "전체 50종 보기";
  var LABEL_COLLAPSE = "목록 접기";
  var LABEL_ALL = "전체 보기";
  var LABEL_DEFAULT = "테스트 목록";

  var COUNT_FMT = {
    ko: function (n) { return n + "종"; },
    en: function (n) { return n + (n === 1 ? " test" : " tests"); },
    ja: function (n) { return n + "種"; },
    "zh-CN": function (n) { return n + " 种"; },
    es: function (n) { return n + (n === 1 ? " prueba" : " pruebas"); },
    fr: function (n) { return n + (n === 1 ? " test" : " tests"); }
  };

  function curLang() {
    try { if (window.PGI18n && window.PGI18n.lang) return window.PGI18n.lang; } catch (e) {}
    var q = new URLSearchParams(location.search).get("lang");
    if (q) return q;
    try { return localStorage.getItem("pg_lang") || "ko"; } catch (e) { return "ko"; }
  }
  function countText(n) {
    var f = COUNT_FMT[curLang()] || COUNT_FMT.ko;
    return f(n);
  }

  function catOf(card) { return card.getAttribute("data-cat") || ""; }
  var gameCards = cards.filter(function (c) { return !!catOf(c); });
  function countIn(cat) {
    var n = 0;
    for (var i = 0; i < gameCards.length; i++) if (catOf(gameCards[i]) === cat) n++;
    return n;
  }

  /* 카테고리별 테스트 수 표기 (언어별 단위) */
  function fillCounts() {
    cats.forEach(function (b) {
      var c = b.getAttribute("data-cat");
      var n = countIn(c);
      var el = b.querySelector(".cat-count");
      if (el) { el.setAttribute("data-count", String(n)); el.textContent = countText(n); }
    });
  }
  fillCounts();

  var state = { cat: null, all: false };

  function apply(scroll) {
    var open = state.all || !!state.cat;
    cards.forEach(function (c) {
      var k = catOf(c);
      var show = state.all ? true : (state.cat ? k === state.cat : false);
      if (show) {
        c.removeAttribute("hidden");
        if (c.classList.contains("reveal")) c.classList.add("in");
      } else {
        c.setAttribute("hidden", "");
      }
    });
    if (open) panel.removeAttribute("hidden"); else panel.setAttribute("hidden", "");
    cats.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-cat") === state.cat ? "true" : "false");
    });
    if (allBtn) allBtn.setAttribute("aria-pressed", state.all ? "true" : "false");
    if (allLabel) allLabel.textContent = state.all ? LABEL_COLLAPSE : LABEL_ALL_BTN;
    if (tpLabel) tpLabel.textContent = state.all ? LABEL_ALL : (state.cat || LABEL_DEFAULT);
    if (tpCount) tpCount.textContent = open ? countText(state.all ? gameCards.length : countIn(state.cat)) : "";
    root.setAttribute("data-view", state.all ? "all" : (state.cat ? "category" : "closed"));
    if (state.cat) root.setAttribute("data-cat-active", state.cat); else root.removeAttribute("data-cat-active");
    if (open && scroll) revealPanel();
  }

  function revealPanel() {
    var reduce = false;
    try { reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}
    var y = panel.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - 84;
    try { window.scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" }); }
    catch (e) { window.scrollTo(0, Math.max(0, y)); }
  }

  cats.forEach(function (b) {
    b.addEventListener("click", function () {
      var c = b.getAttribute("data-cat");
      if (state.cat === c && !state.all) { state.cat = null; state.all = false; apply(false); }
      else { state.cat = c; state.all = false; apply(true); }
    });
  });
  if (allBtn) {
    allBtn.addEventListener("click", function () {
      if (state.all) { state.all = false; state.cat = null; apply(false); }
      else { state.all = true; state.cat = null; apply(true); }
    });
  }
  if (closeBtn) {
    closeBtn.addEventListener("click", function () {
      state.cat = null; state.all = false; apply(false);
      if (pick) {
        var y = pick.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - 84;
        try { window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); } catch (e) { window.scrollTo(0, Math.max(0, y)); }
      }
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && (state.cat || state.all)) { state.cat = null; state.all = false; apply(false); }
  });

  /* 초기 상태: 카테고리만 보이고 목록은 접힘 */
  apply(false);
})();
