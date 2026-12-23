# 팔레트 : PLAYGROUND — Interactive Test Studio

성향·판단·반응속도·색채 민감도·어휘력·회복 탄력성·논리·맞춤법·사자성어·세계 지리·자동차 브랜드 100종·타일 시퀀스 메모리·데일리 상식 퀴즈·일상 소비·기록 아키타입을 실제로 측정하는 정적 인터랙티브 테스트 웹앱.
정적 웹 앱. 테스트 응답은 클라이언트에서 처리되며, 상위 10명 기록은 Firestore `playground_records/{test}/scores`에 저장됩니다.

## 테스트 23종
| No. | 경로 | 모듈 | 엔진 | 원고 |
|---|---|---|---|---|
| 01 | `/archetype` | 집중 아키타입 테스트 (12문항·3축 E/B/R·8유형) | `js/axis-quiz.js` | 3팀장(오리) `focus_archetype` |
| 02 | `/decision` | 의사결정 아키타입 테스트 (12문항·3축 J/K/T·8유형) | `js/axis-quiz.js` | 3팀장(오리) `decision_archetype` |
| 03 | `/reaction` | 반응속도 측정기 (5회·ms 정밀·백분위·최고기록) | `js/reaction.js` | 게임 엔진 |
| 04 | `/color` | 색채 민감도 테스트 (2×2→10×10·♥3·레벨/점수/등급) | `js/color.js` | 게임 엔진 |
| 05 | `/vocab` | 한국어 어휘력·문해력 테스트 (15문항·C~S+ 등급·해설) | `js/vocab.js` | 3팀장(오리) `korean_vocabulary` |
| 06 | `/resilience` | 스트레스·회복 탄력성 아키타입 테스트 (12문항·3축 F/P·C/I·Q/L·8유형) | `js/axis-quiz.js` | 3팀장(오리) `stress_resilience` |
| 07 | `/logic` | 논리 추론·패턴 감각 테스트 (12문항·수열·언어논리·조건추리·C~S+) | `js/text-quiz.js` | 3팀장(오리) `logic_pattern` |
| 08 | `/spelling` | 한국어 맞춤법·띄어쓰기 실전 테스트 (15문항·C~S+) | `js/text-quiz.js` | 1팀장(아사) `korean-spelling` |
| 09 | `/idioms` | 사자성어·한자성어 감각 테스트 (15문항·C~S+) | `js/text-quiz.js` | 1팀장(아사) `korean-idioms` |
| 10 | `/geography` | 세계 지리·수도·국기 상식 퀴즈 (15문항·수도5·국기5·세계지리5·C~S+) | `js/text-quiz.js` | 1팀장(아사) `world-geography` |
| 11 | `/car-brands` | 자동차 브랜드 100종 맞추기 (100문항·인라인 SVG 89+로컬 PNG/JPG 11·C~S+) | `js/text-quiz.js` | 1팀장(아사) `car_brands_100` |
| 12 | `/sequence-memory` | 타일 시퀀스 메모리 (무한 레벨·3×3→4×4→5×5·2모드·C~S+) | `js/sequence-memory.js` | 1팀장(아사) `sequence_memory` |
| 13 | `/daily-trivia` | 데일리 상식 퀴즈 (70문항 은행·매일 10문항·15초 스피드·스트릭·C~S+) | `js/daily-trivia.js` | 1팀장(아사) `daily_trivia` |
| 14 | `/consumption-archetype` | 일상 소비·기록 아키타입 (3축 12문항·8유형) | `js/axis-quiz.js` | 1팀장(아사) `consumption_archetype` |
| 15 | `/daily-fortune` | 오늘의 운세 (생년월일·띠 + KST 날짜 FNV-1a 32bit 시드·총운 55~98점·4대 영역·행운 3요소·스트릭·공유 카드) | `js/daily-fortune.js` | 3팀장(오리) `daily_fortune` |
| 16 | `/saju` | 사주팔자 풀이 (1900~2030 만세력·입춘 년주·12절 월주·JDN 일주·오자둔 시주·오행 균형·2026 병오년 연운·오늘의 조언) | `js/saju.js` | 1팀장(아사) `saju` |
| 17 | `/seotda` | 실시간 온라인 섯다 (멀티 대전 1:1·3인전·실시간 매칭·커밋-리빌 공정 셔플·30초 턴 타이머·전 유저 패턴 통합 학습 AI `global_ai_brain/seotda_v1`·보유 칩 TOP 10) | `js/seotda.js` + `data/seotda-ux.js` + `css/seotda.css` | 1팀장(아사) 스키마 + 3팀장(오리) UX 카피 |
| 18 | `/cryptogram` | 명언 암호 해독 (6개국어×12편=72편·데일리 7편/언어 순환·힌트 2회·C~S+) | `js/cryptogram.js` | 1팀장(아사) `cryptogram` |
| 19 | `/dual-nback` | 듀얼 N-백 입문 챌린지 (3×3 8활성칸·10초 튜토리얼 4스텝·3블록 20+n문항·1~3-Back 적응형·C~S+) | `js/dual-nback.js` | 1팀장(아사) `dual_nback` |
| 20 | `/mental-math` | 멘탈 매스 60초 스피드런 (60초·6주제×3난이도 생성기·클래식/실생활·서든데스·C~S+) | `js/mental-math.js` | 1팀장(아사) `mental_math` |
| 21 | `/blind-5s` | 블라인드 5.000초 스톱 (3라운드·2초 카운터 숨김·5,000ms 목표·performance.now() 단조 시계·평균 절대오차 5등급·데일리/연습) | `js/blind-5s.js` | 게임 엔진 `blind_5s` |
| 22 | `/stroop-clash` | 스트룹 컬러 클래시 (45초 타임어택·불일치 100%·6색 팔레트·색상명 배지 상시·서든데스/4색/무늬 옵션·C~S+) | `js/stroop-clash.js` | 게임 엔진 `stroop_clash` |
| 23 | `/bigger-or-smaller` | 국가 크기·인구 비교 10연전 (60개국·비교 쌍 80·면적5+인구5 데일리·무제한 연습·이모지 공유·C~S+) | `js/bigger-or-smaller.js` | 게임 엔진 `bigger_or_smaller` |

## 구조
```
index.html            홈 (히어로·테스트 카드 23종·실시간 HOT·제작 원칙·다크 밴드·CTA·RELAY PEN 배너)
archetype/ decision/ reaction/ color/ vocab/      기존 테스트 페이지
resilience/ logic/ spelling/ idioms/ geography/   신규 5종 테스트 페이지 (소개·원리·FAQ·관련 테스트 포함)
car-brands/             NO.11 자동차 브랜드 100종 페이지 + logos/ (중립 파일명 로컬 로고 11종)
sequence-memory/ daily-trivia/ consumption-archetype/   NO.12~NO.14 페이지 (소개·원리·FAQ·관련 테스트 포함)
daily-fortune/ saju/   NO.15·NO.16 페이지 (소개·원리·FAQ·관련 테스트 포함)
cryptogram/ dual-nback/ mental-math/   NO.18~NO.20 페이지 (소개·원리·FAQ·관련 테스트 포함)
blind-5s/ stroop-clash/ bigger-or-smaller/   NO.21~NO.23 페이지 (소개·원리·FAQ·관련 테스트 포함)
about/ privacy/ contact/                          서비스 페이지
css/styles.css        전체 디자인 시스템 (반응형 390~1440)
js/leaderboard.js     항목별 상위 10명 기록 보드 (Firestore playground_records) + 공개 닉네임 설정·비속어 검열
js/app.js             공통 UI (모바일 내비, 스크롤 리빌, 토스트, 복사/공유)
js/axis-quiz.js       3축 다수결 엔진 + SVG 레이더 차트 (3팀장 원고 JSON 직접 소비: 집중·의사결정·회복 탄력성)
js/text-quiz.js       4지선다 텍스트 퀴즈 공용 엔진 (논리·맞춤법·사자성어·세계 지리·자동차 브랜드, 로고 박스(SVG/IMG)·문항별 해설·등급·Top 10 자동 등록)
js/quiz.js            4유형 단일축 엔진 (확장 대비)
js/reaction.js / color.js / vocab.js   기존 능력 측정 게임 3종
data/archetype-brief.js  3팀장 원고 2종 (focus_archetype, decision_archetype)
data/resilience-brief.js 3팀장 원고 (stress_resilience)
data/logic.js / spelling.js / idioms.js / geography.js / car-brands.js  텍스트 퀴즈 5종 데이터
data/sequence-memory.js / daily-trivia.js / consumption-archetype.js  NO.12~NO.14 데이터
data/daily-fortune.js / saju.js / saju-terms.js  NO.15·NO.16 데이터(1900~2030 12절기 절입 시각 포함)
data/cryptogram.js / dual-nback.js / mental-math.js  NO.18~NO.20 데이터(1팀장 아사 6개국어 패키지)
js/daily-fortune.js 오늘의 운세 엔진(KST 날짜 FNV-1a 시드·스트릭·공유 카드)
js/saju.js 사주풀이 엔진(만세력 계산·오행·십성·연운·오늘의 조언)
js/sequence-memory.js 타일 시퀀스 메모리 엔진 · js/daily-trivia.js 데일리 상식 퀴즈 엔진(날짜 시드·스트릭)
js/cryptogram.js / dual-nback.js / mental-math.js  NO.18~NO.20 게임 엔진(6개국어 내장 i18n)
data/blind-5s.js / stroop-clash.js / bigger-or-smaller.js  NO.21~NO.23 데이터
js/blind-5s.js / stroop-clash.js / bigger-or-smaller.js  NO.21~NO.23 게임 엔진(6개국어 내장 i18n)
js/relay-pen-banner.js 결과 화면·홈 하단 자매 서비스 RELAY PEN 에디토리얼 배너
data/vocab.js / vocab3.js 3팀장 어휘 15문항 + C~S+ 등급표
data/i18n-{en,ja,zh-CN,es,fr}.js  6개 언어 런타임 번역 맵
sitemap.xml robots.txt og.png favicon.svg vercel.json
```

## 배포
Vercel 정적 프로젝트 (`cleanUrls: true`). `main` push 시 프로덕션 자동 배포.
