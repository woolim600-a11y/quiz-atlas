/* 팔레트 : PLAYGROUND — NO.26 슐테 테이블 1~25 스캐닝 데이터 (window.PG_SCHULTE_TABLE)
 * 3×3 · 4×4 · 5×5 격자, 1~N 오름차순 탭, 오답 +1.0초 페널티, performance.now() 단조 타이머, C~S+ 5등급, 6개국어 */
window.PG_SCHULTE_TABLE = {
  no: "NO.26",
  testId: "schulte_table",
  bestKey: "pg_schulte_table_best",
  penaltyMs: 1000,
  order: ["3", "4", "5"],
  sizes: {
    "3": { n: 9, dim: 3, official: false, cutoffs: { "S+": 5000, "S": 6500, "A": 8500, "B": 11000 } },
    "4": { n: 16, dim: 4, official: false, cutoffs: { "S+": 10500, "S": 13000, "A": 16500, "B": 21000 } },
    "5": { n: 25, dim: 5, official: true, cutoffs: { "S+": 18000, "S": 22000, "A": 28000, "B": 36000 } }
  },
  grades: [
    {
      key: "S+",
      i18n: {
        ko: { label: "고속 스캐너", summary: "1부터 25까지 18초 안팎에 모두 찾아내는, 한눈에 시야를 펼쳐 쓰는 속도입니다.", tip: "시선을 고정점에 두고 격자 가장자리 숫자까지 한 화면에 담아 보세요. 다음에는 손가락이 아니라 눈으로 먼저 찾는 연습이 큰 도움이 됩니다." },
        en: { label: "Speed Scanner", summary: "You found 1 to 25 in around 18 seconds, taking in the whole field at a glance.", tip: "Rest your gaze on the centre dot and keep edge numbers in the same view. Practice finding each number with your eyes before your finger moves." },
        ja: { label: "高速スキャナー", summary: "1から25までを18秒前後で見つける、視野を一気に広げて使う速さです。", tip: "視線を中央の点に置き、格子の端の数字まで画面に収めてみましょう。指より先に目で探す練習が効果的です。" },
        zh: { label: "高速扫描者", summary: "在约18秒内从1找到25，一眼扫开整个视野的速度。", tip: "把视线放在中心点上，让四周边缘的数字也留在同一画面里。先让眼睛找到，再让手指跟上。" },
        es: { label: "Escáner veloz", summary: "Encontraste del 1 al 25 en unos 18 segundos, abarcando todo el campo de un vistazo.", tip: "Apoya la mirada en el punto central y mantén los números del borde en el mismo campo visual. Entrena primero la mirada y después el dedo." },
        fr: { label: "Scanner rapide", summary: "Vous avez trouvé de 1 à 25 en environ 18 secondes, en embrassant tout le champ d'un coup d'œil.", tip: "Posez le regard sur le point central et gardez les nombres du bord dans le même champ de vision. Cherchez d'abord des yeux, le doigt suivra." }
      }
    },
    {
      key: "S",
      i18n: {
        ko: { label: "정밀 스캐너", summary: "22초 안에 1~25를 놓치지 않고 훑어내는, 정확함과 속도를 함께 갖춘 기록입니다.", tip: "다음 숫자만 좁게 보지 말고 다음 2~3개 숫자의 위치도 함께 기억해 두면 시간이 줄어듭니다." },
        en: { label: "Precision Scanner", summary: "You swept 1 to 25 in under 22 seconds without losing track, combining accuracy with speed.", tip: "Instead of hunting only the next number, note where the next two or three are hiding and the time drops." },
        ja: { label: "精密スキャナー", summary: "22秒以内に1〜25を見落とさずにたどる、正確さと速さを兼ね備えた記録です。", tip: "次の数字だけを狭く見ず、次の2〜3個の位置も一緒に覚えておくと時間が縮みます。" },
        zh: { label: "精准扫描者", summary: "在22秒内不遗漏地扫完1~25，兼顾准确与速度的成绩。", tip: "不要只盯着下一个数字，顺手记住再后面两三个数字的位置，时间就会缩短。" },
        es: { label: "Escáner preciso", summary: "Recorriste del 1 al 25 en menos de 22 segundos sin perderte, uniendo precisión y velocidad.", tip: "En lugar de buscar solo el siguiente número, fíjate dónde están los dos o tres que vienen y el tiempo baja." },
        fr: { label: "Scanner précis", summary: "Vous avez balayé de 1 à 25 en moins de 22 secondes sans perdre le fil, alliant précision et vitesse.", tip: "Au lieu de chercher seulement le nombre suivant, repérez où se cachent les deux ou trois d'après : le temps baisse." }
      }
    },
    {
      key: "A",
      i18n: {
        ko: { label: "안정 추적자", summary: "28초 안에 1~25를 차분히 완주한, 흔들리지 않는 시선 추적 기록입니다.", tip: "한 줄씩 왼쪽에서 오른쪽으로 훑는 규칙을 정해 두면 숫자를 놓치고 되돌아오는 횟수가 줄어듭니다." },
        en: { label: "Steady Tracker", summary: "A composed full run of 1 to 25 within 28 seconds, with a gaze that does not waver.", tip: "Pick a habit such as scanning row by row from left to right; you will stop losing numbers and backtracking." },
        ja: { label: "安定トラッカー", summary: "28秒以内に1〜25を落ち着いて完走した、ぶれない視線追跡の記録です。", tip: "一行ずつ左から右へたどるなど自分の規則を決めると、数字を見失って戻る回数が減ります。" },
        zh: { label: "稳健追踪者", summary: "在28秒内沉稳走完1~25，视线稳定不慌的成绩。", tip: "定一个从左到右逐行扫的习惯，漏掉数字又回头找的次数就会减少。" },
        es: { label: "Rastreador estable", summary: "Un recorrido sereno del 1 al 25 en 28 segundos, con una mirada que no titubea.", tip: "Elige una costumbre, como recorrer fila por fila de izquierda a derecha: perderás menos números y darás menos vueltas atrás." },
        fr: { label: "Traqueur régulier", summary: "Un parcours posé de 1 à 25 en moins de 28 secondes, avec un regard qui ne flanche pas.", tip: "Adoptez une méthode, par exemple balayer ligne par ligne de gauche à droite : vous perdrez moins les nombres et reviendrez moins en arrière." }
      }
    },
    {
      key: "B",
      i18n: {
        ko: { label: "차근한 탐색자", summary: "36초 안에 완주했습니다. 시선이 한 칸씩 멈추는 동안 시간이 쌓이고 있습니다.", tip: "오답이 없었다면 속도만 올리면 됩니다. 숫자를 찾은 뒤 손가락이 움직이기까지의 멈춤을 줄여 보세요." },
        en: { label: "Patient Explorer", summary: "Completed within 36 seconds. Time is adding up while your gaze stops on each square.", tip: "If you made no wrong taps, only speed is left: cut the pause between spotting a number and your finger landing." },
        ja: { label: "着実な探索者", summary: "36秒以内に完走しました。視線が一マスずつ止まるあいだに時間が積み重なっています。", tip: "誤タップがなかったなら、あとは速さだけです。数字を見つけてから指が動くまでの間を縮めてみましょう。" },
        zh: { label: "耐心探索者", summary: "在36秒内完成。视线每在一格上停顿，时间就在累积。", tip: "如果没有误触，剩下的就是速度：缩短从看到数字到手指落下的停顿。" },
        es: { label: "Explorador paciente", summary: "Lo completaste en menos de 36 segundos. El tiempo se acumula mientras la mirada se detiene en cada casilla.", tip: "Si no fallaste, solo queda la velocidad: recorta la pausa entre ver un número y que el dedo llegue." },
        fr: { label: "Explorateur patient", summary: "Terminé en moins de 36 secondes. Le temps s'accumule pendant que votre regard s'arrête sur chaque case.", tip: "Sans erreur de touche, il ne reste que la vitesse : réduisez la pause entre repérer un nombre et poser le doigt." }
      }
    },
    {
      key: "C",
      i18n: {
        ko: { label: "기초 훈련 단계", summary: "36초를 넘겼습니다. 시선이 머무는 곳을 줄이는 것부터 시작하면 기록이 빠르게 좋아집니다.", tip: "3×3과 4×4로 먼저 리듬을 만든 뒤 5×5에 도전해 보세요. 오답 탭은 1초씩 더해지니 확신이 없으면 바로 누르지 않는 편이 이득입니다." },
        en: { label: "Foundations", summary: "Over 36 seconds. Start by shortening the places where your gaze lingers and the record improves quickly.", tip: "Build a rhythm on 3×3 and 4×4 before taking on 5×5. A wrong tap adds a full second, so skip tapping when unsure." },
        ja: { label: "基礎トレーニング", summary: "36秒を超えました。視線がとどまる場所を減らすことから始めると、記録はすぐ良くなります。", tip: "まず3×3と4×4でリズムを作ってから5×5に挑戦しましょう。誤タップは1秒ずつ加算されるので、確信がなければ押さない方が得です。" },
        zh: { label: "基础训练阶段", summary: "超过了36秒。先从减少视线停留的地方开始，成绩会很快改善。", tip: "先用3×3和4×4找节奏，再挑战5×5。误触每次加1秒，没把握时先别急着按反而更划算。" },
        es: { label: "Etapa básica", summary: "Más de 36 segundos. Empieza por recortar los puntos donde tu mirada se queda quieta y la marca mejora rápido.", tip: "Crea ritmo en 3×3 y 4×4 antes de atacar el 5×5. Un toque erróneo suma un segundo entero, así que no pulses si dudas." },
        fr: { label: "Étape de base", summary: "Plus de 36 secondes. Commencez par réduire les endroits où le regard s'attarde : le résultat progresse vite.", tip: "Prenez le rythme sur 3×3 et 4×4 avant le 5×5. Une erreur ajoute une seconde entière : mieux vaut ne pas taper en cas de doute." }
      }
    }
  ],
  uiCopy: {
    ko: {
      category: "감각·반응", title: "슐테 테이블 1~25 스캐닝", subtitle: "1부터 마지막 숫자까지 오름차순으로 빠르게 탭하는 시선 스캐닝 테스트. 오답 탭은 +1.0초 페널티, 5×5 완주 기록은 TOP 10에 등록됩니다.",
      sizeLabel: "격자 크기", size3: "3×3 · 워밍업", size4: "4×4 · 워밍업", size5: "5×5 · 기록 등록",
      crossLabel: "중앙 고정점 표시", crossHint: "화면 가운데 점을 응시하며 격자 가장자리 숫자를 찾는 주변시 옵션 (기본 꺼짐)",
      startBtn: "{size} 시작", bestLabel: "최고 기록", bestNone: "아직 기록 없음",
      howtoTitle: "진행 방법",
      howto1: "1부터 마지막 숫자까지 오름차순으로 차례로 탭합니다",
      howto2: "화면 위 '다음 숫자'가 지금 찾아야 할 수입니다",
      howto3: "잘못 누르면 +1.0초 페널티가 붙고, 모든 숫자를 찾으면 기록이 멈춥니다",
      nextTarget: "다음 숫자", wrongPill: "오답", penaltyNote: "오답 1회당 +1.0초",
      officialNote: "5×5 완주 기록만 TOP 10 보드에 등록됩니다. 3×3·4×4는 워밍업입니다.",
      quitBtn: "그만두기", wrongMsg: "오답! +1.0초", readyMsg: "1부터 차례로 누르세요",
      timeLabel: "기록 시간", rawLabel: "순수 스캔 시간", penaltyLabel: "페널티", wrongLabel: "오답 탭", sizeWord: "격자", gradeLabel: "등급",
      codeLabel: "공유 코드", copyResult: "결과 복사", shareResult: "공유하기", againBtn: "다시 도전", changeBtn: "크기 바꾸기", copied: "복사되었습니다",
      newBest: "새 최고 기록!", warmupDone: "워밍업 완료 — 기록 보드는 5×5 기록만 등록됩니다.", officialDone: "기록 보드에 등록할 기록입니다.",
      shareTemplate: "슐테 테이블 {size}×{size} · {time}초 · 오답 {wrong} · {grade}\n{code}",
      shareText: "{size}×{size} 슐테 {time}초 · {grade}",
      disclaimerShort: "참고용 측정 · 의학/심리 진단 아님",
      timerAria: "경과 시간"
    },
    en: {
      category: "Sensory · Reaction", title: "Schulte Table 1–25 Scanning", subtitle: "Tap numbers 1 to the last in ascending order as fast as you can. A wrong tap adds a +1.0 s penalty, and 5×5 runs are recorded on the TOP 10 board.",
      sizeLabel: "Grid size", size3: "3×3 · warm-up", size4: "4×4 · warm-up", size5: "5×5 · ranked",
      crossLabel: "Centre fixation dot", crossHint: "Peripheral-vision option: gaze at a dot in the middle while finding numbers at the edges (off by default)",
      startBtn: "Start {size}", bestLabel: "Best record", bestNone: "No record yet",
      howtoTitle: "How to play",
      howto1: "Tap numbers 1 to the last in ascending order",
      howto2: "'Next number' at the top tells you which number to find now",
      howto3: "A wrong tap adds a +1.0 s penalty; the timer stops when every number is found",
      nextTarget: "Next number", wrongPill: "Misses", penaltyNote: "+1.0 s per wrong tap",
      officialNote: "Only 5×5 runs are ranked on the TOP 10 board. 3×3 and 4×4 are warm-ups.",
      quitBtn: "Quit", wrongMsg: "Miss! +1.0 s", readyMsg: "Tap from 1 in order",
      timeLabel: "Record time", rawLabel: "Raw scan time", penaltyLabel: "Penalty", wrongLabel: "Wrong taps", sizeWord: "Grid", gradeLabel: "Grade",
      codeLabel: "Share code", copyResult: "Copy result", shareResult: "Share", againBtn: "Try again", changeBtn: "Change size", copied: "Copied",
      newBest: "New best record!", warmupDone: "Warm-up complete — only 5×5 runs are recorded on the board.", officialDone: "This run is recorded on the board.",
      shareTemplate: "Schulte Table {size}×{size} · {time}s · {wrong} misses · {grade}\n{code}",
      shareText: "{size}×{size} Schulte {time}s · {grade}",
      disclaimerShort: "For reference only · not a medical or psychological diagnosis",
      timerAria: "Elapsed time"
    },
    ja: {
      category: "感覚・反応", title: "シュルテテーブル 1〜25 スキャニング", subtitle: "1から最後の数字まで昇順にすばやくタップする視覚スキャニングテスト。誤タップは+1.0秒のペナルティ、5×5完走記録はTOP 10に登録されます。",
      sizeLabel: "格子サイズ", size3: "3×3・ウォーミングアップ", size4: "4×4・ウォーミングアップ", size5: "5×5・記録登録",
      crossLabel: "中央注視点を表示", crossHint: "中央の点を見つめながら端の数字を探す周辺視オプション（既定はオフ）",
      startBtn: "{size} スタート", bestLabel: "最高記録", bestNone: "記録はまだありません",
      howtoTitle: "進め方",
      howto1: "1から最後の数字まで昇順に順番にタップします",
      howto2: "画面上の「次の数字」が今探す数字です",
      howto3: "誤タップは+1.0秒のペナルティ、すべて見つけると計測が止まります",
      nextTarget: "次の数字", wrongPill: "ミス", penaltyNote: "誤タップ1回につき+1.0秒",
      officialNote: "TOP 10ボードに登録されるのは5×5の完走記録のみです。3×3・4×4はウォーミングアップです。",
      quitBtn: "やめる", wrongMsg: "ミス！+1.0秒", readyMsg: "1から順番に押しましょう",
      timeLabel: "記録タイム", rawLabel: "純粋なスキャン時間", penaltyLabel: "ペナルティ", wrongLabel: "誤タップ", sizeWord: "格子", gradeLabel: "等級",
      codeLabel: "共有コード", copyResult: "結果をコピー", shareResult: "共有する", againBtn: "もう一度", changeBtn: "サイズを変える", copied: "コピーしました",
      newBest: "自己ベスト更新！", warmupDone: "ウォーミングアップ完了 — ボードには5×5の記録のみ登録されます。", officialDone: "記録ボードに登録される記録です。",
      shareTemplate: "シュルテテーブル {size}×{size}・{time}秒・ミス{wrong}・{grade}\n{code}",
      shareText: "{size}×{size} シュルテ {time}秒・{grade}",
      disclaimerShort: "参考用の測定 · 医学・心理診断ではありません",
      timerAria: "経過時間"
    },
    zh: {
      category: "感官·反应", title: "舒尔特表 1~25 扫描", subtitle: "从1到最后一个数字按升序快速点击的视觉扫描测试。误触加 +1.0 秒罚时，5×5 完成记录会登上 TOP 10 榜单。",
      sizeLabel: "表格大小", size3: "3×3 · 热身", size4: "4×4 · 热身", size5: "5×5 · 计入记录",
      crossLabel: "显示中心注视点", crossHint: "注视中央圆点、寻找边缘数字的周边视觉选项（默认关闭）",
      startBtn: "开始 {size}", bestLabel: "最佳记录", bestNone: "暂无记录",
      howtoTitle: "玩法",
      howto1: "从1到最后一个数字按升序依次点击",
      howto2: "上方的“下一个数字”就是现在要找的数",
      howto3: "点错加 +1.0 秒罚时，找完全部数字即停止计时",
      nextTarget: "下一个数字", wrongPill: "误触", penaltyNote: "每次误触 +1.0 秒",
      officialNote: "只有 5×5 完成记录会登上 TOP 10 榜单，3×3·4×4 为热身。",
      quitBtn: "放弃", wrongMsg: "点错了！+1.0 秒", readyMsg: "从1开始依次点击",
      timeLabel: "记录时间", rawLabel: "纯扫描时间", penaltyLabel: "罚时", wrongLabel: "误触次数", sizeWord: "表格", gradeLabel: "评级",
      codeLabel: "分享代码", copyResult: "复制结果", shareResult: "分享", againBtn: "再来一次", changeBtn: "更改大小", copied: "已复制",
      newBest: "刷新最佳记录！", warmupDone: "热身完成 — 榜单只记录 5×5 成绩。", officialDone: "这是一条会登上记录榜的成绩。",
      shareTemplate: "舒尔特表 {size}×{size} · {time}秒 · 误触{wrong} · {grade}\n{code}",
      shareText: "{size}×{size} 舒尔特 {time}秒 · {grade}",
      disclaimerShort: "仅供参考的测量 · 非医学/心理诊断",
      timerAria: "经过时间"
    },
    es: {
      category: "Sentidos · Reacción", title: "Tabla de Schulte 1–25: escaneo", subtitle: "Toca los números del 1 al último en orden ascendente lo más rápido posible. Un toque erróneo suma +1.0 s de penalización y las rondas de 5×5 entran en el TOP 10.",
      sizeLabel: "Tamaño de la cuadrícula", size3: "3×3 · calentamiento", size4: "4×4 · calentamiento", size5: "5×5 · con registro",
      crossLabel: "Punto de fijación central", crossHint: "Opción de visión periférica: mira un punto en el centro mientras buscas los números del borde (apagada por defecto)",
      startBtn: "Empezar {size}", bestLabel: "Mejor marca", bestNone: "Aún sin marca",
      howtoTitle: "Cómo se juega",
      howto1: "Toca los números del 1 al último en orden ascendente",
      howto2: "El «Siguiente número» de arriba indica cuál buscar ahora",
      howto3: "Un toque erróneo suma +1.0 s; el reloj se detiene al encontrar todos los números",
      nextTarget: "Siguiente número", wrongPill: "Fallos", penaltyNote: "+1.0 s por toque erróneo",
      officialNote: "Solo las rondas de 5×5 entran en el TOP 10. 3×3 y 4×4 son calentamiento.",
      quitBtn: "Salir", wrongMsg: "¡Fallo! +1.0 s", readyMsg: "Toca desde el 1 en orden",
      timeLabel: "Tiempo récord", rawLabel: "Tiempo de escaneo", penaltyLabel: "Penalización", wrongLabel: "Toques erróneos", sizeWord: "Cuadrícula", gradeLabel: "Nota",
      codeLabel: "Código para compartir", copyResult: "Copiar resultado", shareResult: "Compartir", againBtn: "Reintentar", changeBtn: "Cambiar tamaño", copied: "Copiado",
      newBest: "¡Nueva mejor marca!", warmupDone: "Calentamiento completado: en la tabla solo se registran las rondas de 5×5.", officialDone: "Esta ronda se registra en la tabla de récords.",
      shareTemplate: "Tabla de Schulte {size}×{size} · {time}s · {wrong} fallos · {grade}\n{code}",
      shareText: "{size}×{size} Schulte {time}s · {grade}",
      disclaimerShort: "Medición de referencia · no es un diagnóstico médico ni psicológico",
      timerAria: "Tiempo transcurrido"
    },
    fr: {
      category: "Sensation · Réaction", title: "Table de Schulte 1–25 : balayage", subtitle: "Touchez les nombres du 1 au dernier dans l'ordre croissant le plus vite possible. Un mauvais toucher ajoute +1.0 s de pénalité, et les parcours 5×5 entrent au TOP 10.",
      sizeLabel: "Taille de la grille", size3: "3×3 · échauffement", size4: "4×4 · échauffement", size5: "5×5 · classement",
      crossLabel: "Point de fixation central", crossHint: "Option vision périphérique : fixez un point au centre en cherchant les nombres des bords (désactivée par défaut)",
      startBtn: "Démarrer {size}", bestLabel: "Meilleur résultat", bestNone: "Aucun résultat",
      howtoTitle: "Comment jouer",
      howto1: "Touchez les nombres du 1 au dernier dans l'ordre croissant",
      howto2: "Le « Nombre suivant » en haut indique celui à chercher maintenant",
      howto3: "Un mauvais toucher ajoute +1.0 s ; le chrono s'arrête quand tous les nombres sont trouvés",
      nextTarget: "Nombre suivant", wrongPill: "Erreurs", penaltyNote: "+1.0 s par mauvais toucher",
      officialNote: "Seuls les parcours 5×5 entrent au TOP 10. 3×3 et 4×4 sont des échauffements.",
      quitBtn: "Quitter", wrongMsg: "Raté ! +1.0 s", readyMsg: "Touchez à partir de 1 dans l'ordre",
      timeLabel: "Temps enregistré", rawLabel: "Temps de balayage brut", penaltyLabel: "Pénalité", wrongLabel: "Mauvais touchers", sizeWord: "Grille", gradeLabel: "Note",
      codeLabel: "Code de partage", copyResult: "Copier le résultat", shareResult: "Partager", againBtn: "Réessayer", changeBtn: "Changer la taille", copied: "Copié",
      newBest: "Nouveau record !", warmupDone: "Échauffement terminé — seuls les parcours 5×5 sont enregistrés au classement.", officialDone: "Ce parcours est enregistré au classement.",
      shareTemplate: "Table de Schulte {size}×{size} · {time}s · {wrong} erreurs · {grade}\n{code}",
      shareText: "{size}×{size} Schulte {time}s · {grade}",
      disclaimerShort: "Mesure indicative · pas un diagnostic médical ni psychologique",
      timerAria: "Temps écoulé"
    }
  }
};
