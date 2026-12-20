/* 팔레트 : PLAYGROUND — personality quiz engine (supports 3~6 types, radar chart, result card) */
(function () {
  "use strict";
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  };

  function radarSVG(labels, values, opts) {
    opts = opts || {};
    var size = 300, cx = 150, cy = 150, R = 104, n = labels.length;
    function pt(i, r) {
      var ang = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    }
    var rings = [0.25, 0.5, 0.75, 1].map(function (f) {
      var p = [];
      for (var i = 0; i < n; i++) p.push(pt(i, R * f).map(function (v) { return v.toFixed(1); }).join(","));
      return '<polygon points="' + p.join(" ") + '" fill="none" stroke="rgba(21,34,56,.12)" stroke-width="1"/>';
    }).join("");
    var axes = "";
    for (var i = 0; i < n; i++) {
      var q = pt(i, R);
      axes += '<line x1="' + cx + '" y1="' + cy + '" x2="' + q[0].toFixed(1) + '" y2="' + q[1].toFixed(1) + '" stroke="rgba(21,34,56,.14)" stroke-width="1"/>';
    }
    var vp = [], dots = "", lab = "";
    var maxV = opts.max || Math.max.apply(null, values) || 1;
    for (var j = 0; j < n; j++) {
      var r = Math.max(0.12, values[j] / maxV) * R;
      var pj = pt(j, r);
      vp.push(pj.map(function (v) { return v.toFixed(1); }).join(","));
      dots += '<circle cx="' + pj[0].toFixed(1) + '" cy="' + pj[1].toFixed(1) + '" r="4.2" fill="' + (j === opts.highlight ? "#a9854f" : "#41597a") + '" stroke="#faf7f1" stroke-width="1.6"/>';
      var lp = pt(j, R + 26);
      var anchor = Math.abs(lp[0] - cx) < 6 ? "middle" : (lp[0] > cx ? "start" : "end");
      lab += '<text x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 4).toFixed(1) + '" text-anchor="' + anchor + '" font-size="12" font-family="Pretendard,\'Noto Sans KR\',sans-serif" font-weight="' + (j === opts.highlight ? "700" : "500") + '" fill="' + (j === opts.highlight ? "#a9854f" : "#66748a") + '">' + esc(labels[j]) + "</text>";
    }
    return '<svg viewBox="-30 -20 360 340" role="img" aria-label="유형별 성향 지표 레이더 차트" style="width:100%;max-width:340px;height:auto;margin:0 auto;display:block">' +
      '<g>' + rings + axes + '</g>' +
      '<polygon points="' + vp.join(" ") + '" fill="rgba(65,89,122,.20)" stroke="#41597a" stroke-width="2" stroke-linejoin="round"/>' +
      dots + lab +
      '</svg>';
  }

  window.QuizAtlasEngine = {
    mount: function (root, data) {
      var order = Object.keys(data.types);
      var state = { idx: 0, answers: [], phase: "intro" };
      var typeLabels = order.map(function (k) { return data.types[k].name; });

      function progress() {
        var pct = state.phase === "result" ? 100 : Math.round((state.idx / data.questions.length) * 100);
        return pct;
      }
      function shell(inner) {
        root.innerHTML = '<div class="quiz-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + progress() + '" aria-label="진행률"><i style="width:' + progress() + '%"></i></div>' +
          '<div class="quiz-step"><span>' + (state.phase === "result" ? "결과" : "문항 " + Math.min(state.idx + 1, data.questions.length) + " / " + data.questions.length) + '</span><span>' + (state.phase === "result" ? "100%" : progress() + "%") + '</span></div>' + inner;
      }

      function renderIntro() {
        state.phase = "intro";
        root.innerHTML = '<div class="q-stage" style="text-align:center;padding:22px 6px 8px">' +
          '<div class="result-kicker">READY TO BEGIN</div>' +
          '<h2 style="margin:12px 0 14px">' + esc(data.title) + '</h2>' +
          '<p class="lead" style="max-width:480px;margin:0 auto 26px">' + data.questions.length + '개의 질문에 직관적으로 답해 주세요. 선택에 옳고 그름은 없으며, 결과는 성향을 이해하는 참고 지표로 활용됩니다.</p>' +
          '<button class="btn btn-primary" id="qaStart">테스트 시작하기 →</button>' +
          '<p style="font-size:13px;color:var(--muted);margin-top:18px">소요 시간 ' + esc(data.time) + ' · 저장 없이 브라우저에서 즉시 분석</p></div>';
        document.getElementById("qaStart").addEventListener("click", function () {
          state.idx = 0; state.answers = []; renderQ();
        });
      }

      function renderQ() {
        state.phase = "q";
        var q = data.questions[state.idx];
        var keys = ["A", "B", "C", "D", "E"];
        var opts = q.options.map(function (o, i) {
          var sel = state.answers[state.idx] === i ? " selected" : "";
          return '<button class="q-option' + sel + '" data-i="' + i + '"><span class="opt-key">' + keys[i] + '</span><span>' + esc(o.text) + '</span></button>';
        }).join("");
        root.innerHTML = shell('<div class="q-stage"><div class="q-num">Q' + (state.idx + 1) + '</div><div class="q-text">' + esc(q.q) + '</div><div class="q-options">' + opts + '</div>' +
          '<div class="q-nav"><button class="link-btn" id="qaBack"' + (state.idx === 0 ? ' disabled style="opacity:.35"' : '') + '>← 이전 질문</button><span>' + (state.idx === data.questions.length - 1 ? "마지막 문항입니다" : "답하면 다음 문항으로 넘어갑니다") + '</span></div></div>');
        root.querySelectorAll(".q-option").forEach(function (b) {
          b.addEventListener("click", function () {
            state.answers[state.idx] = parseInt(b.getAttribute("data-i"), 10);
            if (state.idx < data.questions.length - 1) {
              state.idx++;
              setTimeout(renderQ, 120);
            } else {
              renderResult();
            }
          });
        });
        var back = document.getElementById("qaBack");
        if (back && state.idx > 0) back.addEventListener("click", function () { state.idx--; renderQ(); });
      }

      function renderResult() {
        state.phase = "result";
        var counts = {}; order.forEach(function (k) { counts[k] = 0; });
        state.answers.forEach(function (a, i) {
          var opt = data.questions[i].options[a];
          if (opt && counts[opt.type] != null) counts[opt.type]++;
        });
        var max = 0, win = order[0];
        order.forEach(function (k) { if (counts[k] > max) { max = counts[k]; win = k; } });
        var t = data.types[win];
        var total = data.questions.length;
        var pctWin = Math.round((counts[win] / total) * 100);
        var second = order.filter(function (k) { return k !== win; }).sort(function (a, b) { return counts[b] - counts[a]; })[0];
        var bars = order.map(function (k) {
          var w = Math.round((counts[k] / total) * 100);
          return '<div class="rs-row' + (k === win ? " win" : "") + '"><span>' + esc(data.types[k].name) + '</span><i style="--w:' + w + '%"></i><b>' + w + '%</b></div>';
        }).join("");
        var body = t.body.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
        var str = (t.strengths || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
        var cau = (t.cautions || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
        var rou = (t.routine || []).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
        var trySecond = data.types[second];
        var summary = "[" + data.title + "] 나의 유형: " + t.name + " (" + t.en + ") — " + t.tagline + " · " + typeLabels.map(function (n, i) { return n + " " + Math.round(counts[order[i]] / total * 100) + "%"; }).join(", ");
        var url = location.origin + location.pathname;

        root.innerHTML = shell('<div class="result-card">' +
          '<div class="result-head"><div><div class="result-kicker">YOUR ARCHETYPE</div><h2 class="result-type">나의 유형은 <span>' + esc(t.name) + '</span></h2><p class="result-tagline">' + esc(t.tagline) + '</p></div></div>' +
          '<div class="quiz-badges">' + (t.keywords || []).map(function (k) { return '<span class="badge gold">#' + esc(k) + '</span>'; }).join("") + '<span class="badge">' + esc(t.en) + '</span></div>' +
          '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:22px;align-items:center;margin:26px 0 8px" class="result-chart-grid">' +
            '<div style="background:var(--paper-2);border:1px solid var(--line);border-radius:18px;padding:12px">' + radarSVG(typeLabels, order.map(function (k) { return counts[k]; }), { highlight: order.indexOf(win), max: total }) + '</div>' +
            '<div class="result-scores" style="margin:0">' + bars + '<p style="font-size:12.5px;color:var(--muted);margin:14px 0 0;line-height:1.6">가장 높은 유형은 <b>' + esc(t.name) + '</b>(' + pctWin + '%), 그 뒤를 <b>' + esc(trySecond.name) + '</b>(' + Math.round(counts[second] / total * 100) + '%)가 잇습니다. 두 유형의 특성이 함께 나타날 수 있습니다.</p></div>' +
          '</div>' +
          '<div class="result-body" style="margin-top:26px">' + body + '</div>' +
          '<div class="result-columns">' +
            '<div class="result-col"><h4>✦ 핵심 강점</h4><ul>' + str + '</ul></div>' +
            '<div class="result-col caution"><h4>⚠ 주의할 점</h4><ul>' + cau + '</ul></div>' +
          '</div>' +
          '<div class="result-col" style="background:#f4f0e4;border-color:rgba(169,133,79,.25)"><h4>↻ 추천 루틴</h4><ul>' + rou + '</ul></div>' +
          '<div class="result-col" style="margin-top:18px;background:linear-gradient(150deg,var(--navy),#1b2c47);color:#dbe4ec;border:none"><h4 style="color:#f1e9d7;font-family:var(--serif)">궁합 · ' + esc(t.match || "") + '</h4><p style="margin:0;color:#b9c7d8;font-size:14.5px;line-height:1.8">' + esc((t.match || "").split("—").pop().trim()) + '</p></div>' +
          '<div class="result-actions">' +
            '<button class="btn btn-primary btn-sm" id="qaCopy">결과 요약 복사</button>' +
            '<button class="btn btn-ghost btn-sm" id="qaShare">결과 공유하기</button>' +
            '<button class="btn btn-ghost btn-sm" id="qaRetry">다시 테스트하기</button>' +
          '</div>' +
          '<p style="font-size:12.5px;color:var(--muted);margin-top:18px">※ 본 결과는 자기 이해를 돕기 위한 참고용 콘텐츠이며, 임상적 진단이나 투자 자문이 아닙니다.</p>' +
          '</div>');

        var grid = root.querySelector(".result-chart-grid");
        if (grid && window.innerWidth < 640) grid.style.gridTemplateColumns = "1fr";
        document.getElementById("qaCopy").addEventListener("click", function () { window.QACopy(summary, "결과 요약이 복사되었습니다"); });
        document.getElementById("qaShare").addEventListener("click", function () { window.QAShare(data.title + " | 팔레트 : PLAYGROUND", summary, url); });
        document.getElementById("qaRetry").addEventListener("click", function () { renderIntro(); root.scrollIntoView({ behavior: "smooth", block: "start" }); });
        try { localStorage.setItem("qa_last_" + data.id, JSON.stringify({ type: win, at: Date.now() })); } catch (e) {}
      }

      renderIntro();
    }
  };
})();
