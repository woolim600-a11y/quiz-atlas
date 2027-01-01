/* 팔레트 : PLAYGROUND — 6-language runtime i18n (ko · en · ja · zh-CN · es · fr) */
(function () {
  "use strict";
  var LANGS = { ko: "한국어", en: "English", ja: "日本語", "zh-CN": "简体中文", es: "Español", fr: "Français" };
  var HTML_LANG = { ko: "ko", en: "en", ja: "ja", "zh-CN": "zh-Hans", es: "es", fr: "fr" };
  var PAT = {
    en: { q: "$1 / $2", done: "Progress $1%", qh: "Question $1" },
    ja: { q: "$1 / $2", done: "進捗 $1%", qh: "設問 $1" },
    "zh-CN": { q: "$1 / $2", done: "进度 $1%", qh: "第 $1 题" },
    es: { q: "$1 / $2", done: "Progreso $1%", qh: "Pregunta $1" },
    fr: { q: "$1 / $2", done: "Progression $1%", qh: "Question $1" }
  };
  var qs = new URLSearchParams(location.search);
  var qlang = qs.get("lang");
  var saved = null;
  try { saved = localStorage.getItem("pg_lang"); } catch (e) {}
  var lang = (qlang && LANGS[qlang]) ? qlang : ((saved && LANGS[saved]) ? saved : "ko");
  if (qlang && LANGS[qlang]) { try { localStorage.setItem("pg_lang", qlang); } catch (e) {} }
  document.documentElement.lang = HTML_LANG[lang];

  // ---- inject language selector into header ----
  function injectSelector() {
    var nav = document.getElementById("mainNav");
    var host = document.querySelector(".header-inner");
    if (!host) return;
    var sel = document.createElement("select");
    sel.className = "lang-select";
    sel.id = "langSelect";
    sel.setAttribute("aria-label", "Language / 언어");
    Object.keys(LANGS).forEach(function (k) {
      var o = document.createElement("option");
      o.value = k; o.textContent = LANGS[k];
      if (k === lang) o.selected = true;
      sel.appendChild(o);
    });
    sel.addEventListener("change", function () {
      var v = sel.value;
      try { localStorage.setItem("pg_lang", v); } catch (e) {}
      var u = new URL(location.href);
      if (v === "ko") u.searchParams.delete("lang"); else u.searchParams.set("lang", v);
      location.href = u.toString();
    });
    if (nav && nav.parentNode) nav.parentNode.insertBefore(sel, nav.nextSibling); else host.appendChild(sel);
  }
  injectSelector();
  window.PGI18n = {
    lang: lang,
    t: function (s) {
      if (!s) return s;
      if (map && map[s]) return map[s];
      if (lang === "ko") return s;
      var tr = null;
      try { tr = translateText(s); } catch (e) {}
      return tr || s;
    }
  };
  if (lang === "ko") return;

  // Top menu labels: set explicitly so short words like "테스트" do not collide with other contexts.
  var NAV_LABELS = {
    en: ["Tests", "About", "Privacy", "Contact"],
    ja: ["テスト", "紹介", "プライバシー", "お問い合わせ"],
    "zh-CN": ["测试", "介绍", "隐私", "联系"],
    es: ["Pruebas", "Acerca de", "Privacidad", "Contacto"],
    fr: ["Tests", "À propos", "Confidentialité", "Contact"]
  };
  function fixNav() {
    var nav = document.getElementById("mainNav");
    var labels = NAV_LABELS[lang];
    if (!nav || !labels) return;
    var as = nav.querySelectorAll("a");
    for (var i = 0; i < as.length && i < labels.length; i++) as[i].textContent = labels[i];
  }

  var HANGUL = /[\uac00-\ud7a3]/;
  var map = null;
  function baseTranslate(trimmed) {
    if (map[trimmed]) return map[trimmed];
    var m;
    if ((m = trimmed.match(/^문항 (\d+) \/ (\d+)$/))) return PAT[lang].q.replace("$1", m[1]).replace("$2", m[2]);
    if ((m = trimmed.match(/^(\d+)문항 중 (\d+)문항 정답 · 정답률 (\d+)%$/))) {
      if (lang === "en") return m[2] + " / " + m[1] + " correct · " + m[3] + "%";
      if (lang === "ja") return m[1] + "問中" + m[2] + "問正解 · 正答率" + m[3] + "%";
      if (lang === "zh-CN") return m[1] + " 题中 " + m[2] + " 题正确 · 正确率 " + m[3] + "%";
      if (lang === "es") return m[2] + " de " + m[1] + " correctas · " + m[3] + "% de acierto";
      return m[2] + " bonnes réponses sur " + m[1] + " · " + m[3] + "%";
    }
    if ((m = trimmed.match(/^완료율 (\d+)%$/))) return PAT[lang].done.replace("$1", m[1]);
    if ((m = trimmed.match(/^오늘 (\d{4}-\d{2}-\d{2})$/))) {
      if (lang === "en") return "Today, " + m[1];
      if (lang === "ja") return m[1] + " の今日";
      if (lang === "zh-CN") return "今天 " + m[1];
      if (lang === "es") return "Hoy, " + m[1];
      return "Aujourd'hui, " + m[1];
    }
    if ((m = trimmed.match(/^(\d+)일째$/))) {
      if (lang === "en") return "Day " + m[1];
      if (lang === "ja") return m[1] + "日目";
      if (lang === "zh-CN") return "第 " + m[1] + " 天";
      if (lang === "es") return "Día " + m[1];
      return "Jour " + m[1];
    }
    if ((m = trimmed.match(/^Q(\d+) · (.+)$/))) { var l = map[m[2]] || m[2]; return "Q" + m[1] + " · " + l; }
    if ((m = trimmed.match(/^(.+?) · (.+?)↔(.+)$/))) { return (map[m[1]] || m[1]) + " · " + (map[m[2]] || m[2]) + " ↔ " + (map[m[3]] || m[3]); }
    if ((m = trimmed.match(/^(\d+)문항 · 약 (\d+)분 · (\d+)개 유형 · 응답은 서버로 전송되지 않습니다$/))) {
      if (lang === "en") return m[1] + " questions · about " + m[2] + " min · " + m[3] + " types · responses never leave your device";
      if (lang === "ja") return m[1] + "問 · 約" + m[2] + "分 · " + m[3] + "タイプ · 回答はサーバーに送信されません";
      if (lang === "zh-CN") return m[1] + " 题 · 约 " + m[2] + " 分钟 · " + m[3] + " 种类型 · 回答不会上传服务器";
      if (lang === "es") return m[1] + " preguntas · aprox. " + m[2] + " min · " + m[3] + " tipos · las respuestas no salen de tu dispositivo";
      return m[1] + " questions · environ " + m[2] + " min · " + m[3] + " profils · aucune réponse n'est envoyée";
    }
    // composite: "<translated label> <number/percent/etc>"
    var m2 = trimmed.match(/^(.+?)\s(\d+%|Lv\.\d+|\d+ms|\d+\s*\/\s*\d+|\d+표|♥+\s*[\d]+)$/);
    if (m2 && map[m2[1]]) return map[m2[1]] + " " + m2[2];
    var m3 = trimmed.match(/^(.+?)\s(\d+)$/);
    if (m3 && map[m3[1]]) return map[m3[1]] + " " + m3[2];
    return null;
  }
  function translateText(t) {
    if (!HANGUL.test(t)) return null;
    var trimmed = t.trim();
    if (!trimmed) return null;
    var out = baseTranslate(trimmed);
    if (out && HANGUL.test(out)) { var again = baseTranslate(out); if (again) out = again; }
    if (!out) return null;
    return t.replace(trimmed, out);
  }
  var IGNORE = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, OPTION: 1 };
  function isSkipped(el) {
    if (!el || !el.tagName) return false;
    if (IGNORE[el.tagName]) return true;
    if (el.classList && el.classList.contains("lang-select")) return true;
    return false;
  }
  function doAttrs(el) {
    if (!el.getAttribute) return;
    ["placeholder", "aria-label", "alt", "title", "content"].forEach(function (a) {
      var v = el.getAttribute(a);
      if (!v || !HANGUL.test(v)) return;
      var tr = map[v.trim()] || translateText(v);
      if (tr && tr !== v) el.setAttribute(a, tr);
    });
  }
  function walk(node) {
    if (node.nodeType === 3) {
      var p = node.parentNode;
      if (p && !isSkipped(p)) { var tr = translateText(node.nodeValue); if (tr && tr !== node.nodeValue) node.nodeValue = tr; }
      return;
    }
    if (node.nodeType !== 1) return;
    if (isSkipped(node)) return;
    doAttrs(node);
    for (var i = 0; i < node.childNodes.length; i++) walk(node.childNodes[i]);
  }
  function applyAll() {
    walk(document.body);
    if (document.title) { var tt = translateText(document.title); if (tt) document.title = tt; }
  }
  function boot() {
    applyAll();
    var timer = null;
    var mo = new MutationObserver(function (muts) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        muts.forEach(function (m) {
          if (m.type === "characterData") walk(m.target);
          else m.addedNodes.forEach(function (n) { walk(n); });
        });
      }, 20);
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  var sc = document.createElement("script");
  sc.src = "/data/i18n-" + lang + ".js?v=10";
  sc.onload = function () { map = window.PG_I18N_MAP || {}; fixNav(); boot(); try { window.dispatchEvent(new Event("pg-i18n-ready")); } catch (e) {} };
  sc.onerror = function () {};
  document.head.appendChild(sc);
})();
