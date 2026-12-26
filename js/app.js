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
    function copyFallback() { window.QACopy(text + " " + url, "결과 링크가 복사되었습니다"); }
    if (navigator.share) {
      navigator.share({ title: title, text: text, url: url }).catch(function (err) {
        if (err && err.name === "AbortError") return;
        copyFallback();
      });
    } else {
      copyFallback();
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

  // Next-test CTA appended to every result screen (one recommended next test, in catalog order).
  var PG_NEXT = [
    ["archetype", "집중 아키타입 테스트"], ["decision", "의사결정 아키타입 테스트"], ["reaction", "반응속도 측정기"],
    ["color", "색채 민감도 테스트"], ["vocab", "한국어 어휘력·문해력 테스트"], ["resilience", "스트레스·회복 탄력성 아키타입 테스트"],
    ["logic", "논리 추론·패턴 감각 테스트"], ["spelling", "한국어 맞춤법·띄어쓰기 실전 테스트"], ["idioms", "사자성어·한자성어 감각 테스트"],
    ["geography", "세계 지리·수도·국기 상식 퀴즈"], ["car-brands", "자동차 브랜드 100종 맞추기"], ["sequence-memory", "타일 시퀀스 메모리"],
    ["daily-trivia", "데일리 상식 퀴즈"], ["consumption-archetype", "일상 소비·기록 아키타입"], ["daily-fortune", "오늘의 운세"],
    ["saju", "사주팔자 풀이"], ["seotda", "실시간 온라인 섯다"], ["cryptogram", "명언 암호 해독"],
    ["dual-nback", "듀얼 N-백 입문 챌린지"], ["mental-math", "멘탈 매스 60초 스피드런"], ["blind-5s", "블라인드 5.000초 스톱"],
    ["stroop-clash", "스트룹 컬러 클래시"], ["bigger-or-smaller", "국가 크기·인구 비교 10연전"], ["ant-flow", "개미 픽셀 플로우"],
    ["triple-tiles", "트리플 타일 스택"], ["schulte-table", "슐테 테이블 1~25 스캐닝"], ["five-clues", "5단 힌트 수수께끼"],
    ["grid-recall", "숫자 위치 기억 챌린지"], ["keyword-2027", "2027 신년 키워드 테스트"], ["tap-3s", "3초 연타 챌린지"],
    ["afterimage", "애프터이미지 컬러 리콜"], ["word-bridge", "두 연상 사이, 한 단어"], ["spatial-rotation", "도형 회전·거울상 판별"], ["number-memory", "숫자 기억력 테스트"], ["chimp-test", "침팬지 숫자 순서 테스트"], ["typing-speed", "타자 속도 테스트 (30초)"], ["cps-test", "클릭 스피드 10초 테스트"], ["aim-trainer", "에임 트레이너 30초"], ["time-perception", "시간 감각 테스트 (30초)"], ["word-recall", "단어 기억력 테스트"], ["endless-stairs", "정상으로!"], ["mystery-egg", "전설의 알"], ["weapon-forge", "전설의 대장간: 무기 강화하기"], ["word-groups", "16단어 4그룹 묶기"], ["equation-guess", "수식 블록 퍼즐"], ["timeline-sort", "역사 연표 정렬"], ["horse-race", "팔레트 더비 — 경마 레이스"], ["palette-snake", "팔레트 스네이크"], ["new-year-color", "2027 신년 컬러 운세"], ["palette-50", "팔레트 50 — 50초 종합 챌린지"]
  ];
  function nextTestFor(pathname) {
    var slug = String(pathname || "").replace(/^\/+|\/+$/g, "").split("/")[0];
    for (var i = 0; i < PG_NEXT.length; i++) if (PG_NEXT[i][0] === slug) return PG_NEXT[(i + 1) % PG_NEXT.length];
    return null;
  }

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
    var nt = nextTestFor(location.pathname);
    if (nt) {
      var cta = document.createElement("p");
      cta.className = "next-test-cta";
      cta.innerHTML = "다음 테스트 → <a href=\"/" + nt[0] + "\">" + nt[1] + "</a>";
      actions.parentNode.appendChild(cta);
    }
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
