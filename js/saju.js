/* 팔레트 : PLAYGROUND — NO.16 사주풀이 engine (만세력 계산 + 결과 리포트)
 * window.PG_SAJU (data/saju.js) · window.PG_SAJU_TERMS (data/saju-terms.js, 1900~2030 12절기 절입 시각 KST) 직접 소비.
 * 입춘 기준 년주 · 12절 기준 월주(오호둔) · JDN 일주(자시 23:00 경계) · 오자둔 시주
 * 음양오행 균형 · 일간 해설 · 2026 병오년 연운 · 오늘의 조언 · 최근 참여 10명 보드(saju) */
(function () {
  "use strict";
  var root = document.getElementById("sajuApp");
  if (!root) return;
  var data = window.PG_SAJU;
  var table = window.PG_SAJU_TERMS;
  if (!data || !table) return;

  var STEMS = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var STEM_HANJA = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  var BRANCHES = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var BRANCH_HANJA = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  var ELEMENTS = ["목", "화", "토", "금", "수"];
  var BRANCH_ELEMENT = ["수", "토", "목", "목", "토", "화", "화", "토", "금", "금", "토", "수"];
  var BRANCH_MAIN_STEM = ["계", "기", "갑", "을", "무", "병", "정", "기", "경", "신", "무", "임"];
  var TERM_ORDER = ["sohan", "ipchun", "gyeongchip", "cheongmyeong", "ipha", "mangjong", "soseo", "ipchu", "baekro", "hallo", "ipdong", "daeseol"];
  var TEN_GODS = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];

  /* ---------- language ---------- */
  var qlang = null;
  try { qlang = new URLSearchParams(location.search).get("lang"); } catch (e) {}
  var savedLang = null;
  try { savedLang = localStorage.getItem("pg_lang"); } catch (e) {}
  var lang = (qlang || savedLang || "ko");
  var DLANG = { ko: "ko", en: "en", ja: "ja", "zh-CN": "zh", es: "es", fr: "fr" }[lang] || "ko";
  function UI() { return data.i18n.ui[DLANG] || data.i18n.ui.ko; }
  function L(key) {
    var m = UI();
    if (m && m[key]) return m[key];
    return data.i18n.ui.ko[key] || key;
  }
  function LEX() { return data.i18n.lexicon[DLANG] || data.i18n.lexicon.ko; }
  function lex(group, ko) {
    var m = LEX();
    if (m && m[group] && m[group][ko]) return m[group][ko];
    return ko;
  }
  function stemName(i) { return lex("stems", STEMS[i]); }
  function branchName(i) { return lex("branches", BRANCHES[i]); }
  function elementName(el) {
    var item = data.elements.items[el];
    if (item && item.i18n && item.i18n[DLANG]) return item.i18n[DLANG];
    return item && item.i18n ? item.i18n.ko : el;
  }
  function tenGodName(ko) { return lex("tenGods", ko); }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  /* ---------- 만세력 엔진 (saju_engine_spec.md 레퍼런스 그대로) ---------- */
  function sajuIsUnknownTime(birthTime) {
    return birthTime === undefined || birthTime === null || birthTime === "" || birthTime === "unknown" || birthTime === "모름";
  }
  function sajuBirthKey(birthDate, birthTime) {
    var p = birthDate.split("-");
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    var t = sajuIsUnknownTime(birthTime) ? "12:00" : birthTime;
    var tp = t.split(":");
    return "" + y + pad2(m) + pad2(d) + pad2(Number(tp[0])) + pad2(Number(tp[1]));
  }
  function sajuTerm(birthDate, birthTime) {
    var key = sajuBirthKey(birthDate, birthTime);
    var gy = Number(birthDate.slice(0, 4));
    var yrs = table.years[String(gy)];
    if (yrs) {
      for (var i = 11; i >= 0; i--) {
        var k = TERM_ORDER[i];
        if (yrs[k] <= key) return { termIndex: i, termYear: gy, termKey: k, at: yrs[k] };
      }
    }
    /* 1900년 1월 초(소한 이전) 등 전 해 대설이 표 범위 밖인 경우: 자월(termIndex 11)로 처리 */
    var prev = table.years[String(gy - 1)];
    return { termIndex: 11, termYear: gy - 1, termKey: "daeseol", at: prev ? prev.daeseol : null };
  }
  function sajuSolarYear(birthDate, birthTime) {
    var key = sajuBirthKey(birthDate, birthTime);
    var gy = Number(birthDate.slice(0, 4));
    var yrs = table.years[String(gy)];
    if (!yrs) return gy;
    return key >= yrs.ipchun ? gy : gy - 1;
  }
  function sajuYearPillar(solarYear) {
    var index = ((solarYear - 4) % 60 + 60) % 60;
    return { index: index, stemIndex: index % 10, branchIndex: index % 12 };
  }
  function sajuMonthPillar(solarYear, termIndex) {
    var branchIndex = (termIndex + 1) % 12;
    var yearStemIndex = ((solarYear - 4) % 10 + 10) % 10;
    var firstStem = (2 + (yearStemIndex % 5) * 2) % 10;
    var stemIndex = (firstStem + (branchIndex - 2 + 12) % 12) % 10;
    return { stemIndex: stemIndex, branchIndex: branchIndex };
  }
  function sajuJDN(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var y2 = y + 4800 - a;
    var m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }
  function sajuDayIndex(y, m, d) {
    return ((sajuJDN(y, m, d) + 49) % 60 + 60) % 60;
  }
  function sajuNextDate(y, m, d) {
    var dt = new Date(Date.UTC(y, m - 1, d + 1));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }
  function sajuDayPillar(birthDate, birthTime) {
    var p = birthDate.split("-");
    var y = Number(p[0]), m = Number(p[1]), d = Number(p[2]);
    if (!sajuIsUnknownTime(birthTime)) {
      var hour = Number(birthTime.split(":")[0]);
      if (hour >= 23) { var nd = sajuNextDate(y, m, d); y = nd.y; m = nd.m; d = nd.d; }
    }
    var index = sajuDayIndex(y, m, d);
    return { index: index, stemIndex: index % 10, branchIndex: index % 12 };
  }
  function sajuHourPillar(birthTime, dayStemIndex) {
    if (sajuIsUnknownTime(birthTime)) return null;
    var hour = Number(birthTime.split(":")[0]);
    var branchIndex = Math.floor(((hour + 1) % 24) / 2);
    var firstStem = (dayStemIndex % 5) * 2;
    var stemIndex = (firstStem + branchIndex) % 10;
    return { stemIndex: stemIndex, branchIndex: branchIndex };
  }
  function sajuTenGod(dayStemIndex, otherStemIndex) {
    var de = Math.floor(dayStemIndex / 2);
    var oe = Math.floor(otherStemIndex / 2);
    var rel = ((oe - de) % 5 + 5) % 5;
    var same = (dayStemIndex % 2) === (otherStemIndex % 2);
    var tb = [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]];
    return { name: TEN_GODS[tb[rel][same ? 0 : 1]], rel: ["same", "output", "wealth", "officer", "resource"][rel] };
  }
  function sajuCountElements(pillars) {
    var counts = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
    var yinYang = { 양: 0, 음: 0 };
    var total = 0;
    for (var i = 0; i < pillars.length; i++) {
      var p = pillars[i];
      if (!p) continue;
      counts[ELEMENTS[Math.floor(p.stemIndex / 2)]] += 1;
      counts[BRANCH_ELEMENT[p.branchIndex]] += 1;
      yinYang[p.stemIndex % 2 === 0 ? "양" : "음"] += 1;
      yinYang[p.branchIndex % 2 === 0 ? "양" : "음"] += 1;
      total += 2;
    }
    var ratios = {};
    for (var e = 0; e < ELEMENTS.length; e++) ratios[ELEMENTS[e]] = total ? counts[ELEMENTS[e]] / total : 0;
    return { counts: counts, ratios: ratios, total: total, yinYang: yinYang };
  }
  function sajuStrengthBand(count, total) {
    if (count === 0) return "absent";
    var r = total ? count / total : 0;
    if (r >= 0.375) return "strong";
    if (r <= 0.15) return "weak";
    return "balanced";
  }
  function computeSaju(input) {
    var birthDate = input.birthDate, birthTime = input.birthTime;
    var unknown = sajuIsUnknownTime(birthTime);
    var solarYear = sajuSolarYear(birthDate, birthTime);
    var term = sajuTerm(birthDate, birthTime);
    var year = sajuYearPillar(solarYear);
    var month = sajuMonthPillar(solarYear, term.termIndex);
    var day = sajuDayPillar(birthDate, birthTime);
    var hour = sajuHourPillar(birthTime, day.stemIndex);
    var counted = sajuCountElements([year, month, day, hour]);
    var bands = {};
    for (var i = 0; i < ELEMENTS.length; i++) bands[ELEMENTS[i]] = sajuStrengthBand(counted.counts[ELEMENTS[i]], counted.total);
    return {
      input: { birthDate: birthDate, birthTime: unknown ? "unknown" : birthTime, gender: input.gender || "unspecified" },
      unknownTime: unknown,
      solarYear: solarYear,
      term: term,
      year: year, month: month, day: day, hour: hour,
      elements: { counts: counted.counts, ratios: counted.ratios, total: counted.total, yinYang: counted.yinYang, bands: bands },
      notices: unknown ? [L("result.unknownTimeNotice")] : []
    };
  }
  function kstToday() {
    try {
      var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date());
      var m = {};
      for (var i = 0; i < parts.length; i++) m[parts[i].type] = parts[i].value;
      if (m.year && m.month && m.day) return m.year + "-" + m.month + "-" + m.day;
    } catch (e) {}
    var t = new Date(Date.now() + 9 * 3600000);
    return t.getUTCFullYear() + "-" + pad2(t.getUTCMonth() + 1) + "-" + pad2(t.getUTCDate());
  }
  function todayAdviceInfo(todayDateStr, dayStemIndex) {
    var p = todayDateStr.split("-");
    var idx = sajuDayIndex(Number(p[0]), Number(p[1]), Number(p[2]));
    var todayStem = idx % 10, todayBranch = idx % 12;
    var stemTG = sajuTenGod(dayStemIndex, todayStem);
    var branchTG = sajuTenGod(dayStemIndex, STEMS.indexOf(BRANCH_MAIN_STEM[todayBranch]));
    return { todayPillarIndex: idx, todayStem: todayStem, todayBranch: todayBranch, todayStemTenGod: stemTG.name, todayBranchTenGod: branchTG.name, stemRelation: stemTG.rel, branchRelation: branchTG.rel };
  }
  function isTermDay(birthDate) {
    var k = birthDate.replace(/-/g, "");
    var gy = birthDate.slice(0, 4);
    var yrs = table.years[gy];
    if (yrs) {
      for (var i = 0; i < TERM_ORDER.length; i++) {
        if (String(yrs[TERM_ORDER[i]]).slice(0, 8) === k) return true;
      }
    }
    return false;
  }

  var state = { phase: "intro", result: null, birthDate: "", birthTime: "", unknown: false, gender: "unspecified", error: "" };

  /* ---------- intro ---------- */
  function genderChips() {
    var opts = [["male", "input.gender.male"], ["female", "input.gender.female"], ["unspecified", "input.gender.unspecified"]];
    return opts.map(function (o) {
      return '<button class="chip' + (state.gender === o[0] ? " active" : "") + '" type="button" data-sjgender="' + o[0] + '">' + esc(L(o[1])) + '</button>';
    }).join("");
  }
  function renderIntro() {
    state.phase = "intro";
    root.innerHTML = '<div class="q-stage sj-intro">' +
      '<div class="result-kicker">SAJU PALJA · NO.16</div>' +
      '<h2 class="df-title">' + esc(L("app.title")) + '</h2>' +
      '<p class="lead df-lead">' + esc(L("app.subtitle")) + '</p>' +
      '<div class="sj-form">' +
        '<div class="sj-field">' +
          '<label class="df-field-label" for="sjDate">' + esc(L("input.birthDate")) + '</label>' +
          '<input class="df-input" id="sjDate" type="date" min="1900-01-01" max="2030-12-31" value="' + esc(state.birthDate) + '" aria-label="' + esc(L("input.birthDate")) + '">' +
        '</div>' +
        '<div class="sj-field">' +
          '<label class="df-field-label" for="sjTime">' + esc(L("input.birthTime")) + '</label>' +
          '<div class="sj-time-row">' +
            '<input class="df-input" id="sjTime" type="time" value="' + esc(state.unknown ? "" : state.birthTime) + '" aria-label="' + esc(L("input.birthTime")) + '"' + (state.unknown ? " disabled" : "") + '>' +
            '<label class="sj-check"><input type="checkbox" id="sjUnknown"' + (state.unknown ? " checked" : "") + '><span>' + esc(L("input.birthTimeUnknown")) + '</span></label>' +
          '</div>' +
          '<p class="df-helper">' + esc(L("input.birthTimeHint")) + '</p>' +
        '</div>' +
        '<div class="sj-field">' +
          '<div class="df-field-label">' + esc(L("input.gender")) + '</div>' +
          '<div class="chip-row sj-gender-row">' + genderChips() + '</div>' +
        '</div>' +
      '</div>' +
      '<p class="df-err" id="sjErr" role="alert"></p>' +
      '<div class="result-actions sj-submit-row">' +
        '<button class="btn btn-primary" id="sjSubmit" type="button">' + esc(L("input.submit")) + ' →</button>' +
        '<button class="btn btn-ghost btn-sm" id="sjReset" type="button">' + esc(L("input.reset")) + '</button>' +
      '</div>' +
      '<p class="df-foot-note">' + esc(L("input.rangeNote")) + '</p>' +
      '<p class="df-foot-note">' + esc(L("input.privacyNote")) + '</p>' +
      '</div>';

    root.querySelectorAll("[data-sjgender]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.gender = b.getAttribute("data-sjgender");
        root.querySelectorAll("[data-sjgender]").forEach(function (x) { x.classList.toggle("active", x === b); });
      });
    });
    var chk = document.getElementById("sjUnknown");
    var timeEl = document.getElementById("sjTime");
    chk.addEventListener("change", function () {
      state.unknown = !!chk.checked;
      timeEl.disabled = state.unknown;
      if (state.unknown) state.birthTime = "";
      setErr("");
    });
    timeEl.addEventListener("input", function () { state.birthTime = timeEl.value || ""; setErr(""); });
    document.getElementById("sjDate").addEventListener("input", function () { state.birthDate = this.value || ""; setErr(""); });
    document.getElementById("sjSubmit").addEventListener("click", onSubmit);
    document.getElementById("sjReset").addEventListener("click", function () {
      state.birthDate = ""; state.birthTime = ""; state.unknown = false; state.gender = "unspecified";
      renderIntro();
    });
  }
  function setErr(msg) {
    state.error = msg || "";
    var el = document.getElementById("sjErr");
    if (el) el.textContent = state.error;
  }
  function onSubmit() {
    var dateEl = document.getElementById("sjDate");
    var v = dateEl ? String(dateEl.value || "").trim() : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) { setErr("생년월일을 입력해 주세요."); return; }
    var d = new Date(v + "T00:00:00Z");
    if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) { setErr("생년월일을 입력해 주세요."); return; }
    if (v < "1900-01-01" || v > "2030-12-31") { setErr("1900-01-01 ~ 2030-12-31 사이의 양력 날짜를 입력해 주세요."); return; }
    var timeVal = state.unknown ? "unknown" : (state.birthTime || "");
    if (!state.unknown && timeVal && !/^\d{2}:\d{2}$/.test(timeVal)) { setErr("출생 시간은 HH:mm 형식으로 입력해 주세요."); return; }
    state.birthDate = v;
    var input = { birthDate: v, birthTime: timeVal, gender: state.gender };
    var r = computeSaju(input);
    state.result = buildResult(input, r);
    renderResult();
  }

  /* ---------- result model ---------- */
  function pillarInfo(p) {
    if (!p) return null;
    var stemTG = sajuTenGod(state.result ? state.result.dayStemIndex : p.stemIndex, p.stemIndex);
    return p;
  }
  function buildResult(input, r) {
    var dayStemIndex = r.day.stemIndex;
    var dayStem = data.stems[dayStemIndex];
    var pillars = [r.year, r.month, r.day, r.hour];
    var labels = ["result.pillar.year", "result.pillar.month", "result.pillar.day", "result.pillar.hour"];
    var list = pillars.map(function (p, i) {
      if (!p) return { labelKey: labels[i], empty: true };
      var stemTG = sajuTenGod(dayStemIndex, p.stemIndex);
      var branchTG = sajuTenGod(dayStemIndex, STEMS.indexOf(BRANCH_MAIN_STEM[p.branchIndex]));
      return {
        labelKey: labels[i], empty: false,
        stemIndex: p.stemIndex, branchIndex: p.branchIndex,
        stemHanja: STEM_HANJA[p.stemIndex], branchHanja: BRANCH_HANJA[p.branchIndex],
        stemName: stemName(p.stemIndex), branchName: branchName(p.branchIndex),
        stemElement: elementName(ELEMENTS[Math.floor(p.stemIndex / 2)]),
        branchElement: elementName(BRANCH_ELEMENT[p.branchIndex]),
        stemYinYang: lex("yinYang", p.stemIndex % 2 === 0 ? "양" : "음"),
        stemTG: stemTG.name, branchTG: branchTG.name
      };
    });
    var cy = data.yearFortune.currentYear;
    var dmKey = STEMS[dayStemIndex];
    var dm = cy.byDayMaster[dmKey];
    var yStemTG = sajuTenGod(dayStemIndex, cy.stemIndex).name;
    var yBranchTG = sajuTenGod(dayStemIndex, STEMS.indexOf(BRANCH_MAIN_STEM[cy.branchIndex])).name;
    var yStemRel = sajuTenGod(dayStemIndex, cy.stemIndex).rel;
    var yBranchRel = sajuTenGod(dayStemIndex, STEMS.indexOf(BRANCH_MAIN_STEM[cy.branchIndex])).rel;
    var todayStr = kstToday();
    var ta = todayAdviceInfo(todayStr, dayStemIndex);
    return {
      input: input, r: r, list: list, dayStemIndex: dayStemIndex, dayStem: dayStem,
      todayStr: todayStr, todayAdvice: ta, isTermDay: isTermDay(input.birthDate),
      yearFortune: {
        title: cy.title, summary: cy.summary, keywords: cy.keywords, globalCaution: cy.globalCaution,
        line: dm ? dm.line : "", stemTG: yStemTG, branchTG: yBranchTG, stemRel: yStemRel, branchRel: yBranchRel,
        stemAdvice: data.yearFortune.byYearStemTenGod[yStemTG], branchAdvice: data.yearFortune.byYearBranchMainTenGod[yBranchTG],
        relAdvice: data.yearFortune.elementRelation[yStemRel]
      },
      dailyAdvice: {
        stem: data.dailyAdvice.byTenGod[ta.todayStemTenGod],
        rel: data.dailyAdvice.byElementRelation[ta.stemRelation]
      }
    };
  }

  function pillarCard(p) {
    if (p.empty) {
      return '<div class="sj-pillar is-empty"><span class="sj-pillar-label">' + esc(L(p.labelKey)) + '</span>' +
        '<span class="sj-hanja sj-hanja-empty">—</span><span class="sj-pillar-empty-text">' + esc(L("result.hourUnknown")) + '</span></div>';
    }
    return '<div class="sj-pillar' + (p.labelKey === "result.pillar.day" ? " is-day" : "") + '">' +
      '<span class="sj-pillar-label">' + esc(L(p.labelKey)) + '</span>' +
      '<span class="sj-hanja"><b>' + p.stemHanja + '</b><b>' + p.branchHanja + '</b></span>' +
      '<span class="sj-pillar-names">' + esc(p.stemName) + ' · ' + esc(p.branchName) + '</span>' +
      '<span class="sj-el-row"><i>' + esc(p.stemElement) + '</i><i>' + esc(p.branchElement) + '</i></span>' +
      '<span class="sj-tg-row"><em>' + esc(tenGodName(p.stemTG)) + '</em><em>' + esc(tenGodName(p.branchTG)) + '</em></span>' +
      '</div>';
  }

  function renderResult() {
    state.phase = "result";
    var B = state.result;
    var r = B.r;
    var dm = B.dayStem;
    var dmShort = (dm.i18n && dm.i18n[DLANG] && dm.i18n[DLANG].short) || dm.image;
    var inputLine = esc(B.input.birthDate) + " · " + esc(B.input.birthTime === "unknown" ? L("input.birthTimeUnknown") : B.input.birthTime) + " · " + esc(L("input.gender." + B.input.gender));

    var notice = "";
    if (r.unknownTime) {
      notice = '<div class="sj-notice"><b>' + esc(L("result.unknownTimeNotice")) + '</b><p>' + esc(L("result.unknownTimeNotice.detail")) + '</p>' +
        (B.isTermDay ? '<p>' + esc(L("result.unknownTimeBoundaryCaution")) + '</p>' : '') + '</div>';
    } else if (B.isTermDay) {
      notice = '<div class="sj-notice"><p>' + esc("절입 시각과 가까운 시각에 태어났다면 1분 차이로 월주가 달라질 수 있습니다.") + '</p></div>';
    }

    var pillarsHtml = '<div class="sj-pillar-grid">' + B.list.map(pillarCard).join("") + '</div>';

    var kw = (dm.keywords || []).map(function (k) { return '<span class="badge">' + esc(k) + '</span>'; }).join("");
    var strengths = (dm.strengths || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join("");
    var cautions = (dm.cautions || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join("");

    var elBars = ELEMENTS.map(function (el) {
      var count = r.elements.counts[el];
      var ratio = r.elements.ratios[el];
      var band = r.elements.bands[el];
      var item = data.elements.items[el];
      var pct = Math.round(ratio * 100);
      return '<div class="sj-el-row-item">' +
        '<div class="sj-el-head"><span class="sj-el-name">' + esc(elementName(el)) + '</span>' +
        '<span class="sj-el-count"><b>' + count + '</b><i>' + esc(L("result.elementCount")) + '</i></span>' +
        '<span class="sj-el-ratio"><b>' + pct + '</b><i>%</i></span>' +
        '<span class="sj-el-band band-' + band + '">' + esc(L("result.strength." + band)) + '</span></div>' +
        '<div class="df-bar"><i style="width:' + Math.max(4, pct) + '%"></i></div>' +
        '<p class="sj-el-desc">' + esc(item[band]) + '</p>' +
        '</div>';
    }).join("");
    var yinYangHtml = '<div class="sj-yy"><span class="sj-yy-item">' + esc(lex("yinYang", "양")) + ' <b>' + r.elements.yinYang["양"] + '</b></span>' +
      '<span class="sj-yy-item">' + esc(lex("yinYang", "음")) + ' <b>' + r.elements.yinYang["음"] + '</b></span>' +
      '<span class="sj-yy-total">' + esc(L("result.elementsTitle")) + ' · ' + r.elements.total + '</span></div>';

    var yf = B.yearFortune;
    var yfKeywords = (yf.keywords || []).map(function (k) { return '<span class="badge">' + esc(k) + '</span>'; }).join("");
    var yfHtml = '<div class="sj-section">' +
      '<h3 class="sj-section-title">' + esc(L("result.yearFortuneTitle")) + '</h3>' +
      '<h4 class="sj-yf-title">' + esc(yf.title) + '</h4>' +
      '<p>' + esc(yf.summary) + '</p>' +
      '<div class="quiz-badges sj-kw">' + yfKeywords + '</div>' +
      '<div class="sj-dm-line">' + esc(yf.line) + '</div>' +
      '<div class="result-columns sj-yf-cols">' +
        '<div class="result-col"><h4>' + esc(tenGodName(yf.stemTG)) + '</h4>' +
          '<p><b>' + esc(yf.stemAdvice.tone) + '</b></p>' +
          '<p>' + esc(yf.stemAdvice.focus) + '</p>' +
          '<p>' + esc(yf.stemAdvice.caution) + '</p></div>' +
        '<div class="result-col"><h4>' + esc(tenGodName(yf.branchTG)) + '</h4>' +
          '<p><b>' + esc(yf.branchAdvice.tone) + '</b></p>' +
          '<p>' + esc(yf.branchAdvice.focus) + '</p>' +
          '<p>' + esc(yf.branchAdvice.caution) + '</p></div>' +
      '</div>' +
      '<div class="result-col sj-rel-col"><h4>' + esc(yf.relAdvice.label) + '</h4><p>' + esc(yf.relAdvice.yearTone) + '</p><p class="sj-tip">' + esc(yf.relAdvice.tip) + '</p></div>' +
      '<p class="sj-caution">' + esc(yf.globalCaution) + '</p>' +
      '</div>';

    var ta = B.todayAdvice;
    var da = B.dailyAdvice;
    var doList = (da.stem.do || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("");
    var todayPillarHanja = STEM_HANJA[ta.todayStem] + BRANCH_HANJA[ta.todayBranch];
    var todayHtml = '<div class="sj-section">' +
      '<h3 class="sj-section-title">' + esc(L("result.dailyAdviceTitle")) + '</h3>' +
      '<div class="sj-today-head">' +
        '<span class="sj-today-pillar"><small>' + esc(L("result.dailyPillar")) + '</small><b>' + todayPillarHanja + '</b></span>' +
        '<span class="sj-today-tg"><small>' + esc(L("result.todayTenGod")) + '</small><em>' + esc(tenGodName(ta.todayStemTenGod)) + '</em><em>' + esc(tenGodName(ta.todayBranchTenGod)) + '</em></span>' +
      '</div>' +
      '<h4 class="sj-yf-title">' + esc(da.stem.title) + '</h4>' +
      '<p>' + esc(da.stem.tone) + '</p>' +
      '<div class="result-columns">' +
        '<div class="result-col"><h4><span aria-hidden="true">✦</span> <span>' + esc(da.stem.title) + '</span></h4><ul>' + doList + '</ul></div>' +
        '<div class="result-col caution"><h4>' + esc(L("result.section.cautions")) + '</h4><p>' + esc(da.stem.avoid) + '</p></div>' +
      '</div>' +
      '<div class="result-col sj-rel-col"><h4>' + esc(da.rel.label) + '</h4><p>' + esc(da.rel.tone) + '</p><p class="sj-tip">' + esc(da.stem.tip) + '</p><p class="sj-tip">' + esc(da.rel.tip) + '</p></div>' +
      '</div>';

    var dmHanja = STEM_HANJA[B.dayStemIndex];
    root.innerHTML = '<div class="result-card sj-result">' +
      '<div class="result-kicker">' + esc(data.resultKicker || "SAJU PALJA") + ' · NO.16</div>' +
      '<h2 class="result-type"><span>' + esc(L("result.kicker")) + '</span> · ' + esc(L("app.title")) + '</h2>' +
      '<p class="result-tagline">' + esc(L("app.subtitle")) + '</p>' +
      '<p class="sj-input-line">' + inputLine + '</p>' +
      '<div class="sj-section">' +
        '<h3 class="sj-section-title">' + esc(L("result.pillars")) + '</h3>' +
        pillarsHtml +
        notice +
        '<div class="sj-dm-banner"><span class="sj-dm-hanja">' + dmHanja + '</span>' +
          '<div><small>' + esc(L("result.dayMaster")) + '</small><b>' + esc(stemName(B.dayStemIndex)) + ' · ' + esc(elementName(ELEMENTS[Math.floor(B.dayStemIndex / 2)])) + '</b>' +
          '<p>' + esc(dmShort) + '</p></div></div>' +
      '</div>' +
      '<div class="sj-section">' +
        '<h3 class="sj-section-title">' + esc(L("result.section.personality")) + '</h3>' +
        '<p class="sj-image">' + esc(dm.image) + '</p>' +
        '<div class="quiz-badges sj-kw">' + kw + '</div>' +
        '<p>' + esc(dm.personality) + '</p>' +
        '<div class="result-columns">' +
          '<div class="result-col"><h4>' + esc(L("result.section.strengths")) + '</h4><ul>' + strengths + '</ul></div>' +
          '<div class="result-col caution"><h4>' + esc(L("result.section.cautions")) + '</h4><ul>' + cautions + '</ul></div>' +
        '</div>' +
        '<div class="result-columns sj-three">' +
          '<div class="result-col"><h4>' + esc(L("result.section.wealth")) + '</h4><p>' + esc(dm.wealth) + '</p></div>' +
          '<div class="result-col"><h4>' + esc(L("result.section.career")) + '</h4><p>' + esc(dm.career) + '</p></div>' +
          '<div class="result-col"><h4>' + esc(L("result.section.love")) + '</h4><p>' + esc(dm.love) + '</p></div>' +
        '</div>' +
      '</div>' +
      '<div class="sj-section">' +
        '<h3 class="sj-section-title">' + esc(L("result.elementsTitle")) + '</h3>' +
        yinYangHtml +
        '<div class="sj-el-list">' + elBars + '</div>' +
      '</div>' +
      yfHtml + todayHtml +
      '<div class="result-actions">' +
        '<button class="btn btn-primary btn-sm" id="sjShare" type="button">' + esc(L("result.share")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="sjCopy" type="button">' + esc(L("result.copy")) + '</button>' +
        '<button class="btn btn-ghost btn-sm" id="sjAgain" type="button">' + esc(L("result.again")) + '</button>' +
      '</div>' +
      '<div class="sj-disclaimer"><b>' + esc(L("result.disclaimerTitle")) + '</b><p>' + esc(data.disclaimer) + '</p><p>' + esc(data.editorial.disclaimerDetail) + '</p></div>' +
      '<p class="df-foot-note">' + esc(L("result.footer")) + '</p>' +
      '</div>';

    var pList = B.list;
    var hanjaLine = (pList[0].stemHanja + pList[0].branchHanja) + " " + (pList[1].stemHanja + pList[1].branchHanja) + " " + (pList[2].stemHanja + pList[2].branchHanja) + (pList[3].empty ? "" : " " + pList[3].stemHanja + pList[3].branchHanja);
    var shareTitle = L("app.title") + " — " + data.resultKicker;
    var shareText = L("result.pillars") + " " + hanjaLine + " · " + L("result.dayMaster") + " " + dmHanja + " (" + dmShort + ")";
    var url = location.origin + location.pathname;
    document.getElementById("sjShare").addEventListener("click", function () { window.QAShare(shareTitle, shareText, url); });
    document.getElementById("sjCopy").addEventListener("click", function () { window.QACopy(shareTitle + "\n" + shareText + "\n" + url, L("result.copied")); });
    document.getElementById("sjAgain").addEventListener("click", function () { state.result = null; renderIntro(); });

    /* 공개 보드에는 원국 8글자를 노출하지 않고 일간 + 대표 오행 요약만 전달한다(생년월일시 역추론 방지). */
    var dayEl = ELEMENTS[Math.floor(B.dayStemIndex / 2)];
    var elName = elementName(dayEl);
    var elSummary = elName;
    if (lang === "en") elSummary = elName + " energy";
    else if (lang === "ja") elSummary = elName + "の気";
    else if (lang === "zh-CN") elSummary = elName + "气";
    else if (lang === "es") elSummary = "energía de " + elName;
    else if (lang === "fr") elSummary = "énergie " + elName;
    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "saju", 1, dmHanja + " · " + elSummary);
  }

  renderIntro();
})();
