# 팔레트 : PLAYGROUND — Interactive Test Studio

성향·판단·반응속도·색채 민감도·어휘력을 실제로 측정하는 정적 인터랙티브 테스트 웹앱.
정적 웹 앱. 테스트 응답은 클라이언트에서 처리되며, 상위 10명 기록은 Firestore `playground_records/{test}/scores`에 저장됩니다.

## 테스트 5종
| No. | 경로 | 모듈 | 엔진 | 원고 |
|---|---|---|---|---|
| 01 | `/archetype` | 집중 아키타입 테스트 (12문항·3축 E/B/R·8유형) | `js/axis-quiz.js` | 3팀장(오리) `focus_archetype` |
| 02 | `/asset-sense` | 의사결정 아키타입 테스트 (12문항·3축 J/K/T·8유형) | `js/axis-quiz.js` | 3팀장(오리) `decision_archetype` |
| 03 | `/reaction` | 반응속도 측정기 (5회·ms 정밀·백분위·최고기록) | `js/reaction.js` | 게임 엔진 |
| 04 | `/color` | 색채 민감도 테스트 (2×2→8×8·♥3·레벨/점수/등급) | `js/color.js` | 게임 엔진 |
| 05 | `/vocab` | 한국어 어휘력·문해력 테스트 (15문항·C~S+ 등급·해설) | `js/vocab.js` | 3팀장(오리) `korean_vocabulary` |

## 구조
```
index.html            홈 (히어로·테스트 카드 5종·제작 원칙·다크 밴드·CTA)
archetype/ asset-sense/ reaction/ color/ vocab/   테스트 페이지 (소개·원리·FAQ·관련 테스트 포함)
about/ privacy/ contact/                          서비스 페이지
css/styles.css        전체 디자인 시스템 (반응형 390~1440)
js/leaderboard.js     항목별 상위 10명 기록 보드 (Firestore playground_records)
js/app.js             공통 UI (모바일 내비, 스크롤 리빌, 토스트, 복사/공유)
js/axis-quiz.js       3축 다수결 엔진 + SVG 레이더 차트 (3팀장 원고 JSON 직접 소비)
js/quiz.js            4유형 단일축 엔진 (확장 대비)
js/reaction.js / color.js / vocab.js   능력 측정 게임 3종
data/archetype-brief.js  3팀장 원고 2종 (focus_archetype, decision_archetype)
data/vocab.js / vocab3.js 3팀장 어휘 15문항 + C~S+ 등급표
sitemap.xml robots.txt og.png favicon.svg vercel.json
```

## 배포
Vercel 정적 프로젝트 (`cleanUrls: true`). `main` push 시 프로덕션 자동 배포.
