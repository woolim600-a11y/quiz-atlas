/* 팔레트 : PLAYGROUND — 펄스 랩 엔진 (NO.34~NO.40)
 * 페이지의 <div id="pulseApp" data-test="..."> 안에서 모드별 미니 테스트를 실행하고,
 * 완료 시 .result-card 렌더 + PGLeaderboard.attach(root, testId, value, detail) 로 기록 보드에 연결한다.
 * UI 문구는 한국어·영어 2개 언어(다른 언어 선택 시 영어로 폴백). */
(function () {
  "use strict";
  var root = document.getElementById("pulseApp");
  if (!root) return;
  var SLUG = root.getAttribute("data-test") || "";
  var LANG = /^ko/i.test(document.documentElement.lang || "ko") ? "ko" : "en";
  function L(ko, en) { return LANG === "ko" ? ko : en; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  var PD = window.PG_PULSE || {};
  var timers = [];
  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearAll() { while (timers.length) clearTimeout(timers.pop()); }
  function now() { return performance.now(); }
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function injectCss() {
    if (document.getElementById("plCss")) return;
    var st = document.createElement("style"); st.id = "plCss";
    st.textContent =
      ".pl-stage{display:flex;flex-direction:column;align-items:center;gap:16px;padding:26px 16px;border:1px solid #e3dccb;border-radius:18px;background:#fffdf8;text-align:center}" +
      ".pl-tag{font-size:12.5px;letter-spacing:.12em;color:#8a7a55;font-weight:700;text-transform:uppercase}" +
      ".pl-big{font-size:clamp(30px,8vw,54px);font-weight:700;letter-spacing:.1em;line-height:1.15;font-variant-numeric:tabular-nums;color:#152238;word-break:break-all}" +
      ".pl-desc{margin:0;font-size:15px;color:#44536a;line-height:1.7}" +
      ".pl-bar{width:min(360px,86%);height:6px;border-radius:99px;background:#e9e2d2;overflow:hidden}" +
      ".pl-bar>i{display:block;height:100%;width:100%;background:#b08d4f}" +
      ".pl-input{width:min(320px,90%);padding:14px 16px;font-size:22px;letter-spacing:.14em;text-align:center;border:1.5px solid #c9bfa8;border-radius:12px;background:#fff;color:#152238}" +
      ".pl-grid{display:grid;gap:8px;width:min(360px,94%)}" +
      ".pl-cell{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;border-radius:12px;background:#152238;color:#f5efdf;font-size:clamp(18px,5vw,26px);font-weight:700;cursor:pointer;user-select:none;border:none}" +
      ".pl-cell.off{background:#e6dfcf;color:transparent;cursor:default}" +
      ".pl-cell.done{background:#dff0e4;color:#1e7d4f}" +
      ".pl-arena{position:relative;width:min(420px,96%);height:300px;border-radius:16px;background:#10203a;overflow:hidden;cursor:crosshair}" +
      ".pl-target{position:absolute;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#ffe9a8,#d9a441 60%,#a5772a);border:2px solid #fff3cf;cursor:pointer}" +
      ".pl-pad{width:min(360px,94%);height:200px;border-radius:18px;border:none;background:linear-gradient(160deg,#152238,#27405f);color:#f3eee1;font-size:22px;font-weight:700;cursor:pointer;user-select:none;touch-action:manipulation}" +
      ".pl-typed{width:min(560px,96%);min-height:150px;padding:14px 16px;font-size:17px;line-height:1.8;border:1.5px solid #c9bfa8;border-radius:12px;background:#fff;color:#152238;resize:none}" +
      ".pl-targettext{width:min(560px,96%);padding:14px 16px;border-radius:12px;background:#f4efe2;color:#33425a;font-size:16px;line-height:1.8;text-align:left}" +
      ".pl-live{font-size:14px;color:#6b6350;font-variant-numeric:tabular-nums}" +
      ".pl-chips{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;width:min(460px,96%)}" +
      ".pl-chip{padding:9px 14px;border-radius:99px;border:1.5px solid #c9bfa8;background:#fff;color:#152238;font-size:15px;cursor:pointer}" +
      ".pl-chip.sel{background:#152238;color:#f3eee1;border-color:#152238}" +
      ".pl-intro{text-align:center;padding:26px 16px;border:1px solid #e3dccb;border-radius:18px;background:#fffdf8}" +
      ".pl-intro h2{font-size:22px;margin:0 0 8px;color:#152238}" +
      ".pl-intro p{margin:0 0 18px;color:#44536a;font-size:15px;line-height:1.7}" +
      ".pl-actions{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}";
    document.head.appendChild(st);
  }

  function intro(headline, desc, btn, onStart) {
    clearAll();
    root.innerHTML = '<div class="pl-intro"><h2>' + esc(headline) + '</h2><p>' + esc(desc) + '</p><div class="pl-actions"><button type="button" class="btn btn-primary" id="plStart">' + esc(btn) + '</button></div></div>';
    document.getElementById("plStart").addEventListener("click", onStart);
  }

  function gradeOf(pairs, v) { for (var i = 0; i < pairs.length; i++) if (v >= pairs[i][0]) return pairs[i][1]; return "C"; }

  /* 공통 결과 화면 */
  function finish(o) {
    clearAll();
    var gi = o.gradeInfo || {};
    var share = o.summary + " — " + o.code + " | " + location.origin + location.pathname;
    root.innerHTML =
      '<div class="result-card">' +
        '<div class="result-head"><span class="result-grade">' + esc(o.grade) + '</span><div><p class="result-title">' + esc(o.title) + '</p><p class="result-tagline">' + esc(o.tagline || "") + '</p></div></div>' +
        '<div class="tp-big" style="font-size:40px;font-weight:700;color:#152238;margin:10px 0 2px">' + esc(o.big) + '<span style="font-size:15px;margin-left:6px;font-weight:600;color:#6b6350">' + esc(o.unit || "") + '</span></div>' +
        '<div class="score-ring"><div class="score-facts">' + (o.facts || []).map(function (f) { return '<div><span>' + esc(f[0]) + '</span><b>' + esc(f[1]) + '</b></div>'; }).join("") + '</div></div>' +
        '<div class="result-body"><p>' + esc(o.summary) + '</p></div>' +
        (gi.label ? '<div class="result-col" style="margin-top:6px"><h4>↻ ' + esc(gi.label) + '</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(gi.tip || "") + '</p></div>' : "") +
        '<div class="cg-result-extra"><p class="cg-code">' + esc(o.code) + '</p></div>' +
        '<div class="result-actions">' +
          '<button type="button" class="btn btn-primary btn-sm" id="plAgain">' + esc(L("다시 도전", "Try again")) + '</button>' +
          '<button type="button" class="btn btn-ghost btn-sm" id="plCopy">' + esc(L("결과 복사", "Copy result")) + '</button>' +
        '</div>' +
        '<p class="cg-note">' + esc(L("참고용 놀이 기록이며 의학·심리 진단이 아닙니다.", "For fun only — not a medical or psychological diagnosis.")) + '</p>' +
      '</div>';
    document.getElementById("plAgain").addEventListener("click", o.onAgain);
    document.getElementById("plCopy").addEventListener("click", function () {
      if (window.QACopy) { window.QACopy(share, L("결과가 복사되었습니다", "Result copied")); return; }
      try { navigator.clipboard.writeText(share); } catch (e) {}
    });
    if (window.PGLeaderboard && window.PGLeaderboard.attach) window.PGLeaderboard.attach(root, o.testId, o.value, o.detail);
  }

  /* ── NO.34 숫자 기억력 ─────────────────────────────── */
  function numberMemory() {
    var level = 0, cleared = 0, timer = null;
    var G = [[12, "S+"], [10, "S"], [8, "A"], [6, "B"], [0, "C"]];
    var GI = { "S+": { label: L("숫자 사진가", "Number photographer"), tip: L("12자리 이상을 한 번에 담아내는 압도적 작업 기억입니다.", "Holding 12+ digits at once is exceptional working memory.") }, "S": { label: L("기억의 달인", "Memory master"), tip: L("긴 숫자도 덩어리로 묶어 외우면 더 늘어납니다.", "Chunk digits into groups to go even further.") }, "A": { label: L("탄탄한 기억", "Solid recall"), tip: L("4~5자리씩 끊어 리듬으로 외워 보세요.", "Group 4–5 digits and use rhythm.") }, "B": { label: L("성장하는 기억", "Growing memory"), tip: L("소리 내어 두 번 읽으면 기억 시간이 늘어납니다.", "Read it aloud twice to stretch your span.") }, "C": { label: L("첫걸음", "First step"), tip: L("3~4자리부터 꾸준히 반복하면 금방 늘어납니다.", "Practice 3–4 digits repeatedly.") } };
    function go() { level = 0; cleared = 0; next(); }
    function next() {
      clearAll();
      level++;
      var len = level + 2;
      var digits = String(1 + rnd(9)); for (var i = 1; i < len; i++) digits += String(rnd(10));
      var ms = 800 + len * 380;
      root.innerHTML = '<div class="pl-stage"><div class="pl-tag">' + L("레벨 ", "Level ") + level + '</div><div class="pl-big" id="plDigits">' + digits + '</div><div class="pl-bar"><i id="plBar" style="width:100%"></i></div></div>';
      var bar = root.querySelector("#plBar");
      requestAnimationFrame(function () { bar.style.transition = "width " + ms + "ms linear"; bar.style.width = "0%"; });
      timer = later(function () { ask(digits); }, ms);
    }
    function ask(digits) {
      root.innerHTML = '<div class="pl-stage"><div class="pl-tag">' + L("레벨 ", "Level ") + level + '</div><p class="pl-desc">' + L("방금 본 숫자를 그대로 입력하세요", "Type the number you just saw") + '</p><input class="pl-input" id="plIn" inputmode="numeric" autocomplete="off" aria-label="number"><button type="button" class="btn btn-primary" id="plOk">' + L("확인", "Check") + '</button></div>';
      var inp = root.querySelector("#plIn"); inp.focus();
      function check() {
        var v = inp.value.replace(/\s+/g, "");
        if (!v) return;
        if (v === digits) { cleared = level; next(); }
        else { end(digits); }
      }
      root.querySelector("#plOk").addEventListener("click", check);
      inp.addEventListener("keydown", function (e) { if (e.key === "Enter") check(); });
    }
    function end(answer) {
      var g = gradeOf(G, cleared);
      finish({ testId: "number_memory", title: L("숫자 기억력 테스트", "Number Memory"), value: cleared, detail: "Lv." + cleared, grade: g, gradeInfo: GI[g], big: String(cleared), unit: L("레벨", "levels"), tagline: L("맞힌 숫자의 최고 자리", "Longest number recalled"), code: "NUM-" + cleared + "-" + g, summary: L("레벨 " + cleared + "까지 클리어 (정답 숫자 " + answer + ")", "Cleared " + cleared + " level(s) (answer: " + answer + ")"), facts: [[L("클리어 레벨", "Levels cleared"), cleared], [L("최고 자리 수", "Longest digits"), cleared ? cleared + 2 : 0], [L("등급", "Grade"), g]], onAgain: numberMemory });
    }
    intro(L("숫자 기억력 테스트", "Number Memory"), L("숫자가 잠깐 보입니다. 사라지면 그대로 입력하세요. 맞힐 때마다 한 자리씩 늘어납니다.", "A number flashes briefly. Type it back; each correct answer adds one digit."), L("시작", "Start"), go);
  }

  /* ── NO.35 침팬지 숫자 순서 ─────────────────────────── */
  function chimp() {
    var cleared = 0, n = 0, size = 5, positions = {}, expect = 1, hidden = false;
    var G = [[10, "S+"], [8, "S"], [6, "A"], [4, "B"], [0, "C"]];
    var GI = { "S+": { label: L("원숭이의 눈", "Chimp-level eye"), tip: L("숫자가 사라진 뒤에도 위치를 완벽히 꿰고 있었습니다.", "You tracked positions even after they vanished.") }, "S": { label: L("공간의 지배자", "Spatial ruler"), tip: L("빠른 순서 잡기와 공간 기억이 모두 뛰어납니다.", "Strong both in sequencing and spatial memory.") }, "A": { label: L("한눈에 지도", "Mental map"), tip: L("1번을 누르기 전에 2·3번 위치를 먼저 묶어 보세요.", "Group positions 2–3 before clicking 1.") }, "B": { label: L("차근차근", "Steady progress"), tip: L("한 레벨씩 반복하면 공간 기억이 빠르게 늡니다.", "Repeat level by level and spatial span grows fast.") }, "C": { label: L("첫걸음", "First step"), tip: L("4개 숫자부터 시작해 위치를 문장처럼 외워 보세요.", "Start from 4 numbers and memorize as a path.") } };
    function start() { cleared = 0; play(); }
    function play() {
      clearAll(); hidden = false; expect = 1;
      n = 4 + cleared; size = n <= 12 ? 5 : 6;
      var total = size * size, idx = []; for (var i = 0; i < total; i++) idx.push(i);
      shuffle(idx);
      positions = {}; var cellNum = {};
      for (var k = 1; k <= n; k++) { positions[k] = idx[k - 1]; cellNum[idx[k - 1]] = k; }
      var html = '<div class="pl-stage"><div class="pl-tag">' + L("레벨 ", "Level ") + (cleared + 1) + ' · ' + n + L("개", " numbers") + '</div><div class="pl-grid" id="plGrid" style="grid-template-columns:repeat(' + size + ',1fr)">';
      for (var c = 0; c < total; c++) html += '<button type="button" class="pl-cell" data-c="' + c + '">' + (cellNum[c] != null ? cellNum[c] : "") + '</button>';
      html += '</div><p class="pl-desc">' + L("1부터 순서대로 누르세요. 1을 누르면 숫자가 모두 숨겨집니다.", "Click 1, 2, 3… in order. Numbers hide after you click 1.") + '</p></div>';
      root.innerHTML = html;
      var grid = root.querySelector("#plGrid");
      grid.addEventListener("click", function (e) {
        var b = e.target.closest(".pl-cell"); if (!b) return;
        var c = Number(b.getAttribute("data-c"));
        if (!hidden) {
          if (cellNum[c] === 1) {
            hidden = true; expect = 2;
            Array.prototype.forEach.call(grid.children, function (el) { if (!el.classList.contains("done")) { el.classList.add("off"); el.textContent = "·"; } });
            b.classList.remove("off"); b.classList.add("done"); b.textContent = "✓";
            if (n === 1) win();
          }
          return;
        }
        if (c === positions[expect]) {
          b.classList.add("done"); b.textContent = String(expect);
          expect++;
          if (expect > n) win();
        } else { fail(); }
      });
    }
    function win() { cleared++; later(play, 420); }
    function fail() {
      var g = gradeOf(G, cleared);
      finish({ testId: "chimp_test", title: L("침팬지 숫자 순서 테스트", "Chimp Test"), value: cleared, detail: "Lv." + cleared, grade: g, gradeInfo: GI[g], big: String(cleared), unit: L("레벨", "levels"), tagline: L("숫자가 사라진 뒤에도 기억한 개수", "Numbers tracked after they hide"), code: "CHIMP-" + cleared + "-" + g, summary: L("레벨 " + cleared + "까지 클리어 (" + (4 + cleared) + "개 숫자 도전)", "Cleared " + cleared + " level(s) (" + (4 + cleared) + " numbers attempted)"), facts: [[L("클리어 레벨", "Levels cleared"), cleared], [L("최대 숫자", "Max numbers"), cleared ? 3 + cleared : 0], [L("등급", "Grade"), g]], onAgain: chimp });
    }
    intro(L("침팬지 숫자 순서 테스트", "Chimp Test"), L("흩어진 숫자를 1부터 순서대로 누르세요. 1을 누르는 순간 모든 숫자가 사라져 위치만으로 이어 가야 합니다.", "Click scattered numbers from 1 upward. The moment you click 1, every number disappears."), L("시작", "Start"), start);
  }

  /* ── NO.36 타자 속도 ───────────────────────────────── */
  function typingSpeed() {
    var DUR = 30000, target = "", t0 = 0, endAt = 0, ticking = null, started = false;
    var G = [[400, "S+"], [300, "S"], [220, "A"], [150, "B"], [0, "C"]];
    var GI = { "S+": { label: L("타건의 고수", "Typing virtuoso"), tip: L("분당 400타 이상은 상위권 프로 타이피스트 수준입니다.", "400+ CPM puts you among top typists.") }, "S": { label: L("손끝이 편안", "Effortless hands"), tip: L("정확도를 유지하면서 리듬만 조금 올려 보세요.", "Keep accuracy and lift the rhythm a little.") }, "A": { label: L("안정권", "Steady"), tip: L("자주 틀리는 조합만 따로 연습하면 확 올라갑니다.", "Drill the letter combos you miss most.") }, "B": { label: L("익숙해지는 중", "Warming up"), tip: L("바를 보지 않고 문장을 통째로치는 연습이 효과적입니다.", "Practice whole phrases without looking down.") }, "C": { label: L("첫걸음", "First step"), tip: L("속도보다 정확도를 먼저 챙기세요.", "Accuracy first, speed follows.") } };
    function cmp(a, b) { var c = 0, n = Math.min(a.length, b.length, b ? target.length : 0); for (var i = 0; i < n; i++) if (a[i] === b[i]) c++; return c; }
    function setup() {
      clearAll(); started = false; ticking = null;
      var bank = PD.typing || {};
      target = bank[LANG] || bank.en || "Small notes written today make tomorrow a little steadier.";
      root.innerHTML = '<div class="pl-stage"><div class="pl-targettext">' + esc(target) + '</div><textarea class="pl-typed" id="plTa" spellcheck="false" autocomplete="off" aria-label="typing"></textarea><div class="pl-live" id="plLive">' + L("입력 시작과 동시에 30초가 흐릅니다", "Your 30 seconds start on the first keystroke") + '</div><button type="button" class="btn btn-ghost btn-sm" id="plQuit">' + L("그만두기", "Quit") + '</button></div>';
      var ta = root.querySelector("#plTa"), live = root.querySelector("#plLive");
      root.querySelector("#plQuit").addEventListener("click", typingSpeed);
      ta.focus();
      function stats() {
        var v = ta.value, cor = 0;
        for (var i = 0; i < v.length && i < target.length; i++) if (v[i] === target[i]) cor++;
        var el = started ? Math.min(DUR, now() - t0) : 0;
        var cpm = el > 0 ? Math.round(cor / (el / 60000)) : 0;
        live.textContent = L("정확 " + cor + "자 · 분당 " + cpm + "타 · 남은 " + Math.max(0, Math.ceil((DUR - el) / 1000)) + "초", cor + " correct · " + cpm + " CPM · " + Math.max(0, Math.ceil((DUR - el) / 1000)) + "s left");
        return { cor: cor, cpm: cpm };
      }
      ta.addEventListener("input", function () {
        if (!started) { started = true; t0 = now(); endAt = t0 + DUR; ticking = setInterval(function () { if (now() >= endAt) { clearInterval(ticking); ticking = null; done(); } else stats(); }, 200); }
        stats();
      });
      function done() {
        var s = stats(), acc = ta.value.length ? Math.round(s.cor / ta.value.length * 100) : 0;
        var g = gradeOf(G, s.cpm);
        finish({ testId: "typing_speed", title: L("타자 속도 테스트 (30초)", "Typing Speed (30s)"), value: s.cpm, detail: "정확도 " + acc + "%", grade: g, gradeInfo: GI[g], big: String(s.cpm), unit: L("타/분 (정확 글자)", "CPM (correct chars)"), tagline: L("30초 동안 정확히 친 글자", "Correct characters in 30 seconds"), code: "TYPE-" + s.cpm + "-" + acc + "-" + g, summary: L("분당 " + s.cpm + "타 · 정확도 " + acc + "% · 정확 " + s.cor + "자", s.cpm + " CPM · " + acc + "% accuracy · " + s.cor + " correct chars"), facts: [[L("분당 타수", "CPM"), s.cpm], [L("정확도", "Accuracy"), acc + "%"], [L("등급", "Grade"), g]], onAgain: typingSpeed });
      }
    }
    intro(L("타자 속도 테스트", "Typing Speed Test"), L("문장을 보며 30초 동안 최대한 정확하고 빠르게 입력하세요. 입력을 시작하는 순간 타이머가 출발합니다.", "Type the passage as fast and accurately as you can for 30 seconds. The timer starts on your first keystroke."), L("시작", "Start"), setup);
  }

  /* ── NO.37 클릭 스피드 10초 ────────────────────────── */
  function cps() {
    var DUR = 10000, clicks = 0, t0 = 0, id = null;
    var G = [[80, "S+"], [65, "S"], [50, "A"], [35, "B"], [0, "C"]];
    var GI = { "S+": { label: L("번개 손가락", "Lightning fingers"), tip: L("1초에 8번 이상 — 최상위권 클릭 속도입니다.", "8+ clicks per second is elite.") }, "S": { label: L("폭발적 스피드", "Explosive speed"), tip: L("손가락을 번갈아 쓰면 더 올라갑니다.", "Alternate fingers to push higher.") }, "A": { label: L("빠른 손", "Fast hands"), tip: L("손목에 힘을 빼고 손가락으로만 두드려 보세요.", "Relax your wrist and tap with fingers only.") }, "B": { label: L("평균 이상", "Above average"), tip: L("리듬감 있게 일정한 간격으로 눌러 보세요.", "Tap with a steady rhythm.") }, "C": { label: L("천천히 시작", "Slow start"), tip: L("마우스 대신 키보드·터치도 같은 방식으로 잽니다.", "Mouse, keyboard and touch all count the same.") } };
    function start() {
      clearAll(); clicks = 0;
      root.innerHTML = '<div class="pl-stage"><div class="pl-tag">' + L("10.0초 클릭 챌린지", "10.0 second click challenge") + '</div><div class="pl-big" id="plCnt">0</div><div class="pl-bar"><i id="plBar" style="width:100%"></i></div><button type="button" class="pl-pad" id="plPad">' + L("지금부터 최대한 빠르게!", "Tap as fast as you can!") + '</button></div>';
      var cnt = root.querySelector("#plCnt"), bar = root.querySelector("#plBar"), pad = root.querySelector("#plPad");
      function down(e) { if (e.button != null && e.button !== 0) return; e.preventDefault(); if (!clicks) { t0 = now(); requestAnimationFrame(function () { bar.style.transition = "width " + DUR + "ms linear"; bar.style.width = "0%"; }); id = later(function () { end(); }, DUR); } clicks++; cnt.textContent = String(clicks); }
      pad.addEventListener("pointerdown", down);
      pad.addEventListener("keydown", function (e) { if (e.repeat) return; if (e.key === " " || e.key === "Enter") { e.preventDefault(); down(e); } });
    }
    function end() {
      clearAll();
      var r = clicks / (DUR / 1000), cps = Math.round(r * 10) / 10, g = gradeOf(G, clicks);
      finish({ testId: "cps_test", title: L("클릭 스피드 10초 테스트", "Click Speed (10s)"), value: clicks, detail: cps + "/s", grade: g, gradeInfo: GI[g], big: String(cps), unit: L("회/초 (10초 " + clicks + "회)", "clicks/sec (" + clicks + " in 10s)"), tagline: L("10초 동안 누른 횟수", "Clicks in 10 seconds"), code: "CPS-" + String(cps).replace(".", "_") + "-" + g, summary: L("10초 동안 " + clicks + "회 · 초당 " + cps + "회", clicks + " clicks in 10s · " + cps + " per second"), facts: [[L("총 클릭", "Total clicks"), clicks + L("회", "")], [L("초당 클릭", "Clicks / sec"), cps], [L("등급", "Grade"), g]], onAgain: cps });
    }
    intro(L("클릭 스피드 10초 테스트", "Click Speed 10s"), L("시작과 동시에 큰 버튼을 10초 동안 최대한 빠르게 누르세요. 초당 클릭 수(CPS)로 등급이 정해집니다.", "Tap the big pad as fast as you can for 10 seconds. Your clicks per second (CPS) decides the grade."), L("시작", "Start"), start);
  }

  /* ── NO.38 에임 트레이너 30초 ──────────────────────── */
  function aim() {
    var DUR = 30000, hits = 0, misses = 0, t0 = 0, id = null, missT = [], hitT = [];
    var G = [[32, "S+"], [26, "S"], [20, "A"], [14, "B"], [0, "C"]];
    var GI = { "S+": { label: L("저격수", "Sharpshooter"), tip: L("30초에 32개 이상 — 최상위권 정확도와 속도입니다.", "32+ hits in 30s is top-tier accuracy and speed.") }, "S": { label: L("날카로운 조준", "Sharp aim"), tip: L("다음 타깃을 미리 예상하고 움직이면 더 빠릅니다.", "Anticipate the next target to move faster.") }, "A": { label: L("안정적 조준", "Steady aim"), tip: L("빗나간 횟수를 줄이면 점수가 확 오릅니다.", "Cutting misses lifts your score quickly.") }, "B": { label: L("감각을 깨우는 중", "Warming up"), tip: L("팔꿈치를 고정하고 손목만 움직여 보세요.", "Anchor your elbow and move only your wrist.") }, "C": { label: L("첫걸음", "First step"), tip: L("타깃을 천천히 겨냥해 정확도를 먼저 올려 보세요.", "Aim calmly; raise accuracy first.") } };
    function setup() {
      clearAll(); hits = 0; misses = 0; hitT = []; missT = [];
      root.innerHTML = '<div class="pl-stage"><div class="pl-live"><span id="plH">' + L("명중 0", "Hits 0") + '</span> · <span id="plM">' + L("빗나감 0", "Misses 0") + '</span> · <span id="plS">30.0s</span></div><div class="pl-arena" id="plArena"><button type="button" class="pl-target" id="plT" aria-label="target"></button></div></div>';
      var arena = root.querySelector("#plArena"), tg = root.querySelector("#plT"), hEl = root.querySelector("#plH"), mEl = root.querySelector("#plM"), sEl = root.querySelector("#plS");
      function place() {
        var w = arena.clientWidth, h = arena.clientHeight, x = rnd(Math.max(1, w - 50)), y = rnd(Math.max(1, h - 50));
        tg.style.left = x + "px"; tg.style.top = y + "px";
      }
      t0 = now(); id = setInterval(function () { var left = Math.max(0, DUR - (now() - t0)); sEl.textContent = (left / 1000).toFixed(1) + "s"; if (left <= 0) { clearInterval(id); end(); } }, 100);
      requestAnimationFrame(place);
      tg.addEventListener("pointerdown", function (e) { e.preventDefault(); e.stopPropagation(); if (now() - t0 > DUR) return; hits++; hitT.push(now()); hEl.textContent = L("명중 ", "Hits ") + hits; place(); });
      arena.addEventListener("pointerdown", function () { if (now() - t0 > DUR) return; misses++; missT.push(now()); mEl.textContent = L("빗나감 ", "Misses ") + misses; });
      function end() {
        clearAll(); clearInterval(id);
        var total = hits + misses, acc = total ? Math.round(hits / total * 100) : 0, g = gradeOf(G, hits);
        var avg = hits > 4 ? Math.round((hitT[hitT.length - 1] - t0) / Math.max(1, hits - 1)) : 0;
        finish({ testId: "aim_trainer", title: L("에임 트레이너 30초", "Aim Trainer 30s"), value: hits, detail: "정확도 " + acc + "%", grade: g, gradeInfo: GI[g], big: String(hits), unit: L("명중 / 30초", "hits / 30s"), tagline: L("30초 동안 맞힌 타깃", "Targets hit in 30 seconds"), code: "AIM-" + hits + "-" + acc + "-" + g, summary: L("명중 " + hits + " · 빗나감 " + misses + " · 정확도 " + acc + "%", hits + " hits · " + misses + " misses · " + acc + "%"), facts: [[L("명중", "Hits"), hits], [L("정확도", "Accuracy"), acc + "%"], [L("명중당 평균", "Avg per hit"), avg + "ms"], [L("등급", "Grade"), g]], onAgain: aim });
      }
    }
    intro(L("에임 트레이너 30초", "Aim Trainer 30s"), L("30초 동안 화면 곳곳에 나타나는 타깃을 최대한 많이, 정확하게 클릭하세요.", "For 30 seconds, click as many targets as you can as they appear across the arena."), L("시작", "Start"), setup);
  }

  /* ── NO.39 시간 감각 (30.0초) ───────────────────────── */
  function timePerception() {
    var TARGET = 30000, t0 = 0, running = false, id = null;
    var G = [[100, "S+"], [250, "S"], [450, "A"], [700, "B"], [1e9, "C"]];
    var GI = { "S+": { label: L("신체 시계", "Body clock"), tip: L("오차 1초 이내 — 내장된 시계가 놀랍도록 정확합니다.", "Within one second — a remarkably accurate inner clock.") }, "S": { label: L("정밀한 시간 감", "Fine sense of time"), tip: L("2~3초 이내면 일상에서 충분히 정확한 감각입니다.", "Within 2–3 seconds is precise in daily life.") }, "A": { label: L("괜찮은 감각", "Good sense"), tip: L("심호흡을 세면서 세면 오차가 줄어듭니다.", "Count breathing cycles to tighten the error.") }, "B": { label: L("조금 급했거나 느긋하게", "A bit rushed or relaxed"), tip: L("초를 세지 말고 '절반 — 절반'으로 나눠 보세요.", "Don't count seconds; halve the interval instead.") }, "C": { label: L("시간은 주관적", "Time is subjective"), tip: L("여러 번 재 보면 점점 정확해집니다.", "A few more tries will sharpen it.") } };
    function start() {
      clearAll(); running = true;
      root.innerHTML = '<div class="pl-stage"><div class="pl-tag">' + L("목표 30.0초", "Target 30.0 seconds") + '</div><p class="pl-desc">' + L("시계를 보지 말고 마음속으로 30.0초를 세세요. 지금이 30.0초 같으면 아래 버튼을 누르세요.", "Don't look at a clock. Count 30.0 seconds in your head, then press the button.") + '</p><p class="pl-desc">' + L("시작한 지 잠시 후 표시가 나타납니다.", "A placeholder appears after a moment.") + '</p><div class="pl-big" id="plDots">· · ·</div><button type="button" class="btn btn-primary" id="plStop">' + L("지금이 30.0초!", "That's 30.0!") + '</button></div>';
      var dots = root.querySelector("#plDots");
      requestAnimationFrame(function () { running = true; t0 = now(); });
      id = setInterval(function () { if (!running) return; var el = (now() - t0) / 1000; dots.textContent = el < 8 ? "· · ·" : el < 16 ? "· · · ·" : el < 24 ? "· · · · ·" : "· · · · · ·"; }, 250);
      root.querySelector("#plStop").addEventListener("click", function () {
        if (!running) return; running = false; clearInterval(id);
        var el = now() - t0, diff = el - TARGET, abs = Math.abs(diff), cs = Math.round(abs / 10), g = gradeOf(G, cs), sg = diff >= 0 ? "+" : "−";
        finish({ testId: "time_perception", title: L("시간 감각 테스트 (30초)", "Time Perception (30s)"), value: cs, detail: "±" + (abs / 1000).toFixed(2) + "s", grade: g, gradeInfo: GI[g], big: (abs / 1000).toFixed(2), unit: L("초 오차", "seconds off"), tagline: L("30.0초에서 벗어난 정도", "Distance from 30.0 seconds"), code: "TIME-" + (abs / 1000).toFixed(2) + "-" + g, summary: L("누른 시점 " + (el / 1000).toFixed(2) + "초 · 오차 " + sg + (abs / 1000).toFixed(2) + "초", "You stopped at " + (el / 1000).toFixed(2) + "s · off by " + sg + (abs / 1000).toFixed(2) + "s"), facts: [[L("멈춘 시점", "Stopped at"), (el / 1000).toFixed(2) + "s"], [L("오차", "Error"), sg + (abs / 1000).toFixed(2) + "s"], [L("등급", "Grade"), g]], onAgain: timePerception });
      });
    }
    intro(L("시간 감각 테스트", "Time Perception Test"), L("시계 없이 마음속으로 30.0초를 세고, 정확히 그 순간에 멈추세요. 오차가 작을수록 좋은 기록입니다.", "Count 30.0 seconds without a clock and stop exactly on time. Smaller error ranks higher."), L("시작", "Start"), start);
  }

  /* ── NO.40 단어 기억 (15개 제시 → 24개 중 선택) ─────── */
  function wordRecall() {
    var SHOW = 12000, seen = [], pool = [], picked = {}, id = null;
    var G = [[14, "S+"], [12, "S"], [9, "A"], [6, "B"], [0, "C"]];
    var GI = { "S+": { label: L("단어 사진기", "Word camera"), tip: L("15개를 거의 전부 기억했습니다. 놀라운 언어 기억력입니다.", "You recalled nearly all 15 words.") }, "S": { label: L("풍부한 기억", "Rich memory"), tip: L("단어를 이야기로 엮어 외우면 더 오래 갑니다.", "Link words into a story to hold more.") }, "A": { label: L("기억의 결", "Solid grasp"), tip: L("비슷한 소리의 방해 단어를 조심하세요.", "Watch for distractor words that sound similar.") }, "B": { label: L("절반쯤 기억", "Half recalled"), tip: L("단어를 범주(사물·자연)로 나눠 묶어 보세요.", "Group words by category.") }, "C": { label: L("첫걸음", "First step"), tip: L("소리 내어 읽으며 외우면 인식률이 오릅니다.", "Read aloud while memorizing.") } };
    function start() {
      clearAll();
      var bank = (PD.words && (PD.words[LANG] || PD.words.en)) || [];
      var all = shuffle(bank.slice());
      seen = all.slice(0, 15); pool = shuffle(all.slice(0, 24));
      picked = {};
      root.innerHTML = '<div class="pl-stage"><div class="pl-tag">' + L("12초 동안 15개 단어를 기억하세요", "Remember 15 words in 12 seconds") + '</div><div class="pl-chips" id="plSeen">' + seen.map(function (w) { return '<span class="pl-chip" style="cursor:default">' + esc(w) + '</span>'; }).join("") + '</div><div class="pl-bar"><i id="plBar" style="width:100%"></i></div></div>';
      var bar = root.querySelector("#plBar");
      requestAnimationFrame(function () { bar.style.transition = "width " + SHOW + "ms linear"; bar.style.width = "0%"; });
      id = later(quiz, SHOW);
    }
    function quiz() {
      root.innerHTML = '<div class="pl-stage"><div class="pl-tag">' + L("방금 본 단어를 모두 고르세요", "Select every word you just saw") + '</div><div class="pl-chips" id="plPool">' + pool.map(function (w, i) { return '<button type="button" class="pl-chip" data-i="' + i + '">' + esc(w) + '</button>'; }).join("") + '</div><button type="button" class="btn btn-primary" id="plSubmit">' + L("확인", "Submit") + '</button></div>';
      var box = root.querySelector("#plPool");
      box.addEventListener("click", function (e) { var b = e.target.closest(".pl-chip"); if (!b) return; var i = b.getAttribute("data-i"); if (picked[i]) { delete picked[i]; b.classList.remove("sel"); } else { picked[i] = 1; b.classList.add("sel"); } });
      root.querySelector("#plSubmit").addEventListener("click", function () {
        var hits = 0, fa = 0, seenSet = {}; seen.forEach(function (w) { seenSet[w] = 1; });
        Object.keys(picked).forEach(function (i) { if (seenSet[pool[Number(i)]]) hits++; else fa++; });
        var score = Math.max(0, hits - fa), g = gradeOf(G, score);
        finish({ testId: "word_recall", title: L("단어 기억력 테스트", "Word Recall Test"), value: score, detail: hits + "/15 · 오답 " + fa, grade: g, gradeInfo: GI[g], big: String(score), unit: L("점 (맞힌 " + hits + " − 오답 " + fa + ")", "pts (hits " + hits + " − false " + fa + ")"), tagline: L("15개 중 맞힌 단어 − 잘못 고른 단어", "Hits minus false alarms"), code: "WORD-" + score + "-" + g, summary: L("15개 중 " + hits + "개 맞힘 · 없는 단어 " + fa + "개 선택", hits + " of 15 recalled · " + fa + " false selection(s)"), facts: [[L("맞힌 단어", "Hits"), hits + " / 15"], [L("잘못 고른 단어", "False alarms"), fa], [L("등급", "Grade"), g]], onAgain: wordRecall });
      });
    }
    intro(L("단어 기억력 테스트", "Word Recall Test"), L("12초 동안 15개의 단어를 외운 뒤, 24개 보기 중 방금 본 단어만 골라내세요. 잘못 고른 단어는 감점됩니다.", "Memorize 15 words in 12 seconds, then pick only the ones you saw from 24 options. False picks cost points."), L("시작", "Start"), start);
  }

  injectCss();
  var modes = { "number-memory": numberMemory, "chimp-test": chimp, "typing-speed": typingSpeed, "cps-test": cps, "aim-trainer": aim, "time-perception": timePerception, "word-recall": wordRecall };
  if (modes[SLUG]) modes[SLUG]();
})();
