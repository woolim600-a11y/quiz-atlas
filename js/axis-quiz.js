/* 팔레트 : PLAYGROUND — binary-axis majority quiz engine (12 questions · 2 options · 3 axes · 8 result types)
*/
(function () {
  "use strict";
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  };

  function axisRadarSVG(axes, percents, highlight) {
    // 3-axis radar, values 0~100 (share of the dominant pole)
    var size = 300, cx = 150, cy = 148, R = 96, n = axes.length;
    function pt(i, r) { var a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    var rings = [0.33, 0.66, 1].map(function (f) {
      var p = []; for (var i = 0; i < n; i++) p.push(pt(i, R * f).map(function (v) { return v.toFixed(1); }).join(","));
      return '<polygon points="' + p.join(" ") + '" fill="none" stroke="rgba(21,34,56,.12)" stroke-width="1"/>';
    }).join("");
    var ax = "", lab = "", vp = [], dots = "";
    for (var i = 0; i < n; i++) {
      var e = pt(i, R);
      ax += '<line x1="' + cx + '" y1="' + cy + '" x2="' + e[0].toFixed(1) + '" y2="' + e[1].toFixed(1) + '" stroke="rgba(21,34,56,.14)"/>';
      var r = Math.max(0.15, percents[i] / 100) * R;
      var p = pt(i, r);
      vp.push(p.map(function (v) { return v.toFixed(1); }).join(","));
      dots += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="4.4" fill="#a9854f" stroke="#faf7f1" stroke-width="1.6"/>';
      var l = pt(i, R + 30);
      var anchor = Math.abs(l[0] - cx) < 8 ? "middle" : (l[0] > cx ? "start" : "end");
      lab += '<text x="' + l[0].toFixed(1) + '" y="' + (l[1] + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12" font-weight="600" fill="#2c3a52" font-family="Pretendard,\'Noto Sans KR\',sans-serif">' + esc(axes[i].label) + '</text>';
      lab += '<text x="' + l[0].toFixed(1) + '" y="' + (l[1] + 19).toFixed(1) + '" text-anchor="' + anchor + '" font-size="10.5" fill="#a9854f" font-family="Pretendard,\'Noto Sans KR\',sans-serif">' + percents[i] + '%</text>';
    }
    return '<svg viewBox="-46 -24 392 344" role="img" aria-label="세 축 성향 지표 레이더 차트" style="width:100%;max-width:360px;height:auto;display:block;margin:0 auto">' +
      rings + ax +
      '<polygon points="' + vp.join(" ") + '" fill="rgba(65,89,122,.20)" stroke="#41597a" stroke-width="2" stroke-linejoin="round"/>' + dots + lab + '</svg>';
  }

  window.AxisQuizEngine = {
    mount: function (root, brief, testId) {
      var data = null;
      for (var i = 0; i < brief.tests.length; i++) if (brief.tests[i].id === testId) data = brief.tests[i];
      if (!data) { root.textContent = "테스트 데이터를 불러오지 못했습니다."; return; }
      var axes = data.scoring.axes, qs = data.questions;
      var state = { idx: 0, answers: [], phase: "intro" };

      function pct() { return state.phase === "result" ? 100 : Math.round((state.idx / qs.length) * 100); }
      function shell(inner) {
        return '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct() + '" aria-label="진행률"><i style="width:' + pct() + '%"></i></div>' +
          '<div class="quiz-step"><span>' + (state.phase === "result" ? "결과" : "문항 " + Math.min(state.idx + 1, qs.length) + " / " + qs.length) + '</span><span>완료율 ' + pct() + '%</span></div>' + inner;
      }

      function renderIntro() {
        state.phase = "intro";
        root.innerHTML = '<div class="q-stage" style="text-align:center;padding:22px 6px 8px">' +
          '<div class="result-kicker">' + esc(brief.brand.tagline) + '</div>' +
          '<h2 style="margin:12px 0 12px">' + esc(data.intro_title) + '</h2>' +
          '<p class="lead" style="max-width:520px;margin:0 auto 24px">' + esc(data.intro_copy) + '</p>' +
          '<div class="quiz-badges" style="justify-content:center;margin-bottom:24px">' +
            axes.map(function (a) { return '<span class="badge">' + esc(a.label) + ' · ' + esc(a.poles[0].label) + '↔' + esc(a.poles[1].label) + '</span>'; }).join("") +
          '</div>' +
          '<button class="btn btn-primary" id="aqStart">테스트 시작하기 →</button>' +
          '<p style="font-size:12.5px;color:var(--muted);margin-top:18px">' + qs.length + '문항 · 약 ' + esc(data.estimated_minutes) + '분 · ' + data.results.length + '개 유형 · 응답은 서버로 전송되지 않습니다</p></div>';
        document.getElementById("aqStart").addEventListener("click", function () { state.idx = 0; state.answers = []; renderQ(); });
      }

      function renderQ() {
        state.phase = "q";
        var q = qs[state.idx], keys = ["A", "B"];
        var axLabel = "";
        for (var i = 0; i < axes.length; i++) if (axes[i].id === q.axis) axLabel = axes[i].label;
        var opts = q.options.map(function (o, i) {
          var sel = state.answers[state.idx] === i ? " selected" : "";
          return '<button class="q-option' + sel + '" data-i="' + i + '"><span class="opt-key">' + keys[i] + '</span><span>' + esc(o.text) + '</span></button>';
        }).join("");
        root.innerHTML = shell('<div class="q-stage"><div class="q-num">Q' + (state.idx + 1) + ' · ' + esc(axLabel) + '</div><div class="q-text">' + esc(q.prompt) + '</div><div class="q-options">' + opts + '</div>' +
          '<div class="q-nav"><button class="link-btn" id="aqBack"' + (state.idx === 0 ? ' disabled style="opacity:.35"' : '') + '>← 이전 질문</button><span>' + (state.idx === qs.length - 1 ? "마지막 문항입니다" : "더 가까운 쪽을 골라 주세요") + '</span></div></div>');
        root.querySelectorAll(".q-option").forEach(function (b) {
          b.addEventListener("click", function () {
            state.answers[state.idx] = parseInt(b.getAttribute("data-i"), 10);
            if (state.idx < qs.length - 1) { state.idx++; setTimeout(renderQ, 120); }
            else renderResult();
          });
        });
        var back = document.getElementById("aqBack");
        if (back && state.idx > 0) back.addEventListener("click", function () { state.idx--; renderQ(); });
      }

      function renderResult() {
        state.phase = "result";
        // axis majority with tie-break = last question of that axis
        var counts = {}, lastChoice = {};
        axes.forEach(function (a) { counts[a.id] = {}; a.poles.forEach(function (p) { counts[a.id][p.letter] = 0; }); lastChoice[a.id] = null; });
        qs.forEach(function (q, qi) {
          var chosen = q.options[state.answers[qi] || 0].value;
          if (counts[q.axis] && counts[q.axis][chosen] != null) { counts[q.axis][chosen]++; lastChoice[q.axis] = chosen; }
        });
        var code = "", axisInfo = [];
        axes.forEach(function (a) {
          var p1 = a.poles[0].letter, p2 = a.poles[1].letter;
          var win = counts[a.id][p1] > counts[a.id][p2] ? p1 : (counts[a.id][p2] > counts[a.id][p1] ? p2 : lastChoice[a.id]);
          code += win;
          var total = counts[a.id][p1] + counts[a.id][p2];
          var pctWin = Math.round((counts[a.id][win] / total) * 100);
          var winPole = win === p1 ? a.poles[0] : a.poles[1];
          var otherPole = win === p1 ? a.poles[1] : a.poles[0];
          axisInfo.push({ axis: a, win: winPole, other: otherPole, pctWin: pctWin, otherPct: 100 - pctWin });
        });
        var res = data.results.filter(function (r) { return r.code === code; })[0] || data.results[0];
        var isFocus = data.id === "focus_archetype";
        var isResilience = data.id === "stress_resilience";
        var isConsumption = data.id === "consumption_archetype";
        var radar = axisRadarSVG(axes, axisInfo.map(function (x) { return x.pctWin; }));
        var bars = axisInfo.map(function (x) {
          return '<div class="rs-row win"><span>' + esc(x.axis.label) + '</span><i style="--w:' + x.pctWin + '%"></i><b>' + x.pctWin + '%</b></div>' +
            '<div style="font-size:12.5px;color:var(--muted);margin:-2px 0 10px;display:flex;justify-content:space-between;gap:8px"><span><b style="color:var(--gold)">' + esc(x.win.label) + '</b> ' + esc(x.win.description) + '</span><span style="text-align:right">' + esc(x.other.label) + ' ' + x.otherPct + '%</span></div>';
        }).join("");
        var body = (res.description || "").split(/\n+/).filter(Boolean).map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
        if (isConsumption && res.summary) body = '<p style="font-family:var(--serif);font-size:17.5px;color:var(--ink)">' + esc(res.summary) + '</p>' + body;
        var list = function (arr) { return (arr || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join(""); };
        var own = isFocus || isResilience || isConsumption;
        var cautions = own ? res.blind_spots : res.bias_alerts;
        var routines = own ? res.practical_routines : res.decision_checklist;
        var fit = own ? res.compatible_env : res.compatible_strategy;
        var cLabel = isConsumption ? "⚠ 주의할 점" : (own ? "⚠ 주의할 점 · 블라인드 스팟" : "⚠ 주의할 점 · 편향 알림");
        var rLabel = isConsumption ? "↻ 실전 루틴" : (own ? "↻ 실전 루틴" : "☑ 결정 체크리스트");
        var fitLabel = own ? "잘 맞는 환경" : "잘 맞는 전략";
        var lbId = isResilience ? "resilience" : (isFocus ? "archetype" : (isConsumption ? "consumption_archetype" : "decision"));
        var matchBoxes = "";
        if (isConsumption && res.bestMatch && res.contrastMatch) {
          matchBoxes = '<div class="result-columns" style="margin-top:18px">' +
            '<div class="result-col" style="background:#f4f0e4;border-color:rgba(169,133,79,.25)"><h4>✦ 잘 맞는 유형</h4><p style="margin:0 0 6px"><b>' + esc(res.bestMatch.name) + ' <span style="color:var(--gold)">' + esc(res.bestMatch.code) + '</span></b></p><p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink-2)">' + esc(res.bestMatch.reason) + '</p></div>' +
            '<div class="result-col caution"><h4>⚠ 결이 다른 유형</h4><p style="margin:0 0 6px"><b>' + esc(res.contrastMatch.name) + ' <span style="color:var(--gold)">' + esc(res.contrastMatch.code) + '</span></b></p><p style="margin:0;font-size:14px;line-height:1.8;color:var(--ink-2)">' + esc(res.contrastMatch.reason) + '</p></div>' +
            '</div>';
        }
        var summary = isConsumption && res.shareCard
          ? "[" + data.title + "] " + res.code + " · " + res.name + " — " + res.shareCard.keyPhrase + " | " + axisInfo.map(function (x) { return x.axis.label + " " + x.win.label + " " + x.pctWin + "%"; }).join(", ")
          : "[" + data.title + "] " + res.code + " · " + res.name + " — " + res.subtitle + " | " + axisInfo.map(function (x) { return x.axis.label + " " + x.win.label + " " + x.pctWin + "%"; }).join(", ");
        var url = location.origin + location.pathname;

        root.innerHTML = shell('<div class="result-card">' +
          '<div class="result-head"><div><div class="result-kicker"><span>' + esc(data.title) + '</span> · ' + esc(res.code) + '</div><h2 class="result-type">' + esc(res.name) + ' <span>' + esc(res.code) + '</span></h2><p class="result-tagline">' + esc(res.subtitle) + '</p></div></div>' +
          '<div class="quiz-badges">' + axisInfo.map(function (x) { return '<span class="badge gold">' + esc(x.win.label) + ' ' + x.pctWin + '%</span>'; }).join("") + '</div>' +
          '<div style="background:var(--paper-2);border:1px solid var(--line);border-radius:18px;padding:16px 18px 12px;margin:24px 0 8px">' +
            '<div style="font-size:12px;letter-spacing:.16em;color:var(--gold);font-weight:600;margin-bottom:6px">3-AXIS PROFILE</div>' + radar + '</div>' +
          '<div class="result-scores">' + bars + '</div>' +
          '<div class="result-body" style="margin-top:20px">' + body + '</div>' +
          '<div class="result-columns">' +
            '<div class="result-col"><h4>✦ 핵심 강점</h4><ul>' + list(res.strengths) + '</ul></div>' +
            '<div class="result-col caution"><h4>' + cLabel + '</h4><ul>' + list(cautions) + '</ul></div>' +
          '</div>' +
          '<div class="result-col" style="background:#f4f0e4;border-color:rgba(169,133,79,.25)"><h4>' + rLabel + '</h4><ul>' + list(routines) + '</ul></div>' +
          '<div class="result-col" style="margin-top:18px;background:linear-gradient(150deg,var(--navy),#1b2c47);color:#dbe4ec;border:none"><h4 style="color:#f1e9d7;font-family:var(--serif)">' + fitLabel + '</h4><p style="margin:0;color:#b9c7d8;font-size:14.5px;line-height:1.85">' + esc(fit) + '</p></div>' +
          matchBoxes +
          '<div class="result-actions"><button class="btn btn-primary btn-sm" id="aqCopy">결과 요약 복사</button><button class="btn btn-ghost btn-sm" id="aqShare">결과 공유하기</button><button class="btn btn-ghost btn-sm" id="aqRetry">다시 테스트하기</button></div>' +
          '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">' + esc(data.disclaimer) + '</p>' +
          '</div>');

        document.getElementById("aqCopy").addEventListener("click", function () { window.QACopy(summary, "결과 요약이 복사되었습니다"); });
        document.getElementById("aqShare").addEventListener("click", function () { window.QAShare(data.title + " | " + brief.brand.name, summary, url); });
        document.getElementById("aqRetry").addEventListener("click", function () { renderIntro(); root.scrollIntoView({ behavior: "smooth", block: "start" }); });
        try { localStorage.setItem("qa_last_" + data.id, JSON.stringify({ code: res.code, at: Date.now() })); } catch (e) {}
        if (window.PGLeaderboard) window.PGLeaderboard.attach(root, lbId, 1, res.code + " · " + res.name);
      }
      renderIntro();
    }
  };
})();
