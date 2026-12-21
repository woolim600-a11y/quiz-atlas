/* 팔레트 : PLAYGROUND — NO.15 오늘의 운세 engine
 * window.PG_DAILY_FORTUNE (data/daily-fortune.js) 직접 소비.
 * 생년월일(YYYY-MM-DD) 또는 띠(12종) + KST 오늘 날짜 FNV-1a 32bit 결정적 시드(KST 자정 자동 갱신)
 * 총운 55~98점 · 5단계 티어 · 4대 영역(금전·애정·일/학업·건강) · 행운의 색/숫자/방향
 * 연속 방문 스트릭(localStorage) · 공유 카드 · Top 10(daily_fortune) 자동 등록 */
(function () {
  "use strict";
  var root = document.getElementById("fortuneApp");
  if (!root) return;
  var data = window.PG_DAILY_FORTUNE;
  if (!data) return;

  var UI = data.ui_labels.ko;
  var ID_KEY = "pg_daily_fortune_identity";
  var STREAK_KEY = "pg_daily_fortune_streak";
  var CAT_ORDER = ["money", "love", "work_study", "health"];

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function ui(k) { return UI[k] || k; }
  function T(s) { return (window.PGI18n && window.PGI18n.t) ? window.PGI18n.t(s) : s; }

  /* ---------- FNV-1a 32-bit deterministic seed ---------- */
  function fnv1a32(text) {
    var hash = 0x811c9dc5;
    for (var i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash >>> 0;
  }
  function kstDate(now) {
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(new Date(now == null ? Date.now() : now));
      var map = {};
      for (var i = 0; i < parts.length; i += 1) map[parts[i].type] = parts[i].value;
      if (map.year && map.month && map.day) return map.year + "-" + map.month + "-" + map.day;
    } catch (e) {}
    var t = new Date((now == null ? Date.now() : now) + 9 * 3600000);
    return t.getUTCFullYear() + "-" + pad2(t.getUTCMonth() + 1) + "-" + pad2(t.getUTCDate());
  }
  function prevDate(dateStr) {
    var p = String(dateStr).split("-");
    if (p.length !== 3) return "";
    var d = new Date(Date.UTC(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10) - 1));
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }
  function identityKeyOf(input) {
    return input.birthDate ? "birth:" + input.birthDate : "zodiac:" + input.zodiacKey;
  }
  function hashOf(idKey, dateKST, slot) {
    return fnv1a32(idKey + "|" + dateKST + "|" + slot);
  }
  function pick(idKey, dateKST, slot, size) {
    return hashOf(idKey, dateKST, slot) % size;
  }
  function tierOf(score) {
    for (var i = 0; i < data.overall_tiers.length; i += 1) {
      var tier = data.overall_tiers[i];
      if (score >= tier.min && score <= tier.max) return tier;
    }
    return data.overall_tiers[0];
  }
  function bandOf(score) {
    if (score <= 69) return "low";
    if (score <= 84) return "mid";
    return "high";
  }
  function streakMilestone(streakDays) {
    var current = null;
    for (var i = 0; i < data.streak_milestones.length; i += 1) {
      if (streakDays >= data.streak_milestones[i].days) current = data.streak_milestones[i];
    }
    return current;
  }
  function fortune(input, dateKST, streakDays) {
    var idKey = identityKeyOf(input);
    var date = dateKST || kstDate();
    var score = 55 + pick(idKey, date, "overall.score", 44);
    var tier = tierOf(score);
    var tierPool = data.overall_summaries[tier.key];
    var summary = tierPool[pick(idKey, date, "overall.summary", tierPool.length)];

    var categories = {};
    for (var ci = 0; ci < CAT_ORDER.length; ci += 1) {
      var categoryKey = CAT_ORDER[ci];
      var category = data.categories[categoryKey];
      var categoryScore = 55 + pick(idKey, date, "category." + categoryKey + ".score", 44);
      var band = bandOf(categoryScore);
      var pool = category.items.filter(function (item) { return item.band === band; });
      var item = pool[pick(idKey, date, "category." + categoryKey + ".pick", pool.length)];
      categories[categoryKey] = { score: categoryScore, band: band, key: item.key, text: item.ko, item: item };
    }

    var color = data.lucky.colors[pick(idKey, date, "lucky.color", data.lucky.colors.length)];
    var number = data.lucky.numbers[pick(idKey, date, "lucky.number", data.lucky.numbers.length)];
    var direction = data.lucky.directions[pick(idKey, date, "lucky.direction", data.lucky.directions.length)];
    var nudge = data.streak_daily_notes[pick(idKey, date, "streak.nudge", data.streak_daily_notes.length)];
    var shareTitle = data.share_card.title_templates[pick(idKey, date, "share.title", data.share_card.title_templates.length)];
    var shareSubtitle = data.share_card.subtitle_templates[pick(idKey, date, "share.subtitle", data.share_card.subtitle_templates.length)];
    var shareCapture = data.share_card.capture_templates[pick(idKey, date, "share.capture", data.share_card.capture_templates.length)];
    var milestone = streakMilestone(streakDays || 0);

    return {
      date: date,
      identity: idKey,
      seedBase: hashOf(idKey, date, "base"),
      overall: { score: score, tier: tier.key, tierLabel: tier.label_ko, tone: tier.tone_ko, summaryKey: summary.key, summary: summary.ko },
      categories: categories,
      lucky: { color: color, number: number, direction: direction },
      streak: { days: streakDays || 0, milestone: milestone, isMilestoneToday: !!(milestone && milestone.days === streakDays), nudge: nudge },
      share: { title: shareTitle, subtitle: shareSubtitle, capture: shareCapture }
    };
  }

  /* ---------- identity & streak storage ---------- */
  function loadIdentity() {
    try {
      var o = JSON.parse(localStorage.getItem(ID_KEY) || "null");
      if (o && (o.birthDate || o.zodiacKey)) return o;
    } catch (e) {}
    return null;
  }
  function saveIdentity(o) { try { localStorage.setItem(ID_KEY, JSON.stringify(o)); } catch (e) {} }
  function loadStreak() {
    try {
      var o = JSON.parse(localStorage.getItem(STREAK_KEY) || "null");
      if (o && typeof o === "object") return { identity: o.identity || "", lastDate: o.lastDate || "", days: parseInt(o.days, 10) || 0 };
    } catch (e) {}
    return { identity: "", lastDate: "", days: 0 };
  }
  function saveStreak(o) { try { localStorage.setItem(STREAK_KEY, JSON.stringify(o)); } catch (e) {} }
  function bumpStreak(idKey, todayKey) {
    var rec = loadStreak();
    if (rec.identity !== idKey) rec = { identity: idKey, lastDate: "", days: 0 };
    if (rec.lastDate === todayKey) {
      /* 같은 날짜에는 그대로 */
    } else if (rec.lastDate === prevDate(todayKey)) {
      rec.days = (rec.days || 0) + 1;
    } else {
      rec.days = 1;
    }
    rec.lastDate = todayKey;
    saveStreak(rec);
    return rec;
  }

  var state = { mode: "birth", birthDate: "", zodiacKey: "", result: null, todayKey: "", error: "" };

  function setError(msg) {
    state.error = msg || "";
    var el = document.getElementById("dfErr");
    if (el) el.textContent = state.error;
  }

  /* ---------- intro & input ---------- */
  function zodiacButtons() {
    return data.zodiac_12.map(function (z) {
      var sel = state.zodiacKey === z.key ? " active" : "";
      return '<button class="df-zchip' + sel + '" type="button" data-zkey="' + esc(z.key) + '">' +
        '<b>' + esc(z.name_ko) + '</b><small>' + esc((z.years_example || []).join("·")) + '</small></button>';
    }).join("");
  }

  function renderIntro() {
    state.todayKey = kstDate();
    var html = '<div class="q-stage df-intro">' +
      '<div class="result-kicker">DAILY FORTUNE · NO.15</div>' +
      '<h2 class="df-title">' + esc(ui("df.ui.input_title")) + '</h2>' +
      '<p class="lead df-lead">' + esc(ui("df.ui.page_subtitle")) + '</p>' +
      '<div class="chip-row df-mode-row" role="tablist">' +
        '<button class="chip' + (state.mode === "birth" ? " active" : "") + '" type="button" data-dfmode="birth">' + esc(ui("df.ui.input_birthdate_label")) + '</button>' +
        '<button class="chip' + (state.mode === "zodiac" ? " active" : "") + '" type="button" data-dfmode="zodiac">' + esc(ui("df.ui.input_zodiac_label")) + '</button>' +
      '</div>';
    if (state.mode === "birth") {
      html += '<div class="df-input-card">' +
        '<label class="df-field-label" for="dfBirth">' + esc(ui("df.ui.input_birthdate_label")) + '</label>' +
        '<input class="df-input" id="dfBirth" type="date" min="1900-01-01" max="' + esc(state.todayKey) + '" value="' + esc(state.birthDate) + '" placeholder="YYYY-MM-DD" aria-label="' + esc(ui("df.ui.input_birthdate_label")) + '">' +
        '<p class="df-helper">' + esc(ui("df.ui.input_helper")) + '</p>' +
        '</div>';
    } else {
      html += '<div class="df-input-card">' +
        '<div class="df-field-label">' + esc(ui("df.ui.input_zodiac_label")) + '</div>' +
        '<div class="df-zgrid" role="group" aria-label="' + esc(ui("df.ui.input_zodiac_label")) + '">' + zodiacButtons() + '</div>' +
        '<p class="df-helper">' + esc(ui("df.ui.input_zodiac_placeholder")) + '</p>' +
        '</div>';
    }
    html += '<p class="df-err" id="dfErr" role="alert"></p>' +
      '<button class="btn btn-primary" id="dfView" type="button">' + esc(ui("df.ui.button_view")) + ' →</button>' +
      '<p class="df-foot-note">' + esc(ui("df.ui.label_updated")) + ((window.PGI18n && window.PGI18n.lang === "ja") ? '・' : ' · ') + esc(ui("df.ui.label_kst")) + '</p>' +
      '</div>';
    root.innerHTML = html;

    root.querySelectorAll("[data-dfmode]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (state.mode === "birth") { var el = document.getElementById("dfBirth"); if (el) state.birthDate = el.value || state.birthDate; }
        state.mode = b.getAttribute("data-dfmode");
        renderIntro();
      });
    });
    root.querySelectorAll("[data-zkey]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.zodiacKey = b.getAttribute("data-zkey");
        root.querySelectorAll("[data-zkey]").forEach(function (x) { x.classList.toggle("active", x === b); });
        setError("");
      });
    });
    var birthEl = document.getElementById("dfBirth");
    if (birthEl) birthEl.addEventListener("input", function () { state.birthDate = birthEl.value || ""; setError(""); });
    document.getElementById("dfView").addEventListener("click", onSubmit);
  }

  function onSubmit() {
    var today = kstDate();
    var input;
    if (state.mode === "birth") {
      var el = document.getElementById("dfBirth");
      var v = el ? String(el.value || "").trim() : "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { setError(ui("df.ui.error_birthdate")); return; }
      var d = new Date(v + "T00:00:00Z");
      if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) { setError(ui("df.ui.error_birthdate")); return; }
      if (v < "1900-01-01") { setError(ui("df.ui.error_birthdate")); return; }
      if (v > today) { setError(ui("df.ui.error_future")); return; }
      state.birthDate = v;
      input = { birthDate: v };
      saveIdentity({ birthDate: v });
    } else {
      if (!state.zodiacKey) { setError(ui("df.ui.input_zodiac_placeholder")); return; }
      input = { zodiacKey: state.zodiacKey };
      saveIdentity({ zodiacKey: state.zodiacKey });
    }
    var idKey = identityKeyOf(input);
    var rec = bumpStreak(idKey, today);
    state.result = fortune(input, today, rec.days);
    renderResult();
  }

  /* ---------- share helpers ---------- */
  function fillTemplate(tpl, r) {
    var label = "나";
    try { var n = localStorage.getItem("pg_nick"); if (n) label = n; } catch (e) {}
    return T(tpl)
      .replace(/\{date\}/g, r.date)
      .replace(/\{label\}/g, label)
      .replace(/\{score\}/g, String(r.overall.score))
      .replace(/\{tier\}/g, T(r.overall.tierLabel))
      .replace(/\{color\}/g, T(r.lucky.color.name_ko))
      .replace(/\{number\}/g, String(r.lucky.number.value))
      .replace(/\{direction\}/g, T(r.lucky.direction.name_ko));
  }
  function shareParts(r) {
    return {
      title: fillTemplate(r.share.title.ko, r),
      subtitle: fillTemplate(r.share.subtitle.ko, r),
      capture: fillTemplate(r.share.capture.ko, r)
    };
  }
  function shareBody(r) {
    var p = shareParts(r);
    var tags = (window.PGI18n && window.PGI18n.lang && window.PGI18n.lang !== "ko") ? (data.share_card.hashtags_en || []) : (data.share_card.hashtags || []);
    return p.title + "\n" + p.subtitle + "\n" + p.capture + "\n" + tags.join(" ");
  }

  function wrapCanvasText(ctx, text, maxW) {
    var lines = [], line = "";
    for (var i = 0; i < String(text).length; i += 1) {
      var ch = String(text).charAt(i);
      if (ch === "\n") { lines.push(line); line = ""; continue; }
      var test = line + ch;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = ch; } else { line = test; }
    }
    if (line) lines.push(line);
    return lines;
  }
  function saveShareImage(r) {
    var c = document.createElement("canvas");
    var W = 1080, H = 1080;
    c.width = W; c.height = H;
    var ctx = c.getContext("2d");
    if (!ctx) return;
    var p = shareParts(r);
    ctx.fillStyle = "#f4f0e8"; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#a9854f"; ctx.lineWidth = 4; ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.textBaseline = "top";
    ctx.fillStyle = "#a9854f";
    ctx.font = "600 26px 'Noto Sans KR', sans-serif";
    ctx.fillText("DAILY FORTUNE · NO.15", 90, 96);
    ctx.fillStyle = "#66748a";
    ctx.font = "500 26px 'Noto Sans KR', sans-serif";
    ctx.fillText(r.date, 90, 140);
    ctx.fillStyle = "#152238";
    ctx.font = "700 56px 'Noto Serif KR', Georgia, serif";
    var y = 220;
    wrapCanvasText(ctx, p.title, W - 180).slice(0, 3).forEach(function (ln) { ctx.fillText(ln, 90, y); y += 74; });
    ctx.fillStyle = "#2c3a52";
    ctx.font = "500 32px 'Noto Sans KR', sans-serif";
    wrapCanvasText(ctx, p.subtitle, W - 180).slice(0, 3).forEach(function (ln) { ctx.fillText(ln, 90, y + 10); y += 46; });
    y += 22;
    ctx.fillStyle = "#a9854f";
    ctx.font = "700 200px 'Noto Serif KR', Georgia, serif";
    ctx.fillText(String(r.overall.score), 90, y);
    ctx.fillStyle = "#152238";
    ctx.font = "600 44px 'Noto Serif KR', Georgia, serif";
    ctx.fillText(T(r.overall.tierLabel), 90 + ctx.measureText(String(r.overall.score)).width + 180, y + 70);
    y += 250;
    ctx.fillStyle = "#2c3a52";
    ctx.font = "500 30px 'Noto Sans KR', sans-serif";
    wrapCanvasText(ctx, r.overall.summary, W - 180).slice(0, 2).forEach(function (ln) { ctx.fillText(ln, 90, y); y += 44; });
    ctx.fillStyle = "#66748a";
    ctx.font = "500 26px 'Noto Sans KR', sans-serif";
    ctx.fillText(p.capture, 90, H - 190);
    ctx.fillStyle = "#a9854f";
    ctx.font = "600 26px 'Noto Sans KR', sans-serif";
    ctx.fillText(ui("df.ui.share_footer"), 90, H - 130);
    try {
      c.toBlob(function (blob) {
        if (!blob) return;
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url; a.download = "daily-fortune-" + r.date + ".png";
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        if (window.QAToast) window.QAToast("이미지가 저장되었습니다");
      });
    } catch (e) {}
  }

  /* ---------- result ---------- */
  function shareCardInner(r, parts) {
    var tierLabel = tierOf(r.overall.score).label_ko;
    return '<span class="df-sc-kicker">DAILY FORTUNE · NO.15</span>' +
      '<span class="df-sc-date">' + esc(r.date) + '</span>' +
      '<strong class="df-sc-title">' + esc(parts.title) + '</strong>' +
      '<span class="df-sc-sub">' + esc(parts.subtitle) + '</span>' +
      '<span class="df-sc-score"><b>' + r.overall.score + '</b><i>' + esc(ui("df.ui.label_score_unit")) + '</i><em>' + esc(T(tierLabel)) + '</em></span>' +
      '<span class="df-sc-lucky">' + esc(T(r.lucky.color.name_ko)) + ' · ' + r.lucky.number.value + ' · ' + esc(T(r.lucky.direction.name_ko)) + '</span>' +
      '<span class="df-sc-foot">' + esc(T(ui("df.ui.share_footer"))) + '</span>';
  }
  var i18nRefreshBound = false;
  function bindI18nRefresh() {
    if (i18nRefreshBound) return;
    i18nRefreshBound = true;
    window.addEventListener("pg-i18n-ready", function () {
      if (!state.result) return;
      var card = document.querySelector(".df-share-card");
      if (!card) return;
      card.innerHTML = shareCardInner(state.result, shareParts(state.result));
    });
  }

  function renderResult() {
    var r = state.result;
    if (!r) { renderIntro(); return; }
    var tier = tierOf(r.overall.score);
    var ringPct = Math.round(((r.overall.score - 55) / (98 - 55)) * 100);
    var parts = shareParts(r);
    var zodiac = null;
    if (state.mode === "zodiac" || !r.identity.indexOf("zodiac:")) {
      for (var zi = 0; zi < data.zodiac_12.length; zi += 1) if (r.identity === "zodiac:" + data.zodiac_12[zi].key || state.zodiacKey === data.zodiac_12[zi].key) zodiac = data.zodiac_12[zi];
    }
    var identityRow = "";
    if (r.identity.indexOf("birth:") === 0) {
      identityRow = '<div><span>' + esc(ui("df.ui.input_birthdate_label")) + '</span><b>' + esc(r.identity.slice(6)) + '</b></div>';
    } else if (zodiac) {
      identityRow = '<div><span>' + esc(ui("df.ui.label_zodiac")) + '</span><b>' + esc(zodiac.name_ko) + '</b></div>';
    }

    var catsHtml = CAT_ORDER.map(function (k) {
      var cat = data.categories[k];
      var c = r.categories[k];
      var pct = Math.round(((c.score - 55) / (98 - 55)) * 100);
      return '<div class="df-cat">' +
        '<div class="df-cat-head"><span class="df-cat-name">' + esc(cat.label_ko) + '</span>' +
        '<b><span>' + c.score + '</span><span>' + esc(ui("df.ui.label_score_unit")) + '</span></b></div>' +
        '<div class="df-bar"><i style="width:' + pct + '%"></i></div>' +
        '<div class="df-cat-meta"><span class="df-band">' + esc(ui("df.ui.label_band_" + c.band)) + '</span><span class="df-cat-desc">' + esc(cat.desc_ko) + '</span></div>' +
        '<p class="df-cat-text">' + esc(c.text) + '</p>' +
        '</div>';
    }).join("");

    var ms = r.streak.milestone;
    var streakHtml = '<div class="df-streak">' +
      '<div class="df-streak-item"><span>' + esc(ui("df.ui.label_streak")) + '</span><b>' + r.streak.days + '일째</b></div>' +
      (ms ? '<div class="df-milestone' + (r.streak.isMilestoneToday ? " is-new" : "") + '"><b><span aria-hidden="true">✦</span> <span>' + esc(ms.badge_ko) + '</span></b><span>' + esc(ms.copy_ko) + '</span></div>' : '') +
      '<p class="df-nudge">' + esc(r.streak.nudge.ko) + '</p>' +
      '</div>';

    var color = r.lucky.color, number = r.lucky.number, direction = r.lucky.direction;

    root.innerHTML = '<div class="result-card df-result">' +
      '<div class="result-kicker">DAILY FORTUNE · NO.15 · ' + esc(r.date) + '</div>' +
      '<div class="df-date-row"><span>오늘 ' + esc(r.date) + '</span><span>' + esc(ui("df.ui.label_updated")) + '</span><span>' + esc(ui("df.ui.label_kst")) + '</span></div>' +
      '<h2 class="result-type"><span>' + esc(ui("df.ui.label_overall")) + '</span> <span>' + esc(tier.label_ko) + '</span></h2>' +
      '<p class="result-tagline">' + esc(tier.tone_ko) + '</p>' +
      '<div class="score-ring">' +
        '<div class="ring" style="--p:' + ringPct + '"><div class="ring-in"><strong>' + r.overall.score + '</strong><span>' + esc(ui("df.ui.label_score_unit")) + '</span></div></div>' +
        '<div class="score-facts">' +
          '<div><span>' + esc(ui("df.ui.label_score")) + '</span><b><span>' + r.overall.score + '</span><span>' + esc(ui("df.ui.label_score_unit")) + '</span></b></div>' +
          identityRow +
          '<div><span>' + esc(ui("df.ui.label_streak")) + '</span><b>' + r.streak.days + '일째</b></div>' +
          '<div><span>' + esc(ui("df.ui.label_next_reset")) + '</span><b>' + esc(r.date) + '</b></div>' +
        '</div>' +
      '</div>' +
      '<div class="result-body"><p>' + esc(r.overall.summary) + '</p></div>' +
      '<div class="df-cat-grid">' + catsHtml + '</div>' +
      '<h3 class="df-block-title">' + esc(ui("df.ui.label_lucky")) + '</h3>' +
      '<div class="df-lucky-grid">' +
        '<div class="result-col df-lucky-card"><h4>' + esc(ui("df.ui.label_lucky_color")) + '</h4>' +
          '<span class="df-swatch" style="background:' + esc(color.hex) + '" aria-hidden="true"></span>' +
          '<b class="df-lucky-val">' + esc(color.name_ko) + '</b><p>' + esc(color.tip_ko) + '</p></div>' +
        '<div class="result-col df-lucky-card"><h4>' + esc(ui("df.ui.label_lucky_number")) + '</h4>' +
          '<b class="df-lucky-num">' + number.value + '</b><p>' + esc(number.note_ko) + '</p></div>' +
        '<div class="result-col df-lucky-card"><h4>' + esc(ui("df.ui.label_lucky_direction")) + '</h4>' +
          '<b class="df-lucky-val">' + esc(direction.name_ko) + '</b><p>' + esc(direction.note_ko) + '</p></div>' +
      '</div>' +
      streakHtml +
      '<div class="df-share">' +
        '<h4>' + esc(ui("df.ui.label_share_title")) + '</h4>' +
        '<div class="df-share-card">' + shareCardInner(r, parts) + '</div>' +
        '<div class="result-actions">' +
          '<button class="btn btn-primary btn-sm" id="dfShare" type="button">' + esc(ui("df.ui.button_share")) + '</button>' +
          '<button class="btn btn-ghost btn-sm" id="dfCopy" type="button">' + esc(ui("df.ui.button_copy")) + '</button>' +
          '<button class="btn btn-ghost btn-sm" id="dfSave" type="button">' + esc(ui("df.ui.button_save_image")) + '</button>' +
          '<button class="btn btn-ghost btn-sm" id="dfChange" type="button">' + esc(ui("df.ui.button_change")) + '</button>' +
        '</div>' +
      '</div>' +
      '<div class="df-disclaimer"><b>' + esc(ui("df.ui.label_disclaimer_title")) + '</b><p>' + esc(data.disclaimer) + '</p></div>' +
      '</div>';

    var url = location.origin + location.pathname;
    document.getElementById("dfCopy").addEventListener("click", function () {
      window.QACopy(shareBody(r), "공유 문구가 복사되었습니다");
    });
    document.getElementById("dfShare").addEventListener("click", function () {
      var p = shareParts(r);
      window.QAShare(p.title, p.title + " " + p.subtitle, url);
    });
    document.getElementById("dfSave").addEventListener("click", function () { saveShareImage(r); });
    document.getElementById("dfChange").addEventListener("click", function () {
      state.result = null;
      renderIntro();
    });

    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "daily_fortune", r.overall.score, tier.label_ko);
    bindI18nRefresh();
  }

  /* ---------- boot ---------- */
  function boot() {
    var saved = loadIdentity();
    if (saved) {
      state.mode = saved.birthDate ? "birth" : "zodiac";
      state.birthDate = saved.birthDate || "";
      state.zodiacKey = saved.zodiacKey || "";
      var today = kstDate();
      var input = saved.birthDate ? { birthDate: saved.birthDate } : { zodiacKey: saved.zodiacKey };
      var rec = bumpStreak(identityKeyOf(input), today);
      state.result = fortune(input, today, rec.days);
      state.todayKey = today;
      renderResult();
    } else {
      renderIntro();
    }
  }
  /* leaderboard.js(module) 실행 이후에 부트해야 자동 등록·보드 연동이 준비된다 */
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
