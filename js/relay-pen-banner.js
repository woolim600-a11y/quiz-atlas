/* 팔레트 : PLAYGROUND — 자매 서비스 RELAY PEN 에디토리얼 배너
 * 각 테스트 결과 화면 하단(엔진 공통 attach 지점)과 홈(/) 하단에 차분한 카드형으로 노출한다.
 * 팝업·전면 광고·닫기 버튼 없이 새 탭으로만 연결한다. (애드센스 정책 준수) */
(function () {
  "use strict";
  var URL = "https://relay-pen-gold.vercel.app/";
  function html() {
    return '<a class="sb-card" href="' + URL + '" target="_blank" rel="noopener">' +
      '<span class="sb-kicker">SISTER SERVICE · RELAY PEN</span>' +
      '<strong class="sb-title">한 줄씩 이어 쓰는 릴레이 소설, RELAY PEN</strong>' +
      '<span class="sb-desc">한 주제로 다음 문장을 이어 쓰고, 투표로 이야기를 함께 완성해 가는 공개 릴레이 소설 스튜디오입니다.</span>' +
      '<span class="sb-cta">RELAY PEN 둘러보기 <span aria-hidden="true">→</span></span>' +
      '</a>';
  }
  function mount(root) {
    if (!root || root.querySelector(".sister-banner")) return;
    var el = document.createElement("aside");
    el.className = "sister-banner";
    el.setAttribute("aria-label", "자매 서비스 RELAY PEN");
    el.innerHTML = html();
    root.appendChild(el);
  }
  window.PGRelayPenBanner = { mount: mount, html: html, url: URL };
})();
