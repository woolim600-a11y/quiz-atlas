/* 팔레트 : PLAYGROUND — Top 10 Leaderboard (Firestore: playground_records/{test}/scores)
 * 결과 화면이 열리면 완주 기록을 자동 등록하고, 상위 10명 보드를 즉시 갱신한다. */
(function () {
  "use strict";
  var FIREBASE_CONFIG = {
    apiKey: "AIzaSyAOREa3LeiJUOWNmZ9IxvPck3CQTOZ-hhA",
    authDomain: "atelier-select.firebaseapp.com",
    projectId: "atelier-select",
    storageBucket: "atelier-select.firebasestorage.app",
    messagingSenderId: "962177254631",
    appId: "1:962177254631:web:300486c8f0617a5f67ce42"
  };
  var DEFAULT_NICK = "익명의 도전자";

  var BAD_NICK_MSG = "부적절한 단어가 포함되어 사용할 수 없는 닉네임입니다.";
  var BLOCK = [
    "시발", "씨발", "시이발", "씨이발", "씨봉", "시봉", "씹", "좆", "좃", "존나", "졸라", "개새끼", "새끼", "병신", "지랄", "닥쳐", "미친놈", "미친년",
    "자위", "야동", "포르노", "섹스", "음란", "변태", "강간", "보지", "자지", "창녀", "매춘", "걸레", "딸딸이", "오르가즘", "애널", "음경", "질싸",
    "fuck", "fuk", "shit", "bitch", "cunt", "asshole", "dick", "pussy", "whore", "slut", "rape", "porn", "sex", "nigger", "nigga", "faggot", "bastard",
    "horny", "boob", "penis", "vagina", "jizz", "milf", "xxx", "anal", "cumshot", "dildo",
    "うんこ", "ちんこ", "まんこ", "おっぱい", "せっくす", "えろ", "エロ", "アダルト", "レイプ",
    "操你", "妈的", "傻逼", "色情", "做爱", "性爱", "婊子", "妓女", "强奸", "淫乱",
    "puta", "mierda", "cono", "joder", "cabron", "pendejo", "zorra", "violacion", "sexo", "pornografia",
    "putain", "merde", "connard", "salope", "baiser", "baise", "pute", "encule", "sexe", "porno"
  ];
  function normNick(v) {
    var t = String(v == null ? "" : v).toLowerCase();
    t = t.replace(/[0@$!]/g, function (c) { return ({ "0": "o", "@": "a", "$": "s", "!": "i" })[c]; })
         .replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b");
    t = t.replace(/[^\u00c0-\uffffa-z]/g, "");
    return t;
  }
  function isCleanNick(v) {
    var raw = String(v == null ? "" : v).trim();
    if (!raw) return false;
    var n = normNick(raw);
    var compact = n.replace(/(.)\1+/g, "$1");
    for (var i = 0; i < BLOCK.length; i++) {
      var w = normNick(BLOCK[i]);
      if (!w) continue;
      if (n.indexOf(w) !== -1 || compact.indexOf(w) !== -1) return false;
    }
    return true;
  }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function fmtDate(ts) {
    if (!ts) return "—";
    var d = new Date(Number(ts));
    if (isNaN(d.getTime())) return "—";
    return pad2(d.getMonth() + 1) + "." + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  var CFG = {
    reaction: { field: "value", dir: "asc", fmt: function (it) { return Number(it.value) + "ms"; } },
    color: { field: "value", dir: "desc", fmt: function (it) { return "Lv." + Number(it.value); } },
    vocab: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    archetype: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    decision: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    resilience: { field: "createdAt", dir: "desc", fmt: function (it) { return fmtDate(it.createdAt); } },
    logic: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 12"; } },
    spelling: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    idioms: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } },
    geography: { field: "value", dir: "desc", fmt: function (it) { return Number(it.value) + " / 15"; } }
  };
  function defaultNick() {
    var n = null;
    try { n = localStorage.getItem("pg_anon_nick"); } catch (e) {}
    if (!n) {
      n = "플레이어 #" + String(1000 + Math.floor(Math.random() * 9000));
      try { localStorage.setItem("pg_anon_nick", n); } catch (e) {}
    }
    return n;
  }
  var db = null, fs = null;
  var ready = Promise.all([
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js"),
    import("https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js")
  ]).then(function (mods) {
    try {
      var appMod = mods[0], fsMod = mods[1];
      var app = appMod.initializeApp(FIREBASE_CONFIG, "pg-leaderboard");
      db = fsMod.getFirestore(app);
      fs = fsMod;
      return true;
    } catch (e) { console.warn("PGLeaderboard firebase error", e); return false; }
  }).catch(function (e) { console.warn("PGLeaderboard init failed", e); return false; });

  var stores = {}; // testId -> { loading, error, rows }

  function boardHTML(testId) {
    var st = stores[testId];
    if (!st || st.loading) return '<p class="lb-empty">랭킹을 불러오는 중…</p>';
    if (st.error) return '<p class="lb-empty">기록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>';
    if (!st.rows || !st.rows.length) return '<p class="lb-empty">아직 등록된 기록이 없습니다. 첫 번째 기록의 주인공이 되어 보세요.</p>';
    return '<ol class="lb-list">' + st.rows.map(function (it, i) {
      return '<li class="lb-item' + (i < 3 ? ' lb-top' : '') + '"><span class="lb-rank">' + (i + 1) + '</span>' +
        '<strong class="lb-name">' + esc(it.nick) + '</strong>' +
        '<span class="lb-detail">' + esc(it.detail) + '</span>' +
        '<b class="lb-val">' + CFG[testId].fmt(it) + '</b></li>';
    }).join("") + '</ol>';
  }

  function render(testId) {
    var els = document.querySelectorAll('[data-lb-test="' + testId + '"]');
    for (var i = 0; i < els.length; i++) els[i].innerHTML = boardHTML(testId);
  }

  function load(testId) {
    if (!CFG[testId]) return Promise.resolve([]);
    if (!stores[testId]) { stores[testId] = { loading: true, error: false, rows: [] }; render(testId); }
    return ready.then(function (ok) {
      if (!ok || !db) throw new Error("no-db");
      var cfg = CFG[testId];
      var col = fs.collection(db, "playground_records", testId, "scores");
      var q = fs.query(col, fs.orderBy(cfg.field, cfg.dir), fs.limit(30));
      return fs.getDocs(q).then(function (snap) {
        var rows = [];
        snap.forEach(function (d) { var x = d.data(); x.id = d.id; rows.push(x); });
        rows.sort(function (a, b) {
          var av = cfg.field === "value" ? Number(a.value) : Number(a.createdAt);
          var bv = cfg.field === "value" ? Number(b.value) : Number(b.createdAt);
          if (av !== bv) return cfg.dir === "asc" ? av - bv : bv - av;
          return Number(b.createdAt || 0) - Number(a.createdAt || 0);
        });
        if (cfg.field === "value") {
          var kept = [];
          for (var ri = 0; ri < rows.length; ri++) {
            var r = rows[ri], dup = false;
            for (var ki = 0; ki < kept.length; ki++) {
              if (Number(kept[ki].value) === Number(r.value) && String(kept[ki].detail) === String(r.detail) && Math.abs(Number(kept[ki].createdAt || 0) - Number(r.createdAt || 0)) < 180000) { dup = true; break; }
            }
            if (!dup) kept.push(r);
          }
          rows = kept;
        }
        stores[testId] = { loading: false, error: false, rows: rows.slice(0, 10) };
        render(testId);
        return stores[testId].rows;
      });
    }).catch(function (e) {
      console.warn("PGLeaderboard load failed", testId, e);
      stores[testId] = { loading: false, error: true, rows: [] };
      render(testId);
      return [];
    });
  }

  function save(testId, value, detail, nick) {
    nick = String(nick == null ? "" : nick).trim().slice(0, 20);
    if (!nick || !isCleanNick(nick)) return Promise.reject(new Error("bad-nick"));
    return ready.then(function (ok) {
      if (!ok || !db) throw new Error("no-db");
      return fs.addDoc(fs.collection(db, "playground_records", testId, "scores"), {
        nick: String(nick).slice(0, 20) || DEFAULT_NICK,
        value: Math.round(Number(value) || 0),
        detail: String(detail || "").slice(0, 40),
        createdAt: Date.now()
      });
    });
  }

  function bindRegister(box) {
    if (box.getAttribute("data-bound") === "1") return;
    box.setAttribute("data-bound", "1");
    var btn = box.querySelector(".lb-submit");
    var input = box.querySelector(".lb-nick");
    var status = box.querySelector(".lb-status");
    if (btn) btn.addEventListener("click", function () {
      var testId = box.getAttribute("data-lb-register");
      var value = Math.round(Number(box.getAttribute("data-value")) || 0);
      var detail = String(box.getAttribute("data-detail") || "").slice(0, 40);
      var nick = (input && input.value ? input.value : "").trim().slice(0, 20) || defaultNick();
      if (!isCleanNick(nick)) {
        if (status) status.textContent = BAD_NICK_MSG;
        btn.disabled = false;
        return;
      }
      try { localStorage.setItem("pg_nick", nick); } catch (e) {}
      if (input) input.value = nick;
      btn.disabled = true;
      if (status) status.textContent = "등록 중…";
      save(testId, value, detail, nick).then(function () {
        box.setAttribute("data-manual", "1");
        btn.disabled = true;
        btn.textContent = "등록 완료 ✓";
        if (status) status.textContent = "기록이 등록되었습니다!";
        return load(testId);
      }).catch(function (e) {
        console.warn("PGLeaderboard submit failed", e);
        btn.disabled = false;
        if (status) status.textContent = "등록 실패 · 잠시 후 다시 시도해 주세요.";
      });
    });
  }

  /* 결과 화면에 보드+닉네임 폼을 붙이고, 완주 기록을 자동 등록한다. */
  function attach(root, testId, value, detail) {
    if (!root) return;
    var d = String(detail == null ? "" : detail).slice(0, 40);
    var saved = "";
    try { saved = localStorage.getItem("pg_nick") || ""; } catch (e) {}
    var autoNick = (saved && isCleanNick(saved)) ? saved : defaultNick();
    var wrap = document.createElement("div");
    wrap.className = "lb-wrap";
    wrap.innerHTML = '<div class="lb-register" data-lb-register="' + testId + '" data-value="' + Math.round(Number(value) || 0) + '" data-detail="' + esc(d) + '">' +
      '<h4>🏆 상위 10명 기록에 자동 등록</h4>' +
      '<p class="lb-register-desc">완주한 기록이 다른 방문자도 볼 수 있는 기록 보드에 자동으로 등록됩니다. 닉네임을 바꿔 다시 등록할 수도 있습니다.</p>' +
      '<div class="lb-form"><input class="lb-nick" type="text" maxlength="20" value="' + esc(autoNick) + '" placeholder="닉네임 (미입력 시 익명의 도전자)" aria-label="닉네임"><button class="btn btn-primary btn-sm lb-submit" type="button">닉네임으로 다시 등록</button></div>' +
      '<p class="lb-status" role="status"></p></div>' +
      '<div class="lb-board" data-lb-test="' + testId + '"></div>';
    root.appendChild(wrap);
    bindRegister(wrap);
    var box = wrap.querySelector(".lb-register");
    var status = wrap.querySelector(".lb-status");
    if (status) status.textContent = "자동 등록 중…";
    save(testId, value, d, autoNick).then(function () {
      box.setAttribute("data-auto", "1");
      if (status) status.textContent = "기록이 자동 등록되었습니다!";
      return load(testId);
    }).catch(function (e) {
      console.warn("PGLeaderboard auto submit failed", e);
      if (status) status.textContent = "자동 등록 실패 · 닉네임으로 다시 등록해 주세요.";
      if (!stores[testId]) load(testId);
    });
  }

  window.PGLeaderboard = { attach: attach, load: load, render: render, save: save };

  function syncNickInputs(nick) {
    var inputs = document.querySelectorAll(".lb-nick, .nick-input");
    for (var i = 0; i < inputs.length; i++) inputs[i].value = nick;
  }
  function setupNickBars() {
    var boards = document.querySelectorAll(".lb-board[data-lb-test]");
    var seenSec = [];
    for (var i = 0; i < boards.length; i++) {
      var sec = boards[i].parentNode;
      if (!sec || seenSec.indexOf(sec) !== -1) continue;
      seenSec.push(sec);
      if (sec.querySelector(".nick-setup")) continue;
      var cur = "";
      try { cur = localStorage.getItem("pg_nick") || ""; } catch (e) {}
      var bar = document.createElement("div");
      bar.className = "nick-setup lb-register";
      bar.innerHTML = '<h4>공개 닉네임 설정</h4><div class="lb-form"><input class="nick-input lb-nick" type="text" maxlength="20" value="' + esc(cur) + '" placeholder="닉네임 (미입력 시 익명의 도전자)" aria-label="닉네임"><button class="btn btn-ghost btn-sm nick-save" type="button">닉네임 저장</button></div><p class="lb-status" role="status"></p>';
      sec.insertBefore(bar, boards[i]);
      (function (barEl) {
        var inp = barEl.querySelector(".nick-input"), btn = barEl.querySelector(".nick-save"), st = barEl.querySelector(".lb-status");
        btn.addEventListener("click", function () {
          var nick = (inp.value || "").trim().slice(0, 20) || defaultNick();
          if (!isCleanNick(nick)) { st.textContent = BAD_NICK_MSG; return; }
          try { localStorage.setItem("pg_nick", nick); } catch (e) {}
          syncNickInputs(nick);
          st.textContent = "닉네임이 저장되었습니다.";
        });
      })(bar);
    }
  }
  function init() {
    setupNickBars();
    var regs = document.querySelectorAll("[data-lb-register]");
    for (var i = 0; i < regs.length; i++) bindRegister(regs[i]);
    var boards = document.querySelectorAll("[data-lb-test]");
    var seen = {};
    for (var j = 0; j < boards.length; j++) {
      var t = boards[j].getAttribute("data-lb-test");
      if (t && CFG[t] && !seen[t]) { seen[t] = 1; load(t); }
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
