/* 팔레트 : PLAYGROUND — NO.28 숫자 위치 기억 챌린지 (Grid Recall) 데이터 (window.PG_GRID_RECALL)
 * 5×5(숫자 13개까지) → 6×6 확장 · 숫자 4개부터 매 레벨 +1 · 미리보기 후 빈 타일로 가림 · 1→N 순서 탭
 * 클래식 ♥3 / 서든 데스 ♥1 · 무한 레벨 · C~S+ 5등급 · 6개국어 */
window.PG_GRID_RECALL = {
  no: "NO.28",
  testId: "grid_recall",
  bestKey: "pg_grid_recall_best",
  startN: 4,
  smallGridMaxN: 13,
  previewBaseMs: 1000,
  previewPerN: 180,
  previewMaxMs: 4500,
  modes: {
    classic: { lives: 3, code: "CLASSIC" },
    sudden: { lives: 1, code: "SUDDEN" }
  },
  grades: [
    {
      key: "S+", min: 10,
      i18n: {
        ko: { label: "공간 기억 마스터", summary: "13개가 넘는 숫자의 자리를 한 번에 새겨 넣는, 지도처럼 머릿속에 격자를 그리는 기록입니다.", tip: "숫자들을 행·열의 덩어리로 묶어 기억해 보세요. 6×6으로 넓어져도 같은 방식이 통합니다." },
        en: { label: "Spatial Memory Master", summary: "Etching the spots of more than 13 numbers at once: you draw the grid in your head like a map.", tip: "Group numbers by rows and columns as chunks. The same method still works after the grid widens to 6×6." },
        ja: { label: "空間記憶マスター", summary: "13個を超える数字の位置を一度に刻み込む、頭の中に地図のように格子を描く記録です。", tip: "数字を行・列のまとまりで覚えてみましょう。6×6に広がっても同じ方法が使えます。" },
        zh: { label: "空间记忆大师", summary: "一次记住超过13个数字的位置，像在脑中画地图一样描出格子的成绩。", tip: "把数字按行、列成块记忆。即使扩展到6×6，同样的方法依然有效。" },
        es: { label: "Maestro de memoria espacial", summary: "Grabas de una vez más de 13 posiciones: dibujas la cuadrícula en tu cabeza como un mapa.", tip: "Agrupa los números por filas y columnas. El mismo método sirve cuando la cuadrícula pasa a 6×6." },
        fr: { label: "Maître de la mémoire spatiale", summary: "Graver d'un coup plus de 13 positions : vous dessinez la grille dans votre tête comme une carte.", tip: "Regroupez les nombres par lignes et colonnes. La même méthode tient quand la grille passe à 6×6." }
      }
    },
    {
      key: "S", min: 7,
      i18n: {
        ko: { label: "정밀 지도형", summary: "10개 안팎의 숫자 자리를 흔들림 없이 되짚어 내는, 공간 기억이 또렷한 기록입니다.", tip: "미리보기 동안 1을 가능한 한 빨리 눌러 시간을 벌어 보세요. 첫 한 칸이 나머지 순서의 실마리가 됩니다." },
        en: { label: "Precise Cartographer", summary: "You retraced around ten number positions without wavering: clear spatial memory.", tip: "Tap 1 as early as you can during the preview to buy time. That first square becomes the clue for the rest of the order." },
        ja: { label: "精密マップ型", summary: "10個前後の数字の位置をぶれずにたどる、空間記憶がはっきりした記録です。", tip: "プレビュー中に1をなるべく早く押して時間を稼ぎましょう。最初の一マスが残りの順番の手がかりになります。" },
        zh: { label: "精密地图型", summary: "能稳稳地回想约10个数字的位置，空间记忆清晰的成绩。", tip: "在预览期间尽早点击1来争取时间，第一步就是后面顺序的线索。" },
        es: { label: "Cartógrafo preciso", summary: "Recuerdas alrededor de diez posiciones sin titubear: memoria espacial nítida.", tip: "Pulsa el 1 lo antes posible durante la vista previa para ganar tiempo. Esa primera casilla es la pista del resto del orden." },
        fr: { label: "Cartographe précis", summary: "Vous retrouvez une dizaine de positions sans hésiter : une mémoire spatiale nette.", tip: "Touchez le 1 le plus tôt possible pendant l'aperçu pour gagner du temps. Cette première case devient l'indice du reste de l'ordre." }
      }
    },
    {
      key: "A", min: 5,
      i18n: {
        ko: { label: "안정 추적형", summary: "8개 안팎의 숫자를 순서대로 차분히 되짚는, 한 칸씩 쌓아 올린 기록입니다.", tip: "답을 누르기 전에 1→2→3의 동선을 머릿속으로 한 번 그려 보면 오답이 줄어듭니다." },
        en: { label: "Steady Tracker", summary: "You calmly retraced around eight numbers in order, one square at a time.", tip: "Trace the 1-2-3 path in your mind once before tapping; wrong taps drop." },
        ja: { label: "安定追跡型", summary: "8個前後の数字を順番に落ち着いてたどる、一マスずつ積み上げた記録です。", tip: "押す前に1→2→3の動線を一度頭の中で描くと、ミスが減ります。" },
        zh: { label: "稳健追踪型", summary: "沉稳地按顺序回想约8个数字，一步一步积累起来的成绩。", tip: "点之前先在脑中走一遍1→2→3的路线，误触就会减少。" },
        es: { label: "Rastreador estable", summary: "Recuerdas con calma unos ocho números en orden, casilla a casilla.", tip: "Traza una vez el camino 1-2-3 en tu mente antes de pulsar y los fallos bajan." },
        fr: { label: "Traqueur régulier", summary: "Vous retrouvez calmement une huitaine de nombres dans l'ordre, case après case.", tip: "Tracez une fois le trajet 1-2-3 dans votre tête avant de toucher : les erreurs diminuent." }
      }
    },
    {
      key: "B", min: 3,
      i18n: {
        ko: { label: "기초 지도형", summary: "6개 안팎의 숫자까지는 자리를 잡아 냈습니다. 이제 미리보기 시간을 어떻게 쓰는지가 갈림길입니다.", tip: "가장자리보다 가운데 숫자부터 눈에 익히고, 가려진 뒤에는 남은 숫자를 손가락으로 훑지 말고 눈으로만 찾아보세요." },
        en: { label: "Base Mapper", summary: "You held on to around six numbers. Now the turning point is how you spend the preview seconds.", tip: "Learn the middle numbers before the edge ones, and once masked, search for the rest with your eyes only, not your finger." },
        ja: { label: "基礎マップ型", summary: "6個前後の数字までは位置をつかめました。ここからはプレビューの時間の使い方が分かれ道です。", tip: "端より中央の数字から目になじませ、隠れた後は指でなぞらず目だけで残りを探してみましょう。" },
        zh: { label: "基础地图型", summary: "已经能记住约6个数字的位置。接下来关键在于如何利用预览时间。", tip: "先熟悉中间的数字再看边缘；遮住后别用手指划，用眼睛去找剩下的数字。" },
        es: { label: "Cartógrafo básico", summary: "Retuviste unos seis números. Ahora la clave es cómo aprovechas los segundos de vista previa.", tip: "Fíjate primero en los números centrales y, ya tapados, busca los demás solo con la vista, no con el dedo." },
        fr: { label: "Cartographe de base", summary: "Vous retenez une sixaine de nombres. Désormais, tout dépend de votre façon d'utiliser l'aperçu.", tip: "Repérez d'abord les nombres du centre plutôt que des bords et, une fois masqué, cherchez des yeux, sans balayer du doigt." }
      }
    },
    {
      key: "C", min: 0,
      i18n: {
        ko: { label: "첫 걸음", summary: "첫 레벨들이 아직 낯섭니다. 숫자 4개부터 다시 차근차근 쌓아 보세요.", tip: "미리보기가 사라지기 전에 1을 눌러 나머지 숫자를 더 오래 보는 편이 유리합니다. 클래식 ♥3으로 먼저 감각을 잡아 보세요." },
        en: { label: "First Steps", summary: "The first levels are still new to you. Build up again from four numbers.", tip: "Tap 1 before the preview fades so you keep the other numbers in view longer. Start with Classic ♥3 to find your feel." },
        ja: { label: "第一歩", summary: "最初のレベルがまだ手に慣れていません。4つの数字からまた積み上げてみましょう。", tip: "プレビューが消える前に1を押すと、残りの数字を長く見られるので有利です。まずはクラシック♥3で感覚をつかみましょう。" },
        zh: { label: "第一步", summary: "最初几关还不太熟练。从4个数字开始重新积累吧。", tip: "在预览消失前点下1，能让其余数字多停留一会儿。先用经典♥3找找感觉。" },
        es: { label: "Primeros pasos", summary: "Los primeros niveles aún te resultan nuevos. Vuelve a construir desde cuatro números.", tip: "Pulsa el 1 antes de que se apague la vista previa para ver más tiempo los demás números. Empieza con Clásico ♥3 para coger el tacto." },
        fr: { label: "Premiers pas", summary: "Les premiers niveaux vous sont encore neufs. Repartez de quatre nombres.", tip: "Touchez le 1 avant la fin de l'aperçu pour garder les autres nombres en vue plus longtemps. Commencez en Classique ♥3 pour prendre le rythme." }
      }
    }
  ],
  uiCopy: {
    ko: {
      category: "감각·반응", title: "숫자 위치 기억 챌린지", subtitle: "잠깐 보여 준 숫자들의 자리를 가린 뒤, 1부터 차례로 탭하는 공간 작업 기억 챌린지. 레벨이 오를수록 숫자가 하나씩 늘고, 5×5 격자는 6×6으로 넓어집니다.",
      modeClassic: "클래식 ♥3", modeClassicDesc: "목숨 3개로 시작해 레벨이 오를수록 숫자가 하나씩 늘어납니다",
      modeSudden: "서든 데스 ♥1", modeSuddenDesc: "단 한 번의 실수로 끝나는 단판 승부",
      bestLabel: "최고 기록", bestNone: "아직 기록 없음",
      howtoTitle: "진행 방법",
      howto1: "격자에 숫자가 동시에 잠깐 나타나고, 시간이 다 되거나 1을 누르면 즉시 가려집니다",
      howto2: "가려진 빈 타일에서 1 → 2 → 마지막 숫자 순서로 위치를 기억해 탭합니다",
      howto3: "잘못 누르면 목숨이 하나 줄고, 모두 맞히면 다음 레벨로 올라갑니다",
      levelPill: "레벨", numbersPill: "숫자 {n}개", livesLabel: "목숨",
      previewHint: "미리보기 {sec}초 · 1을 누르면 즉시 가려집니다",
      recallHint: "이제 1부터 순서대로 누르세요",
      wrongMsg: "틀렸어요 · ♥ −1", levelClearMsg: "레벨 {lv} 클리어! 다음 레벨 준비 중…",
      stopBtn: "여기서 마치기", resultKicker: "GRID RECALL · NO.28",
      clearedLabel: "클리어 레벨", reachedLabel: "마지막 도전 숫자", foundLabel: "찾은 숫자", wrongLabel: "오답", livesLeftLabel: "남은 목숨", modeLabel: "모드", gradeLabel: "등급",
      unitLv: "Lv.", unitN: "개",
      codeLabel: "공유 코드", copyResult: "결과 복사", shareResult: "공유하기", againBtn: "다시 도전", changeBtn: "모드 바꾸기", copied: "복사되었습니다",
      newBest: "새 최고 기록!", modeNameClassic: "클래식", modeNameSudden: "서든 데스",
      shareTemplate: "숫자 위치 기억 · {mode} · Lv.{lvl} (숫자 최대 {n}개) · {grade}\n{code}",
      shareText: "숫자 위치 기억 {mode} Lv.{lvl} · {grade}",
      disclaimerShort: "참고용 측정 · 의학/심리 진단 아님",
      boardAria: "숫자 위치 기억 격자", cellAria: "빈 타일"
    },
    en: {
      category: "Sensory · Reaction", title: "Number Position Memory Challenge", subtitle: "Numbers flash on a grid, get masked, and you tap them 1 to N in order from spatial memory. Each level adds one more number, and the 5×5 grid widens to 6×6.",
      modeClassic: "Classic ♥3", modeClassicDesc: "Start with three lives; every level adds one more number",
      modeSudden: "Sudden Death ♥1", modeSuddenDesc: "A single slip ends the run",
      bestLabel: "Best record", bestNone: "No record yet",
      howtoTitle: "How to play",
      howto1: "Numbers appear together for a moment, then hide as soon as time is up or you tap 1",
      howto2: "On the blank tiles, recall positions and tap 1 → 2 → last in order",
      howto3: "A wrong tap costs one life; find them all to climb to the next level",
      levelPill: "Level", numbersPill: "{n} numbers", livesLabel: "Lives",
      previewHint: "Preview {sec}s · tapping 1 hides the numbers at once",
      recallHint: "Now tap from 1 in order",
      wrongMsg: "Wrong · ♥ −1", levelClearMsg: "Level {lv} clear! Preparing the next level…",
      stopBtn: "Finish here", resultKicker: "GRID RECALL · NO.28",
      clearedLabel: "Levels cleared", reachedLabel: "Last number reached", foundLabel: "Numbers found", wrongLabel: "Misses", livesLeftLabel: "Lives left", modeLabel: "Mode", gradeLabel: "Grade",
      unitLv: "Lv.", unitN: " numbers",
      codeLabel: "Share code", copyResult: "Copy result", shareResult: "Share", againBtn: "Try again", changeBtn: "Change mode", copied: "Copied",
      newBest: "New best record!", modeNameClassic: "Classic", modeNameSudden: "Sudden Death",
      shareTemplate: "Grid Recall · {mode} · Lv.{lvl} (up to {n} numbers) · {grade}\n{code}",
      shareText: "Grid Recall {mode} Lv.{lvl} · {grade}",
      disclaimerShort: "For reference only · not a medical or psychological diagnosis",
      boardAria: "Number position memory grid", cellAria: "Blank tile"
    },
    ja: {
      category: "感覚・反応", title: "数字位置記憶チャレンジ", subtitle: "一瞬見えた数字の位置を隠したあと、1から順番にタップする空間ワーキングメモリのチャレンジ。レベルが上がるたび数字が1つ増え、5×5格子は6×6へ広がります。",
      modeClassic: "クラシック ♥3", modeClassicDesc: "ライフ3からスタート、レベルが上がるたび数字が1つ増えます",
      modeSudden: "サドンデス ♥1", modeSuddenDesc: "一度のミスで終わる一発勝負",
      bestLabel: "最高記録", bestNone: "記録はまだありません",
      howtoTitle: "進め方",
      howto1: "格子に数字が同時に一瞬現れ、時間切れか1を押すと即座に隠れます",
      howto2: "隠された空きタイルで、1 → 2 → 最後の数字の順に位置を思い出してタップします",
      howto3: "間違えるとライフが1つ減り、全部当てると次のレベルへ進みます",
      levelPill: "レベル", numbersPill: "数字{n}個", livesLabel: "ライフ",
      previewHint: "プレビュー{sec}秒・1を押すと即座に隠れます",
      recallHint: "さあ1から順番に押しましょう",
      wrongMsg: "違います · ♥ −1", levelClearMsg: "レベル{lv}クリア！次のレベルを準備中…",
      stopBtn: "ここで終える", resultKicker: "GRID RECALL · NO.28",
      clearedLabel: "クリアレベル", reachedLabel: "最後に挑戦した数字", foundLabel: "見つけた数字", wrongLabel: "ミス", livesLeftLabel: "残りライフ", modeLabel: "モード", gradeLabel: "等級",
      unitLv: "Lv.", unitN: "個",
      codeLabel: "共有コード", copyResult: "結果をコピー", shareResult: "共有する", againBtn: "もう一度", changeBtn: "モードを変える", copied: "コピーしました",
      newBest: "自己ベスト更新！", modeNameClassic: "クラシック", modeNameSudden: "サドンデス",
      shareTemplate: "数字位置記憶・{mode}・Lv.{lvl}（数字最大{n}個）・{grade}\n{code}",
      shareText: "数字位置記憶 {mode} Lv.{lvl}・{grade}",
      disclaimerShort: "参考用の測定 · 医学・心理診断ではありません",
      boardAria: "数字位置記憶の格子", cellAria: "空きタイル"
    },
    zh: {
      category: "感官·反应", title: "数字位置记忆挑战", subtitle: "短暂显示的数字位置被遮住后，凭空间记忆按 1 到最后一个依次点击。每升一级数字多一个，5×5 表格会扩展到 6×6。",
      modeClassic: "经典 ♥3", modeClassicDesc: "以3条命开始，每升一级数字多一个",
      modeSudden: "一命通关 ♥1", modeSuddenDesc: "一次失误就结束的单局对决",
      bestLabel: "最佳记录", bestNone: "暂无记录",
      howtoTitle: "玩法",
      howto1: "数字会同时在表格中短暂出现，时间到或点击1后立即被遮住",
      howto2: "在空白的方块上，回忆位置并按 1 → 2 → 最后的数字 顺序点击",
      howto3: "点错会少一条命，全部点对就进入下一关",
      levelPill: "关卡", numbersPill: "{n}个数字", livesLabel: "生命",
      previewHint: "预览 {sec} 秒 · 点击1立即遮住",
      recallHint: "现在从1开始依次点击",
      wrongMsg: "不对 · ♥ −1", levelClearMsg: "第{lv}关通过！正在准备下一关…",
      stopBtn: "到此结束", resultKicker: "GRID RECALL · NO.28",
      clearedLabel: "通过关卡", reachedLabel: "最后挑战的数字", foundLabel: "找到的数字", wrongLabel: "误触", livesLeftLabel: "剩余生命", modeLabel: "模式", gradeLabel: "评级",
      unitLv: "Lv.", unitN: "个",
      codeLabel: "分享代码", copyResult: "复制结果", shareResult: "分享", againBtn: "再来一次", changeBtn: "更换模式", copied: "已复制",
      newBest: "刷新最佳记录！", modeNameClassic: "经典", modeNameSudden: "一命通关",
      shareTemplate: "数字位置记忆 · {mode} · Lv.{lvl}（最多{n}个数字） · {grade}\n{code}",
      shareText: "数字位置记忆 {mode} Lv.{lvl} · {grade}",
      disclaimerShort: "仅供参考的测量 · 非医学/心理诊断",
      boardAria: "数字位置记忆表格", cellAria: "空白方块"
    },
    es: {
      category: "Sentidos · Reacción", title: "Reto de memoria de posiciones numéricas", subtitle: "Los números aparecen juntos un instante, se tapan y tú los tocas del 1 al N en orden desde la memoria espacial. Cada nivel suma un número y la cuadrícula de 5×5 se amplía a 6×6.",
      modeClassic: "Clásico ♥3", modeClassicDesc: "Empiezas con tres vidas; cada nivel añade un número",
      modeSudden: "Muerte súbita ♥1", modeSuddenDesc: "Un solo error termina la partida",
      bestLabel: "Mejor marca", bestNone: "Aún sin marca",
      howtoTitle: "Cómo se juega",
      howto1: "Los números aparecen a la vez un momento y se ocultan al acabar el tiempo o al tocar el 1",
      howto2: "En las casillas en blanco, recuerda las posiciones y toca 1 → 2 → último en orden",
      howto3: "Un toque erróneo cuesta una vida; encuéntralos todos para subir de nivel",
      levelPill: "Nivel", numbersPill: "{n} números", livesLabel: "Vidas",
      previewHint: "Vista previa {sec}s · al tocar el 1 se ocultan al instante",
      recallHint: "Ahora toca desde el 1 en orden",
      wrongMsg: "Incorrecto · ♥ −1", levelClearMsg: "¡Nivel {lv} superado! Preparando el siguiente…",
      stopBtn: "Terminar aquí", resultKicker: "GRID RECALL · NO.28",
      clearedLabel: "Niveles superados", reachedLabel: "Último número alcanzado", foundLabel: "Números encontrados", wrongLabel: "Fallos", livesLeftLabel: "Vidas restantes", modeLabel: "Modo", gradeLabel: "Nota",
      unitLv: "Lv.", unitN: " números",
      codeLabel: "Código para compartir", copyResult: "Copiar resultado", shareResult: "Compartir", againBtn: "Reintentar", changeBtn: "Cambiar modo", copied: "Copiado",
      newBest: "¡Nueva mejor marca!", modeNameClassic: "Clásico", modeNameSudden: "Muerte súbita",
      shareTemplate: "Memoria de posiciones · {mode} · Lv.{lvl} (hasta {n} números) · {grade}\n{code}",
      shareText: "Memoria de posiciones {mode} Lv.{lvl} · {grade}",
      disclaimerShort: "Medición de referencia · no es un diagnóstico médico ni psicológico",
      boardAria: "Cuadrícula de memoria de posiciones", cellAria: "Casilla en blanco"
    },
    fr: {
      category: "Sensation · Réaction", title: "Défi mémoire des positions numériques", subtitle: "Les nombres apparaissent ensemble un instant, sont masqués, puis vous les touchez de 1 à N dans l'ordre, de mémoire spatiale. Chaque niveau ajoute un nombre et la grille 5×5 s'élargit à 6×6.",
      modeClassic: "Classique ♥3", modeClassicDesc: "Vous partez avec trois vies ; chaque niveau ajoute un nombre",
      modeSudden: "Mort subite ♥1", modeSuddenDesc: "Une seule erreur met fin à la partie",
      bestLabel: "Meilleur résultat", bestNone: "Aucun résultat",
      howtoTitle: "Comment jouer",
      howto1: "Les nombres s'affichent ensemble un instant, puis se cachent dès la fin du temps ou dès que vous touchez 1",
      howto2: "Sur les tuiles vides, rappelez-vous les positions et touchez 1 → 2 → le dernier dans l'ordre",
      howto3: "Un mauvais toucher coûte une vie ; trouvez-les tous pour monter d'un niveau",
      levelPill: "Niveau", numbersPill: "{n} nombres", livesLabel: "Vies",
      previewHint: "Aperçu {sec}s · toucher 1 masque aussitôt",
      recallHint: "Touchez maintenant à partir de 1 dans l'ordre",
      wrongMsg: "Raté · ♥ −1", levelClearMsg: "Niveau {lv} réussi ! Préparation du suivant…",
      stopBtn: "Terminer ici", resultKicker: "GRID RECALL · NO.28",
      clearedLabel: "Niveaux réussis", reachedLabel: "Dernier nombre atteint", foundLabel: "Nombres trouvés", wrongLabel: "Erreurs", livesLeftLabel: "Vies restantes", modeLabel: "Mode", gradeLabel: "Note",
      unitLv: "Lv.", unitN: " nombres",
      codeLabel: "Code de partage", copyResult: "Copier le résultat", shareResult: "Partager", againBtn: "Réessayer", changeBtn: "Changer de mode", copied: "Copié",
      newBest: "Nouveau record !", modeNameClassic: "Classique", modeNameSudden: "Mort subite",
      shareTemplate: "Mémoire des positions · {mode} · Lv.{lvl} (jusqu'à {n} nombres) · {grade}\n{code}",
      shareText: "Mémoire des positions {mode} Lv.{lvl} · {grade}",
      disclaimerShort: "Mesure indicative · pas un diagnostic médical ni psychologique",
      boardAria: "Grille de mémoire des positions", cellAria: "Tuile vide"
    }
  }
};
