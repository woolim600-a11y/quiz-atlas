/* 팔레트 : PLAYGROUND — NO.13 Daily Trivia engine
 * window.PG_TRIVIA_DATA (data/daily-trivia.js) 직접 소비.
 * KST 날짜 키 + ISO 주간 시드(FNV-1a 32bit → mulberry32 → 피셔-예이츠)로 매일 10문항 출제
 * 문항당 15초 · 기본 100점 + 스피드 보너스 최대 50점 · 총 1,500점 · C~S+ 5등급
 * localStorage 연속 스트릭(playground_daily_trivia_streak) · Top 10(daily_trivia) 자동 등록 */
(function () {
  "use strict";
  var root = document.getElementById("dailyApp");
  if (!root) return;
  var data = window.PG_TRIVIA_DATA;
  if (!data) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  var TIME_LIMIT = data.speedBonusRule.timeLimitMs;      // 15000
  var BASE_POINTS = data.speedBonusRule.basePoints;      // 100
  var MAX_BONUS = data.speedBonusRule.maxTimeBonus;      // 50
  var REVEAL_MS = data.speedBonusRule.answerRevealMs;    // 1600
  var SESSION_SIZE = data.dailySeedRule.sessionSize;     // 10
  var DIFF_LABEL = { easy: "쉬움", medium: "중간", hard: "어려움" };
  var KEYS = ["A", "B", "C", "D"];

  /* ---------- KST date helpers ---------- */
  function kstParts(nowMs) {
    var t = new Date((nowMs == null ? Date.now() : nowMs) + 9 * 3600000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }
  function dateKeyOf(p) { return p.y + "-" + pad2(p.m) + "-" + pad2(p.d); }
  function weekdayIndexOf(p) { return (new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay() + 6) % 7; }
  function isoWeekKeyOf(p) {
    var date = new Date(Date.UTC(p.y, p.m - 1, p.d));
    var day = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - day);
    var yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    var week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return date.getUTCFullYear() + "-W" + pad2(week);
  }
  function prevDateKey(key) {
    var parts = String(key).split("-");
    if (parts.length !== 3) return "";
    var d = new Date(Date.UTC(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10) - 1));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  /* ---------- deterministic daily seed (reference algorithm) ---------- */
  function fnv1a32(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function selectDaily(p) {
    var weekKey = isoWeekKeyOf(p);
    var wd = weekdayIndexOf(p);
    var dateKey = dateKeyOf(p);
    var rng = mulberry32(fnv1a32(weekKey));
    var pools = { easy: [], medium: [], hard: [] };
    data.questions.forEach(function (q) { if (pools[q.difficulty]) pools[q.difficulty].push(q); });
    ["easy", "medium", "hard"].forEach(function (k) { pools[k].sort(function (a, b) { return a.id - b.id; }); });
    var se = shuffle(pools.easy, rng);
    var sm = shuffle(pools.medium, rng);
    var sh = shuffle(pools.hard, rng);
    var mix = data.dailySeedRule.difficultyMix;
    var picked = se.slice(wd * mix.easy, wd * mix.easy + mix.easy)
      .concat(sm.slice(wd * mix.medium, wd * mix.medium + mix.medium))
      .concat(sh.slice(wd * mix.hard, wd * mix.hard + mix.hard));
    var ordered = shuffle(picked, mulberry32(fnv1a32(dateKey + "|order")));
    return ordered.slice(0, SESSION_SIZE);
  }

  /* ---------- streak storage ---------- */
  var STREAK_KEY = data.streakRule.storageKey;
  var MILESTONES = data.streakRule.milestones || [];
  function emptyStreak() { return { currentStreak: 0, longestStreak: 0, lastCompletedDate: null, todayCompleted: false, earnedBadges: [] }; }
  function loadStreak() {
    try {
      var raw = localStorage.getItem(STREAK_KEY);
      if (!raw) return emptyStreak();
      var o = JSON.parse(raw) || {};
      return {
        currentStreak: parseInt(o.currentStreak, 10) || 0,
        longestStreak: parseInt(o.longestStreak, 10) || 0,
        lastCompletedDate: o.lastCompletedDate || null,
        todayCompleted: !!o.todayCompleted,
        earnedBadges: Array.isArray(o.earnedBadges) ? o.earnedBadges : []
      };
    } catch (e) { return emptyStreak(); }
  }
  function saveStreak(rec) { try { localStorage.setItem(STREAK_KEY, JSON.stringify(rec)); } catch (e) {} }
  function effectiveStreak(rec, todayKey) {
    if (rec.lastCompletedDate === todayKey) return rec.currentStreak;
    if (rec.lastCompletedDate === prevDateKey(todayKey)) return rec.currentStreak;
    return 0;
  }
  function badgeLabel(id) {
    for (var i = 0; i < MILESTONES.length; i++) if (MILESTONES[i].id === id) return MILESTONES[i].badge;
    return id;
  }
  function updateStreakOnComplete(todayKey) {
    var rec = loadStreak();
    var newly = [];
    if (rec.lastCompletedDate === todayKey) {
      /* 같은 날짜에는 스트릭을 더 늘리지 않는다 */
    } else if (rec.lastCompletedDate === prevDateKey(todayKey)) {
      rec.currentStreak = (rec.currentStreak || 0) + 1;
    } else {
      rec.currentStreak = 1;
    }
    rec.lastCompletedDate = todayKey;
    rec.todayCompleted = true;
    if (rec.currentStreak > rec.longestStreak) rec.longestStreak = rec.currentStreak;
    MILESTONES.forEach(function (m) {
      if (rec.currentStreak >= m.days && rec.earnedBadges.indexOf(m.id) === -1) {
        rec.earnedBadges.push(m.id);
        newly.push(m);
      }
    });
    saveStreak(rec);
    return { rec: rec, newly: newly };
  }

  /* ---------- state ---------- */
  var state = { phase: "intro", questions: [], idx: 0, score: 0, correct: 0, totalTimeMs: 0, answers: [], qStart: 0, tick: null, revealTimer: null, advanced: false, todayKey: "" };
  function clearTimers() {
    if (state.tick) { clearInterval(state.tick); state.tick = null; }
    if (state.revealTimer) { clearTimeout(state.revealTimer); state.revealTimer = null; }
  }
  function gradeFor(score) {
    for (var i = 0; i < data.grades.length; i++) {
      var g = data.grades[i];
      if (score >= g.minScore && score <= g.maxScore) return g;
    }
    return data.grades[0];
  }

  /* ---------- intro ---------- */
  function renderIntro() {
    clearTimers();
    state.phase = "intro";
    var p = kstParts();
    state.todayKey = dateKeyOf(p);
    var rec = loadStreak();
    var eff = effectiveStreak(rec, state.todayKey);
    var badgeHtml = rec.earnedBadges.length
      ? rec.earnedBadges.map(function (b) { return '<span>' + esc(badgeLabel(b)) + '</span>'; }).join(' · ')
      : '아직 없음';
    root.innerHTML = '<div class="q-stage" style="text-align:center;padding:10px 4px 4px">' +
      '<div class="result-kicker">DAILY TRIVIA · ' + esc(data.no) + '</div>' +
      '<h2 style="margin:12px 0 14px">' + esc(data.title) + '</h2>' +
      '<p class="lead" style="max-width:520px;margin:0 auto 20px">' + esc(data.subtitle) + '</p>' +
      '<div class="quiz-badges" style="justify-content:center">' +
        '<span class="badge">' + esc(data.category) + '</span>' +
        '<span class="badge">매일 10문항 · 15초 스피드</span>' +
        '<span class="badge">6개 주제 · 70문항 문제 은행</span>' +
        '<span class="badge gold">' + esc(state.todayKey) + '</span>' +
      '</div>' +
      '<div class="dt-streak-box">' +
        '<div><span>연속 스트릭</span><b>' + eff + '</b></div>' +
        '<div><span>최장 스트릭</span><b>' + rec.longestStreak + '</b></div>' +
        '<div><span>획득 배지</span><b>' + badgeHtml + '</b></div>' +
      '</div>' +
      ((rec.todayCompleted && rec.lastCompletedDate === state.todayKey) ? '<p class="dt-today-note">오늘의 세션을 이미 마쳤습니다. 다시 풀어도 스트릭은 하루 한 번만 늘어납니다.</p>' : '') +
      '<button class="btn btn-primary" id="dtStart" style="margin-top:22px">오늘의 10문항 시작하기 →</button>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">같은 날에는 몇 번을 다시 들어와도 같은 10문항이 출제됩니다. 스트릭은 브라우저에만 저장됩니다.</p>' +
      '</div>';
    document.getElementById("dtStart").addEventListener("click", startSession);
  }

  function startSession() {
    clearTimers();
    var p = kstParts();
    state.todayKey = dateKeyOf(p);
    state.questions = selectDaily(p);
    state.idx = 0; state.score = 0; state.correct = 0; state.totalTimeMs = 0; state.answers = [];
    renderQuestion();
  }

  /* ---------- question ---------- */
  function renderQuestion() {
    clearTimers();
    state.phase = "q";
    state.advanced = false;
    var q = state.questions[state.idx];
    var pct = Math.round((state.idx / SESSION_SIZE) * 100);
    var opts = q.options.map(function (o, i) {
      return '<button class="q-option dt-option" data-i="' + i + '"><span class="opt-key">' + KEYS[i] + '</span><span>' + esc(o) + '</span></button>';
    }).join("");
    root.innerHTML =
      '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="진행률"><i style="width:' + pct + '%"></i></div>' +
      '<div class="quiz-step"><span>문항 ' + (state.idx + 1) + ' / ' + SESSION_SIZE + '</span><span>점수 ' + state.score + '</span></div>' +
      '<div class="q-stage">' +
        '<div class="dt-qhead"><span class="q-num" style="margin:0">Q' + (state.idx + 1) + ' · <span>' + esc(q.topic) + '</span> · <span>' + esc(DIFF_LABEL[q.difficulty] || q.difficulty) + '</span></span>' +
        '<span class="dt-timer" id="dtTimer"><b id="dtTimerNum">15</b><small>초</small><i id="dtTimerBar" style="width:100%"></i></span></div>' +
        '<div class="q-text">' + esc(q.question) + '</div>' +
        '<div class="q-options" id="dtOptions">' + opts + '</div>' +
        '<div id="dtReveal"></div>' +
      '</div>';
    root.querySelectorAll(".dt-option").forEach(function (b) {
      b.addEventListener("click", function () { if (state.phase === "q") handleAnswer(parseInt(b.getAttribute("data-i"), 10), false); });
    });
    state.qStart = Date.now();
    state.tick = setInterval(tickTimer, 100);
  }

  function tickTimer() {
    if (state.phase !== "q") return;
    var left = Math.max(0, TIME_LIMIT - (Date.now() - state.qStart));
    var bar = document.getElementById("dtTimerBar");
    var num = document.getElementById("dtTimerNum");
    if (bar) bar.style.width = (left / TIME_LIMIT * 100).toFixed(1) + "%";
    if (num) num.textContent = String(Math.ceil(left / 1000));
    if (left <= 0) handleAnswer(-1, true);
  }

  function handleAnswer(chosen, timedOut) {
    if (state.phase !== "q") return;
    state.phase = "reveal";
    if (state.tick) { clearInterval(state.tick); state.tick = null; }
    var q = state.questions[state.idx];
    var elapsed = Math.min(TIME_LIMIT, Date.now() - state.qStart);
    var remaining = Math.max(0, TIME_LIMIT - elapsed);
    var ok = !timedOut && chosen === q.answerIndex;
    var gained = 0;
    if (ok) {
      var bonus = Math.max(0, Math.min(MAX_BONUS, Math.floor(MAX_BONUS * remaining / TIME_LIMIT)));
      gained = BASE_POINTS + bonus;
      state.score += gained;
      state.correct += 1;
      state.totalTimeMs += elapsed;
    }
    state.answers[state.idx] = { chosen: chosen, correct: ok, gained: gained, timedOut: !!timedOut };

    root.querySelectorAll(".dt-option").forEach(function (b) {
      var i = parseInt(b.getAttribute("data-i"), 10);
      b.disabled = true;
      if (i === q.answerIndex) b.classList.add("is-correct");
      else if (i === chosen) b.classList.add("is-wrong");
    });
    var bar = document.getElementById("dtTimerBar");
    if (bar) bar.style.width = "0%";
    var num = document.getElementById("dtTimerNum");
    if (num) num.textContent = "0";

    var reveal = document.getElementById("dtReveal");
    var verdict = ok
      ? '<span class="dt-verdict ok">정답!</span><span class="dt-gain"> +' + gained + '</span>'
      : (timedOut ? '<span class="dt-verdict no">시간 초과 · 0점</span>' : '<span class="dt-verdict no">오답 · 0점</span>');
    reveal.innerHTML = '<div class="dt-explain">' + verdict +
      '<p><b>정답: ' + esc(q.options[q.answerIndex]) + '</b></p><p>' + esc(q.explanation) + '</p>' +
      '<button class="btn btn-primary btn-sm" id="dtNext" type="button">' + (state.idx === SESSION_SIZE - 1 ? "결과 보기 →" : "다음 문제 →") + '</button></div>';
    document.getElementById("dtNext").addEventListener("click", nextQuestion);
    state.revealTimer = setTimeout(nextQuestion, REVEAL_MS + 1400); /* 정답·해설을 읽을 시간을 함께 둔다 */
  }

  function nextQuestion() {
    if (state.phase !== "reveal" || state.advanced) return;
    state.advanced = true;
    clearTimers();
    if (state.idx >= SESSION_SIZE - 1) renderResult();
    else { state.idx++; renderQuestion(); }
  }

  /* ---------- result ---------- */
  function renderResult() {
    clearTimers();
    state.phase = "result";
    var g = gradeFor(state.score);
    var streak = updateStreakOnComplete(state.todayKey);
    var rec = streak.rec;
    var secs = (state.totalTimeMs / 1000).toFixed(1);
    var badgesHtml = rec.earnedBadges.length
      ? rec.earnedBadges.map(function (b) { return '<span>' + esc(badgeLabel(b)) + '</span>'; }).join(' · ')
      : '아직 없음';
    var newBadgeText = streak.newly.length
      ? '<p class="dt-newbadge"><span>✦ 새 배지 획득:</span> ' + streak.newly.map(function (m) { return '<span>' + esc(m.badge) + '</span> <span>(' + esc(m.message) + ')</span>'; }).join(' ') + '</p>'
      : "";
    var review = "";
    state.questions.forEach(function (q, i) {
      var a = state.answers[i] || { chosen: -1, correct: false, timedOut: true, gained: 0 };
      review += '<div class="review-item ' + (a.correct ? "ok" : "no") + '">' +
        '<div class="ri-q"><span>' + (a.correct ? "✓" : "✗") + '</span> <span>Q' + (i + 1) + '</span> [<span>' + esc(q.topic) + '</span>] <span>' + esc(q.question) + '</span></div>' +
        '<div class="ri-a"><span>정답:</span> <b>' + esc(q.options[q.answerIndex]) + '</b>' +
        (a.correct ? "" : ' · <span>내 답:</span> <span>' + esc(a.timedOut ? "시간 초과" : (a.chosen >= 0 ? q.options[a.chosen] : "—")) + '</span>') +
        '<br><span style="color:var(--muted)">' + esc(q.explanation) + '</span></div></div>';
    });

    root.innerHTML = '<div class="result-card">' +
      '<div class="result-kicker">DAILY TRIVIA · ' + esc(data.no) + ' · ' + esc(state.todayKey) + '</div>' +
      '<h2 class="result-type"><span>오늘의 등급</span> <span>' + esc(g.grade) + '</span></h2>' +
      '<p class="result-tagline">' + esc(g.label) + '</p>' +
      '<div class="score-ring"><div class="score-facts">' +
        '<div><span>오늘 점수</span><b>' + state.score + ' / 1,500</b></div>' +
        '<div><span>정답</span><b>' + state.correct + ' / ' + SESSION_SIZE + '</b></div>' +
        '<div><span>정답 입력 시간 합</span><b>' + secs + ' <span>초</span></b></div>' +
        '<div><span>연속 스트릭</span><b>' + rec.currentStreak + '</b></div>' +
        '<div><span>최장 스트릭</span><b>' + rec.longestStreak + '</b></div>' +
        '<div><span>획득 배지</span><b>' + badgesHtml + '</b></div>' +
      '</div></div>' +
      newBadgeText +
      '<div class="result-body"><p>' + esc(g.summary) + '</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ 다음 단계 학습 팁</h4><p style="margin:0;font-size:14.5px;line-height:1.8">' + esc(g.tip) + '</p></div>' +
      '<p class="dt-today-note" style="margin-top:16px">오늘의 세션을 마쳤습니다. 같은 날 다시 풀어도 스트릭은 하루 한 번만 늘어납니다.</p>' +
      '<div class="result-actions"><button class="btn btn-primary btn-sm" id="dtRetry">다시 풀기</button><button class="btn btn-ghost btn-sm" id="dtCopy">결과 복사</button><button class="btn btn-ghost btn-sm" id="dtShare">결과 공유하기</button><button class="btn btn-ghost btn-sm" id="dtReviewToggle">문항별 해설 보기</button></div>' +
      '<div class="review-list" id="dtReview" hidden>' + review + '</div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">' + esc(data.editorial.disclaimer) + '</p>' +
      '</div>';

    var summary = "[" + data.title + "] " + state.score + " / 1,500점 · " + state.correct + "/" + SESSION_SIZE + " 정답 · " + g.label + " · 연속 " + rec.currentStreak + "일";
    var url = location.origin + location.pathname;
    document.getElementById("dtRetry").addEventListener("click", startSession);
    document.getElementById("dtCopy").addEventListener("click", function () { window.QACopy(summary + "\n" + (data.shareTemplates.hashtags || []).join(" "), "결과가 복사되었습니다"); });
    document.getElementById("dtShare").addEventListener("click", function () { window.QAShare(data.title, summary, url); });
    var tg = document.getElementById("dtReviewToggle");
    tg.addEventListener("click", function () {
      var r = document.getElementById("dtReview");
      var show = r.hasAttribute("hidden");
      if (show) { r.removeAttribute("hidden"); tg.textContent = "해설 접기"; }
      else { r.setAttribute("hidden", ""); tg.textContent = "문항별 해설 보기"; }
    });

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "daily_trivia", state.score, g.grade + " · " + state.correct + "/" + SESSION_SIZE);
  }

  renderIntro();
})();
