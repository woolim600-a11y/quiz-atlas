/* 팔레트 : PLAYGROUND — Reaction Time Test (5 trials, ms precision, percentile grade) */
(function () {
  "use strict";
  var root = document.getElementById("rtApp");
  if (!root) return;
  var TRIALS = 5;
  var trial = 0, times = [], phase = "idle", timer = null, countTimer = null, greenAt = 0, state = "idle";
  var best = 0;
  try { best = parseInt(localStorage.getItem("qa_rt_best") || "0", 10) || 0; } catch (e) {}

  function grade(avg) {
    if (avg < 165) return { label: "번개 반사", pct: "상위 0.5%", desc: "시각 자극을 거의 본능적으로 처리합니다. 최상위권 반응 속도입니다." };
    if (avg < 190) return { label: "매의 눈", pct: "상위 2%", desc: "뛰어난 동체시력과 집중력입니다. 게임·운전에서 유리한 반응입니다." };
    if (avg < 220) return { label: "선수급", pct: "상위 5%", desc: "평균보다 확실히 빠릅니다. 꾸준한 집중력이 돋보입니다." };
    if (avg < 250) return { label: "우수", pct: "상위 15%", desc: "빠른 편에 속합니다. 손끝의 감각이 좋은 편입니다." };
    if (avg < 280) return { label: "평균 이상", pct: "상위 35%", desc: "일반 성인의 평균(약 250~280ms)을 웃도는 반응입니다." };
    if (avg < 310) return { label: "안정", pct: "상위 55%", desc: "보통 수준의 반응 속도입니다. 충분히 연습하면 더 빨라집니다." };
    if (avg < 350) return { label: "여유", pct: "상위 75%", desc: "다소 느린 편입니다. 피로나 집중력의 영향일 수 있습니다." };
    return { label: "느긋", pct: "하위 25%", desc: "신중한 반응 속도입니다. 컨디션이 좋을 때 다시 측정해 보세요." };
  }

  function shell() {
    var cells = "";
    for (var i = 0; i < TRIALS; i++) {
      var v = times[i] != null ? times[i] + "ms" : "—";
      cells += '<div class="rt-trial' + (times[i] != null ? " filled" : "") + '"><span>TRIAL ' + (i + 1) + '</span><b>' + v + '</b></div>';
    }
    return '<div class="rt-pad waiting" id="rtPad" tabindex="0" role="button" aria-label="반응 속도 측정 패드">' +
        '<div id="rtInner"></div>' +
      '</div>' +
      '<div class="rt-trials">' + cells + '</div>' +
      '<p class="rt-note">화면이 <b style="color:var(--ok)">초록색</b>으로 바뀌는 순간 클릭하거나 <kbd>Space</kbd>를 누르세요. 너무 빠르면 무효 처리됩니다.' + (best ? ' · 최고 기록 <b style="color:var(--gold)">' + best + 'ms</b>' : "") + '</p>';
  }

  function inner(html) { var el = document.getElementById("rtInner"); if (el) el.innerHTML = html; }
  function pad(cls) { var p = document.getElementById("rtPad"); p.className = "rt-pad " + cls; }

  function renderIdle() {
    state = "idle"; trial = 0; times = [];
    root.innerHTML = shell();
    pad("waiting");
    inner('<div><h3>준비되셨나요?</h3><p>버튼을 눌러 5회 측정을 시작합니다</p></div>');
    bindPad();
  }

  function bindPad() {
    var p = document.getElementById("rtPad");
    if (!p) return;
    p.addEventListener("pointerdown", function (e) { e.preventDefault(); onClick(); });
  }

  function onClick() {
    clearTimeout(timer); clearTimeout(countTimer);
    if (state === "idle") return startCountdown();
    if (state === "countdown") return; // ignore during countdown
    if (state === "waiting") {
      // early
      state = "early"; pad("early");
      inner('<div><h3>너무 빨랐어요!</h3><p>초록색이 된 뒤에 누르세요. 이번 시도는 다시 측정합니다.</p></div>');
      timer = setTimeout(function () { arm(); }, 1200);
      return;
    }
    if (state === "ready") {
      var ms = Math.round(performance.now() - greenAt);
      times[trial] = ms; trial++;
      state = "feedback"; pad("done");
      inner('<div><div class="rt-big">' + ms + '<small>ms</small></div><p style="margin-top:10px">시도 ' + trial + ' / ' + TRIALS + ' 기록됨</p></div>');
      updateCells();
      if (trial >= TRIALS) { timer = setTimeout(showResult, 900); }
      else { timer = setTimeout(arm, 950); }
    }
  }

  function updateCells() {
    var cells = root.querySelectorAll(".rt-trial");
    cells.forEach(function (c, i) {
      if (times[i] != null) { c.classList.add("filled"); c.querySelector("b").textContent = times[i] + "ms"; }
    });
  }

  function startCountdown() {
    state = "countdown";
    trial = 0; times = [];
    var n = 3;
    root.innerHTML = shell(); bindPad(); pad("waiting");
    function tick() {
      if (n <= 0) { arm(); return; }
      inner('<div><div class="rt-big" style="color:var(--gold-2)">' + n + '</div><p style="margin-top:8px">곧 시작합니다…</p></div>');
      n--;
      countTimer = setTimeout(tick, 650);
    }
    tick();
  }

  function arm() {
    state = "waiting"; pad("waiting");
    inner('<div><h3>기다려 주세요…</h3><p>초록색으로 바뀌면 바로 누르세요 (' + (trial + 1) + '/' + TRIALS + ')</p></div>');
    var delay = 1400 + Math.random() * 3400;
    timer = setTimeout(function () {
      state = "ready"; pad("ready"); greenAt = performance.now();
      inner('<div><h3 style="color:#eaf5ee">지금!</h3><p style="color:#cfe4d8">화면을 클릭하세요</p></div>');
    }, delay);
  }

  function showResult() {
    state = "result";
    var avg = Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length);
    var min = Math.min.apply(null, times);
    var max = Math.max.apply(null, times);
    var g = grade(avg);
    // stability: lower spread is better
    var spread = max - min;
    var isBest = !best || avg < best;
    if (isBest) { best = avg; try { localStorage.setItem("qa_rt_best", String(best)); } catch (e) {} }
    root.innerHTML = '<div class="result-card">' +
      '<div class="result-kicker">REACTION RESULT</div>' +
      '<h2 class="result-type">평균 반응 속도 <span>' + avg + 'ms</span></h2>' +
      '<p class="result-tagline">' + g.label + ' · ' + g.pct + '</p>' +
      '<div class="score-ring"><div class="ring" style="--p:' + Math.min(100, Math.max(8, Math.round((450 - avg) / 2.85))) + '"><div class="ring-in"><div><strong>' + avg + '</strong><span style="display:block;color:var(--muted);font-size:11px;margin-top:2px">ms 평균</span></div></div></div>' +
        '<div class="score-facts">' +
          '<div><span>최고 기록</span><b>' + min + 'ms</b></div>' +
          '<div><span>가장 느린 기록</span><b>' + max + 'ms</b></div>' +
          '<div><span>편차 (안정성)</span><b>' + spread + 'ms ' + (spread < 35 ? "매우 안정" : spread < 70 ? "안정" : "변동 큼") + '</b></div>' +
          '<div><span>개인 최고 평균</span><b>' + best + 'ms' + (isBest ? ' ✦ 신기록' : '') + '</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="result-body"><p>' + g.desc + ' 5회의 단순 시각 반응 시간을 측정한 결과입니다. 반응 속도는 수면 부족, 카페인, 기기 지연, 화면 주사율 등에 따라 몇십 밀리초씩 달라질 수 있습니다.</p></div>' +
      '<div class="rs-row win" style="margin-top:6px"><span>5회 기록</span><span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">' + times.map(function (t) { return '<span class="badge">' + t + 'ms</span>'; }).join("") + '</span><b></b></div>' +
      '<div class="result-col" style="margin-top:18px"><h4>↻ 다음에 도전할 루틴</h4><ul><li>같은 기기·같은 자세로 1분 간격 3세트 재측정하기</li><li>잘 때와 깬 직후를 비교해 나의 컨디션 지표 만들기</li><li>기록이 들쭉날쭉하면 호흡을 먼저 천천히 고르기</li></ul></div>' +
      '<div class="result-actions"><button class="btn btn-primary btn-sm" id="rtRetry">다시 도전하기</button><button class="btn btn-ghost btn-sm" id="rtCopy">결과 복사</button></div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">측정 방식: 브라우저 high-resolution timer(performance.now()). 네트워크·기기 성능에 따라 오차가 있을 수 있습니다.</p></div>';
    document.getElementById("rtRetry").addEventListener("click", function () { renderIdle(); });
    document.getElementById("rtCopy").addEventListener("click", function () {
      window.QACopy("[반응속도 테스트] 평균 " + avg + "ms (" + g.label + ", " + g.pct + ") · 회차: " + times.join(", ") + "ms", "결과가 복사되었습니다");
    });
    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "reaction", avg, g.label);
    var padEl = root.querySelector(".rt-pad"); if (padEl) padEl.style.display = "none";
    var note = root.querySelector(".rt-note"); if (note) note.style.display = "none";
    var trials = root.querySelector(".rt-trials"); if (trials) trials.style.display = "none";
  }

  document.addEventListener("keydown", function (e) {
    if (e.code === "Space" && root.contains(document.getElementById("rtPad"))) { e.preventDefault(); onClick(); }
  });

  renderIdle();
})();
