/* 팔레트 : PLAYGROUND — Color Sensitivity Test: find the tile with a slightly different shade */
(function () {
  "use strict";
  var root = document.getElementById("ctApp");
  if (!root) return;
  var MAX_LEVEL = 50;
  var level = 1, lives = 3, score = 0, best = 0, playing = false, lock = false;
  try { best = parseInt(localStorage.getItem("qa_color_best") || "0", 10) || 0; } catch (e) {}

  function gridSize(lv) {
    // 2x2 → 10x10 over 50 levels
    var sizes = [2,2,2,3,3,3,4,4,4,4,5,5,5,5,5,6,6,6,6,6,6,7,7,7,7,7,7,7,8,8,8,8,8,8,8,8,9,9,9,9,9,9,9,9,9,9,10,10,10,10];
    return sizes[Math.min(lv - 1, sizes.length - 1)];
  }
  function delta(lv) {
    // perceptual distance; shrinks sharply with level (max Lv.50)
    return Math.max(0.3, 26 / Math.pow(1.145, lv - 1));
  }
  function grade(lv) {
    if (lv >= 45) return { label: "S+ · 색채의 지배자", pct: "상위 0.5%", desc: "미세한 색차를 놀라울 정도로 정확하게 구분합니다. 색을 다루는 일에 천부적 재능이 있습니다." };
    if (lv >= 35) return { label: "S · 색의 감정가", pct: "상위 2%", desc: "극도로 미세한 색조 차이까지 잡아냅니다. 디자이너·아티스트급 색감입니다." };
    if (lv >= 25) return { label: "A · 컬러 마스터", pct: "상위 8%", desc: "매우 뛰어난 색채 민감도입니다. 색의 온도 차이를 정밀하게 느낍니다." };
    if (lv >= 15) return { label: "B · 예민한 눈", pct: "상위 20%", desc: "평균보다 높은 색채 민감도를 가지고 있습니다. 색 보정에 유리한 눈입니다." };
    if (lv >= 8) return { label: "C · 안정적 시각", pct: "상위 45%", desc: "일반적인 색채 구분 능력입니다. 조명과 화면 밝기를 바꾸면 더 정확해집니다." };
    return { label: "D · 입문 단계", pct: "하위 40%", desc: "색차 구분이 조금 어렵습니다. 화면 밝기와 주변 조명을 먼저 조정해 보세요." };
  }

  function hsl(h, s, l) { return "hsl(" + h + "," + s + "%," + l + "%)"; }

  function hud() {
    var hearts = "";
    for (var i = 0; i < 3; i++) hearts += i < lives ? "♥" : "♡";
    return '<div class="ct-hud"><div class="ct-pill">레벨<b>' + level + '</b></div><div class="ct-pill">점수<b>' + score + '</b></div><div class="ct-pill">기회 <b class="ct-lives" style="color:#a65a3a">' + hearts + '</b></div><div class="ct-pill">최고 레벨<b>' + best + '</b></div></div>';
  }

  function renderBoard() {
    lock = false;
    var n = gridSize(level);
    var d = delta(level);
    var baseH = Math.floor(180 + Math.random() * 130); // cool blues / teals / greens / violets
    var baseS = 38 + Math.random() * 26;
    var baseL = 50 + Math.random() * 14;
    var target = Math.floor(Math.random() * n * n);
    var dir = Math.random() < 0.5 ? 1 : -1;
    var tiles = "";
    for (var i = 0; i < n * n; i++) {
      var isT = i === target;
      var h = baseH + (isT ? dir * d * 1.8 : 0);
      var l = baseL + (isT ? dir * d * 0.55 : 0);
      var color = hsl(h.toFixed(1), baseS.toFixed(1), l.toFixed(1));
      tiles += '<button class="ct-tile" data-t="' + (isT ? "1" : "0") + '" style="background:' + color + '" aria-label="색 타일 ' + (i + 1) + '"></button>';
    }
    root.innerHTML = hud() + '<div class="ct-board" style="grid-template-columns:repeat(' + n + ',1fr)" id="ctBoard">' + tiles + '</div>' +
      '<p class="rt-note">제시된 타일들 중 <b>다른 색</b> 하나를 찾아 클릭하세요. 틀리면 기회가 1 줄어듭니다.</p>';
    var board = document.getElementById("ctBoard");
    board.querySelectorAll(".ct-tile").forEach(function (b) {
      b.addEventListener("click", function () {
        if (lock || !playing) return;
        lock = true;
        if (b.getAttribute("data-t") === "1") {
          b.classList.add("right");
          score += 10 + level * 5;
          level++;
          if (level > best) { best = level; try { localStorage.setItem("qa_color_best", String(best)); } catch (e) {} }
          setTimeout(function () { if (playing) renderBoard(); }, 260);
        } else {
          b.classList.add("wrong");
          lives--;
          setTimeout(function () {
            if (lives <= 0) { playing = false; showResult(); }
            else { renderBoard(); }
          }, 420);
        }
      });
    });
  }

  function start() {
    level = 1; lives = 3; score = 0; playing = true;
    renderBoard();
  }

  function showResult() {
    var g = grade(level);
    var reached = level;
    root.innerHTML = '<div class="result-card">' +
      '<div class="result-kicker">COLOR SENSITIVITY</div>' +
      '<h2 class="result-type">도달 레벨 <span>Lv.' + reached + '</span></h2>' +
      '<p class="result-tagline">' + g.label + ' · ' + g.pct + '</p>' +
      '<div class="score-ring"><div class="ring" style="--p:' + Math.min(100, Math.round(reached / MAX_LEVEL * 100)) + '"><div class="ring-in"><div><strong>' + score + '</strong><span style="display:block;color:var(--muted);font-size:11px;margin-top:2px">총점</span></div></div></div>' +
        '<div class="score-facts"><div><span>도달 레벨</span><b>Lv.' + reached + '</b></div><div><span>최고 도달 레벨</span><b>Lv.' + best + '</b></div><div><span>등급</span><b>' + g.label + ' (' + g.pct + ')</b></div><div><span>구분한 타일 수</span><b>' + (reached - 1) + '개</b></div></div></div>' +
      '<div class="result-body"><p>' + g.desc + ' 이 테스트는 색조(Hue)와 밝기(Lightness)를 레벨에 따라 점점 미세하게 조정해 다른 타일을 찾아내는 방식입니다. 모니터의 색 재현력과 주변 조명, 밝기 설정에 따라 결과가 달라질 수 있습니다.</p></div>' +
      '<div class="result-col" style="margin-top:6px"><h4>↻ 색 감각을 키우는 루틴</h4><ul><li>화면 밝기를 주변 조명에 맞춰 흐릿하게 보이지 않게 조정하기</li><li>하루 2~3회, 5분 정도만 집중해서 도전하기</li><li>색을 볼 때 전체보다 가장자리 시야로 비교해 보기</li></ul></div>' +
      '<div class="result-actions"><button class="btn btn-primary btn-sm" id="ctRetry">다시 도전하기</button><button class="btn btn-ghost btn-sm" id="ctCopy">결과 복사</button></div>' +
      '<p style="font-size:12.5px;color:var(--muted);margin-top:16px">※ 본 테스트는 재미와 자기 관찰용이며, 의학적 색각 이상 검사가 아닙니다.</p></div>';
    document.getElementById("ctRetry").addEventListener("click", start);
    if (window.PGLeaderboard) window.PGLeaderboard.attach(root, "color", reached, g.label + " · " + score);
    document.getElementById("ctCopy").addEventListener("click", function () {
      window.QACopy("[색채 민감도 테스트] 도달 Lv." + reached + " (" + g.label + ", " + g.pct + ") · 총점 " + score + " · 최고 Lv." + best, "결과가 복사되었습니다");
    });
  }

  function intro() {
    root.innerHTML = '<div class="q-stage" style="text-align:center;padding:20px 6px 8px">' +
      '<div class="result-kicker">COLOR SENSITIVITY TEST</div>' +
      '<h2 style="margin:12px 0 14px">색채 민감도 테스트</h2>' +
      '<p class="lead" style="max-width:480px;margin:0 auto 24px">비슷한 색 타일 사이에서 미묘하게 다른 하나를 찾아내세요. 레벨이 올라갈수록 차이는 점점 미세해지고, 3번 틀리면 종료됩니다.</p>' +
      '<div class="quiz-badges" style="justify-content:center"><span class="badge">2×2 → 10×10 그리드</span><span class="badge">♥ 3번 기회</span><span class="badge">최대 Lv.50</span><span class="badge gold">최고 레벨 Lv.' + best + '</span></div>' +
      '<button class="btn btn-primary" id="ctStart" style="margin-top:24px">테스트 시작하기 →</button></div>';
    document.getElementById("ctStart").addEventListener("click", function () { start(); });
  }
  intro();
})();
